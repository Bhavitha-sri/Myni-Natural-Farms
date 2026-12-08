import hashlib, hmac, os, tempfile
os.environ["DATABASE_URL"] = "sqlite:///" + os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["JWT_SECRET"] = "test-secret-test-secret-test-secret-123"
from fastapi.testclient import TestClient
from app.main import app
from app.db import Base, engine, SessionLocal
from app import models as m
from app.config import settings
from app.security import hash_password
from app.services import razorpay_client

Base.metadata.create_all(engine)
client = TestClient(app)
ADDR = {"line1": "12 Main Street", "city": "Vijayawada", "state": "AP", "pincode": "520001"}

def setup_module():
    db = SessionLocal()
    cat = m.Category(name="Snacks", slug="snacks"); db.add(cat); db.flush()
    db.add(m.Product(category_id=cat.id, name="A", slug="a", price=100, discount_price=80, stock=5))
    db.add(m.Product(category_id=cat.id, name="Out", slug="out", price=50, stock=0))
    db.add(m.Coupon(code="TEST10", percent_off=10, min_order=100))
    db.add(m.User(email="admin@test.com", name="Admin", password_hash=hash_password("adminpass1"), role="admin"))
    db.commit(); db.close()

def customer(email):
    r = client.post("/api/auth/register", json={"name": "C", "email": email, "password": "password123"})
    assert r.status_code == 201
    return {"Authorization": "Bearer " + r.json()["access_token"]}

def admin():
    r = client.post("/api/auth/login", data={"username": "admin@test.com", "password": "adminpass1"})
    return {"Authorization": "Bearer " + r.json()["access_token"]}

def test_health():
    assert client.get("/health").json() == {"status": "ok"}

def test_admin_routes_blocked_for_customers_and_anonymous():
    h = customer("c1@test.com")
    assert client.get("/api/admin/products", headers=h).status_code == 403
    assert client.get("/api/admin/products").status_code == 401
    assert client.get("/api/admin/products", headers=admin()).status_code == 200

def test_admin_product_rules():
    h = admin()
    ok = {"name": "New", "category_id": 1, "price": 100, "discount_price": 90, "stock": 3}
    assert client.post("/api/admin/products", json=ok, headers=h).status_code == 201
    assert client.post("/api/admin/products", json={**ok, "discount_price": 120}, headers=h).status_code == 400

def test_quote_math_uses_server_prices():
    r = client.post("/api/orders/quote", json={"items": [{"product_id": 1, "quantity": 2}], "coupon_code": "TEST10"})
    assert r.status_code == 200
    assert r.json() == {"subtotal": 160.0, "discount": 16.0, "delivery_charge": 40.0, "total": 184.0}

def test_coupon_minimum_and_stock_rejected():
    assert client.post("/api/orders/quote", json={"items": [{"product_id": 1, "quantity": 1}], "coupon_code": "TEST10"}).status_code == 400
    assert client.post("/api/orders/quote", json={"items": [{"product_id": 2, "quantity": 1}]}).status_code == 400

def test_order_flow_and_isolation():
    h = customer("c2@test.com")
    body = {"items": [{"product_id": 1, "quantity": 1}], "address": ADDR, "phone": "9876543210", "payment_method": "cod"}
    r = client.post("/api/orders", json=body, headers=h)
    assert r.status_code == 201 and r.json()["payment_status"] == "pending" and r.json()["total"] == 120.0
    db = SessionLocal(); assert db.get(m.Product, 1).stock == 4; db.close()
    other = customer("c3@test.com")
    assert client.get(f"/api/orders/{r.json()['id']}", headers=other).status_code == 404
    assert client.get(f"/api/orders/{r.json()['id']}", headers=h).status_code == 200

def test_online_payment_rejected_when_not_configured():
    h = customer("c4@test.com")
    body = {"items": [{"product_id": 1, "quantity": 1}], "address": ADDR, "phone": "9876543210", "payment_method": "razorpay"}
    assert client.post("/api/orders", json=body, headers=h).status_code == 400

def test_razorpay_signature_check():
    settings.razorpay_key_secret = "secret"
    good = hmac.new(b"secret", b"order_1|pay_1", hashlib.sha256).hexdigest()
    assert razorpay_client.verify_payment_signature("order_1", "pay_1", good)
    assert not razorpay_client.verify_payment_signature("order_1", "pay_1", "bad")
    settings.razorpay_key_secret = ""
