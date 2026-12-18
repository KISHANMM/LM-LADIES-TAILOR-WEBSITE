"""Email notifications for bookings and contact inquiries."""
from datetime import datetime, timezone, timedelta
import html
import json
import smtplib
import urllib.error
import urllib.request
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from config import (
    EMAIL_ENABLED, EMAIL_PROVIDER, EMAIL_FROM, RESEND_API_KEY,
    SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD, ADMIN_EMAIL,
)


def _configuration_error() -> str | None:
    if not EMAIL_ENABLED:
        return "Email notifications are disabled (EMAIL_ENABLED is not true)."
    if not ADMIN_EMAIL:
        return "ADMIN_EMAIL is not configured."
    if EMAIL_PROVIDER == "resend":
        if not RESEND_API_KEY or not EMAIL_FROM:
            return "Resend requires RESEND_API_KEY and EMAIL_FROM."
    elif EMAIL_PROVIDER == "smtp":
        if not SMTP_USER or not SMTP_PASSWORD:
            return "SMTP_USER and SMTP_PASSWORD must be configured."
    else:
        return f"Unsupported EMAIL_PROVIDER: {EMAIL_PROVIDER}. Use resend or smtp."
    return None


def email_status() -> dict:
    """Safe configuration status for the health endpoint (never expose secrets)."""
    error = _configuration_error()
    return {"enabled": error is None, "provider": EMAIL_PROVIDER, "issue": error}


def send_email_notification(subject: str, body_html: str) -> None:
    """Send synchronously so transport failures are visible to the submitting request."""
    config_error = _configuration_error()
    if config_error:
        print(f"[email] Not sent: {config_error}")
        raise RuntimeError(config_error)

    if EMAIL_PROVIDER == "resend":
        payload = json.dumps({
            "from": EMAIL_FROM,
            "to": [ADMIN_EMAIL],
            "subject": subject,
            "html": body_html,
        }).encode("utf-8")
        request = urllib.request.Request(
            "https://api.resend.com/emails",
            data=payload,
            headers={
                "Authorization": f"Bearer {RESEND_API_KEY}",
                "Content-Type": "application/json",
                "User-Agent": "LMLadiesTailor/1.0",
            },
            method="POST",
        )
        try:
            with urllib.request.urlopen(request, timeout=12) as response:
                if response.status not in (200, 201, 202):
                    raise RuntimeError(f"Resend returned HTTP {response.status}.")
        except urllib.error.HTTPError as exc:
            detail = exc.read().decode("utf-8", errors="replace")[:500]
            raise RuntimeError(f"Resend returned HTTP {exc.code}: {detail}") from exc
        except (urllib.error.URLError, TimeoutError) as exc:
            raise RuntimeError(f"Could not reach Resend: {exc}") from exc
    else:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = SMTP_USER
        msg["To"] = ADMIN_EMAIL
        msg.attach(MIMEText(body_html, "html"))
        if SMTP_PORT == 465:
            with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=12) as server:
                server.login(SMTP_USER, SMTP_PASSWORD)
                server.sendmail(SMTP_USER, [ADMIN_EMAIL], msg.as_string())
        else:
            with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=12) as server:
                server.starttls()
                server.login(SMTP_USER, SMTP_PASSWORD)
                server.sendmail(SMTP_USER, [ADMIN_EMAIL], msg.as_string())

    print(f"[email] Sent: {subject}")


# ── Email body builders ──────────────────────────────────────────────

_IST = timezone(timedelta(hours=5, minutes=30))


def _format_timestamp(iso_str: str | None) -> str:
    if not iso_str:
        return "—"
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return dt.astimezone(_IST).strftime("%d %b %Y, %I:%M %p IST")
    except ValueError:
        return html.escape(iso_str)


def _tel_href(phone: str) -> str:
    cleaned = "".join(ch for ch in phone if ch.isdigit() or ch == "+")
    return f"tel:{cleaned}" if cleaned else "#"


def _build_email_html(
    heading: str,
    badge: str,
    reference: str,
    rows: list[tuple[str, str]],
    note_label: str | None = None,
    note_text: str | None = None,
    phone_number: str | None = None,
) -> str:
    """Build a styled HTML email for inquiries and bookings."""
    table_rows = []
    for idx, (label, value_html) in enumerate(rows):
        bg = "#fdfbf9" if idx % 2 == 0 else "#ffffff"
        table_rows.append(
            f'<tr style="background:{bg};">'
            f'<td style="padding:11px 14px;font-weight:600;color:#4a3538;width:36%;border-bottom:1px solid #f0e6e8;vertical-align:top;">{html.escape(label)}</td>'
            f'<td style="padding:11px 14px;color:#22181a;border-bottom:1px solid #f0e6e8;vertical-align:top;">{value_html}</td>'
            f"</tr>"
        )

    note_block = ""
    if note_label and note_text:
        escaped_note = html.escape(note_text).replace("\n", "<br>")
        note_block = f"""
        <div style="margin-top:20px;padding:14px 16px;background:#faf5f6;border-left:4px solid #6b1d2a;border-radius:4px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.6px;color:#6b1d2a;margin-bottom:6px;">
            {html.escape(note_label)}
          </div>
          <div style="font-size:14px;line-height:1.55;color:#2c1d20;">
            {escaped_note}
          </div>
        </div>
        """

    action_block = ""
    if phone_number:
        action_block = f"""
        <div style="margin-top:22px;text-align:center;">
          <a href="{html.escape(_tel_href(phone_number))}"
             style="display:inline-block;padding:11px 22px;background:#6b1d2a;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;border-radius:6px;">
            Call {html.escape(phone_number)}
          </a>
        </div>
        """

    return f"""
    <div style="margin:0;padding:24px 12px;background:#f5f0f1;font-family:Arial,Helvetica,sans-serif;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:10px;overflow:hidden;border:1px solid #e8dce0;box-shadow:0 2px 8px rgba(0,0,0,0.04);">
        <div style="background:#6b1d2a;padding:20px 24px;color:#ffffff;">
          <div style="font-size:11px;text-transform:uppercase;letter-spacing:1.2px;color:#f3d9b1;font-weight:700;">
            L.M. Ladies Tailor &bull; {html.escape(badge)}
          </div>
          <h2 style="margin:6px 0 4px;font-size:20px;line-height:1.3;color:#ffffff;">
            {html.escape(heading)}
          </h2>
          <div style="font-size:13px;color:#f5e6e8;">
            Reference: <strong style="color:#ffffff;">{html.escape(reference)}</strong>
          </div>
        </div>

        <div style="padding:22px 24px;">
          <table style="width:100%;border-collapse:collapse;font-size:14px;border:1px solid #f0e6e8;border-radius:6px;overflow:hidden;">
            {''.join(table_rows)}
          </table>
          {note_block}
          {action_block}
        </div>

        <div style="padding:14px 24px;background:#faf7f8;border-top:1px solid #f0e6e8;font-size:12px;color:#7a666a;text-align:center;">
          Sent automatically by L.M. Ladies Tailor Website
        </div>
      </div>
    </div>
    """


def notify_new_booking(doc: dict) -> None:
    subject = f"New Booking: {doc['bookingReference']} — {doc['serviceType']}"
    phone = doc["phoneNumber"]
    customer_email = doc.get("email")
    email_html = (
        f'<a href="mailto:{html.escape(customer_email)}" style="color:#6b1d2a;text-decoration:none;">{html.escape(customer_email)}</a>'
        if customer_email
        else "—"
    )
    rows = [
        ("Booking Reference", f"<strong>{html.escape(doc['bookingReference'])}</strong>"),
        ("Customer Name", html.escape(doc["fullName"])),
        ("Phone Number", f'<a href="{html.escape(_tel_href(phone))}" style="color:#6b1d2a;text-decoration:none;font-weight:600;">{html.escape(phone)}</a>'),
        ("Customer Email", email_html),
        ("Service Type", html.escape(doc["serviceType"])),
        ("Occasion", html.escape(doc.get("occasion") or "Regular")),
        ("Appointment Date", html.escape(doc["appointmentDate"])),
        ("Appointment Time", html.escape(doc["appointmentTime"])),
        ("Status", html.escape(doc.get("status", "Pending"))),
        ("Submitted At", _format_timestamp(doc.get("createdAt"))),
    ]
    body = _build_email_html(
        heading="New Appointment Booking",
        badge="Appointment",
        reference=doc["bookingReference"],
        rows=rows,
        note_label="Specific Requirements",
        note_text=doc.get("specificRequirements"),
        phone_number=phone,
    )
    send_email_notification(subject, body)


def notify_new_contact(doc: dict) -> None:
    subject = f"New Inquiry: {doc['referenceId']} — {doc.get('serviceRequired') or doc.get('serviceType', 'General Inquiry')}"
    phone = doc["phoneNumber"]
    rows = [
        ("Reference ID", f"<strong>{html.escape(doc['referenceId'])}</strong>"),
        ("Customer Name", html.escape(doc["fullName"])),
        ("Phone Number", f'<a href="{html.escape(_tel_href(phone))}" style="color:#6b1d2a;text-decoration:none;font-weight:600;">{html.escape(phone)}</a>'),
        ("Inquiry Type", html.escape(doc.get("serviceType") or "General Inquiry")),
        ("Service Required", html.escape(doc.get("serviceRequired") or "Not specified")),
        ("Status", html.escape(doc.get("status", "Pending"))),
        ("Submitted At", _format_timestamp(doc.get("createdAt"))),
    ]
    body = _build_email_html(
        heading="New Customer Inquiry",
        badge="Contact Inquiry",
        reference=doc["referenceId"],
        rows=rows,
        note_label="Customer Message",
        note_text=doc.get("message") or "—",
        phone_number=phone,
    )
    send_email_notification(subject, body)
