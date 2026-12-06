# Crystal Readymades: problem report

Date: 2026-12-06 · Scope: the whole repo (Django backend `myproject/`, React frontend `frontend/`, config and deploy files).

**How this was checked.** I read all backend files and the main frontend files. I ran `manage.py check`, `check --deploy`, `makemigrations --check`, `tsc`, `eslint` and `vite build`. I also ran a probe script against a throwaway SQLite database with the Django test client. Items marked **✅ verified** were reproduced that way. The rest come from reading the code.

---

## Summary

| Severity | Count | Main themes |
|---|---|---|
| 🔴 Critical | 6 | Payment can be marked paid without paying, overselling stock, customer charged more than shown, unpaid orders that look ready to ship, admin can't add products, reviewer emails are public |
| 🟠 High | 11 | Account lockout, no password reset, cancel only changes the screen, wrong order details shown, 100-product cap, auth and rate-limit gaps |
| 🟡 Medium | 14 | Admin roles don't match, fake features (newsletter, notifications), crashes on bad input, data loss on delete |
| 🔵 Low / hygiene | 15+ | Type and lint errors, committed build output, stale configs, no tests, performance |

---

## 🔴 Critical

### C1. One payment signature can mark any order as paid ✅ verified — **FIXED**
`myproject/store/views.py` `PaymentVerifyView` (lines 626–697) checks that the Razorpay signature is valid for `razorpay_order_id|payment_id`. It never checks that this Razorpay order belongs to the DB order in `order_id`, and the Razorpay order id is never saved on `Order`.
**Exploit:** pay ₹1 for a cheap order, then send that valid signature with the id of an expensive order. The probe did this: the order totalling **₹108,008.91** became `payment_status = paid`.
**Fix:** save `razorpay_order_id` on `Order` in `PaymentCreateOrderView`. In verify, require that it matches. Ideally also fetch the payment from the Razorpay API and check the amount and status, or use Razorpay webhooks. Use `hmac.compare_digest` for the signature comparison (line 649).

### C2. Stock check can be bypassed, so stock oversells ✅ verified — **FIXED**
`OrderListCreateView.post` (lines 443–468) checks each line item against stock on its own. Sending the same product twice (qty 5 + qty 5 with stock 5) passes the check. The probe placed an order for 10 units of a product with 5 in stock, and stock was clamped to 0.
**Fix:** merge items by product id first, or keep a running total per product.

### C3. The customer is shown one total and charged another — **FIXED**
- Discount codes (`CRYSTAL10`, `CRYSTAL20`, `WELCOME15`) exist only in the frontend (`frontend/src/contexts/CartContext.tsx:161`). The backend ignores the discount and always sets `discount=0`.
- The "Pay ₹X" button (`CheckoutForm.tsx`) shows the **client** total with the discount. Razorpay charges the **server** total without it.
- The frontend also sends `subtotal`, `tax`, `total` and `payment_status: 'paid'` (`OrderContext.tsx:121–129`). The server ignores them. That is correct for security, but it means the two sides disagree.

**Fix:** move coupons to the server (a model plus validation) and show only totals the server returns.

### C4. Abandoned online orders look like orders to ship ✅ verified — **FIXED**
`Order.status` defaults to `"processing"` (`models.py:114`). Checkout creates the DB order **before** payment. If the customer closes the Razorpay popup or the payment fails, the order stays `status=processing`, `payment_status=pending`, and nothing ever cleans it up. Admins can see these as normal orders and ship them unpaid. The frontend also shows an "Order Placed" notification before payment.
**Fix:** default to `pending` (or `awaiting_payment`), move to `processing` only after payment is verified or a COD order is placed, and expire unpaid orders.

### C5. Admin can't create products ✅ verified — **FIXED**
- `ProductSerializer` (`serializers.py:47`) makes `category` and `brand` read-only, and `category_id` / `brand_id` are read-only too. `POST /api/products` always fails with **500 IntegrityError: NOT NULL constraint failed: store_product.brand_id**. The admin "Add product" form can never work.
- Updates (`PUT /api/products/<id>`) silently ignore category and brand changes.
- The frontend catches the error and only logs it to the console (`ProductForm.tsx`), so the admin sees nothing.

**Fix:** use writable `PrimaryKeyRelatedField`s for `category_id` and `brand_id`, and show API errors in the form.

### C6. Public product API exposes customers' email addresses ✅ verified — **FIXED**
`ReviewSerializer` includes `user_email` (`serializers.py:38`) and is nested inside `ProductSerializer`. So `GET /api/products` and `/api/products/<slug>` return **the email of every reviewer** to anyone. The probe saw `'userEmail': 'alice@example.com'` from an anonymous request.
**Fix:** use a separate public review serializer without email or user id. Keep `user_email` only for admin endpoints.

---

## 🟠 High

| # | Problem | Where | Notes |
|---|---|---|---|
| H1 | **A typo in an email change locks the account permanently** ✅ | `views.py` `UserUpdateView` 222–272 | Changing the email sets `is_email_verified=False` right away. After that, `/api/user/me` returns 403, login returns 403 ("verify your email"), and `resend-otp` returns 404 because it only handles new sign-ups. Nothing can resend an email-change OTP, so a mistyped address means losing the account. Keep the old email until the new one is verified. |
| H2 | **No password reset** | `LoginPage.tsx:133`, `email_service.py:353` | "Forgot password?" links to `/forgot-password`, which has no route, so it silently goes back to the home page. `send_password_reset_otp` exists but is never used. There is no change-password endpoint either. |
| H3 | **"Cancel order" only changes the screen** | `OrderContext.tsx:153` | It waits 1 second with `setTimeout` and changes local state. The backend never hears about it, so the cancellation disappears on reload and the order still ships. Admin cancel through the API also doesn't restore stock or trigger a refund ✅. |
| H4 | **Order details show the wrong shipping address and shipping cost** ✅ | `OrderContext.tsx:47,52` | The API returns camelCase (`shippingAddressSnapshot`, `shippingCost`, with nested `postalCode` etc.). `normalizeOrder` reads `shipping_address_snapshot` and `shipping_cost`, so the address always falls back to blanks and shipping shows ₹0. |
| H5 | **Product list silently capped at 100** ✅ | `store/pagination.py` | `default_limit = 100` and the response is a bare list with no count. The frontend loads `/api/products` once and filters in the browser, so product 101 onward never appears anywhere. |
| H6 | **No real rate limiting on login, OTP or registration** | `settings.py:168–175` | The limit is 1000 requests/min anonymous. That allows password brute force on `/api/auth/login`. The 6-digit OTP has no attempt limit, so about 10,000 guesses fit in its 10-minute window. `resend-otp` can be used to flood an inbox with emails. Add strict scoped throttles (for example 5/min) and lock out after N wrong OTPs. |
| H7 | **Anyone can cancel another person's sign-up** | `RegisterView` 93–94 | Registering with someone else's email or phone deletes their pending registration and OTP. |
| H8 | **No password rules on the server** ✅ | `RegisterView` | Password `"1"` was accepted. `AUTH_PASSWORD_VALIDATORS` is configured but never called. Use `validate_password()`. |
| H9 | **Payment succeeds but the order fails** | `PaymentVerifyView` 668–675 | Stock is only checked after money is captured. If it ran out meanwhile, the order is never marked paid and nothing refunds the customer. `PaymentCreateOrderView` also lets an already-paid order be paid again. |
| H10 | **Expired sessions aren't handled** | `AuthContext.tsx` | The JWT lasts 30 days in `localStorage`. The app never checks expiry and has no 401 handler, so after it expires the UI still shows the user as logged in while every API call fails. Tokens can't be revoked, and logout only clears the browser. |
| H11 | **Emails sent inside the request** | `email_service.py` `_send` | SMTP to Zoho runs synchronously in register, verify, order and status-update requests. A slow or down mail server makes those requests hang for seconds. Move sending to a background job, or at least set a short `EMAIL_TIMEOUT`. |

---

## 🟡 Medium

1. **The two admin checks don't match** ✅. Product create/update/delete and `/api/users` use DRF `IsAdminUser` (`is_staff`). Order status update checks `role == 'admin'`. Other admin views use `IsStoreAdmin` (either one). The frontend treats either as admin, so a `role=admin` non-staff user gets 403 on products and users, and an `is_staff` user with `role=user` gets 403 on order status ✅. Use `IsStoreAdmin` everywhere.
2. **Anonymous support tickets can set staff fields** ✅. `POST /api/support-tickets` is open to everyone and accepts `status`, `priority` and `source` (the probe created one already `resolved`/`urgent`). It has no throttle or spam protection. The storefront also has no contact form that uses this endpoint.
3. **Non-numeric quantity crashes the server** ✅. `int(item.get('quantity'))` returns 500 for `"abc"` (`views.py:449`). Bad `address_id` or `order_id` values give similar 500s.
4. **Any `payment_method` string is accepted** ✅ (for example `"free"`). Allow only `online` and `cod`.
5. **Duplicate emails make verification crash** ✅. `User.email` is `unique=False` (`models.py:7`), but `VerifyEmailChangeView` uses `User.objects.get(email=...)`, so duplicates raise MultipleObjectsReturned and return 500. `User.__str__` returns `self.email`, which can be `None` and break admin pages.
6. **Unlimited reviews from anyone** ✅. Any logged-in user can review any product any number of times without buying it, which makes ratings easy to manipulate.
7. **Deleting things wipes order history.** `Product.category` and `Product.brand` use `CASCADE`, so deleting a category deletes all its products and sub-categories. `Order.user` uses `CASCADE`, so deleting a customer deletes their orders, which matters for invoices and tax records.
8. **Tax and shipping are hard-coded US-style values on an INR store.** 8% "tax" plus ₹9.99 flat shipping (`views.py:437–438`, `mockData.ts:98`, `CartContext.tsx:68`) are written separately in the frontend and the backend. They are not GST, and changing one won't change the other.
9. **Notifications are fake.** The backend never creates `Notification` rows. "Order placed/cancelled" notifications exist only in React state, and mark-as-read isn't saved. `/api/notifications/<user_id>` ignores the id ✅. That is safe, but the URL is misleading.
10. **The newsletter form is a mock** (`Newsletter.tsx:18`). It shows "subscribed" and stores nothing.
11. **Wishlist is browser-only** (`localStorage`). It isn't tied to the account and is lost on another device.
12. **Login redirect is lost.** `ProtectedRoute` redirects to `/login` without `?redirect=`, so after logging in users land on `/` instead of the page they wanted. CheckoutPage tries to add it but runs too late.
13. **Payment errors leave checkout stuck.** If verification fails, `CheckoutForm.tsx:132` shows an error but never resets `loading`, so the button stays on "Processing…".
14. **`GET /api/addresses` returns the user object** instead of the address list. The frontend depends on this, but it's surprising API design.

---

## 🔵 Low priority, tooling and repo hygiene

**Build and code quality**
- `tsc` fails with **~32 type errors**, for example `AddressForm.tsx` snake/camel field names, `ProductForm.tsx` `checked`/number types, `ProductCard.tsx` `ratingAverage`, `OrderContext.tsx` notification `userId`. `npm run build` passes only because Vite doesn't type-check. Add `tsc -b &&` to the build script.
- `npm run lint` fails: **83 errors, 15 warnings** (mostly `any` and unused imports).
- The frontend uses three HTTP styles (axios with global headers, axios with manual headers, `fetch`), each with its own `VITE_API_URL` fallback. Some fall back to `http://localhost:8000` and others to `undefined`. One API client would fix this.
- 8 calls to `alert()` for errors instead of the existing toast system.
- `"name": "vite-react-typescript-starter"` in `package.json`.

**Backend config** (`myproject/settings.py`)
- `ALLOWED_HOSTS` defaults to `*`.
- `SECURE_SSL_REDIRECT` and the HSTS settings are documented but never read, and `check --deploy` warns about them.
- `CSRF_COOKIE_SECURE` and `SESSION_COOKIE_SECURE` are always True, so `/admin/` login fails on plain-http localhost.
- `django.contrib.postgres` and `psycopg2-binary` are included but the database is SQLite. `BASE_DIR` and `import os` are duplicated.
- No `LOGGING` config, so `email_service` errors may not show up anywhere.
- `datetime.utcnow()` is deprecated.
- `HeroSlide` has a manual integer primary key plus camelCase field names (`buttonText`).
- `myproject/requirements.txt` is **UTF-16 with CRLF line endings**. pip copes, but many tools (Dependabot, grep, some CI) don't. Save it as UTF-8.
- The `Procfile` runs `pip install` on every start.
- **No tests:** `store/tests.py` is empty and there is no CI.

**Repo hygiene**
- `frontend/dist/` (the build output) is committed and goes stale with every change.
- Leftover or stray files: `frontend/FETCH_HEAD` (empty), `frontend/.demo_env`, `image.png` at the root, `frontend/src/vite.config.js` (an old config pointing at a Railway URL), and `frontend/src/setupProxy.js` (a Create React App pattern that Vite doesn't use). There are two readmes (`readme.md`, `read.md`), and `helpforme.txt` is in git.
- `myproject/test_email.py` hardcodes a **personal email address**, and the repo is **public**. Move it to an environment variable or delete the script.
- `seed_db.py` creates a user with password `password123`. Never run it against production.
- The Dockerfile uses **Node 18 (end of life)** and serves with `vite preview`, which isn't meant for production. `preview.allowedHosts` only lists the production domains.

**Performance**
- One 543 KB JS bundle with no route code-splitting. `hero.png` is 2.2 MB and `Flower_Logo.svg` is 200 KB in the bundle.
- `/api/products` sends every product **with all its reviews**, and filtering and search happen in the browser. This will get slower as the catalog grows.

---

## Notes on the hosting plan in `helpforme.txt`
- Emailing `db.sqlite3` every week as a backup sends **all customers' personal data and password hashes** through email. Prefer an encrypted copy to Cloud Storage (the free tier fits).
- SQLite on one e2-micro is fine for low traffic. Run Gunicorn with 2 workers or fewer (about 1 GB RAM) and enable SQLite WAL mode, because concurrent checkouts with `select_for_update` are not truly row-locked on SQLite.
- Hosting images on imgbb and serving only API text from the VM matches the code: product and hero images are URLs.

---

## Suggested fix order
1. C1 payment binding, C2 stock check, C4 order status default (real money and stock).
2. C6 email leak, H6/H7/H8 auth hardening.
3. C3 server-side coupons and consistent totals, C5 product create.
4. H1 email-change lockout, H2 password reset, H3 real cancel endpoint, H4 field-name mapping.
5. Make `tsc` and lint pass, add backend tests for orders and payments, stop committing `dist/`.

## Update: fixed on this branch since the report

These were found or fixed while building out the catalog and UI. The Critical items C1–C6 are now fixed (see below). The High and Medium items are **not** fixed yet.

- **Fake password change.** Account → Settings showed "Password updated successfully!" without changing anything. It now calls a new `POST /api/user/change-password` endpoint, which checks the current password and requires at least 8 characters.
- **Order pages raced the data.**
  - Opening `/orders/<id>` directly could bounce to `/orders`, because the page looked up the order before auth and orders had loaded.
  - The account page's recent orders could show empty for the same reason.
  - Fixed by exposing real `loading` states from the order and product contexts and dropping the fixed 600–900 ms timers.
- **Opacity colours never rendered.** Colour tokens were plain `var(--x)`, so Tailwind silently dropped every opacity class (`bg-brand/10`, `from-bg/95`, `bg-surface/90`, about 30 uses). Tokens are now RGB channels with `<alpha-value>`.
- **Fake admin stats.** The dashboard's "+12.5% increase" figures were hard-coded. Order tables showed customer IDs; they now show the shipping name.
- **Inconsistent UI.**
  - Prices are formatted in one place (`formatPrice`, Indian rupee format).
  - Order status badges use one shared colour map.
  - The admin product form, list cards, category tiles and address form use the shared design classes.
- **Wrong store details.**
  - Support email typo `crystalreadymade.com` → `crystalreadymades.com`.
  - Placeholder phone number replaced.
  - Maps links point to the real store.
  - Page title and PWA manifest no longer say "Luxury Crystal Products".
- **Hard-coded API URLs.** All calls go through `API_BASE` from `src/config.ts`. Leave `VITE_API_URL` unset to call `/api` on the same origin. Dev and preview servers proxy `/api` to Django.

Still open, for the owner to decide:
- **Tax and shipping.** 8% "tax" is added on top of prices plus a flat ₹9.99 shipping fee, in both `CartContext.tsx` and `OrderListCreateView`. Indian MRPs normally include GST already.
- **Unverified "Our Story" figures.** "Since 1998", "26+ years", "50K+ families", "98%", and the unused About page's "Since 2008".
- **Placeholder links.** Social media links in the footer, and the developer's GitHub, LinkedIn and WhatsApp links.

## Update: critical issues C1–C6 fixed

All verified with 59 automated tests (`store/tests_orders.py`, `store/tests_products.py`) and by re-running the original probes against a live server.

- **C1, payment binding.** The Razorpay order id is saved on the order when payment starts. Verification requires the same id, compares signatures with `hmac.compare_digest`, and is idempotent. A signature from one order can no longer mark another as paid. If stock ran out before payment was confirmed, the order goes to `on_hold` instead of overselling.
- **C2, stock.** Lines for the same product are merged before checking stock. Bad quantities and unknown payment methods return 400 instead of 500.
- **C3, coupons.** Coupons now live on the server: a `Coupon` model, editable in Django admin, seeded with CRYSTAL10, CRYSTAL20 and WELCOME15. A new `POST /api/orders/quote` endpoint prices the cart. The cart, checkout and pay button show only server totals, and the order is charged exactly the quoted amount.
- **C4, unpaid orders.**
  - Online orders start `pending` and become `processing` only after verified payment. COD orders start `processing`.
  - "Order placed" and clearing the cart happen only after COD placement or verified payment.
  - Admins can't ship an unpaid online order.
  - `python manage.py expire_unpaid_orders` cancels unpaid online orders older than 30 minutes. **Run it from cron**, for example every 10 minutes.
- **C5, product create.** Product create and update accept `categoryId` and `brandId`. Slugs are generated and made unique. `role=admin` and staff users are treated the same. The admin form shows API errors.
- **C6, reviewer emails.** Public product APIs show reviewers as "First L." only. Email and user id appear only on the admin review endpoint.

Still not done: re-fetching the payment from Razorpay's API (or webhooks) to confirm capture. Today a payment whose verify call never reaches the server is caught only by the expire command.
