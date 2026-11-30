import logging
import smtplib
from email.message import EmailMessage
from app.core.config import get_settings
from app.db import SessionLocal
from app.models import ContactMessage

log = logging.getLogger("portfolio.mail")


def _send(msg: EmailMessage) -> None:
    s = get_settings()
    if s.smtp_port == 465:
        cm = smtplib.SMTP_SSL(s.smtp_host, s.smtp_port, timeout=15)
    else:
        cm = smtplib.SMTP(s.smtp_host, s.smtp_port, timeout=15)
    with cm as smtp:
        if s.smtp_port != 465:
            smtp.starttls()
        if s.smtp_user:
            smtp.login(s.smtp_user, s.smtp_password)
        smtp.send_message(msg)


def deliver_contact(message_id: int) -> None:
    """Background task. The message is already stored, so a mail failure never loses it."""
    s = get_settings()
    with SessionLocal() as db:
        m = db.get(ContactMessage, message_id)
        if not m:
            return
        if not (s.smtp_host and s.notify_email):
            m.email_status = "disabled"; db.commit(); return
        try:
            n = EmailMessage()
            n["Subject"] = f"[Portfolio] {m.subject or 'New message'} — {m.name}"
            n["From"] = s.smtp_from or s.smtp_user; n["To"] = s.notify_email; n["Reply-To"] = m.email
            n.set_content(f"From: {m.name} <{m.email}>\nSubject: {m.subject}\n\n{m.message}")
            _send(n)
            if s.send_acknowledgement:
                a = EmailMessage()
                a["Subject"] = "Thanks for your message"; a["From"] = n["From"]; a["To"] = m.email
                a.set_content(f"Hi {m.name},\n\nThanks for getting in touch. I have received your message and will reply soon.\n")
                _send(a)
            m.email_status = "sent"
        except Exception:  # noqa: BLE001 - never leak SMTP details to clients
            log.exception("contact email delivery failed for message %s", message_id)
            m.email_status = "failed"
        db.commit()
