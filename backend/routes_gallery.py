"""
Gallery routes (Albums + Gallery Items + Photos):
  GET    /api/albums                               — list albums (public)
  POST   /api/albums                               — create album (admin)
  DELETE /api/albums/{album_id}                    — delete album + items + photos (admin)

  GET    /api/albums/{album_id}/items              — list gallery items with ordered photos (public)
  POST   /api/albums/{album_id}/items              — create gallery item with 1..N photos (admin)
  PATCH  /api/items/{item_id}                      — update item title / primaryImageId / imageOrder (admin)
  POST   /api/items/{item_id}/images               — add 1..N photos to an existing item (admin)
  PUT    /api/items/{item_id}/images/{photo_id}/replace — replace an individual photo (admin)
  DELETE /api/items/{item_id}/images/{photo_id}    — remove a photo from an item (admin, min 1 guard)
  DELETE /api/items/{item_id}                      — delete gallery item + all its photos (admin)
  POST   /api/items/bulk-delete                    — bulk delete gallery items (admin)

  GET    /api/albums/{album_id}/photos             — legacy flat photo list (public)
  POST   /api/albums/{album_id}/photos             — legacy single photo upload (admin)
  DELETE /api/photos/{photo_id}                    — legacy delete photo (admin)
  POST   /api/photos/bulk-delete                   — legacy bulk delete photos (admin)
  POST   /api/gallery/migrate-to-imagekit          — migrate MongoDB photos to ImageKit (admin)
  GET    /api/images/{photo_id}                    — serve image from ImageKit or MongoDB (public)
"""
import io
import base64
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Request, Query
from fastapi.responses import RedirectResponse, Response
from pydantic import BaseModel
from PIL import Image, ImageOps
try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass
from database import albums_col, gallery_items_col, photos_col, get_next_id
from auth_utils import get_current_user
from config import IMAGE_STORAGE_PROVIDER, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT

router = APIRouter(tags=["Gallery"])


# ── Schemas ──────────────────────────────────────────────────────────
class AlbumCreate(BaseModel):
    name: str
    description: str | None = None


class AlbumUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    coverPhotoId: int | None = None
    clearCover: bool = False


class AlbumOut(BaseModel):
    id: int
    name: str
    description: str | None
    photoCount: int
    itemCount: int = 0
    coverPhoto: str | None
    hasCustomCover: bool = False
    createdAt: str


class PhotoOut(BaseModel):
    id: int
    albumId: int
    itemId: int | None = None
    sortOrder: int = 0
    fileName: str
    originalName: str
    url: str
    thumbnailUrl: str
    createdAt: str


class GalleryItemOut(BaseModel):
    id: int
    albumId: int
    title: str | None = None
    primaryImageId: int | None = None
    coverImage: PhotoOut | None = None
    images: list[PhotoOut]
    imageCount: int
    createdAt: str
    updatedAt: str


class GalleryItemUpdate(BaseModel):
    title: str | None = None
    primaryImageId: int | None = None
    imageOrder: list[int] | None = None


class BulkDeleteItemsRequest(BaseModel):
    itemIds: list[int]


class BulkDeleteRequest(BaseModel):
    photoIds: list[int]


class MigrationOut(BaseModel):
    migrated: int
    skipped: int
    failed: list[int]
    remaining: int


# ── Image Processing & Storage Helpers ───────────────────────────────
MAX_PIXELS = 1920
THUMB_PIXELS = 400
WEBP_QUALITY = 80
THUMB_QUALITY = 70


def _build_image_url(request: Request, photo_id: int) -> str:
    """Build the full URL for serving an image from MongoDB."""
    return str(request.url_for("serve_image", photo_id=photo_id))


def _build_thumb_url(request: Request, photo_id: int) -> str:
    """Build the thumbnail URL (smaller, fast-loading cover image)."""
    return str(request.url_for("serve_image", photo_id=photo_id)) + "?thumb=1"


def _imagekit_client():
    if not IMAGEKIT_PRIVATE_KEY or not IMAGEKIT_URL_ENDPOINT:
        raise RuntimeError("ImageKit is enabled but IMAGEKIT_PRIVATE_KEY or IMAGEKIT_URL_ENDPOINT is missing.")
    from imagekitio import ImageKit
    return ImageKit(private_key=IMAGEKIT_PRIVATE_KEY)


def _imagekit_variant(url: str, width: int, quality: int = 85) -> str:
    path = url.removeprefix(IMAGEKIT_URL_ENDPOINT).lstrip("/")
    return f"{IMAGEKIT_URL_ENDPOINT}/tr:w-{width},q-{quality},f-auto/{path}"


def _upload_to_imagekit(image_bytes: bytes, file_name: str, album_id: int) -> tuple[str, str, str]:
    """Upload bytes to ImageKit and return (image_url, thumbnail_url, file_id)."""
    client = _imagekit_client()
    res = client.files.upload(
        file=image_bytes,
        file_name=file_name,
        folder=f"/lm-tailor/album-{album_id}",
        use_unique_file_name=False,
    )
    image_url = res.url
    thumb_url = _imagekit_variant(image_url, 400)
    return image_url, thumb_url, res.file_id


def _delete_imagekit_asset(photo: dict) -> None:
    file_id = photo.get("imagekitFileId")
    if not file_id or not IMAGEKIT_PRIVATE_KEY:
        return
    try:
        _imagekit_client().files.delete(file_id)
    except Exception as exc:
        print(f"[imagekit] Failed to delete file {file_id}: {exc}")


def _process_image(raw: bytes) -> tuple[bytes, bytes]:
    """Resize, fix EXIF orientation, and encode WebP main + thumbnail bytes."""
    img = Image.open(io.BytesIO(raw))
    img = ImageOps.exif_transpose(img)
    has_alpha = img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info)
    img = img.convert("RGBA" if has_alpha else "RGB")

    w, h = img.size
    if max(w, h) > MAX_PIXELS:
        scale = MAX_PIXELS / max(w, h)
        img = img.resize((int(w * scale), int(h * scale)), Image.LANCZOS)

    main_buf = io.BytesIO()
    img.save(main_buf, "WEBP", quality=WEBP_QUALITY, method=6)

    tw, th = img.size
    if max(tw, th) > THUMB_PIXELS:
        ts = THUMB_PIXELS / max(tw, th)
        thumb = img.resize((int(tw * ts), int(th * ts)), Image.LANCZOS)
    else:
        thumb = img.copy()

    thumb_buf = io.BytesIO()
    thumb.save(thumb_buf, "WEBP", quality=THUMB_QUALITY, method=6)
    return main_buf.getvalue(), thumb_buf.getvalue()


def _encode_upload_file(file: UploadFile) -> tuple[bytes, str | None, str, str, str]:
    """Read and process an UploadFile into (image_bytes, thumb_b64, content_type, file_name, original_name)."""
    original_name = file.filename or "photo.jpg"
    raw_bytes = file.file.read()
    if not raw_bytes:
        raise HTTPException(status_code=400, detail=f"Empty file: {original_name}")

    thumb_b64 = None
    try:
        image_bytes, thumb_bytes = _process_image(raw_bytes)
        content_type = "image/webp"
        thumb_b64 = base64.b64encode(thumb_bytes).decode("utf-8")
        file_name = f"{uuid.uuid4().hex}.webp"
    except Exception:
        image_bytes = raw_bytes
        content_type = file.content_type or "image/jpeg"
        ext = original_name.rsplit(".", 1)[-1].lower() if "." in original_name else "jpg"
        file_name = f"{uuid.uuid4().hex}.{ext}"

    return image_bytes, thumb_b64, content_type, file_name, original_name


def _store_photo_doc(
    album_id: int,
    item_id: int,
    sort_order: int,
    file: UploadFile,
) -> dict:
    """Process, store (ImageKit or MongoDB), and insert a photo document."""
    image_bytes, thumb_b64, content_type, file_name, original_name = _encode_upload_file(file)
    photo_id = get_next_id("photos")
    now = datetime.now(timezone.utc).isoformat()

    doc: dict = {
        "id": photo_id,
        "albumId": album_id,
        "itemId": item_id,
        "sortOrder": sort_order,
        "fileName": file_name,
        "originalName": original_name,
        "url": "",
        "contentType": content_type,
        "createdAt": now,
    }

    if IMAGE_STORAGE_PROVIDER == "imagekit":
        try:
            image_url, thumb_url, file_id = _upload_to_imagekit(image_bytes, file_name, album_id)
            doc["imageUrl"] = image_url
            doc["thumbnailUrl"] = thumb_url
            doc["imagekitFileId"] = file_id
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"ImageKit upload failed: {exc}") from exc
    else:
        doc["imageData"] = base64.b64encode(image_bytes).decode("utf-8")
        if thumb_b64:
            doc["thumbData"] = thumb_b64

    photos_col.insert_one(doc)
    return doc


def _photo_to_out(doc: dict, request: Request) -> PhotoOut:
    image_url = doc.get("imageUrl") or _build_image_url(request, doc["id"])
    return PhotoOut(
        id=doc["id"],
        albumId=doc["albumId"],
        itemId=doc.get("itemId"),
        sortOrder=doc.get("sortOrder", 0),
        fileName=doc["fileName"],
        originalName=doc["originalName"],
        url=image_url,
        thumbnailUrl=(
            _imagekit_variant(image_url, 900) if doc.get("imageUrl") else _build_thumb_url(request, doc["id"])
        ),
        createdAt=doc["createdAt"],
    )


def _item_to_out(item_doc: dict, request: Request) -> GalleryItemOut:
    """Assemble a GalleryItemOut with ordered images and resolved coverImage."""
    photo_docs = list(
        photos_col.find({"itemId": item_doc["id"]}, {"imageData": 0, "thumbData": 0})
        .sort([("sortOrder", 1), ("createdAt", 1), ("id", 1)])
    )
    images = [_photo_to_out(p, request) for p in photo_docs]
    primary_id = item_doc.get("primaryImageId")
    cover = next((img for img in images if img.id == primary_id), images[0] if images else None)
    resolved_primary_id = cover.id if cover else None

    return GalleryItemOut(
        id=item_doc["id"],
        albumId=item_doc["albumId"],
        title=item_doc.get("title"),
        primaryImageId=resolved_primary_id,
        coverImage=cover,
        images=images,
        imageCount=len(images),
        createdAt=item_doc["createdAt"],
        updatedAt=item_doc.get("updatedAt") or item_doc["createdAt"],
    )


# ── Backward-Compatible Legacy Migration ─────────────────────────────
def migrate_legacy_photos_to_items(album_id: int | None = None) -> int:
    """Wrap any ungrouped legacy photos (missing itemId) into 1-image gallery items."""
    query: dict = {"$or": [{"itemId": {"$exists": False}}, {"itemId": None}]}
    if album_id is not None:
        query["albumId"] = album_id

    legacy_photos = list(
        photos_col.find(query, {"id": 1, "albumId": 1, "createdAt": 1}).sort("createdAt", 1)
    )
    migrated = 0
    for photo in legacy_photos:
        item_id = get_next_id("gallery_items")
        created_at = photo.get("createdAt") or datetime.now(timezone.utc).isoformat()
        gallery_items_col.insert_one({
            "id": item_id,
            "albumId": photo["albumId"],
            "title": None,
            "primaryImageId": photo["id"],
            "createdAt": created_at,
            "updatedAt": created_at,
        })
        photos_col.update_one(
            {"id": photo["id"]},
            {"$set": {"itemId": item_id, "sortOrder": 0}},
        )
        migrated += 1

    if migrated > 0:
        print(f"[gallery] Migrated {migrated} legacy photo(s) into gallery items.")
    return migrated


# ── Serve image from ImageKit or MongoDB ─────────────────────────────
@router.get("/api/images/{photo_id}", name="serve_image")
def serve_image(photo_id: int, thumb: int = Query(0)):
    """Serve full image or thumbnail (?thumb=1) via ImageKit redirect or MongoDB."""
    projection = {"contentType": 1, "imageUrl": 1}
    if thumb:
        projection["thumbData"] = 1
    else:
        projection["imageData"] = 1

    photo = photos_col.find_one({"id": photo_id}, projection)

    if photo and photo.get("imageUrl"):
        return RedirectResponse(_imagekit_variant(photo["imageUrl"], 900 if thumb else 1600), status_code=302)

    if not photo:
        raise HTTPException(status_code=404, detail="Image not found")

    if thumb and "thumbData" in photo:
        image_bytes = base64.b64decode(photo["thumbData"])
    elif not thumb and "imageData" in photo:
        image_bytes = base64.b64decode(photo["imageData"])
    elif thumb:
        photo = photos_col.find_one({"id": photo_id}, {"imageData": 1, "contentType": 1})
        if not photo or "imageData" not in photo:
            raise HTTPException(status_code=404, detail="Image not found")
        image_bytes = base64.b64decode(photo["imageData"])
    else:
        raise HTTPException(status_code=404, detail="Image not found")

    content_type = photo.get("contentType", "image/webp")
    return Response(
        content=image_bytes,
        media_type=content_type,
        headers={
            "Cache-Control": "public, max-age=31536000, immutable",
            "Vary": "Accept",
        },
    )


def _build_album_cover_url(request: Request, album_id: int, version: str | None = None) -> str:
    base = str(request.url_for("serve_album_cover", album_id=album_id))
    return f"{base}?v={version}" if version else base


def _resolve_album_cover(album: dict, request: Request) -> tuple[str | None, bool]:
    """Resolve an album's cover URL and whether it has a custom cover."""
    if album.get("coverImageUrl"):
        return _imagekit_variant(album["coverImageUrl"], 900), True
    if album.get("coverImageData") or album.get("coverThumbData"):
        return _build_album_cover_url(request, album["id"], album.get("coverUpdatedAt")), True

    cover_photo_id = album.get("coverPhotoId")
    if cover_photo_id is not None:
        picked = photos_col.find_one({"id": cover_photo_id, "albumId": album["id"]}, {"id": 1, "imageUrl": 1})
        if picked:
            url = (
                _imagekit_variant(picked["imageUrl"], 900)
                if picked.get("imageUrl")
                else _build_thumb_url(request, picked["id"])
            )
            return url, True

    # Automatic fallback: newest item's primary image, or earliest photo
    first_item = gallery_items_col.find_one(
        {"albumId": album["id"]}, {"primaryImageId": 1, "id": 1}, sort=[("createdAt", -1)]
    )
    cover_doc = None
    if first_item and first_item.get("primaryImageId"):
        cover_doc = photos_col.find_one({"id": first_item["primaryImageId"]}, {"id": 1, "imageUrl": 1})
    if not cover_doc:
        cover_doc = photos_col.find_one({"albumId": album["id"]}, {"id": 1, "imageUrl": 1}, sort=[("createdAt", 1)])
    if not cover_doc:
        return None, False

    url = (
        _imagekit_variant(cover_doc["imageUrl"], 900)
        if cover_doc.get("imageUrl")
        else _build_thumb_url(request, cover_doc["id"])
    )
    return url, False


# ── Serve dedicated album cover image ────────────────────────────────
@router.get("/api/albums/{album_id}/cover-image", name="serve_album_cover")
def serve_album_cover(album_id: int):
    album = albums_col.find_one(
        {"id": album_id},
        {"coverImageUrl": 1, "coverThumbData": 1, "coverImageData": 1, "coverContentType": 1},
    )
    if not album:
        raise HTTPException(status_code=404, detail="Album cover not found")
    if album.get("coverImageUrl"):
        return RedirectResponse(_imagekit_variant(album["coverImageUrl"], 900), status_code=302)

    b64 = album.get("coverThumbData") or album.get("coverImageData")
    if not b64:
        raise HTTPException(status_code=404, detail="Album cover not found")

    return Response(
        content=base64.b64decode(b64),
        media_type=album.get("coverContentType", "image/webp"),
        headers={"Cache-Control": "public, max-age=31536000, immutable", "Vary": "Accept"},
    )


# ── Album routes ─────────────────────────────────────────────────────
@router.get("/api/albums", response_model=list[AlbumOut])
def list_albums(request: Request):
    albums = list(albums_col.find().sort("createdAt", -1))
    result = []
    for a in albums:
        item_count = gallery_items_col.count_documents({"albumId": a["id"]})
        photo_count = photos_col.count_documents({"albumId": a["id"]})
        cover, has_custom = _resolve_album_cover(a, request)

        result.append(AlbumOut(
            id=a["id"],
            name=a["name"],
            description=a.get("description"),
            photoCount=photo_count,
            itemCount=item_count if item_count > 0 else photo_count,
            coverPhoto=cover,
            hasCustomCover=has_custom,
            createdAt=a["createdAt"],
        ))
    return result


@router.post("/api/albums", response_model=AlbumOut, status_code=201)
def create_album(body: AlbumCreate, _user=Depends(get_current_user)):
    album_id = get_next_id("albums")
    now = datetime.now(timezone.utc).isoformat()
    doc = {
        "id": album_id,
        "name": body.name,
        "description": body.description,
        "createdAt": now,
    }
    albums_col.insert_one(doc)
    return AlbumOut(
        id=album_id,
        name=body.name,
        description=body.description,
        photoCount=0,
        itemCount=0,
        coverPhoto=None,
        hasCustomCover=False,
        createdAt=now,
    )


@router.patch("/api/albums/{album_id}", response_model=AlbumOut)
def update_album(
    album_id: int,
    body: AlbumUpdate,
    request: Request,
    _user=Depends(get_current_user),
):
    album = albums_col.find_one({"id": album_id})
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")

    set_fields: dict = {}
    unset_fields: dict = {}

    if body.name is not None and body.name.strip():
        set_fields["name"] = body.name.strip()
    if body.description is not None:
        set_fields["description"] = body.description.strip() or None

    if body.clearCover:
        if album.get("coverImagekitFileId"):
            _delete_imagekit_asset({"imagekitFileId": album["coverImagekitFileId"]})
        unset_fields.update({
            "coverPhotoId": "",
            "coverImageUrl": "",
            "coverImagekitFileId": "",
            "coverImageData": "",
            "coverThumbData": "",
            "coverContentType": "",
            "coverUpdatedAt": "",
        })
    elif body.coverPhotoId is not None:
        picked = photos_col.find_one({"id": body.coverPhotoId, "albumId": album_id}, {"id": 1})
        if not picked:
            raise HTTPException(status_code=400, detail="Selected photo does not belong to this album.")
        if album.get("coverImagekitFileId"):
            _delete_imagekit_asset({"imagekitFileId": album["coverImagekitFileId"]})
        set_fields["coverPhotoId"] = body.coverPhotoId
        unset_fields.update({
            "coverImageUrl": "",
            "coverImagekitFileId": "",
            "coverImageData": "",
            "coverThumbData": "",
            "coverContentType": "",
            "coverUpdatedAt": "",
        })

    if set_fields or unset_fields:
        op: dict = {}
        if set_fields:
            op["$set"] = set_fields
        if unset_fields:
            op["$unset"] = unset_fields
        albums_col.update_one({"id": album_id}, op)

    updated = albums_col.find_one({"id": album_id})
    item_count = gallery_items_col.count_documents({"albumId": album_id})
    photo_count = photos_col.count_documents({"albumId": album_id})
    cover, has_custom = _resolve_album_cover(updated, request)
    return AlbumOut(
        id=updated["id"],
        name=updated["name"],
        description=updated.get("description"),
        photoCount=photo_count,
        itemCount=item_count if item_count > 0 else photo_count,
        coverPhoto=cover,
        hasCustomCover=has_custom,
        createdAt=updated["createdAt"],
    )


@router.put("/api/albums/{album_id}/cover", response_model=AlbumOut)
def upload_album_cover(
    album_id: int,
    request: Request,
    file: UploadFile = File(...),
    _user=Depends(get_current_user),
):
    album = albums_col.find_one({"id": album_id})
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")

    image_bytes, thumb_b64, content_type, file_name, _ = _encode_upload_file(file)
    now = datetime.now(timezone.utc).isoformat()
    set_fields: dict = {"coverContentType": content_type, "coverUpdatedAt": now}
    unset_fields: dict = {"coverPhotoId": ""}

    if IMAGE_STORAGE_PROVIDER == "imagekit":
        try:
            image_url, _, file_id = _upload_to_imagekit(image_bytes, f"cover-{file_name}", album_id)
            set_fields["coverImageUrl"] = image_url
            set_fields["coverImagekitFileId"] = file_id
            unset_fields.update({"coverImageData": "", "coverThumbData": ""})
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"ImageKit upload failed: {exc}") from exc
        if album.get("coverImagekitFileId"):
            _delete_imagekit_asset({"imagekitFileId": album["coverImagekitFileId"]})
    else:
        if album.get("coverImagekitFileId"):
            _delete_imagekit_asset({"imagekitFileId": album["coverImagekitFileId"]})
        set_fields["coverImageData"] = base64.b64encode(image_bytes).decode("utf-8")
        if thumb_b64:
            set_fields["coverThumbData"] = thumb_b64
        unset_fields.update({"coverImageUrl": "", "coverImagekitFileId": ""})

    albums_col.update_one({"id": album_id}, {"$set": set_fields, "$unset": unset_fields})
    updated = albums_col.find_one({"id": album_id})
    item_count = gallery_items_col.count_documents({"albumId": album_id})
    photo_count = photos_col.count_documents({"albumId": album_id})
    cover, has_custom = _resolve_album_cover(updated, request)
    return AlbumOut(
        id=updated["id"],
        name=updated["name"],
        description=updated.get("description"),
        photoCount=photo_count,
        itemCount=item_count if item_count > 0 else photo_count,
        coverPhoto=cover,
        hasCustomCover=has_custom,
        createdAt=updated["createdAt"],
    )


@router.delete("/api/albums/{album_id}", status_code=204)
def delete_album(album_id: int, _user=Depends(get_current_user)):
    album = albums_col.find_one({"id": album_id})
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")

    if album.get("coverImagekitFileId"):
        _delete_imagekit_asset({"imagekitFileId": album["coverImagekitFileId"]})
    for photo in photos_col.find({"albumId": album_id}, {"imagekitFileId": 1}):
        _delete_imagekit_asset(photo)
    photos_col.delete_many({"albumId": album_id})
    gallery_items_col.delete_many({"albumId": album_id})
    albums_col.delete_one({"id": album_id})


# ── Gallery Item (Multi-Image Design) routes ─────────────────────────
@router.get("/api/albums/{album_id}/items", response_model=list[GalleryItemOut])
def list_album_items(album_id: int, request: Request):
    album = albums_col.find_one({"id": album_id})
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")

    # Ensure any legacy ungrouped photos in this album are migrated safely
    migrate_legacy_photos_to_items(album_id=album_id)

    items = list(gallery_items_col.find({"albumId": album_id}).sort("createdAt", -1))
    out: list[GalleryItemOut] = []
    for item in items:
        assembled = _item_to_out(item, request)
        if assembled.imageCount > 0:
            out.append(assembled)

    # If the album has a selected coverPhotoId, place that item at the top
    cover_photo_id = album.get("coverPhotoId")
    if cover_photo_id is not None:
        cover_idx = next(
            (idx for idx, it in enumerate(out) if any(img.id == cover_photo_id for img in it.images)),
            None,
        )
        if cover_idx is not None and cover_idx > 0:
            out.insert(0, out.pop(cover_idx))

    return out


@router.post("/api/albums/{album_id}/items", response_model=GalleryItemOut, status_code=201)
def create_gallery_item(
    album_id: int,
    request: Request,
    files: list[UploadFile] = File(...),
    title: str | None = Form(None),
    primaryIndex: int = Form(0),
    _user=Depends(get_current_user),
):
    album = albums_col.find_one({"id": album_id})
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")
    if not files:
        raise HTTPException(status_code=400, detail="At least one image is required.")

    item_id = get_next_id("gallery_items")
    now = datetime.now(timezone.utc).isoformat()
    clean_title = title.strip() if title and title.strip() else None

    created_photos: list[dict] = []
    try:
        for idx, file in enumerate(files):
            photo_doc = _store_photo_doc(album_id=album_id, item_id=item_id, sort_order=idx, file=file)
            created_photos.append(photo_doc)
    except Exception:
        # Roll back any already-uploaded photos for this failed creation
        for p in created_photos:
            _delete_imagekit_asset(p)
            photos_col.delete_one({"id": p["id"]})
        raise

    safe_primary_idx = primaryIndex if 0 <= primaryIndex < len(created_photos) else 0
    primary_image_id = created_photos[safe_primary_idx]["id"]

    item_doc = {
        "id": item_id,
        "albumId": album_id,
        "title": clean_title,
        "primaryImageId": primary_image_id,
        "createdAt": now,
        "updatedAt": now,
    }
    gallery_items_col.insert_one(item_doc)
    return _item_to_out(item_doc, request)


@router.patch("/api/items/{item_id}", response_model=GalleryItemOut)
def update_gallery_item(
    item_id: int,
    body: GalleryItemUpdate,
    request: Request,
    _user=Depends(get_current_user),
):
    item = gallery_items_col.find_one({"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")

    item_photos = list(photos_col.find({"itemId": item_id}, {"id": 1}))
    valid_ids = {p["id"] for p in item_photos}
    if not valid_ids:
        raise HTTPException(status_code=400, detail="Gallery item has no images.")

    updates: dict = {"updatedAt": datetime.now(timezone.utc).isoformat()}

    if body.title is not None:
        updates["title"] = body.title.strip() or None

    if body.imageOrder is not None:
        # Preserve any photos not explicitly listed at the end, in case of concurrent adds
        ordered_ids = [pid for pid in body.imageOrder if pid in valid_ids]
        remaining_ids = [p["id"] for p in item_photos if p["id"] not in set(ordered_ids)]
        final_order = ordered_ids + remaining_ids
        for sort_idx, pid in enumerate(final_order):
            photos_col.update_one({"id": pid, "itemId": item_id}, {"$set": {"sortOrder": sort_idx}})

    if body.primaryImageId is not None:
        if body.primaryImageId not in valid_ids:
            raise HTTPException(status_code=400, detail="Selected primary image does not belong to this item.")
        updates["primaryImageId"] = body.primaryImageId

    gallery_items_col.update_one({"id": item_id}, {"$set": updates})
    updated_item = gallery_items_col.find_one({"id": item_id})
    return _item_to_out(updated_item, request)


@router.post("/api/items/{item_id}/images", response_model=GalleryItemOut, status_code=201)
def add_item_images(
    item_id: int,
    request: Request,
    files: list[UploadFile] = File(...),
    _user=Depends(get_current_user),
):
    item = gallery_items_col.find_one({"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")
    if not files:
        raise HTTPException(status_code=400, detail="At least one image file is required.")

    last_photo = photos_col.find_one({"itemId": item_id}, {"sortOrder": 1}, sort=[("sortOrder", -1)])
    next_order = (last_photo.get("sortOrder", 0) + 1) if last_photo else 0

    for offset, file in enumerate(files):
        _store_photo_doc(
            album_id=item["albumId"],
            item_id=item_id,
            sort_order=next_order + offset,
            file=file,
        )

    now = datetime.now(timezone.utc).isoformat()
    gallery_items_col.update_one({"id": item_id}, {"$set": {"updatedAt": now}})
    updated_item = gallery_items_col.find_one({"id": item_id})
    return _item_to_out(updated_item, request)


@router.put("/api/items/{item_id}/images/{photo_id}/replace", response_model=GalleryItemOut)
def replace_item_image(
    item_id: int,
    photo_id: int,
    request: Request,
    file: UploadFile = File(...),
    _user=Depends(get_current_user),
):
    item = gallery_items_col.find_one({"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")

    photo = photos_col.find_one({"id": photo_id, "itemId": item_id})
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found in this gallery item")

    image_bytes, thumb_b64, content_type, file_name, original_name = _encode_upload_file(file)
    update_fields: dict = {
        "fileName": file_name,
        "originalName": original_name,
        "contentType": content_type,
    }
    unset_fields: dict = {}

    if IMAGE_STORAGE_PROVIDER == "imagekit":
        try:
            image_url, thumb_url, file_id = _upload_to_imagekit(image_bytes, file_name, item["albumId"])
            update_fields["imageUrl"] = image_url
            update_fields["thumbnailUrl"] = thumb_url
            update_fields["imagekitFileId"] = file_id
            unset_fields = {"imageData": "", "thumbData": ""}
        except Exception as exc:
            raise HTTPException(status_code=502, detail=f"ImageKit upload failed: {exc}") from exc
        # Delete old ImageKit asset only after new upload succeeded
        _delete_imagekit_asset(photo)
    else:
        _delete_imagekit_asset(photo)
        update_fields["imageData"] = base64.b64encode(image_bytes).decode("utf-8")
        if thumb_b64:
            update_fields["thumbData"] = thumb_b64
        unset_fields = {"imageUrl": "", "thumbnailUrl": "", "imagekitFileId": ""}

    update_op: dict = {"$set": update_fields}
    if unset_fields:
        update_op["$unset"] = unset_fields

    photos_col.update_one({"id": photo_id}, update_op)
    gallery_items_col.update_one(
        {"id": item_id},
        {"$set": {"updatedAt": datetime.now(timezone.utc).isoformat()}},
    )
    updated_item = gallery_items_col.find_one({"id": item_id})
    return _item_to_out(updated_item, request)


@router.delete("/api/items/{item_id}/images/{photo_id}", response_model=GalleryItemOut)
def delete_item_image(
    item_id: int,
    photo_id: int,
    request: Request,
    _user=Depends(get_current_user),
):
    item = gallery_items_col.find_one({"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")

    photo = photos_col.find_one({"id": photo_id, "itemId": item_id}, {"id": 1, "imagekitFileId": 1})
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found in this gallery item")

    total_images = photos_col.count_documents({"itemId": item_id})
    if total_images <= 1:
        raise HTTPException(
            status_code=400,
            detail="A gallery design must have at least 1 image. Replace the image or delete the entire design.",
        )

    _delete_imagekit_asset(photo)
    photos_col.delete_one({"id": photo_id})

    # Re-index remaining photos and promote new primary if needed
    remaining = list(
        photos_col.find({"itemId": item_id}, {"id": 1}).sort([("sortOrder", 1), ("createdAt", 1), ("id", 1)])
    )
    for idx, p in enumerate(remaining):
        photos_col.update_one({"id": p["id"]}, {"$set": {"sortOrder": idx}})

    updates: dict = {"updatedAt": datetime.now(timezone.utc).isoformat()}
    if item.get("primaryImageId") == photo_id and remaining:
        updates["primaryImageId"] = remaining[0]["id"]

    gallery_items_col.update_one({"id": item_id}, {"$set": updates})
    updated_item = gallery_items_col.find_one({"id": item_id})
    return _item_to_out(updated_item, request)


@router.delete("/api/items/{item_id}", status_code=204)
def delete_gallery_item(item_id: int, _user=Depends(get_current_user)):
    item = gallery_items_col.find_one({"id": item_id})
    if not item:
        raise HTTPException(status_code=404, detail="Gallery item not found")

    for photo in photos_col.find({"itemId": item_id}, {"imagekitFileId": 1}):
        _delete_imagekit_asset(photo)
    photos_col.delete_many({"itemId": item_id})
    gallery_items_col.delete_one({"id": item_id})


@router.post("/api/items/bulk-delete", status_code=200)
def bulk_delete_items(body: BulkDeleteItemsRequest, _user=Depends(get_current_user)):
    if not body.itemIds:
        raise HTTPException(status_code=400, detail="No item IDs provided")

    for photo in photos_col.find({"itemId": {"$in": body.itemIds}}, {"imagekitFileId": 1}):
        _delete_imagekit_asset(photo)
    photos_col.delete_many({"itemId": {"$in": body.itemIds}})
    result = gallery_items_col.delete_many({"id": {"$in": body.itemIds}})
    return {"deleted": result.deleted_count}


# ── Legacy Photo routes (preserved for backward compatibility) ───────
@router.get("/api/albums/{album_id}/photos", response_model=list[PhotoOut])
def list_photos(album_id: int, request: Request):
    docs = list(
        photos_col.find({"albumId": album_id}, {"imageData": 0, "thumbData": 0})
        .sort([("sortOrder", 1), ("createdAt", 1)])
    )
    return [_photo_to_out(d, request) for d in docs]


@router.post("/api/albums/{album_id}/photos", response_model=PhotoOut, status_code=201)
def upload_photo(
    album_id: int,
    request: Request,
    file: UploadFile = File(...),
    _user=Depends(get_current_user),
):
    album = albums_col.find_one({"id": album_id})
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")

    item_id = get_next_id("gallery_items")
    now = datetime.now(timezone.utc).isoformat()
    doc = _store_photo_doc(album_id=album_id, item_id=item_id, sort_order=0, file=file)
    gallery_items_col.insert_one({
        "id": item_id,
        "albumId": album_id,
        "title": None,
        "primaryImageId": doc["id"],
        "createdAt": now,
        "updatedAt": now,
    })
    return _photo_to_out(doc, request)


@router.delete("/api/photos/{photo_id}", status_code=204)
def delete_photo(photo_id: int, _user=Depends(get_current_user)):
    photo = photos_col.find_one({"id": photo_id}, {"imagekitFileId": 1, "itemId": 1})
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    _delete_imagekit_asset(photo)
    photos_col.delete_one({"id": photo_id})

    item_id = photo.get("itemId")
    if item_id is not None:
        remaining = list(photos_col.find({"itemId": item_id}, {"id": 1}).sort([("sortOrder", 1), ("id", 1)]))
        if not remaining:
            gallery_items_col.delete_one({"id": item_id})
        else:
            gallery_items_col.update_one(
                {"id": item_id, "primaryImageId": photo_id},
                {"$set": {"primaryImageId": remaining[0]["id"]}},
            )


@router.post("/api/photos/bulk-delete", status_code=200)
def bulk_delete_photos(body: BulkDeleteRequest, _user=Depends(get_current_user)):
    """Delete multiple photos at once."""
    if not body.photoIds:
        raise HTTPException(status_code=400, detail="No photo IDs provided")
    affected_items: set[int] = set()
    for photo in photos_col.find({"id": {"$in": body.photoIds}}, {"imagekitFileId": 1, "itemId": 1}):
        _delete_imagekit_asset(photo)
        if photo.get("itemId") is not None:
            affected_items.add(photo["itemId"])
    result = photos_col.delete_many({"id": {"$in": body.photoIds}})
    for item_id in affected_items:
        remaining = list(photos_col.find({"itemId": item_id}, {"id": 1}).sort([("sortOrder", 1), ("id", 1)]))
        if not remaining:
            gallery_items_col.delete_one({"id": item_id})
        else:
            gallery_items_col.update_one(
                {"id": item_id, "primaryImageId": {"$in": body.photoIds}},
                {"$set": {"primaryImageId": remaining[0]["id"]}},
            )
    return {"deleted": result.deleted_count}


def migrate_mongodb_photos_to_imagekit() -> MigrationOut:
    """Safely migrate any MongoDB-stored photos to ImageKit without losing data."""
    if IMAGE_STORAGE_PROVIDER != "imagekit" or not IMAGEKIT_PRIVATE_KEY or not IMAGEKIT_URL_ENDPOINT:
        remaining = photos_col.count_documents({"imageUrl": {"$exists": False}, "imageData": {"$exists": True}})
        return MigrationOut(migrated=0, skipped=0, failed=[], remaining=remaining)

    query = {
        "$or": [{"imageUrl": {"$exists": False}}, {"imageUrl": ""}],
        "imageData": {"$exists": True},
    }
    docs = list(photos_col.find(query))
    migrated = 0
    skipped = 0
    failed: list[int] = []

    for doc in docs:
        photo_id = doc["id"]
        try:
            raw = base64.b64decode(doc["imageData"])
            if not raw:
                skipped += 1
                continue
            file_name = doc.get("fileName") or f"photo-{photo_id}.webp"
            image_url, thumb_url, file_id = _upload_to_imagekit(raw, file_name, doc["albumId"])
            photos_col.update_one(
                {"id": photo_id},
                {
                    "$set": {
                        "imageUrl": image_url,
                        "thumbnailUrl": thumb_url,
                        "imagekitFileId": file_id,
                    },
                    "$unset": {"imageData": "", "thumbData": ""},
                },
            )
            migrated += 1
        except Exception as exc:
            print(f"[imagekit] Migration failed for photo {photo_id}: {exc}")
            failed.append(photo_id)

    remaining = photos_col.count_documents(query)
    print(f"[imagekit] Auto-migration complete: migrated={migrated}, skipped={skipped}, failed={len(failed)}, remaining={remaining}")
    return MigrationOut(migrated=migrated, skipped=skipped, failed=failed, remaining=remaining)


@router.post("/api/gallery/migrate-to-imagekit", response_model=MigrationOut)
def trigger_imagekit_migration(_user=Depends(get_current_user)):
    """Manually trigger migration of any remaining MongoDB photos to ImageKit."""
    return migrate_mongodb_photos_to_imagekit()
