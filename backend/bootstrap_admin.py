
"""Create or update the admin account during startup."""
import os
from sqlalchemy import select
from app.db import SessionLocal
from app import models as m
from app.security import hash_password

email = os.getenv("ADMIN_EMAIL", "").strip().lower()
pw = os.getenv("ADMIN_PASSWORD", "")

if email and pw:
    if len(pw) < 10:
        raise SystemExit("ADMIN_PASSWORD must be at least 10 characters")

    db = SessionLocal()
    try:
        u = db.scalar(select(m.User).where(m.User.email == email))

        if u:
            u.role = "admin"
            u.password_hash = hash_password(pw)
        else:
            u = m.User(
                email=email,
                name="Admin",
                password_hash=hash_password(pw),
                role="admin"
            )
            db.add(u)

        db.commit()
        print("Admin account and password synchronized.")

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()
