from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session
from ..db import get_db
from ..models import Category, Product, Review

router = APIRouter(prefix="/api", tags=["catalog"])

def product_out(p: Product, detail=False):
    d = {"id": p.id, "name": p.name, "slug": p.slug, "price": float(p.price),
         "discount_price": float(p.discount_price) if p.discount_price is not None else None,
         "weight": p.weight, "images": p.images or [], "category_id": p.category_id,
         "in_stock": p.stock > 0, "is_sample": p.is_sample}
    if detail:
        d.update(description=p.description, ingredients=p.ingredients, allergens=p.allergens,
                 shelf_life=p.shelf_life, storage=p.storage, fssai_info=p.fssai_info, stock=p.stock)
    return d

@router.get("/categories")
def categories(db: Session = Depends(get_db)):
    return [{"id": c.id, "name": c.name, "slug": c.slug, "image_url": c.image_url}
            for c in db.scalars(select(Category).order_by(Category.name))]

@router.get("/products")
def products(q: str | None = None, category: str | None = None,
             min_price: float | None = None, max_price: float | None = None,
             in_stock: bool = False, on_sale: bool = False, sort: str = "new",
             limit: int = Query(24, le=100), offset: int = 0, db: Session = Depends(get_db)):
    eff = func.coalesce(Product.discount_price, Product.price)
    s = select(Product).where(Product.is_active.is_(True))
    if q:
        like = f"%{q}%"
        s = s.where(or_(Product.name.ilike(like), Product.description.ilike(like)))
    if category:
        s = s.join(Category, Category.id == Product.category_id).where(Category.slug == category)
    if min_price is not None: s = s.where(eff >= min_price)
    if max_price is not None: s = s.where(eff <= max_price)
    if in_stock: s = s.where(Product.stock > 0)
    if on_sale: s = s.where(Product.discount_price.is_not(None))
    order = {"price_asc": eff.asc(), "price_desc": eff.desc(),
             "popular": Product.popularity.desc()}.get(sort, Product.created_at.desc())
    return [product_out(p) for p in db.scalars(s.order_by(order).limit(limit).offset(offset))]

@router.get("/products/{slug}")
def product(slug: str, db: Session = Depends(get_db)):
    p = db.scalar(select(Product).where(Product.slug == slug, Product.is_active.is_(True)))
    if not p: raise HTTPException(404, "Product not found")
    avg, n = db.execute(select(func.avg(Review.rating), func.count(Review.id))
                        .where(Review.product_id == p.id)).one()
    related = db.scalars(select(Product).where(Product.category_id == p.category_id,
                         Product.id != p.id, Product.is_active.is_(True)).limit(4))
    return {**product_out(p, True), "rating": float(avg) if avg else None, "review_count": n,
            "related": [product_out(r) for r in related]}
