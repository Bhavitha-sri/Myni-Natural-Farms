"""Creates tables + SAMPLE data for development only. Every sample product has is_sample=True."""
from sqlalchemy import select
from app.db import engine, Base, SessionLocal
from app import models as m
Base.metadata.create_all(engine)
CATS = ["Healthy Snacks","Millet Products","Homemade Pickles","Traditional Sweets",
        "Homemade Powders","Organic Products","Handmade Crafts","Gift Hampers"]
db = SessionLocal()
for n in CATS:
    slug = n.lower().replace(" ", "-")
    if not db.scalar(select(m.Category).where(m.Category.slug == slug)):
        db.add(m.Category(name=n, slug=slug))
db.commit()
if not db.scalar(select(m.Product)):
    cid = {c.slug: c.id for c in db.scalars(select(m.Category))}
    S = [("Sample Millet Murukku","healthy-snacks",120,99,"200 g",40),
         ("Sample Ragi Flour","millet-products",90,None,"500 g",25),
         ("Sample Mango Pickle","homemade-pickles",180,150,"300 g",30),
         ("Sample Sesame Laddu","traditional-sweets",150,None,"250 g",0),
         ("Sample Idli Podi","homemade-powders",80,70,"100 g",50)]
    for name, cat, price, disc, wt, stock in S:
        db.add(m.Product(name=name, slug=name.lower().replace(" ","-"), category_id=cid[cat],
               price=price, discount_price=disc, weight=wt, stock=stock, is_sample=True,
               description="SAMPLE DATA for development. Replace via admin."))
    db.add(m.Coupon(code="SAMPLE10", percent_off=10, min_order=200))
    db.commit()
print("Seed done")
