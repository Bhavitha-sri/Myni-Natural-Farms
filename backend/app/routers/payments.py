import json, logging
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..config import settings
from ..db import get_db
from ..models import Order, Payment, User
from ..security import current_user
from ..services import razorpay_client as rz
from .orders import order_out

router = APIRouter(prefix="/api/payments", tags=["payments"])
log = logging.getLogger("payments")

def paise(o: Order) -> int: return int(round(float(o.total) * 100))

def mark_paid(o: Order, p: Payment, payment_id: str):
    p.status, p.provider_payment_id, o.payment_status = "paid", payment_id, "paid"
    if o.status == "placed": o.status = "confirmed"

@router.get("/config")
def config():
    return {"razorpay_enabled": rz.enabled(), "key_id": settings.razorpay_key_id if rz.enabled() else None}

@router.post("/razorpay/{order_id}/start")
def start(order_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if not rz.enabled(): raise HTTPException(503, "Online payment is not configured")
    o = db.get(Order, order_id)
    if not o or o.user_id != user.id: raise HTTPException(404, "Order not found")
    if o.payment_method != "razorpay" or o.payment_status == "paid": raise HTTPException(400, "Order not payable online")
    try:
        r = rz.create_order(paise(o), str(o.id))
    except Exception:
        log.exception("Razorpay order creation failed"); raise HTTPException(502, "Payment provider error")
    db.add(Payment(order_id=o.id, provider="razorpay", provider_order_id=r["id"])); db.commit()
    return {"key_id": settings.razorpay_key_id, "razorpay_order_id": r["id"], "amount": paise(o), "currency": "INR"}

class VerifyIn(BaseModel):
    order_id: int
    razorpay_order_id: str
    razorpay_payment_id: str
    razorpay_signature: str

@router.post("/razorpay/verify")
def verify(body: VerifyIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    o = db.get(Order, body.order_id)
    if not o or o.user_id != user.id: raise HTTPException(404, "Order not found")
    p = db.scalar(select(Payment).where(Payment.provider_order_id == body.razorpay_order_id, Payment.order_id == o.id))
    if not p: raise HTTPException(400, "Unknown payment")
    if not rz.verify_payment_signature(body.razorpay_order_id, body.razorpay_payment_id, body.razorpay_signature):
        raise HTTPException(400, "Payment signature invalid")
    if o.payment_status != "paid": mark_paid(o, p, body.razorpay_payment_id)
    db.commit(); return order_out(o)

@router.post("/razorpay/webhook")
async def webhook(request: Request, db: Session = Depends(get_db)):
    raw = await request.body()
    if not rz.verify_webhook(raw, request.headers.get("X-Razorpay-Signature", "")):
        raise HTTPException(400, "Bad signature")
    ev = json.loads(raw)
    if ev.get("event") in ("payment.captured", "order.paid"):
        ent = ev.get("payload", {}).get("payment", {}).get("entity", {})
        p = db.scalar(select(Payment).where(Payment.provider_order_id == ent.get("order_id")))
        o = db.get(Order, p.order_id) if p else None
        if o and o.payment_status != "paid" and ent.get("amount") == paise(o):
            mark_paid(o, p, ent.get("id", "")); db.commit()
    return {"ok": True}
