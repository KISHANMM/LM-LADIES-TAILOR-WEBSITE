"""
Appointment / Booking routes:
  POST  /api/appointments              — create booking (public)
  GET   /api/appointments              — list bookings  (admin)
  PATCH /api/appointments/{id}/status  — update status  (admin)
"""
import random
import string
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from database import appointments_col, get_next_id
from auth_utils import get_current_user

router = APIRouter(tags=["Appointments"])


# ── Schemas ──────────────────────────────────────────────────────────
class AppointmentCreate(BaseModel):
    fullName: str
    phoneNumber: str
    email: str | None = None
    serviceType: str
    specificRequirements: str | None = None
    occasion: str = "Regular"
    appointmentDate: str
    appointmentTime: str


class AppointmentOut(BaseModel):
    id: int
    bookingReference: str
    fullName: str
    phoneNumber: str
    email: str | None
    serviceType: str
    specificRequirements: str | None
    occasion: str
    appointmentDate: str
    appointmentTime: str
    status: str
    createdAt: str


class BookingCreatedResponse(BaseModel):
    bookingReference: str


class StatusUpdate(BaseModel):
    status: str


# ── Helpers ──────────────────────────────────────────────────────────
def _generate_ref() -> str:
    return "LM-" + "".join(random.choices(string.ascii_uppercase + string.digits, k=6))


def _doc_to_out(doc: dict) -> AppointmentOut:
    return AppointmentOut(
        id=doc["id"],
        bookingReference=doc["bookingReference"],
        fullName=doc["fullName"],
        phoneNumber=doc["phoneNumber"],
        email=doc.get("email"),
        serviceType=doc["serviceType"],
        specificRequirements=doc.get("specificRequirements"),
        occasion=doc.get("occasion", "Regular"),
        appointmentDate=doc["appointmentDate"],
        appointmentTime=doc["appointmentTime"],
        status=doc["status"],
        createdAt=doc["createdAt"],
    )


# ── Routes ───────────────────────────────────────────────────────────
@router.post("/api/appointments", response_model=BookingCreatedResponse, status_code=201)
def create_appointment(body: AppointmentCreate):
    appt_id = get_next_id("appointments")
    ref = _generate_ref()
    now = datetime.now(timezone.utc).isoformat()

    doc = {
        "id": appt_id,
        "bookingReference": ref,
        "fullName": body.fullName,
        "phoneNumber": body.phoneNumber,
        "email": body.email,
        "serviceType": body.serviceType,
        "specificRequirements": body.specificRequirements,
        "occasion": body.occasion,
        "appointmentDate": body.appointmentDate,
        "appointmentTime": body.appointmentTime,
        "status": "Pending",
        "createdAt": now,
    }
    appointments_col.insert_one(doc)
    return BookingCreatedResponse(bookingReference=ref)


@router.get("/api/appointments", response_model=list[AppointmentOut])
def list_appointments(status: str | None = Query(None), _user=Depends(get_current_user)):
    query = {}
    if status:
        query["status"] = status
    docs = list(appointments_col.find(query).sort("createdAt", -1))
    return [_doc_to_out(d) for d in docs]


@router.patch("/api/appointments/{appt_id}/status", status_code=200)
def update_appointment_status(appt_id: int, body: StatusUpdate, _user=Depends(get_current_user)):
    result = appointments_col.update_one(
        {"id": appt_id},
        {"$set": {"status": body.status}},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Appointment not found")
    return {"message": f"Status updated to {body.status}"}
