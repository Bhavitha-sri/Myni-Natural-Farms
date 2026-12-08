"""Non-interactive admin creation for hosts without a shell (e.g. Render free plan).
Runs at startup. Does nothing unless ADMIN_EMAIL and ADMIN_PASSWORD are set.
After the first successful deploy, DELETE ADMIN_PASSWORD from the environment."""
import os
from sqlalchemy import select
from app.db import SessionLocal
from app import models as m
from app.security import hash_password

email, pw = os.getenv("ADMIN_EMAIL", "").strip().lower(), os.getenv("ADMIN_PASSWORD", "")
if email and pw:
    if len(pw) < 10: raise SystemExit("ADMIN_PASSWORD must be at least 10 characters")
    db = SessionLocal()
    u = db.scalar(select(m.User).where(m.User.email == email))
    if u: u.role = "admin"
    else: db.add(m.User(email=email, name="Admin", password_hash=hash_password(pw), role="admin"))
    db.commit(); print("Admin ready:", email)
