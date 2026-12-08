from datetime import datetime
from decimal import Decimal
from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..models import Product, Coupon, DeliveryArea

DEFAULT_DELIVERY = Decimal("40")
DEFAULT_FREE_ABOVE = Decimal("500")

def unit_price(p: Product) -> Decimal:
    return Decimal(str(p.discount_price if p.discount_price is not None else p.price))

def compute(db: Session, items: list, coupon_code: str | None, pincode: str | None):
    """All money is computed here from DB prices; client-sent prices are never trusted."""
    if not items:
        raise HTTPException(400, "Cart is empty")
    lines, subtotal = [], Decimal("0")
    for it in items:
        p = db.get(Product, it.product_id)
        if not p or not p.is_active:
            raise HTTPException(400, f"Product {it.product_id} unavailable")
        if p.stock < it.quantity:
            raise HTTPException(400, f"Only {p.stock} of '{p.name}' in stock")
        up = unit_price(p)
        subtotal += up * it.quantity
        lines.append((p, up, it.quantity))
    discount = Decimal("0")
    if coupon_code:
        c = db.scalar(select(Coupon).where(Coupon.code == coupon_code.upper()))
        if (not c or not c.is_active or (c.expires_at and c.expires_at < datetime.utcnow())
                or subtotal < Decimal(str(c.min_order))):
            raise HTTPException(400, "Invalid or inapplicable coupon")
        discount = (subtotal * c.percent_off / 100) if c.percent_off else Decimal(str(c.flat_off or 0))
        discount = min(discount.quantize(Decimal("0.01")), subtotal)
    charge, free_above = DEFAULT_DELIVERY, DEFAULT_FREE_ABOVE
    if db.scalar(select(DeliveryArea.id).limit(1)) is not None:
        area = db.scalar(select(DeliveryArea).where(DeliveryArea.pincode == (pincode or "")))
        if not area:
            raise HTTPException(400, "We do not deliver to this pincode yet")
        charge = Decimal(str(area.charge))
        free_above = Decimal(str(area.free_above)) if area.free_above is not None else None
    if free_above is not None and subtotal - discount >= free_above:
        charge = Decimal("0")
    return lines, subtotal, discount, charge, subtotal - discount + charge
