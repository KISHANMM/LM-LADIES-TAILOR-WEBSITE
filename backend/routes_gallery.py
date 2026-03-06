"""
Gallery routes (Albums + Photos):
  GET    /api/albums                   — list albums  (public)
  POST   /api/albums                   — create album (admin)
  DELETE /api/albums/{album_id}        — delete album + photos (admin)
  GET    /api/albums/{album_id}/photos — list photos  (public)
  POST   /api/albums/{album_id}/photos — upload photo (admin, multipart)
  DELETE /api/photos/{photo_id}        — delete photo (admin)
  GET    /api/images/{photo_id}        — serve image from MongoDB (public)
"""
import io
import base64
import uuid
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Request
from fastapi.responses import Response
from pydantic import BaseModel
from PIL import Image
from database import albums_col, photos_col, get_next_id
from auth_utils import get_current_user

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
    createdAt: str


# ── Helpers ──────────────────────────────────────────────────────────
def _build_image_url(request: Request, photo_id: int) -> str:
    """Build the full URL for serving an image from MongoDB."""
    return str(request.url_for("serve_image", photo_id=photo_id))


def _photo_to_out(doc: dict, request: Request) -> PhotoOut:
    return PhotoOut(
        id=doc["id"],
        albumId=doc["albumId"],
        fileName=doc["fileName"],
        originalName=doc["originalName"],
        url=_build_image_url(request, doc["id"]),
        createdAt=doc["createdAt"],
    )


# ── Serve image from MongoDB ────────────────────────────────────────
@router.get("/api/images/{photo_id}", name="serve_image")
def serve_image(photo_id: int):
    """Reads binary image data from MongoDB and returns it as an image response."""
    photo = photos_col.find_one({"id": photo_id})
    if not photo or "imageData" not in photo:
        raise HTTPException(status_code=404, detail="Image not found")

    image_bytes = base64.b64decode(photo["imageData"])
    content_type = photo.get("contentType", "image/webp")

    return Response(
        content=image_bytes,
        media_type=content_type,
        headers={
            "Cache-Control": "public, max-age=31536000",  # cache for 1 year
        },
    )


# ── Album routes ─────────────────────────────────────────────────────
@router.get("/api/albums", response_model=list[AlbumOut])
def list_albums(request: Request):
    albums = list(albums_col.find().sort("createdAt", -1))
    result = []
    for a in albums:
        count = photos_col.count_documents({"albumId": a["id"]})
        first = photos_col.find_one({"albumId": a["id"]}, sort=[("createdAt", 1)])
        cover = _build_image_url(request, first["id"]) if first else None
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

    # Remove all photos (including their binary data) from MongoDB
    photos_col.delete_many({"albumId": album_id})
    albums_col.delete_one({"id": album_id})


# ── Photo routes ─────────────────────────────────────────────────────
@router.get("/api/albums/{album_id}/photos", response_model=list[PhotoOut])
def list_photos(album_id: int, request: Request):
    # Exclude imageData from the listing query for performance
    docs = list(
        photos_col.find({"albumId": album_id}, {"imageData": 0})
        .sort("createdAt", 1)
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

    photo_id = get_next_id("photos")
    now = datetime.now(timezone.utc).isoformat()
    original_name = file.filename or "photo.jpg"

    # Convert to WebP and store as base64 in MongoDB
    try:
        img = Image.open(file.file)
        img = img.convert("RGB")
        buffer = io.BytesIO()
        img.save(buffer, "WEBP", quality=85)
        image_bytes = buffer.getvalue()
        content_type = "image/webp"
    except Exception:
        # Fallback: store the raw uploaded bytes
        file.file.seek(0)
        image_bytes = file.file.read()
        content_type = file.content_type or "image/jpeg"

    image_b64 = base64.b64encode(image_bytes).decode("utf-8")
    file_name = f"{uuid.uuid4().hex}.webp"

    doc = {
        "id": photo_id,
        "albumId": album_id,
        "fileName": file_name,
        "originalName": original_name,
        "url": "",  # will be built dynamically
        "imageData": image_b64,
        "contentType": content_type,
        "createdAt": now,
    }
    photos_col.insert_one(doc)
    return _photo_to_out(doc, request)


@router.delete("/api/photos/{photo_id}", status_code=204)
def delete_photo(photo_id: int, _user=Depends(get_current_user)):
    photo = photos_col.find_one({"id": photo_id})
    if not photo:
        raise HTTPException(status_code=404, detail="Photo not found")

    photos_col.delete_one({"id": photo_id})


class BulkDeleteRequest(BaseModel):
    photoIds: list[int]


@router.post("/api/photos/bulk-delete", status_code=200)
def bulk_delete_photos(body: BulkDeleteRequest, _user=Depends(get_current_user)):
    """Delete multiple photos at once."""
    if not body.photoIds:
        raise HTTPException(status_code=400, detail="No photo IDs provided")
    result = photos_col.delete_many({"id": {"$in": body.photoIds}})
    return {"deleted": result.deleted_count}

