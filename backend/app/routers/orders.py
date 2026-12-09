from typing import Literal
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import Order, OrderItem, User, Product
from .auth import limiter
from ..services import razorpay_client
from ..services import email as email_service
from ..brand import BRAND
from ..security import current_user
from ..services.pricing import compute

router = APIRouter(prefix="/api/orders", tags=["orders"])

class Item(BaseModel):
    product_id: int
    quantity: int = Field(ge=1, le=50)

class QuoteIn(BaseModel):
    items: list[Item]
    coupon_code: str | None = None
    pincode: str | None = None

class Address(BaseModel):
    line1: str = Field(min_length=3, max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)
    pincode: str = Field(pattern=r"^\d{6}$")

class OrderIn(BaseModel):
    items: list[Item]
    coupon_code: str | None = None
    address: Address
    phone: str = Field(pattern=r"^\+?\d{10,13}$")
    instructions: str | None = Field(default=None, max_length=500)
    payment_method: Literal["upi", "cod", "whatsapp", "razorpay"]

@router.post("/quote")
def quote(body: QuoteIn, db: Session = Depends(get_db)):
    _, sub, disc, ch, total = compute(db, body.items, body.coupon_code, body.pincode)
    return {"subtotal": float(sub), "discount": float(disc), "delivery_charge": float(ch), "total": float(total)}

@router.post("", status_code=201)
@limiter.limit("20/minute")
def place(request: Request, body: OrderIn, user: User = Depends(current_user), db: Session = Depends(get_db)):
    if body.payment_method == "razorpay" and not razorpay_client.enabled():
        raise HTTPException(400, "Online payment is not available")
    # Lock the product rows first so two simultaneous orders cannot both take the last unit (Postgres).
    db.execute(select(Product).where(Product.id.in_([i.product_id for i in body.items])).with_for_update()).all()
    lines, sub, disc, ch, total = compute(db, body.items, body.coupon_code, body.address.pincode)
    o = Order(user_id=user.id, payment_method=body.payment_method, subtotal=sub, discount=disc,
              delivery_charge=ch, total=total, address_snapshot=body.address.model_dump(),
              phone=body.phone, instructions=body.instructions, coupon_code=body.coupon_code)
    for p, up, qty in lines:
        p.stock -= qty
        p.popularity += qty
        o.items.append(OrderItem(product_id=p.id, name=p.name, unit_price=up, quantity=qty))
    db.add(o); db.commit(); db.refresh(o)
    email_service.send(user.email, f"Your {BRAND['name']} order #{o.id}",
        f"<p>Thank you for your order #{o.id}.</p><p>Total: &#8377;{float(o.total):.2f}<br>Payment method: {o.payment_method.upper()} (status: {o.payment_status})</p><p>We will update you as it progresses.</p>")
    # payment_status stays "pending": nothing here confirms a payment. UPI/COD/WhatsApp are
    # settled manually by admin until a gateway (Razorpay) with server-side verification is added.
    return order_out(o)

def order_out(o: Order):
    return {"id": o.id, "status": o.status, "payment_method": o.payment_method,
            "payment_status": o.payment_status, "subtotal": float(o.subtotal),
            "discount": float(o.discount), "delivery_charge": float(o.delivery_charge),
            "total": float(o.total), "created_at": o.created_at.isoformat() if o.created_at else None,
            "items": [{"name": i.name, "unit_price": float(i.unit_price), "quantity": i.quantity} for i in o.items]}

@router.get("")
def mine(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return [order_out(o) for o in db.scalars(select(Order).where(Order.user_id == user.id).order_by(Order.id.desc()))]

@router.get("/{order_id}")
def one(order_id: int, user: User = Depends(current_user), db: Session = Depends(get_db)):
    o = db.get(Order, order_id)
    if not o or o.user_id != user.id: raise HTTPException(404, "Order not found")
    return order_out(o)
