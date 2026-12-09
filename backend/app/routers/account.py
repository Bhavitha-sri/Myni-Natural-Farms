import hashlib, logging, secrets
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import select
from sqlalchemy.orm import Session
from ..db import get_db
from ..config import settings
from ..brand import BRAND
from ..services import email as email_service
from ..models import Address, Wishlist, Review, Product, User, Order, OrderItem
from ..security import current_user, hash_password
from .auth import limiter
from .catalog import product_out

router = APIRouter(prefix="/api", tags=["account"])
log = logging.getLogger("account")

class AddrIn(BaseModel):
    label: str = Field(default="Home", max_length=50)
    line1: str = Field(min_length=3, max_length=255)
    city: str = Field(max_length=100)
    state: str = Field(max_length=100)
    pincode: str = Field(pattern=r"^\d{6}$")

@router.get("/me/addresses")
def addresses(u: User = Depends(current_user)):
    return [{"id": a.id, "label": a.label, "line1": a.line1, "city": a.city, "state": a.state,
             "pincode": a.pincode} for a in u.addresses]

@router.post("/me/addresses", status_code=201)
def add_address(body: AddrIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    a = Address(user_id=u.id, **body.model_dump()); db.add(a); db.commit(); return {"id": a.id}

@router.delete("/me/addresses/{aid}", status_code=204)
def del_address(aid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    a = db.get(Address, aid)
    if not a or a.user_id != u.id: raise HTTPException(404, "Not found")
    db.delete(a); db.commit()

@router.get("/wishlist")
def wishlist(u: User = Depends(current_user), db: Session = Depends(get_db)):
    ps = db.scalars(select(Product).join(Wishlist, Wishlist.product_id == Product.id)
                    .where(Wishlist.user_id == u.id))
    return [product_out(p) for p in ps]

@router.put("/wishlist/{pid}", status_code=204)
def wish_add(pid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    if not db.get(Product, pid): raise HTTPException(404, "Product not found")
    if not db.scalar(select(Wishlist).where(Wishlist.user_id == u.id, Wishlist.product_id == pid)):
        db.add(Wishlist(user_id=u.id, product_id=pid)); db.commit()

@router.delete("/wishlist/{pid}", status_code=204)
def wish_del(pid: int, u: User = Depends(current_user), db: Session = Depends(get_db)):
    w = db.scalar(select(Wishlist).where(Wishlist.user_id == u.id, Wishlist.product_id == pid))
    if w: db.delete(w); db.commit()

class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)

@router.get("/products/{pid}/reviews")
def reviews(pid: int, db: Session = Depends(get_db)):
    rows = db.execute(select(Review, User.name).join(User, User.id == Review.user_id)
                      .where(Review.product_id == pid).order_by(Review.id.desc()))
    return [{"rating": r.rating, "comment": r.comment, "author": n,
             "created_at": r.created_at.isoformat() if r.created_at else None} for r, n in rows]

@router.post("/products/{pid}/reviews", status_code=201)
def add_review(pid: int, body: ReviewIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    bought = db.scalar(select(OrderItem.id).join(Order, Order.id == OrderItem.order_id)
                       .where(Order.user_id == u.id, Order.status == "delivered",
                              OrderItem.product_id == pid).limit(1))
    if not bought: raise HTTPException(403, "Only customers with a delivered order can review")
    if db.scalar(select(Review).where(Review.user_id == u.id, Review.product_id == pid)):
        raise HTTPException(409, "You already reviewed this product")
    db.add(Review(user_id=u.id, product_id=pid, **body.model_dump())); db.commit()
    return {"ok": True}

class ForgotIn(BaseModel):
    email: EmailStr

class ResetIn(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)

def _h(t: str) -> str: return hashlib.sha256(t.encode()).hexdigest()

@router.post("/auth/forgot")
@limiter.limit("5/minute")
def forgot(request: Request, body: ForgotIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.email == body.email.lower()))
    if u:
        t = secrets.token_urlsafe(32)
        u.reset_token_hash, u.reset_expires = _h(t), datetime.utcnow() + timedelta(minutes=30)
        db.commit()
        # NO email service is connected yet. Until one is added, the token is only written to
        # the server log so you can test the flow. Never expose it in the API response.
        link = f"{settings.frontend_url}/reset?token={t}"
        sent = email_service.send(u.email, f"Reset your {BRAND['name']} password",
            f'<p>Click to reset your password (valid for 30 minutes):</p><p><a href="{link}">{link}</a></p><p>If you did not ask for this, ignore this email.</p>')
        if not sent:
            log.warning("PASSWORD RESET TOKEN for %s: %s", u.email, t)  # fallback only when email is not configured
    return {"message": "If that email exists, a reset link has been sent."}

@router.post("/auth/reset")
@limiter.limit("10/minute")
def reset(request: Request, body: ResetIn, db: Session = Depends(get_db)):
    u = db.scalar(select(User).where(User.reset_token_hash == _h(body.token)))
    if not u or not u.reset_expires or u.reset_expires < datetime.utcnow():
        raise HTTPException(400, "Invalid or expired token")
    u.password_hash, u.reset_token_hash, u.reset_expires = hash_password(body.new_password), None, None
    db.commit(); return {"message": "Password updated"}

class ProfileIn(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    phone: str | None = Field(default=None, pattern=r"^\+?\d{10,13}$")

@router.patch("/me")
def update_profile(body: ProfileIn, u: User = Depends(current_user), db: Session = Depends(get_db)):
    u.name, u.phone = body.name, body.phone
    db.commit()
    return {"name": u.name, "phone": u.phone}
