"""Creates the default categories once, only when there are none. Runs at startup."""
from sqlalchemy import select
from app.db import SessionLocal
from app import models as m
NAMES = ["Healthy Snacks", "Millet Products", "Homemade Pickles", "Traditional Sweets",
         "Homemade Powders", "Organic Products", "Handmade Crafts", "Gift Hampers"]
db = SessionLocal()
if db.scalar(select(m.Category.id).limit(1)) is None:
    for n in NAMES: db.add(m.Category(name=n, slug=n.lower().replace(" ", "-")))
    db.commit(); print("Default categories created")
