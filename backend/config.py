"""
Centralized configuration — reads from .env
"""
import os
from dotenv import load_dotenv

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "lm_tailor")

JWT_SECRET = os.getenv("JWT_SECRET", "change-me")
JWT_ALGORITHM = "HS256"
JWT_EXPIRE_HOURS = 24

ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "Lata")
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "Kishan@27")

HOST = os.getenv("HOST", "0.0.0.0")
PORT = int(os.getenv("PORT", "3000"))

# Email notifications. Resend's HTTPS API is recommended on Render Free;
# SMTP is retained for deployments that allow outbound SMTP.
EMAIL_ENABLED = os.getenv("EMAIL_ENABLED", "false").lower() == "true"
RESEND_API_KEY = os.getenv("RESEND_API_KEY", "").strip()
EMAIL_FROM = os.getenv("EMAIL_FROM", "").strip()
SMTP_HOST = os.getenv("SMTP_HOST", "smtp.gmail.com").strip()
SMTP_PORT = int(os.getenv("SMTP_PORT", "587"))
SMTP_USER = os.getenv("SMTP_USER", "").strip()
SMTP_PASSWORD = os.getenv("SMTP_PASSWORD", "").strip()
ADMIN_EMAIL = os.getenv("ADMIN_EMAIL", "").strip()

_raw_email_provider = os.getenv("EMAIL_PROVIDER", "").strip().lower()
if _raw_email_provider:
    EMAIL_PROVIDER = _raw_email_provider
elif RESEND_API_KEY:
    EMAIL_PROVIDER = "resend"
elif SMTP_USER and SMTP_PASSWORD:
    EMAIL_PROVIDER = "smtp"
else:
    EMAIL_PROVIDER = "resend"

# Optional ImageKit media delivery/storage
IMAGE_STORAGE_PROVIDER = os.getenv("IMAGE_STORAGE_PROVIDER", "mongodb").strip().lower()
IMAGEKIT_PRIVATE_KEY = os.getenv("IMAGEKIT_PRIVATE_KEY", "").strip()
IMAGEKIT_URL_ENDPOINT = os.getenv("IMAGEKIT_URL_ENDPOINT", "").strip().rstrip("/")
