# Moda Sweets · مودا شوكليت

Luxury bilingual (AR/EN, RTL/LTR) chocolate e-commerce prototype — React 18 + Vite + Tailwind CSS.

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static build in /dist → deploy to Vercel / Netlify
```

## Structure
- `src/data.js` – products, fillings, box sizes, offers, coupons, blog (seeded into the DB, then edited in `/admin`)
- `src/store.jsx` – language, cart, wishlist, user, orders (localStorage)
- `src/components/` – Layout (header, cart drawer, footer, WhatsApp FAB), UI primitives
- `src/pages/` – Home, Shop, Product, GiftBuilder, Cart, Checkout, Offers, About, Blog, Contact, Account, Track, Policies

## Production integration points
| Feature | Where | Suggested service |
|---|---|---|
| Content | `/admin` → Blog / Offers / Settings | edited in the admin, stored in the DB |
| Payments | `Checkout.jsx › submit` | Cash on delivery + InstaPay transfer, or Paymob for cards |
| Order emails | `server/notify/` | Brevo (300/day free, no domain needed) |
| Database | `server/db.js` | Supabase (or local JSON files while developing) |
| Analytics | `index.html` (gtag snippet) | Google Analytics 4 |
| Instagram feed | `Home.jsx` | Behold.so / IG Graph API |

Edit `CONTACT.whatsapp` in `src/data.js` with the real number. Demo coupons: MODA10, DAILY20, RAMADAN15, EID10.

## Phase 3 — Cart, checkout & payments
`npm run dev` now starts **both** the API (`server/`, port 8787) and Vite (5173, proxies `/api`).

- **Pricing rules** – `src/lib/pricing.js`, shared by browser + server (server recomputes from catalogue; client prices are never trusted).
  Cairo-only areas with per-area fee/ETA · free delivery when total after discount ≥ 1000 EGP.
- **Coupons** – percent / fixed / free-shipping, min order, expiry, first-order-only (checked by phone server-side).
  Demo: `MODA10` (first order) · `DAILY20` (min 80) · `RAMADAN15` (min 300) · `EID10` (min 200) · `SAVE50` (min 500) · `FREESHIP` (min 300).
- **API** – `POST /api/quote`, `POST /api/coupons/validate`, `POST /api/orders`, `GET /api/orders/:id`, `GET /api/orders?userId=`,
  `POST /api/orders/:id/retry`, `POST /api/payments/paymob/webhook`, `GET /api/payments/paymob/return`, `POST /api/payments/mock/complete`.
- **Payments — how the shop actually takes money** (see also *Payments* below):
  - **Cash on delivery** – always on. Order starts as `new`.
  - **InstaPay bank transfer** – the customer transfers the total to the address published in
    **Admin → Settings → InstaPay**, then uploads a photo of the receipt at checkout. Order starts
    as `pending_payment`; the shop opens **Admin → Orders → the order**, looks at the receipt and
    presses *تأكيد استلام التحويل* (confirm) or *رفض* (reject). Confirming moves the order to `new`
    and emails the customer. No gateway, no fees, no keys.
  - **Card / mobile wallet (Paymob)** – `server/paymob.js`, shown at checkout **only when
    `PAYMOB_API_KEY` is really set** (`/api/catalog → payments.card`). With no keys the option is
    hidden rather than faked. Live keys: copy `.env.example` → `.env`, set the two callback URLs in
    the Paymob dashboard. HMAC-SHA512 verified. Without a key the API runs in **mock mode**
    (`/#/pay/mock/:id` simulates success/decline) for development.
- **Orders** stored in `server/db/orders.json` (or Supabase in production). Order emails in `server/notify/`.

## Phase 5 — Auth, account & notifications
Auth lives in `server/auth.js`. It works like NextAuth: the same endpoint names and session shape, and an httpOnly session cookie.
- One way to sign in: **mobile number or email + password** (passwords hashed with scrypt). No email
  confirmation, no SMS codes, no social login — most customers here only have a phone number.
- After sign-in, earlier guest orders with the same verified phone or email are added to the account. The guest wishlist is merged into the account's.
- An order's full details are only shown to its owner or to someone with the link from the confirmation message (which carries a private key). Anyone else sees the status timeline only.
- Account area at `/#/account`: overview, orders (with status timeline and "order again"), wishlist, addresses (Cairo only, one default) and profile (notification settings, password, notification history).
- Notifications in `server/notify/` (email only — this shop never sends SMS, it costs money):
  - Bilingual email templates.
  - Email goes through Brevo, or is saved to a local outbox in development (previewed in `/#/admin`).
  - Each send retries up to 3 times, every attempt is recorded, and the customer's preferences are respected.
- Staff console at `/#/admin` (role-checked server-side): move an order to its next status, which emails the customer (when they gave an email) and shows on their tracking timeline.

## Phase 6 — Content pages
- Content layer `src/lib/content.js` — the seed in `src/content/seed.js` for the first run, then whatever is edited in `/admin` (blog posts, policies, About).
- Bundles are priced server-side (`catalog.bundles`), so client prices can't be spoofed; `freeDelivery` bundles zero the shipping.
- Pages: Offers (daily countdown to Cairo midnight, one-tap coupon apply, Ramadan/Eid bundles), About, Blog list (featured + categories + search) and post (Portable Text, recipe card, TOC, JSON-LD, related), Contact (validated form → `POST /api/contact` → staff email; honeypot + rate limit; WhatsApp, Maps embed, socials), Policies (returns / terms / privacy with TOC).

## Phase 7 — Admin dashboard (`/#/admin`)

**Sign in:** dev default `admin@modasweets.com` / `ModaAdmin#2026`. Set `ADMIN_EMAIL` and `ADMIN_PASSWORD` for production, then change the password from the sidebar.

**Modules:** Dashboard (today's revenue, pending orders, low stock, 30-day chart) · Orders (filters, CSV export, status changes, printable prep slip including gift-box contents) · Products (CRUD, images, stock, visibility) · Gift box (sizes, prices, fillings) · Coupons · Shipping (areas, fees, free-delivery threshold) · Offers and bundles · Reviews (moderation) · Customers (accounts and guests) · Blog · Admin users · Audit log.

**Roles:** `admin` has full access. `staff` can only use Orders, and cannot reopen an order that is delivered or cancelled.

**Security:**
- Separate HttpOnly cookie (`moda.admin`, Path `/api/admin`, SameSite Strict, 12h).
- Every admin route checks the role on the server. Unauthenticated requests get a 404.
- Writes require a CSRF token and a matching Origin.
- Login is rate-limited (per IP and per email).
- Inputs are validated server-side.
- Uploads are checked by magic bytes and limited to 4MB.
- CSV cells are protected against formula injection.

**Audit log:** records every create, edit and delete, every status change, every price change (`*.price_change`), every sign-in and every export.

**Order flow:**
- Cash on delivery starts as `new`; transfers and online payments start as `pending_payment` and become `new` once paid (`POST /api/admin/orders/:id/payment` for transfers, Paymob webhook for cards).
- Admin moves the order through `confirmed → preparing → out_for_delivery → delivered`.
- Each step emails the customer (when they gave an email) and appears on their tracking timeline.
- Stock is reserved when the order is placed and released if it is cancelled.

**Storage:**
- The live catalog is served from `GET /api/catalog`.
- Edits are stored in `server/db/*.json`, seeded from code on the first run.
- Uploads go to `server/uploads` and are served at `/uploads/*`.

## Update — Settings, admin-managed offers, single login, credits
- **Admin → Settings** (`/admin/settings`, admin only, audited `site.update`): address AR/EN, Google Maps link or `lat,lng`, phone, WhatsApp, email, Instagram/Facebook/TikTok, hours AR/EN. One DB record (`settings` id `site`). Contact, footer, map, LocalBusiness JSON-LD, About and the WhatsApp button all read it; empty fields are hidden (address + map hidden until an address is set). Policies use `{email}` / `{whatsapp}` tokens filled from Settings.
- **Offers** are managed only in `/admin/offers` (percent / fixed per unit / bundle price; products or categories; start/end; active). Only active in-range offers show on `/offers` and the homepage (section hidden when none). Discounts are computed server-side in `/api/quote` and at checkout (bundles first, then the best single discount per unit) and shown as “Offer discount”.
- **One login** at `/login`: admin/staff → `/admin`, customers → `/account`. Signup is always `customer`. `/api/admin/*` returns 403 for non-team users. First admin: set `ADMIN_EMAIL` + `ADMIN_PASSWORD` env vars, then promote others from Admin → Users.
- Footer credit text lives in `src/i18n/{ar,en}.json`.

## Deploying (Supabase + Vercel)
1. Supabase → SQL Editor → run `supabase.sql` (creates the `docs` table + public `uploads` bucket).
2. Vercel → import repo (root `moda`), Framework Vite, build `npm run build`, output `dist`. `vercel.json` routes `/api/*` to `api/index.js` (region fra1).
3. Env vars: see `.env.example` (`SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `SESSION_SECRET`, `APP_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, optional Paymob + Brevo email). No SMS provider is used.
4. Optional: copy local data with `npm run migrate` (needs the Supabase vars in `.env`). Otherwise the store seeds itself on first request.
Without `SUPABASE_URL` everything runs on local JSON files exactly as before.

---

## Signing in is a layer, not a page

The store is always the first screen. There is no standalone login page: pressing the account icon
(or *حسابي* on mobile) opens the sign-in dialog **over the shop**, and closing it puts the shopper
straight back to browsing or to their cart.

- `/#/login` (an old bookmark) and `/#/admin` while signed out both land on the shop with the
  dialog already open — nobody is dropped on a bare authentication screen.
- With `?next=/checkout` the dialog opens on the checkout page instead, so a signed-out shopper
  never loses their cart.
- After signing in: staff and admins go to `/admin`, customers to their account, and anyone who was
  heading somewhere specific (`?next=…`) carries straight on there.

## Payments

Two ways to get paid, both free to run:

| Method | What the customer does | What the shop does |
|---|---|---|
| Cash on delivery | pays the courier | nothing — the order is already `new` |
| InstaPay transfer | transfers to the published address, uploads the receipt | opens the order in `/admin` and confirms (or rejects) it |

The InstaPay receipt is shrunk in the browser (max 1400 px, JPEG) and stored **inside the order
record**, so no object storage or extra service is needed. The address itself lives in
**Admin → Settings**; leave it empty and the transfer option simply disappears from checkout.

Card payments through Paymob are wired up and will appear automatically once `PAYMOB_API_KEY` is
set — until then they are hidden, so nobody is sent to a fake gateway.

## Testing

Two automated suites live in `tests/`. Both exit non-zero on any failure.

```bash
npm i
npm run dev                 # API on :8787, site on :5173
python3 tests/api.py        # 127 checks: catalogue, pricing, checkout, auth, admin, security
python3 tests/browser.py    # 143 checks: every page, AR/EN, mobile, SEO, admin UI
```

The browser suite needs Playwright: `pip install playwright && python3 -m playwright install chromium`
(on Linux also `sudo python3 -m playwright install-deps chromium`). Screenshots are written to `tests/shots/`.

Restart the dev server before each run — login rate limiting is held in memory, so a previous
run can trip it and cascade into false failures.

See [`tests/REPORT.md`](tests/REPORT.md) for the last full run: **270 checks, 0 failures**,
including the three bugs that were found and fixed (nested `<form>` on checkout, missing
per-page SEO on Home/Shop/Product, and an empty `alt` on the brand-story image).

To smoke-test the production bundle locally:

```bash
npm run build
npx vite preview --port 4173 --host 0.0.0.0 &   # serves dist/
npm run api                                      # serves /api on :8787
```

Vercel does the same thing: `dist/` is served as static files and `api/index.js` handles `/api/*`.
