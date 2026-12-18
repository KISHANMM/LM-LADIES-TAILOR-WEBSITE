"""
Gallery routes (Albums + Photos):
  GET    /api/albums                   — list albums  (public)
  POST   /api/albums                   — create album (admin)
  DELETE /api/albums/{album_id}        — delete album + photos (admin)
  GET    /api/albums/{album_id}/photos — list photos  (public)
  POST   /api/albums/{album_id}/photos — upload photo (admin, multipart)
  DELETE /api/photos/{photo_id}        — delete photo (admin)
  POST   /api/photos/bulk-delete       — bulk delete photos (admin)
  POST   /api/gallery/migrate-to-imagekit — migrate MongoDB photos to ImageKit (admin)
  GET    /api/images/{photo_id}        — serve image from ImageKit or MongoDB (public)
"""
import io
import base64
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request, Query
from fastapi.responses import RedirectResponse, Response
from pydantic import BaseModel
from PIL import Image, ImageOps
try:
    from pillow_heif import register_heif_opener
    register_heif_opener()
except ImportError:
    pass
from database import albums_col, photos_col, get_next_id
from auth_utils import get_current_user
from config import IMAGE_STORAGE_PROVIDER, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT

router = APIRouter(tags=["Gallery"])


# ── Schemas ──────────────────────────────────────────────────────────
class AlbumCreate(BaseModel):
    name: str
    description: str | None = None


class AlbumOut(BaseModel):
    id: int
    name: str
    description: str | None
    photoCount: int
    coverPhoto: str | None
    createdAt: str


class PhotoOut(BaseModel):
    id: int
    albumId: int
    fileName: str
    originalName: str
    url: str
    thumbnailUrl: str
    createdAt: str


class MigrationOut(BaseModel):
    migrated: int
    skipped: int
    failed: list[int]
    remaining: int


# ── Helpers ──────────────────────────────────────────────────────────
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


def _photo_to_out(doc: dict, request: Request) -> PhotoOut:
    image_url = doc.get("imageUrl") or _build_image_url(request, doc["id"])
    return PhotoOut(
        id=doc["id"],
        albumId=doc["albumId"],
        fileName=doc["fileName"],
        originalName=doc["originalName"],
        url=image_url,
        thumbnailUrl=(
            _imagekit_variant(image_url, 900) if doc.get("imageUrl") else _build_thumb_url(request, doc["id"])
        ),
        createdAt=doc["createdAt"],
    )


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


# ── Album routes ─────────────────────────────────────────────────────
@router.get("/api/albums", response_model=list[AlbumOut])
def list_albums(request: Request):
    albums = list(albums_col.find().sort("createdAt", -1))
    result = []
    for a in albums:
        count = photos_col.count_documents({"albumId": a["id"]})
        first = photos_col.find_one(
            {"albumId": a["id"]}, {"id": 1, "imageUrl": 1, "thumbnailUrl": 1}, sort=[("createdAt", 1)]
        )
        cover = (
            _imagekit_variant(first["imageUrl"], 900)
            if first and first.get("imageUrl") else (_build_thumb_url(request, first["id"]) if first else None)
        )
        result.append(AlbumOut(
            id=a["id"],
            name=a["name"],
            description=a.get("description"),
            photoCount=count,
            coverPhoto=cover,
            createdAt=a["createdAt"],
        ))
    return result


@router.post("/api/albums", response_model=AlbumOut, status_code=201)
def create_album(body: AlbumCreate, request: Request, _user=Depends(get_current_user)):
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
        coverPhoto=None,
        createdAt=now,
    )


@router.delete("/api/albums/{album_id}", status_code=204)
def delete_album(album_id: int, _user=Depends(get_current_user)):
    album = albums_col.find_one({"id": album_id})
    if not album:
        raise HTTPException(status_code=404, detail="Album not found")

    for photo in photos_col.find({"albumId": album_id}, {"imagekitFileId": 1}):
        _delete_imagekit_asset(photo)
    photos_col.delete_many({"albumId": album_id})
    albums_col.delete_one({"id": album_id})


# ── Photo routes ─────────────────────────────────────────────────────
@router.get("/api/albums/{album_id}/photos", response_model=list[PhotoOut])
def list_photos(album_id: int, request: Request):
    docs = list(
        photos_col.find({"albumId": album_id}, {"imageData": 0, "thumbData": 0})
        .sort("createdAt", 1)
    )
    return [_photo_to_out(d, request) for d in docs]


MAX_PIXELS = 1920
THUMB_PIXELS = 400
WEBP_QUALITY = 80
THUMB_QUALITY = 70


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

    photo_id = get_next_id("photos")
    now = datetime.now(timezone.utc).isoformat()
    original_name = file.filename or "photo.jpg"
    raw_bytes = file.file.read()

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

    doc = {
        "id": photo_id,
        "albumId": album_id,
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
    return _photo_to_out(doc, request)


@router.delete("/api/photos/{photo_id}", status_code=204)
def delete_photo(photo_id: int, _user=Depends(get_current_user)):
    photo = photos_col.find_one({"id": photo_id}, {"imagekitFileId": 1})
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    _delete_imagekit_asset(photo)
    photos_col.delete_one({"id": photo_id})


class BulkDeleteRequest(BaseModel):
    photoIds: list[int]


@router.post("/api/photos/bulk-delete", status_code=200)
def bulk_delete_photos(body: BulkDeleteRequest, _user=Depends(get_current_user)):
    """Delete multiple photos at once."""
    if not body.photoIds:
        raise HTTPException(status_code=400, detail="No photo IDs provided")
    for photo in photos_col.find({"id": {"$in": body.photoIds}}, {"imagekitFileId": 1}):
        _delete_imagekit_asset(photo)
    result = photos_col.delete_many({"id": {"$in": body.photoIds}})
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
