from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, EmailStr
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import NewsletterSubscriber, Review, User, Product, DeliveryArea
from .auth import limiter

router = APIRouter(prefix="/api", tags=["extras"])

class SubIn(BaseModel):
    email: EmailStr

@router.post("/newsletter", status_code=201)
@limiter.limit("5/minute")
def subscribe(request: Request, body: SubIn, db: Session = Depends(get_db)):
    email = body.email.lower()
    if not db.scalar(select(NewsletterSubscriber).where(NewsletterSubscriber.email == email)):
        db.add(NewsletterSubscriber(email=email)); db.commit()
    return {"message": "Subscribed"}  # same reply whether new or existing (no email enumeration)

@router.get("/testimonials")
def testimonials(db: Session = Depends(get_db)):
    """Only real customer reviews (4-5 stars with a comment). Nothing is invented."""
    rows = db.execute(select(Review, User.name, Product.name)
                      .join(User, User.id == Review.user_id).join(Product, Product.id == Review.product_id)
                      .where(Review.rating >= 4, Review.comment != "").order_by(Review.id.desc()).limit(3))
    return [{"rating": r.rating, "comment": r.comment, "author": u.split(" ")[0], "product": p} for r, u, p in rows]

@router.get("/delivery/check")
def delivery_check(pincode: str, db: Session = Depends(get_db)):
    if db.scalar(select(DeliveryArea.id).limit(1)) is None:
        return {"deliverable": True, "configured": False}
    a = db.scalar(select(DeliveryArea).where(DeliveryArea.pincode == pincode))
    return {"deliverable": bool(a), "configured": True,
            "charge": float(a.charge) if a else None,
            "free_above": float(a.free_above) if a and a.free_above is not None else None}
