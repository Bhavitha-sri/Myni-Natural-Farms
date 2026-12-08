"""Create or promote an admin: python create_admin.py"""
import getpass
from sqlalchemy import select
from app.db import SessionLocal, engine, Base
from app import models as m
from app.security import hash_password
Base.metadata.create_all(engine)
email = input("Admin email: ").strip().lower()
db = SessionLocal()
u = db.scalar(select(m.User).where(m.User.email == email))
if u:
    u.role = "admin"; print("Existing user promoted to admin.")
else:
    pw = getpass.getpass("Password (min 8 chars): ")
    assert len(pw) >= 8, "Password too short"
    db.add(m.User(email=email, name="Admin", password_hash=hash_password(pw), role="admin"))
    print("Admin created.")
db.commit()
