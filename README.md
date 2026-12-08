# Myni Natural Farms
Phased build. Brand config: `frontend/src/config/brand.ts`, `backend/app/brand.py`.

## Status
- Phase 1 (done): structure, models, auth (register/login/me), JWT, admin guard, rate limiting, CORS, /health
- Phase 2 (done, untested): catalog+search, quote, orders, coupons, delivery charge, seed.py
- Phase 3 (done, untested): admin APIs, Cloudinary upload, addresses, wishlist, reviews, password reset, create_admin.py
- Phase 4 (done, untested): storefront home, products, detail, cart, login, checkout
- Phase 5 (done, untested): account page (orders+tracking, addresses, wishlist), review form
- Phase 6 (done, untested): admin dashboard UI (products+image upload, orders, customers, sales, settings)
- Phase 7 (done, untested): why-us, newsletter, real-review testimonials, search suggestions, WhatsApp button (set whatsapp in brand.ts)
- Phase 8 (done, untested): Alembic setup, render.yaml, bootstrap_admin.py, DEPLOY.md, special discounts section
- Phase 9 (done, untested): toasts, recently viewed, location picker, forgot/reset pages, profile edit, saved addresses at checkout, UPI/WhatsApp order info, page titles, stock locking, order rate limit
- Phase 10 (done, untested): category pages+images, admin category edit/delete/image, Razorpay layer (start, verify, webhook)
- Phase 11 (done, untested): admin coupon+delivery-area lists (edit/delete), pytest suite (backend/tests)
- Run tests: cd backend; pip install -r requirements-dev.txt; pytest
- Pending: email sending, build+audit, migration, deploy
- Phase 3: Admin APIs + Cloudinary uploads, sample data seeding (flagged is_sample)
- Phase 4: React frontend (storefront, cart, checkout, account)
- Phase 5: Admin UI, render.yaml, full deploy guide, end-to-end checks

## Run backend (Phase 1)
cd backend && python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt && cp .env.example .env   # edit values
uvicorn app.main:app --reload   # tables via Alembic arrive in Phase 2

## Frontend (Phase 4, untested)
cd frontend && npm install && copy .env.example .env && npm run dev   # http://localhost:5173
