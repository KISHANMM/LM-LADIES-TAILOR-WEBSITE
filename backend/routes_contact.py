"""
Contact inquiry routes:
  POST  /api/contact              — submit inquiry (public)
  GET   /api/contact              — list inquiries (admin)
  PATCH /api/contact/{id}/status  — update status  (admin)
"""
import random
import string
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from database import contacts_col, get_next_id
from auth_utils import get_current_user
from email_utils import notify_new_contact

router = APIRouter(tags=["Contact"])


# ── Schemas ──────────────────────────────────────────────────────────
class ContactCreate(BaseModel):
    fullName: str
    phoneNumber: str
    serviceType: str = "General Inquiry"
    serviceRequired: str = "Not specified"
    message: str


class ContactOut(BaseModel):
    id: int
    referenceId: str
    fullName: str
    phoneNumber: str
    serviceType: str
    serviceRequired: str
    message: str
    status: str
    createdAt: str


class ContactCreatedResponse(BaseModel):
    referenceId: str
    message: str
    notificationSent: bool = True


class StatusUpdate(BaseModel):
    status: str


# ── Helpers ──────────────────────────────────────────────────────────
def _generate_ref() -> str:
    return "INQ-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=6))


def _doc_to_out(doc: dict) -> ContactOut:
    return ContactOut(
        id=doc["id"],
        referenceId=doc["referenceId"],
        fullName=doc["fullName"],
        phoneNumber=doc["phoneNumber"],
        serviceType=doc["serviceType"],
        serviceRequired=doc["serviceRequired"],
        message=doc["message"],
        status=doc["status"],
        createdAt=doc["createdAt"],
    )


# ── Routes ───────────────────────────────────────────────────────────
@router.post("/api/contact", response_model=ContactCreatedResponse, status_code=201)
def create_contact(body: ContactCreate):
    contact_id = get_next_id("contacts")
    ref = _generate_ref()
    now = datetime.now(timezone.utc).isoformat()

    doc = {
        "id": contact_id,
        "referenceId": ref,
        "fullName": body.fullName,
        "phoneNumber": body.phoneNumber,
        "serviceType": body.serviceType,
        "serviceRequired": body.serviceRequired,
        "message": body.message,
        "status": "Pending",
        "createdAt": now,
    }
    contacts_col.insert_one(doc)
    notification_sent = True
    try:
        notify_new_contact(doc)
    except Exception as exc:
        print(f"[email] Inquiry {ref} saved but notification failed: {exc}")
        notification_sent = False
    return ContactCreatedResponse(
        referenceId=ref,
        message="Inquiry submitted successfully!",
        notificationSent=notification_sent,
    )


@router.get("/api/contact", response_model=list[ContactOut])
def list_contacts(status: str | None = Query(None), _user=Depends(get_current_user)):
    query = {}
    if status:
        query["status"] = status
    docs = list(contacts_col.find(query).sort("createdAt", -1))
    return [_doc_to_out(d) for d in docs]


@router.patch("/api/contact/{contact_id}/status", status_code=200)
def update_contact_status(contact_id: int, body: StatusUpdate, _user=Depends(get_current_user)):
    result = contacts_col.update_one(
        {"id": contact_id},
        {"$set": {"status": body.status}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Contact inquiry not found")
    return {"message": f"Status updated to {body.status}"}
