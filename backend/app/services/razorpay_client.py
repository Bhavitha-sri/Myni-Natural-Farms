"""Razorpay integration kept in one module so the gateway can be swapped or changed easily.
Amounts are always computed on the server from the stored order, never taken from the browser."""
import base64, hashlib, hmac, json, urllib.request
from ..config import settings

def enabled() -> bool:
    return bool(settings.razorpay_key_id and settings.razorpay_key_secret)

def create_order(amount_paise: int, receipt: str) -> dict:
    auth = base64.b64encode(f"{settings.razorpay_key_id}:{settings.razorpay_key_secret}".encode()).decode()
    req = urllib.request.Request("https://api.razorpay.com/v1/orders", method="POST",
        data=json.dumps({"amount": amount_paise, "currency": "INR", "receipt": receipt}).encode(),
        headers={"Content-Type": "application/json", "Authorization": "Basic " + auth})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.loads(r.read())

def verify_payment_signature(order_id: str, payment_id: str, signature: str) -> bool:
    expected = hmac.new(settings.razorpay_key_secret.encode(), f"{order_id}|{payment_id}".encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature or "")

def verify_webhook(body: bytes, signature: str) -> bool:
    if not settings.razorpay_webhook_secret: return False
    expected = hmac.new(settings.razorpay_webhook_secret.encode(), body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature or "")
