# Crystal Readymades

An e-commerce store for crystal products: a Django REST API backend and a React + TypeScript storefront with accounts, cart, Razorpay checkout and an admin area.

Live site: https://crystalreadymades.com

## Features

- Product catalog with categories, brands, images, sale prices and reviews
- Email-OTP registration, JWT login and profile/address management
- Cart, wishlist and order tracking
- Razorpay payments, with the amount derived server-side from the order
- Admin pages for products, orders, reviews, support tickets and store settings
- Transactional email through Zoho Mail
- Installable PWA (via `vite-plugin-pwa`)

## Tech stack

| Layer | Stack |
|---|---|
| Backend | Python, Django 6.0.1, Django REST Framework 3.16.1, PyJWT, WhiteNoise, Gunicorn |
| Database | SQLite (`myproject/db.sqlite3`) |
| Frontend | React 18, TypeScript 5, Vite 5, Tailwind CSS 3, React Router 6, Axios |
| Payments / email | Razorpay, Zoho Mail (SMTP) |

## Quick start

Prerequisites: Python 3 and Node.js 18+ (the frontend [Dockerfile](./frontend/Dockerfile) uses Node 18; the build was tested on Node 22).

Backend:

```bash
git clone https://github.com/akashch1013/crystalreadymades.com.git
cd crystalreadymades.com/myproject
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
```

Create `myproject/.env` (see [Configuration](#configuration)), then:

```bash
python manage.py migrate
python manage.py runserver
```

The API runs at `http://localhost:8000`, and `GET /` returns `{"status": "API is running"}`.

Frontend, in a second terminal:

```bash
cd frontend
npm ci
npm run dev
```

Create `frontend/.env` with `VITE_API_URL=http://localhost:8000` first. Vite serves the app at `http://localhost:5173`.

## Configuration

### Backend (`myproject/.env`)

| Variable | Required | Default | Description |
|---|---|---|---|
| `SECRET_KEY` | yes | none | Django secret key |
| `DEBUG` | no | `False` | Set to `True` for local development |
| `ALLOWED_HOSTS` | no | `*` | Comma-separated hostnames |
| `CORS_ALLOW_ALL_ORIGINS` | no | `False` | `True` allows any origin |
| `CORS_ALLOW_CREDENTIALS` | no | `False` | `True` allows credentialed CORS requests |
| `CORS_ALLOWED_ORIGINS` | no | empty | Comma-separated frontend origins, for example `http://localhost:5173` |
| `CSRF_TRUSTED_ORIGINS` | no | empty | Comma-separated trusted origins |
| `key_id` | for payments | none | Razorpay key ID |
| `key_secret` | for payments | none | Razorpay key secret |
| `ZOHO_EMAIL` | for email | none | Zoho sender address, also the default from-address |
| `ZOHO_PASSWORD` | for email | none | Zoho app-specific password |
| `SITE_URL` | no | `https://crystalreadymades.com` | Public site URL used in emails |
| `DEPLOYMENT_PORT` | production | none | Port Gunicorn binds to (see [Procfile](./myproject/Procfile)) |
| `SECURE_SSL_REDIRECT`, `SECURE_HSTS_SECONDS`, `SECURE_HSTS_INCLUDE_SUBDOMAINS`, `SECURE_HSTS_PRELOAD` | production | see settings | HTTPS hardening, set in `.env` but not read by `settings.py`; TODO: confirm how these are applied |

Minimal local example:

```env
SECRET_KEY=change-me
DEBUG=True
CORS_ALLOWED_ORIGINS=http://localhost:5173
```

### Frontend (`frontend/.env`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | yes | Base URL of the backend API |
| `VITE_RAZORPAY_KEY_ID` | for payments | Razorpay public key ID |

## Usage

Load sample data (creates a demo user, products and orders):

```bash
cd myproject
python seed_db.py
```

Create an admin account for `/admin/`:

```bash
python manage.py createsuperuser
```

Example API calls:

```bash
curl http://localhost:8000/api/products
curl http://localhost:8000/api/products/categories
```

Main endpoints, defined in [`myproject/urls.py`](./myproject/myproject/urls.py):

| Area | Endpoints |
|---|---|
| Auth | `/api/auth/login`, `/register`, `/verify-email`, `/resend-otp` |
| Catalog | `/api/products`, `/api/products/<slug>`, `/api/products/categories`, `/api/products/brands` |
| Orders | `/api/orders`, `/api/orders/<id>/status` |
| Payment | `/api/payment/create-order`, `/api/payment/verify-payment` |
| Account | `/api/user/me`, `/api/addresses`, `/api/notifications/<user_id>` |
| Admin | `/api/admin/orders`, `/reviews`, `/support-tickets`, `/store-settings` |

## Project structure

```text
frontend/                React + Vite storefront
  src/components/        UI by area (account, admin, cart, checkout, home, layout, products)
  src/contexts/          Auth, cart, orders, products, wishlist, toast state
  src/pages/             Route pages, including admin/
  src/services/          Razorpay client helper
myproject/               Django project
  myproject/             settings, urls, wsgi/asgi
  store/                 models, views, serializers, email service, migrations
  seed_db.py             sample data loader
  Procfile               production start command
```

## Architecture

The frontend is a single-page app that talks to the Django API over HTTP using JWT auth. Orders are created in the database first. The server then asks Razorpay for a payment order using the stored order total, so the client cannot set the price. Core models are `User`, `Address`, `Category`, `Brand`, `Product`, `Review`, `Order`, `OrderItem`, `Notification` and `SupportTicket`.

## Testing

`myproject/store/tests.py` exists but is not populated. Check the backend configuration with:

```bash
cd myproject
python manage.py check
```

Lint the frontend with `npm run lint` in `frontend/`.

## Deployment

- **Frontend:** built with `npm run build`. [`vercel.json`](./frontend/vercel.json) rewrites all routes to `index.html`, and a [Dockerfile](./frontend/Dockerfile) is included (pass `VITE_API_URL` as a build arg).
- **Backend:** the [Procfile](./myproject/Procfile) runs `gunicorn myproject.wsgi:application --bind 0.0.0.0:$DEPLOYMENT_PORT`. Static files are served by WhiteNoise.

## License

All rights reserved. The code is provided for viewing and evaluation only. See [LICENCE](./LICENCE).
