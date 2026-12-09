"""Sends email through Resend (https://resend.com). Does nothing until RESEND_API_KEY and EMAIL_FROM are set."""
import json, logging, urllib.request
from ..config import settings
log = logging.getLogger("email")

def enabled() -> bool:
    return bool(settings.resend_api_key and settings.email_from)

def send(to: str, subject: str, html: str) -> bool:
    if not enabled(): return False
    try:
        req = urllib.request.Request("https://api.resend.com/emails", method="POST",
            data=json.dumps({"from": settings.email_from, "to": [to], "subject": subject, "html": html}).encode(),
            headers={"Authorization": f"Bearer {settings.resend_api_key}", "Content-Type": "application/json", "User-Agent": "myni-api/1.0"})
        urllib.request.urlopen(req, timeout=10).read()
        return True
    except Exception:
        log.exception("Email send failed"); return False
