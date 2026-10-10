# Moda Sweets — test report

## Live site run — 2026-10-11 · https://moda-sweets.vercel.app

Result: **76 checks passed, 0 failed** (`python3 tests/live.py`).

Everything a shopper does works on the deployed site: all 17 pages, filters, cart, the MODA10
coupon, a real COD order (order number issued), signup with mobile + optional email, sign-in
with the mobile number, forgot-password, the contact form, AR/EN, mobile with no horizontal
scroll, and SEO tags. No JavaScript errors and no unexpected failed requests.

Two things are intentionally still blank because the shop's details have not been entered yet:
the floating WhatsApp button, the footer contact block, the map and the shop fields inside
`LocalBusiness` JSON-LD all stay hidden until **Admin → Settings** is filled in.

**Google sign-in button** — fixed during this run: the button was shown unconditionally, so with no
`GOOGLE_CLIENT_ID` a customer clicking it hit `google_not_configured`. `/api/auth/providers` now
returns `google.enabled`, and the sign-in page only renders the button when it is true
(always true in dev, where a mock account is used). Verified both states in the browser.

The `/admin` gate is also verified: an anonymous visitor is bounced to `/#/login?next=/admin`.

---



Date of run: 2026-10-10 · branch state: ready for release

## How to re-run

```bash
npm i
npm run dev                 # API on :8787, site on :5173
python3 tests/api.py        # 127 API checks
python3 tests/browser.py    # 143 browser checks (needs: pip install playwright && python3 -m playwright install chromium)
```

Both suites exit non-zero if anything fails. Screenshots land in `tests/shots/`.
Restart the dev server before each run — rate limiting is in-memory and a previous run can trip it.

## Result

| Suite | Passed | Failed | Warnings |
|---|---|---|---|
| `tests/api.py` | **127** | 0 | 1 |
| `tests/browser.py` | **143** | 0 | 1 |
| Production build smoke test | **15 pages + admin login** | 0 | 0 |

Total: **270 automated checks, 0 failures.**

## What was verified

**Catalogue & pricing** — products, bilingual names, 6 filter categories, Cairo-only areas,
5–300 EGP prices, free shipping above 1000 EGP, a client cannot spoof a lower price
(prices are resolved server-side), coupon validation incl. SQL-injection strings.

**Checkout** — COD order end-to-end, mock card payment + access-key check, validation
rejects bad phone / short street / empty cart / unknown payment method / non-Cairo area.

**Gift builder** — custom box priced 75–300 EGP, invalid size rejected.

**Auth (the new rules)** —
- signup with phone + password only, email optional, zero confirmation steps
- duplicate phone → 409 `phone_taken`
- login with either the mobile number or the email
- identical error for unknown accounts (no user enumeration)
- password reset: link generated, single-use, expires, old password stops working,
  unknown email returns the same response
- no SMS / OTP provider left anywhere

**Account area** — order history, tracking, wishlist, addresses, profile; cannot take
another customer's phone number.

**Admin & security** —
- admin signs in through the same customer login form and lands on `/admin`
- staff can read orders only; customers and anonymous visitors get 403 on every admin API
- CSRF token required; foreign `Origin` rejected
- the owner (boss) cannot be deleted, demoted or have their password changed by another admin
  (403 `owner_protected`) — verified over the API and in the UI (`👑` badge, no delete control)
- audit log records status changes; CSV export works
- rate limiting on login, order creation and reviews

**Pages** — all 17 routes render in Arabic; RTL→LTR toggle works; footer credit
`تطوير وتصميم: يوسف · 01157514941` present in AR and EN with a `tel:` link;
floating WhatsApp uses 201157514941; contact details come from Admin → Settings.

**Mobile (390×844)** — no horizontal overflow on home, shop, product, gift builder,
cart, checkout, contact, about, login, admin.

**SEO** — title, meta description, Open Graph, favicons, JSON-LD.
`LocalBusiness` is emitted on the Contact page and reads its phone/address/hours
from the settings the admin filled in. Home, Shop and Product now emit their own
title/description and `Organization` / `Product` schema.

**Console** — no JavaScript errors and no unexpected failed requests across the whole run.

## Bugs found and fixed during this run

1. **Nested `<form>` on the checkout page** — the order summary (with the coupon field) was
   rendered inside the checkout `<form>`. Nested forms are invalid HTML and browsers drop the
   inner one, so the coupon field was unreliable. Changed the coupon wrapper to a `<div>`
   with a click handler; Enter still applies the code. (`src/pages/Checkout.jsx`)
2. **No per-page SEO on Home / Shop / Product** — these three pages had no `<Seo>`, so every
   page shared the title from `index.html` and no `Product` / `Organization` structured data
   was emitted. Added. (`src/pages/Home.jsx`, `Shop.jsx`, `Product.jsx`)
3. **Brand-story image had an empty `alt`** — now described in both languages.
   (`src/pages/Home.jsx`)

## Known, accepted behaviour

1. **`POST /api/quote` with an unknown `areaId` returns `shipping: 0`** instead of an error.
   The orders endpoint rejects it (`422 cairo_only`), and the client always sends a valid
   area, so this cannot be reached in normal use.
2. **Unknown URLs fall back to the homepage** — there is no 404 page. Deliberate: the shop is
   small and a wrong link shouldn't show a dead end.
3. **Test-only warning in `browser.py`** — after a coupon is applied, the input is replaced by
   the applied-coupon row, so the "invalid coupon" step has to remove it first. Not an app issue.
4. **The dev default admin password** (`ModaAdmin#2026`) applies only when `ADMIN_PASSWORD`
   is unset and the app is not in production mode. On Vercel you set it yourself.

## Email: Brevo (no domain needed)

Resend's `onboarding@resend.dev` sender can only deliver to the address you signed up to Resend
with, so it cannot be used for real customer password resets without buying and verifying a domain.

Brevo is now supported as an alternative: 300 emails a day free, and it can send from a confirmed
Gmail address, so no domain is required. Set `EMAIL_PROVIDER=brevo`, `BREVO_API_KEY=xkeysib-…` and
`MAIL_FROM=Moda Sweets <yourname@gmail.com>`, then confirm that Gmail under Brevo → Senders & IPs.

Verified with a mocked transport: the request goes to `https://api.brevo.com/v3/smtp/email` with the
`api-key` header, the sender parsed from `MAIL_FROM`, and the reset link present in the HTML.
`EMAIL_PROVIDER=resend` still works if you add a domain later.

## Before you deploy

1. Fill in every `<...>` placeholder in `vercel.env` and paste it into Vercel.
2. Run `npm run migrate` once, after the Vercel env vars are set.
3. After the first deploy, set `APP_URL` to the real Vercel URL and redeploy —
   password-reset links are built from it.
4. Log in with your admin email, then **Admin → Settings** and fill in the address, phone,
   WhatsApp and socials; the address block and map stay hidden until you do.
