"""
Email notification helper.
Uses Python's built-in smtplib — no extra pip packages required.
Sends in a background thread so the API response is never delayed.
"""
import smtplib
import threading
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import (
    EMAIL_ENABLED, SMTP_HOST, SMTP_PORT,
    SMTP_USER, SMTP_PASSWORD, ADMIN_EMAIL,
)


def send_email_notification(subject: str, body_html: str) -> None:
    """Fire-and-forget email to the admin. Runs in a daemon thread."""
    if not EMAIL_ENABLED or not SMTP_USER or not ADMIN_EMAIL:
        return

    def _send():
        try:
            msg = MIMEMultipart("alternative")
            msg["Subject"] = subject
            msg["From"] = SMTP_USER
            msg["To"] = ADMIN_EMAIL
            msg.attach(MIMEText(body_html, "html"))

            with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
                server.starttls()
                server.login(SMTP_USER, SMTP_PASSWORD)
                server.sendmail(SMTP_USER, ADMIN_EMAIL, msg.as_string())
            print(f"[email] Sent: {subject}")
        except Exception as exc:
            print(f"[email] Failed to send '{subject}': {exc}")

    thread = threading.Thread(target=_send, daemon=True)
    thread.start()


# ── Email body builders ──────────────────────────────────────────────

def notify_new_booking(doc: dict) -> None:
    """Send admin an email when a new appointment is created."""
    subject = f"🗓️ New Booking: {doc['bookingReference']} — {doc['serviceType']}"
    body = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#6b1d2a;">New Appointment Booking</h2>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px;font-weight:bold;">Reference</td><td style="padding:8px;">{doc['bookingReference']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Name</td><td style="padding:8px;">{doc['fullName']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Phone</td><td style="padding:8px;">{doc['phoneNumber']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Email</td><td style="padding:8px;">{doc.get('email', '—')}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Service</td><td style="padding:8px;">{doc['serviceType']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Occasion</td><td style="padding:8px;">{doc.get('occasion', 'Regular')}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Date</td><td style="padding:8px;">{doc['appointmentDate']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Time</td><td style="padding:8px;">{doc['appointmentTime']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Requirements</td><td style="padding:8px;">{doc.get('specificRequirements', '—')}</td></tr>
      </table>
      <p style="color:#888;font-size:12px;margin-top:20px;">— L.M. Ladies Tailor System</p>
    </div>
    """
    send_email_notification(subject, body)


def notify_new_contact(doc: dict) -> None:
    """Send admin an email when a new contact inquiry is submitted."""
    subject = f"📩 New Inquiry: {doc['referenceId']} — {doc['serviceType']}"
    body = f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;">
      <h2 style="color:#6b1d2a;">New Contact Inquiry</h2>
      <table style="width:100%;border-collapse:collapse;">
        <tr><td style="padding:8px;font-weight:bold;">Reference</td><td style="padding:8px;">{doc['referenceId']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Name</td><td style="padding:8px;">{doc['fullName']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Phone</td><td style="padding:8px;">{doc['phoneNumber']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Service</td><td style="padding:8px;">{doc['serviceType']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Service Required</td><td style="padding:8px;">{doc['serviceRequired']}</td></tr>
        <tr><td style="padding:8px;font-weight:bold;">Message</td><td style="padding:8px;">{doc['message']}</td></tr>
      </table>
      <p style="color:#888;font-size:12px;margin-top:20px;">— L.M. Ladies Tailor System</p>
    </div>
    """
    send_email_notification(subject, body)
