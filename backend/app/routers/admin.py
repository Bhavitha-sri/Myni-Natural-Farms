import re
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from pydantic import BaseModel, Field
from sqlalchemy import select, func
from sqlalchemy.orm import Session
from ..config import settings
from ..db import get_db
from ..models import Product, Category, Order, OrderItem, User, Coupon, DeliveryArea
from ..security import require_admin
from .catalog import product_out
from .orders import order_out

router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])
STATUSES = ["placed", "confirmed", "packed", "out_for_delivery", "delivered", "cancelled"]

def slugify(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")

def unique_slug(db, model, name, skip_id=None):
    base = slugify(name) or "item"; slug, i = base, 2
    while True:
        row = db.scalar(select(model).where(model.slug == slug))
        if not row or row.id == skip_id: return slug
        slug, i = f"{base}-{i}", i + 1

class ProductIn(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    category_id: int
    description: str = ""
    price: float = Field(gt=0)
    discount_price: Optional[float] = Field(default=None, gt=0)
    weight: Optional[str] = None
    images: list[str] = []
    ingredients: Optional[str] = None
    allergens: Optional[str] = None
    shelf_life: Optional[str] = None
    storage: Optional[str] = None
    fssai_info: Optional[str] = None
    stock: int = Field(default=0, ge=0)
    is_active: bool = True

def check(body: ProductIn, db: Session):
    if body.discount_price is not None and body.discount_price >= body.price:
        raise HTTPException(400, "discount_price must be lower than price")
    if not db.get(Category, body.category_id):
        raise HTTPException(400, "Unknown category")

@router.get("/products")
def list_products(db: Session = Depends(get_db)):
    return [{**product_out(p, True), "is_active": p.is_active}
            for p in db.scalars(select(Product).order_by(Product.id.desc()))]

@router.post("/products", status_code=201)
def create_product(body: ProductIn, db: Session = Depends(get_db)):
    check(body, db)
    p = Product(**body.model_dump(), slug=unique_slug(db, Product, body.name))
    db.add(p); db.commit(); db.refresh(p)
    return product_out(p, True)

@router.put("/products/{pid}")
def update_product(pid: int, body: ProductIn, db: Session = Depends(get_db)):
    p = db.get(Product, pid)
    if not p: raise HTTPException(404, "Not found")
    check(body, db)
    for k, v in body.model_dump().items(): setattr(p, k, v)
    p.slug = unique_slug(db, Product, body.name, p.id)
    db.commit(); return product_out(p, True)

@router.delete("/products/{pid}", status_code=204)
def delete_product(pid: int, db: Session = Depends(get_db)):
    p = db.get(Product, pid)
    if not p: raise HTTPException(404, "Not found")
    if db.scalar(select(OrderItem.id).where(OrderItem.product_id == pid).limit(1)):
        p.is_active = False  # keep order history intact: hide instead of delete
    else:
        db.delete(p)
    db.commit()

class StockIn(BaseModel):
    stock: int = Field(ge=0)

@router.patch("/products/{pid}/stock")
def set_stock(pid: int, body: StockIn, db: Session = Depends(get_db)):
    p = db.get(Product, pid)
    if not p: raise HTTPException(404, "Not found")
    p.stock = body.stock; db.commit(); return {"id": pid, "stock": p.stock}

class CategoryIn(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    image_url: Optional[str] = None

@router.post("/categories", status_code=201)
def create_category(body: CategoryIn, db: Session = Depends(get_db)):
    c = Category(name=body.name, image_url=body.image_url, slug=unique_slug(db, Category, body.name))
    db.add(c); db.commit(); return {"id": c.id, "name": c.name, "slug": c.slug}

@router.put("/categories/{cid}")
def update_category(cid: int, body: CategoryIn, db: Session = Depends(get_db)):
    c = db.get(Category, cid)
    if not c: raise HTTPException(404, "Not found")
    c.name, c.image_url = body.name, body.image_url
    c.slug = unique_slug(db, Category, body.name, c.id); db.commit()
    return {"id": c.id, "name": c.name, "slug": c.slug}

@router.delete("/categories/{cid}", status_code=204)
def delete_category(cid: int, db: Session = Depends(get_db)):
    c = db.get(Category, cid)
    if not c: raise HTTPException(404, "Not found")
    if db.scalar(select(Product.id).where(Product.category_id == cid).limit(1)):
        raise HTTPException(400, "Category has products; move or delete them first")
    db.delete(c); db.commit()

@router.post("/upload-image")
def upload_image(file: UploadFile = File(...)):
    if not (settings.cloudinary_cloud_name and settings.cloudinary_api_key and settings.cloudinary_api_secret):
        raise HTTPException(503, "Cloud image storage is not configured (set CLOUDINARY_* variables)")
    if file.content_type not in ("image/jpeg", "image/png", "image/webp"):
        raise HTTPException(400, "Only JPEG, PNG or WebP images allowed")
    data = file.file.read(5 * 1024 * 1024 + 1)
    if len(data) > 5 * 1024 * 1024: raise HTTPException(400, "Image larger than 5 MB")
    import cloudinary, cloudinary.uploader
    cloudinary.config(cloud_name=settings.cloudinary_cloud_name, api_key=settings.cloudinary_api_key,
                      api_secret=settings.cloudinary_api_secret, secure=True)
    return {"url": cloudinary.uploader.upload(data, folder="myni-natural-farms")["secure_url"]}

@router.get("/orders")
def all_orders(status: Optional[str] = None, db: Session = Depends(get_db)):
    s = select(Order).order_by(Order.id.desc()).limit(200)
    if status: s = s.where(Order.status == status)
    return [{**order_out(o), "user_id": o.user_id, "phone": o.phone,
             "address": o.address_snapshot, "instructions": o.instructions} for o in db.scalars(s)]

class StatusIn(BaseModel):
    status: Optional[str] = None
    payment_status: Optional[str] = None  # set manually by admin after confirming real receipt

@router.patch("/orders/{oid}")
def update_order(oid: int, body: StatusIn, db: Session = Depends(get_db)):
    o = db.get(Order, oid)
    if not o: raise HTTPException(404, "Not found")
    if body.status:
        if body.status not in STATUSES: raise HTTPException(400, f"status must be one of {STATUSES}")
        if body.status == "cancelled" and o.status != "cancelled":
            for i in o.items:
                p = db.get(Product, i.product_id)
                if p: p.stock += i.quantity
        o.status = body.status
    if body.payment_status:
        if body.payment_status not in ("pending", "paid", "failed", "refunded"):
            raise HTTPException(400, "Invalid payment_status")
        o.payment_status = body.payment_status
    db.commit(); return order_out(o)

@router.get("/customers")
def customers(db: Session = Depends(get_db)):
    rows = db.execute(select(User, func.count(Order.id)).outerjoin(Order, Order.user_id == User.id)
                      .where(User.role == "customer").group_by(User.id).order_by(User.id.desc()))
    return [{"id": u.id, "name": u.name, "email": u.email, "phone": u.phone, "orders": n} for u, n in rows]

@router.get("/reports/sales")
def sales(db: Session = Depends(get_db)):
    ok = Order.status != "cancelled"
    n, rev = db.execute(select(func.count(Order.id), func.coalesce(func.sum(Order.total), 0)).where(ok)).one()
    top = db.execute(select(OrderItem.name, func.sum(OrderItem.quantity).label("q"))
                     .join(Order, Order.id == OrderItem.order_id).where(ok)
                     .group_by(OrderItem.name).order_by(func.sum(OrderItem.quantity).desc()).limit(5)).all()
    return {"orders": n, "revenue": float(rev), "top_products": [{"name": a, "units": int(b)} for a, b in top]}

class CouponIn(BaseModel):
    code: str = Field(min_length=3, max_length=40)
    percent_off: Optional[int] = Field(default=None, ge=1, le=100)
    flat_off: Optional[float] = Field(default=None, gt=0)
    min_order: float = 0
    is_active: bool = True

@router.post("/coupons", status_code=201)
def create_coupon(body: CouponIn, db: Session = Depends(get_db)):
    if bool(body.percent_off) == bool(body.flat_off):
        raise HTTPException(400, "Provide exactly one of percent_off or flat_off")
    if db.scalar(select(Coupon).where(Coupon.code == body.code.upper())):
        raise HTTPException(409, "Code exists")
    c = Coupon(**{**body.model_dump(), "code": body.code.upper()}); db.add(c); db.commit()
    return {"id": c.id, "code": c.code}

class AreaIn(BaseModel):
    pincode: str = Field(pattern=r"^\d{6}$")
    charge: float = Field(ge=0)
    free_above: Optional[float] = None

@router.post("/delivery-areas", status_code=201)
def add_area(body: AreaIn, db: Session = Depends(get_db)):
    if db.scalar(select(DeliveryArea).where(DeliveryArea.pincode == body.pincode)):
        raise HTTPException(409, "Pincode exists")
    db.add(DeliveryArea(**body.model_dump())); db.commit(); return {"ok": True}

@router.get("/coupons")
def list_coupons(db: Session = Depends(get_db)):
    return [{"id": c.id, "code": c.code, "percent_off": c.percent_off,
             "flat_off": float(c.flat_off) if c.flat_off is not None else None,
             "min_order": float(c.min_order), "is_active": c.is_active} for c in db.scalars(select(Coupon).order_by(Coupon.id.desc()))]

class ActiveIn(BaseModel):
    is_active: bool

@router.patch("/coupons/{cid}")
def toggle_coupon(cid: int, body: ActiveIn, db: Session = Depends(get_db)):
    c = db.get(Coupon, cid)
    if not c: raise HTTPException(404, "Not found")
    c.is_active = body.is_active; db.commit(); return {"id": cid, "is_active": c.is_active}

@router.delete("/coupons/{cid}", status_code=204)
def delete_coupon(cid: int, db: Session = Depends(get_db)):
    c = db.get(Coupon, cid)
    if not c: raise HTTPException(404, "Not found")
    db.delete(c); db.commit()

@router.get("/delivery-areas")
def list_areas(db: Session = Depends(get_db)):
    return [{"id": a.id, "pincode": a.pincode, "charge": float(a.charge),
             "free_above": float(a.free_above) if a.free_above is not None else None}
            for a in db.scalars(select(DeliveryArea).order_by(DeliveryArea.pincode))]

@router.put("/delivery-areas/{aid}")
def update_area(aid: int, body: AreaIn, db: Session = Depends(get_db)):
    a = db.get(DeliveryArea, aid)
    if not a: raise HTTPException(404, "Not found")
    a.charge, a.free_above = body.charge, body.free_above; db.commit(); return {"ok": True}

@router.delete("/delivery-areas/{aid}", status_code=204)
def delete_area(aid: int, db: Session = Depends(get_db)):
    a = db.get(DeliveryArea, aid)
    if not a: raise HTTPException(404, "Not found")
    db.delete(a); db.commit()
