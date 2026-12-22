"""
LM Ladies Tailor — FastAPI Backend
===================================
Entry point. Run with:
    python server.py
or:
    uvicorn server:app --reload --port 3000
"""
import os
import threading
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from config import HOST, PORT, IMAGE_STORAGE_PROVIDER, IMAGEKIT_PRIVATE_KEY, IMAGEKIT_URL_ENDPOINT
from database import seed_admin
from routes_auth import router as auth_router
from routes_gallery import (
    router as gallery_router,
    migrate_mongodb_photos_to_imagekit,
    migrate_legacy_photos_to_items,
)
from routes_appointments import router as appointments_router
from routes_contact import router as contact_router
from email_utils import email_status

# ── Create app ───────────────────────────────────────────────────────
app = FastAPI(
    title="LM Ladies Tailor API",
    version="1.0.0",
    description="Backend API for the Exquisite Tailoring Co. admin panel",
)

# ── CORS — allow the Vite frontend ──────────────────────────────────
origins = [
    "http://localhost:5173",   # Vite default dev
    "http://localhost:8080",
    "http://localhost:3000",
    "http://127.0.0.1:5173",
    "http://127.0.0.1:8080",
    "http://127.0.0.1:3000",
]

# Add production frontend URL from environment
frontend_url = os.getenv("FRONTEND_URL")
if frontend_url:
    origins.append(frontend_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Register routes ─────────────────────────────────────────────────
app.include_router(auth_router)
app.include_router(gallery_router)
app.include_router(appointments_router)
app.include_router(contact_router)


# ── Health check ────────────────────────────────────────────────────
@app.get("/", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "service": "LM Ladies Tailor API",
        "email": email_status(),
        "imageStorage": {
            "provider": IMAGE_STORAGE_PROVIDER,
            "configured": IMAGE_STORAGE_PROVIDER != "imagekit" or bool(IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT),
        },
    }


# ── Seed admin & run ────────────────────────────────────────────────
@app.on_event("startup")
def on_startup():
    seed_admin()
    migrate_legacy_photos_to_items()
    print(f"✅ Server running at http://{HOST}:{PORT}")
    provider = "ImageKit" if IMAGE_STORAGE_PROVIDER == "imagekit" else "MongoDB"
    print(f"📦 Images stored in {provider}")
    if IMAGE_STORAGE_PROVIDER == "imagekit" and IMAGEKIT_PRIVATE_KEY and IMAGEKIT_URL_ENDPOINT:
        threading.Thread(
            target=migrate_mongodb_photos_to_imagekit,
            daemon=True,
        ).start()


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("server:app", host=HOST, port=PORT, reload=True)
