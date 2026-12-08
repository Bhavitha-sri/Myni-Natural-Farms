# Myni Natural Farms: GitHub + Render deployment (untested; follow carefully and report any error)

## A. Generate the database migration (once, on your PC)
Production uses Alembic, not `create_all`. In PowerShell:
```
cd backend
.venv\Scripts\activate
$env:DATABASE_URL="sqlite:///./migration_tmp.db"
alembic revision --autogenerate -m "initial schema"
Remove-Item migration_tmp.db
Remove-Item Env:\DATABASE_URL
```
A new file appears in `backend/alembic/versions/`. Open it: it should contain `op.create_table(` for
users, addresses, categories, products, reviews, wishlist, coupons, orders, order_items,
delivery_areas, newsletter_subscribers. Commit it. (Locally keep using seed.py; it is separate.)

## B. Push to GitHub
```
cd C:\Users\velis\Downloads\naturanest
git add .
git status          # confirm .env and naturanest.db are NOT listed
git commit -m "Add deployment config"
git push
```
Add `*.db` to `.gitignore` if `naturanest.db` appears in `git status`.

## C. Deploy on Render
1. render.com -> sign up -> **New +** -> **Blueprint** -> connect GitHub -> pick the repo. Render reads `render.yaml`
   and proposes: database `myni-db`, web service `myni-api`, static site `myni-web`.
2. It asks for the values marked `sync: false` (table below). Leave unknown ones blank for now.
3. Click **Apply**. Wait for the first deploy. Open `https://<api-url>/health`; expect `{"status":"ok"}`.
4. Copy the static site URL (https://myni-web.onrender.com or similar). In the **api** service ->
   Environment set `CORS_ORIGINS` to exactly that URL (no trailing slash).
   In the **web** service set `VITE_API_URL` to the api URL (no trailing slash), then **Manual Deploy**
   the web service (Vite bakes this value in at build time).
5. Visit the site, log in with ADMIN_EMAIL/ADMIN_PASSWORD, open **Admin**.
6. Remove `ADMIN_PASSWORD` from the api environment afterwards.
Free plans may sleep when idle and free databases may have time limits: check Render's current pricing page.

## D. Environment variables
| Variable | Service | Meaning |
|---|---|---|
| DATABASE_URL | api | Filled by Render from the database |
| JWT_SECRET | api | Auto-generated random signing key. Never reuse the local one |
| CORS_ORIGINS | api | Comma-separated frontend URLs allowed to call the API |
| CLOUDINARY_CLOUD_NAME / API_KEY / API_SECRET | api | From your Cloudinary dashboard; needed for image upload |
| ADMIN_EMAIL / ADMIN_PASSWORD | api | Creates/promotes the first admin at startup (password >= 10 chars) |
| VITE_API_URL | web | Public URL of the api service |
| RAZORPAY_KEY_ID / KEY_SECRET / WEBHOOK_SECRET | api | Optional. When key id+secret are set, 'Pay online (Razorpay)' appears at checkout. Webhook URL to register in Razorpay: https://<api-url>/api/payments/razorpay/webhook (events payment.captured, order.paid) |
| PYTHON_VERSION / NODE_VERSION | both | Pinned runtimes |
