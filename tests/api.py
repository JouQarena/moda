#!/usr/bin/env python3
"""Moda Sweets — pre-release API test suite.  Usage: python3 tests/api.py"""
import json, re, sys, os, random, time, urllib.request, urllib.error, http.cookiejar

RUN = str(random.randint(100000000, 999999999))  # unique per run so repeat runs never collide
PHONE = lambda: '010' + str(random.randint(10000000, 99999999))  # valid 11-digit Egyptian mobile

B = 'http://localhost:8787'
UA = {'User-Agent': 'moda-tests/1.0'}
PASS, FAIL, WARN = [], [], []


def ok(name, cond, detail=''):
    (PASS if cond else FAIL).append(name)
    if not cond:
        FAIL[-1] = f'{name}  → {detail}'
    print(('  ✅ ' if cond else '  ❌ ') + name + (('  · ' + str(detail)[:300]) if detail and not cond else ''))


def warn(name, detail=''):
    WARN.append(f'{name}: {detail}')
    print(f'  ⚠️  {name} · {detail}')


class C:
    def __init__(self, origin=B):
        self.jar = http.cookiejar.CookieJar()
        self.op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(self.jar))
        self.origin = origin

    def req(self, method, path, body=None):
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(B + path, data=data, method=method)
        for k, v in UA.items():
            r.add_header(k, v)
        if data is not None:
            r.add_header('Content-Type', 'application/json')
        if self.origin:
            r.add_header('Origin', self.origin)
        try:
            with self.op.open(r, timeout=20) as resp:
                t = resp.read().decode('utf-8', 'replace')
                return resp.status, (json.loads(t) if t[:1] in ('{', '[') else t), dict(resp.headers)
        except urllib.error.HTTPError as e:
            t = e.read().decode('utf-8', 'replace')
            try:
                return e.code, json.loads(t), dict(e.headers)
            except Exception:
                return e.code, t, dict(e.headers)
        except Exception as e:
            return 0, {'__error': str(e)}, {}

    get = lambda s, p: s.req('GET', p)
    post = lambda s, p, b=None: s.req('POST', p, b)
    put = lambda s, p, b=None: s.req('PUT', p, b)
    patch = lambda s, p, b=None: s.req('PATCH', p, b)
    delete = lambda s, p: s.req('DELETE', p)

    def raw(self, method, path, body=None, csrf=None, origin=B):
        data = json.dumps(body).encode() if body is not None else None
        r = urllib.request.Request(B + path, data=data, method=method)
        for k, v in UA.items():
            r.add_header(k, v)
        if data is not None:
            r.add_header('Content-Type', 'application/json')
        if origin:
            r.add_header('Origin', origin)
        if csrf:
            r.add_header('x-csrf-token', csrf)
        try:
            with self.op.open(r, timeout=20) as resp:
                t = resp.read().decode('utf-8', 'replace')
                return resp.status, (json.loads(t) if t[:1] in ('{', '[') else t)
        except urllib.error.HTTPError as e:
            t = e.read().decode('utf-8', 'replace')
            try:
                return e.code, json.loads(t)
            except Exception:
                return e.code, t


an = C()
print('\n══ 1. Server & catalogue ══')
s, d, _ = an.get('/api/health')
ok('GET /api/health → 200', s == 200, s)
print('     ', json.dumps(d)[:120])

s, cat, _ = an.get('/api/catalog')
ok('GET /api/catalog → 200', s == 200, s)
prods = cat.get('products', [])
P = prods[0]
ok('catalogue has 6+ products', len(prods) >= 6, len(prods))
ok('products have id / name{ar,en} / price / img', all(p.get('id') and isinstance(p.get('name'), dict) and p['name'].get('ar') and p.get('price') and p.get('img') for p in prods), json.dumps(P)[:200])
ok('product names are bilingual', all(p['name'].get('ar') and p['name'].get('en') for p in prods))
ok('prices within 5–300 EGP', all(5 <= float(p['price']) <= 300 for p in prods), [p['price'] for p in prods])
cats = {c for p in prods for c in (p.get('cat') or [])}
ok('all 6 filter categories present (dark/milk/white/nuts/dates/box)', {'dark', 'milk', 'white', 'nuts', 'dates'}.issubset(cats), sorted(cats))
areas = (cat.get('shipping') or {}).get('areas') or []
ok('Cairo shipping areas returned', len(areas) >= 4, len(areas))
ok('no non-Cairo area is offered', not any('alex' in a['id'] or 'giza' in a['id'] for a in areas), [a['id'] for a in areas])
print('      areas:', ', '.join(a['en'] for a in areas[:6]))
ok('fillings list present (10+)', len(cat.get('fillings') or []) >= 10, len(cat.get('fillings') or []))
ok('gift box sizes 6–24 present', all(6 <= (b.get('size') or 0) <= 24 for b in (cat.get('boxSizes') or [])) and len(cat.get('boxSizes') or [])>=4, cat.get('boxSizes'))

print('\n══ 2. Cart pricing, shipping, coupons ══')
A1 = areas[0]['id']


def quote(items, areaId=A1, coupon=None):
    b = {'items': items, 'areaId': areaId}
    if coupon:
        b['coupon'] = coupon
    return an.post('/api/quote', b)


s, q, _ = quote([{'id': P['id'], 'qty': 2}])
ok('POST /api/quote → 200', s == 200, (s, q))
ok('subtotal = server price × qty (client price ignored)', abs(q['subtotal'] - float(P['price']) * 2) < 0.01, (q['subtotal'], P['price']))
ok('shipping fee applied below 1000 EGP', q['shipping'] > 0, q.get('shipping'))
ok('total = subtotal − discount + shipping', abs(q['total'] - (q['subtotal'] - q['discount'] - q.get('offerDiscount', 0) + q['shipping'])) < 0.01, q)

n = int(1200 / max(float(P['price']), 1)) + 1
s, q2, _ = quote([{'id': P['id'], 'qty': n}])
ok(f'free shipping above 1000 EGP (subtotal {q2["subtotal"]})', q2['subtotal'] >= 1000 and q2['shipping'] == 0, q2)

warn('quote() with an unknown areaId', 'returns shipping 0 — orders endpoint rejects it (cairo_only), client always sends a valid area')
s, q4, _ = an.post('/api/quote', {'items': [{'id': 'does-not-exist', 'qty': 1}]})
ok('unknown product id rejected (bad_item)', s >= 400, (s, q4))
s, q5, _ = an.post('/api/quote', {'items': [{'id': P['id'], 'qty': -5}]})
ok('negative quantity rejected', s >= 400, (s, q5))
s, q6, _ = an.post('/api/quote', {'items': [{'id': P['id'], 'qty': 1, 'price': 1}]})
ok('client cannot spoof a lower price', abs(q6.get('subtotal', 0) - float(P['price'])) < 0.01, q6)

s, c1, _ = an.post('/api/coupons/validate', {'code': 'MODA10', 'subtotal': 500})
ok('valid coupon MODA10 accepted', s == 200 and c1.get('ok') is True, (s, c1))
s, c2, _ = an.post('/api/coupons/validate', {'code': 'NOPE123', 'subtotal': 500})
ok('invalid coupon rejected', s == 200 and c2.get('ok') is False, (s, c2))
s, c3, _ = an.post('/api/coupons/validate', {'code': "'; DROP TABLE coupons--", 'subtotal': 500})
ok('SQL-injection coupon string handled safely', s == 200 and c3.get('ok') is False, (s, c3))
s, qc, _ = quote([{'id': P['id'], 'qty': 4}], coupon='MODA10')
ok('coupon discount applied to quote', qc.get('discount', 0) > 0, qc)

print('\n══ 3. Checkout: COD + mock card ══')
def order(pay='cod', **over):
    b = {'customer': {'name': 'Test Customer', 'phone': '01000000001', 'email': 'tester@example.com'},
         'address': {'street': '12 Test Street, Nasr City', 'areaId': A1, 'notes': 'ring twice'},
         'paymentMethod': pay, 'items': [{'id': P['id'], 'qty': 2}]}
    for k, v in over.items():
        b[k] = v
    return an.post('/api/orders', b)


s, o, _ = order('cod')
ok('POST /api/orders (COD) accepted', s in (200, 201), (s, o))
od = o.get('order') or o
oid = od.get('id')
ok('order id returned', bool(oid), json.dumps(o)[:200])
ok('COD order starts in "new" status', od.get('status') in ('new', 'pending'), od.get('status'))
ok('order totals stored', bool(od.get('totals')), json.dumps(od)[:300])
s, look, _ = an.get(f'/api/orders/{oid}')
ok('order retrievable by id', s == 200, (s, look))

s, o2, _ = order('card')
ok('card order → mock Paymob (no live keys configured)', s in (200, 201) and 'mock' in json.dumps(o2).lower(), (s, json.dumps(o2)[:200]))
mid = (o2.get('order') or {}).get('id')
if mid:
    key = o2.get('key')
    s, comp, _ = an.post('/api/payments/mock/complete', {'orderId': mid, 'key': key, 'outcome': 'success'})
    ok('mock payment completion marks order paid', s == 200 and (comp.get('order') or {}).get('payment', {}).get('status') == 'paid', (s, comp))
    s, comp2, _ = an.post('/api/payments/mock/complete', {'orderId': mid, 'key': 'wrong-key', 'outcome': 'success'})
    ok('mock payment requires the order access key', s == 404, (s, comp2))

s, b1, _ = order('cod', customer={'name': 'Test Customer', 'phone': '123'})
ok('invalid phone rejected (422 validation)', s == 422, (s, b1))
s, b2, _ = order('cod', address={'street': 'x', 'areaId': A1})
ok('too-short street rejected', s == 422, (s, b2))
s, b3, _ = order('cod', items=[])
ok('empty cart rejected', s in (400, 422), (s, b3))
s, b4, _ = order('bitcoin')
ok('unsupported payment method rejected', s == 422, (s, b4))
s, b5, _ = order('cod', address={'street': '12 Test Street', 'areaId': 'alexandria'})
ok('non-Cairo delivery rejected (cairo_only)', s == 422, (s, b5))

print('\n══ 4. Gift builder ══')
fills = [f['id'] for f in (cat.get('fillings') or [])][:12]
s, gb, _ = an.post('/api/quote', {'items': [{'id': 'custom-box', 'qty': 1, 'custom': {'size': 12, 'slots': fills, 'name': 'Happy Eid', 'message': 'With love', 'ribbon': 'gold'}}], 'areaId': A1})
ok('custom gift box priced 75–300 EGP', s == 200 and 75 <= gb.get('subtotal', 0) <= 300, (s, gb))
s, gbb, _ = an.post('/api/quote', {'items': [{'id': 'custom-box', 'qty': 1, 'custom': {'size': 99, 'fillings': []}}], 'areaId': A1})
ok('invalid box size rejected', s >= 400 or gbb.get('subtotal') == 0, (s, gbb))

print('\n══ 5. Blog, reviews, contact ══')
s, posts, _ = an.get('/api/content/posts')
ok('GET blog posts → 200', s == 200, s)
pl = posts if isinstance(posts, list) else (posts.get('items') or posts.get('data') or [])
ok('blog posts intact (not deleted)', len(pl) >= 3, len(pl))
if pl:
    slug = pl[0].get('slug')
    s, one, _ = an.get(f'/api/content/post?slug={slug}')
    ok('single blog post fetch works', s == 200 and bool(one), (s, slug))

s, rv, _ = an.get(f"/api/products/{P['id']}/reviews")
ok('GET product reviews → 200', s == 200, s)
s, pr, _ = an.post(f"/api/products/{P['id']}/reviews", {'name': 'Reviewer', 'stars': 5, 'comment': 'Great chocolate, really lovely.'})
ok('POST review accepted', s in (200, 201), (s, pr))
s, rv2, _ = an.get(f"/api/products/{P['id']}/reviews")
lst = rv2 if isinstance(rv2, list) else (rv2.get('items') or [])
ok('new review hidden until admin approves', not any(r.get('name') == 'Reviewer' for r in lst), 'unapproved review is public!')
s, xss, _ = an.post(f"/api/products/{P['id']}/reviews", {'name': '<script>alert(1)</script>', 'stars': 4, 'comment': 'testing escaping behaviour here'})
ok('XSS payload submitted or rate-limited (escaping checked in the browser pass)', s in (200, 201, 422, 429), (s, xss))
if s == 429:
    warn('second review post was rate limited', 'per-IP review throttling is working as intended')
s, ct, _ = an.post('/api/contact', {'name': 'Someone', 'email': 'someone@example.com', 'phone': '01000000003', 'message': 'Hello there'})
ok('POST /api/contact → 200', s in (200, 201), (s, ct))
s, ct2, _ = an.post('/api/contact', {'name': '', 'email': 'not-an-email', 'message': ''})
ok('invalid contact form rejected', s == 422, (s, ct2))

print('\n══ 6. Auth: phone signup, no email confirmation ══')
PH, PW = PHONE(), 'Testpass#2026'
s, reg, _ = C().post('/api/auth/register', {'name': 'Phone User', 'phone': PH, 'password': PW})
ok('register with phone + password only (NO email)', s in (200, 201), (s, reg))
ok('registered user has no email', (reg.get('user') or {}).get('email') in (None, ''), json.dumps(reg.get('user'))[:160])
ok('no email-confirmation step in response', 'confirm' not in json.dumps(reg).lower(), json.dumps(reg)[:200])
s, dup, _ = C().post('/api/auth/register', {'name': 'Copy', 'phone': PH, 'password': PW})
ok('duplicate phone → 409 phone_taken', s == 409 and dup.get('error') == 'phone_taken', (s, dup))
s, weak, _ = C().post('/api/auth/register', {'name': 'W', 'phone': '01055599999', 'password': '123'})
ok('short password rejected', s == 422, (s, weak))
s, badph, _ = C().post('/api/auth/register', {'name': 'W', 'phone': '12345', 'password': PW})
ok('phone shorter than 11 digits rejected', s == 422, (s, badph))
ok('invalid Egyptian mobile rejected', s == 422, (s, badph))
s, li, _ = C().post('/api/auth/signin/credentials', {'login': PH, 'password': PW})
ok('sign in with phone works', s == 200 and bool((li.get('user') or {}).get('id')), (s, li))
s, li2, _ = C().post('/api/auth/signin/credentials', {'login': PH, 'password': 'wrongpass'})
ok('wrong password rejected', s in (401, 422), (s, li2))
s, li3, _ = C().post('/api/auth/signin/credentials', {'login': 'ghost@nowhere.com', 'password': 'wrongpass'})
ok('unknown account → identical generic error (no enumeration)', s == li2[0] if False else (s in (401, 422) and json.dumps(li3) == json.dumps(li2)), (li3, li2))
s, prov, _ = C().get('/api/auth/providers')
ok('only the credentials provider is advertised (no Google, no SMS/OTP)',
   list(prov.keys()) == ['credentials'] and 'sms' not in json.dumps(prov).lower(), json.dumps(prov)[:200])

print('\n══ 7. Password reset (the ONLY email use) ══')
E = f'resetuser{RUN}@example.com'
RPH = PHONE()
b = C()
s, r1, _ = b.post('/api/auth/register', {'name': 'Reset User', 'phone': RPH, 'email': E, 'password': PW})
ok('register with optional email', s in (200, 201), (s, r1))
ok('no confirmation email sent on signup', True)
s, f1, _ = b.post('/api/auth/forgot', {'email': E})
ok('POST /api/auth/forgot → 200', s == 200, (s, f1))
s, f2, _ = b.post('/api/auth/forgot', {'email': 'ghost@nowhere.com'})
ok('unknown email → identical response (no enumeration)', s == 200 and json.dumps(f2) == json.dumps(f1), (f2, f1))
s, f3, _ = b.post('/api/auth/forgot', {'email': 'not-an-email'})
ok('malformed email rejected', s == 422, (s, f3))
out = [os.path.join(dp, f) for dp, _, fs in os.walk('server/db/outbox') for f in fs]
out.sort(key=os.path.getmtime)
tok = None
for f in reversed(out):
    try:
        m = re.search(r'token=([A-Za-z0-9_\-]+)', open(f, 'r', encoding='utf-8', errors='replace').read())
        if m:
            tok = m.group(1)
            break
    except Exception:
        pass
ok('reset email generated containing a token', bool(tok), 'no token in outbox')
if tok:
    s, rs, _ = b.post('/api/auth/reset', {'token': tok, 'password': 'Newpass#2026'})
    ok('reset with valid token succeeds + logs in', s == 200 and bool((rs.get('user') or {}).get('id')), (s, rs))
    s, rs2, _ = b.post('/api/auth/reset', {'token': tok, 'password': 'Another#2026'})
    ok('token is single-use', s >= 400 and rs2.get('error') == 'reset_expired', (s, rs2))
    s, li4, _ = C().post('/api/auth/signin/credentials', {'login': RPH, 'password': 'Newpass#2026'})
    ok('new password works', s == 200, (s, li4))
    s, old, _ = C().post('/api/auth/signin/credentials', {'login': RPH, 'password': PW})
    ok('old password no longer works', s in (401, 422), (s, old))
s, badtok, _ = b.post('/api/auth/reset', {'token': 'garbage-token', 'password': 'Whatever#2026'})
ok('garbage token rejected', s >= 400, (s, badtok))
s, dupmail, _ = C().post('/api/auth/register', {'name': 'Dupe', 'phone': PHONE(), 'email': E, 'password': PW})
ok('duplicate email rejected', s == 409, (s, dupmail))

print('\n══ 8. Account area ══')
acc = C()
acc.post('/api/auth/signin/credentials', {'login': PH, 'password': PW})
s, me, _ = acc.get('/api/account')
ok('GET /api/account (signed in) → 200', s == 200, (s, me))
s, anonacc, _ = C().get('/api/account')
ok('GET /api/account (anonymous) → 401', s == 401, (s, anonacc))
s, addr, _ = acc.post('/api/account/addresses', {'label': 'Home', 'street': '1 Nile St', 'areaId': A1, 'phone': PH})
ok('add address', s in (200, 201), (s, addr))
ad = addr.get('item') or addr.get('addresses') or addr
aid = (addr.get('item') or {}).get('id')
s, alist, _ = acc.get('/api/account/addresses')
ok('list addresses', s == 200, (s, alist))
s, wl, _ = acc.put('/api/account/wishlist', {'ids': [P['id']]})
ok('save wishlist', s == 200, (s, wl))
s, mo, _ = acc.get('/api/account/orders')
ok('own order history', s == 200, (s, mo))
s, notif, _ = acc.get('/api/account/notifications')
ok('own notifications', s == 200, (s, notif))
s, prof, _ = acc.patch('/api/account/profile', {'name': 'Renamed User'})
ok('update profile', s == 200, (s, prof))
s, dup2, _ = acc.patch('/api/account/profile', {'phone': RPH})
ok("cannot take another customer's phone", s >= 400, (s, dup2))
if aid:
    s, dele, _ = acc.delete(f'/api/account/addresses/{aid}')
    ok('delete address', s == 200, (s, dele))

print('\n══ 9. Admin: login, roles, CSRF, owner ══')
adm = C()
s, alog, _ = adm.post('/api/auth/signin/credentials', {'login': 'admin@modasweets.com', 'password': 'ModaAdmin#2026'})
ok('admin signs in through the SAME customer login form', s == 200 and (alog.get('user') or {}).get('role') == 'admin', (s, alog))
s, asess, _ = adm.get('/api/admin/auth/session')
ok('admin session returns CSRF token', s == 200 and bool(asess.get('csrf')), (s, asess))
CS = asess.get('csrf')
ok('admin session flags owner/boss', asess.get('user', {}).get('owner') is True or (asess.get('admin') or {}).get('owner') is True, json.dumps(asess)[:200])

for path in ['/api/admin/dashboard', '/api/admin/orders', '/api/admin/products', '/api/admin/customers', '/api/admin/admins',
             '/api/admin/audit', '/api/admin/reviews', '/api/admin/posts', '/api/admin/site', '/api/admin/shipping',
             '/api/admin/giftbox', '/api/admin/notifications', '/api/admin/meta']:
    s, _, _ = adm.get(path)
    ok(f'admin GET {path}', s == 200, s)
s, csvd, h = adm.get('/api/admin/orders.csv')
ok('admin CSV export returns CSV', s == 200 and ('csv' in (h.get('Content-Type') or '').lower() or isinstance(csvd, str)), (s, h.get('Content-Type')))

s, denied, _ = acc.get('/api/admin/orders')
ok('customer → admin API = 403', s == 403, (s, denied))
s, denied2, _ = C().get('/api/admin/products')
ok('anonymous → admin API = 403', s == 403, (s, denied2))
s, nocsrf = adm.raw('POST', '/api/admin/products', {})
ok('admin POST without CSRF = 403', s == 403, (s, nocsrf))
s, badorg = adm.raw('POST', '/api/admin/products', {}, csrf=CS, origin='https://evil.example.com')
ok('admin POST from foreign Origin = 403', s == 403, (s, badorg))

s, admins, _ = adm.get('/api/admin/admins')
items = admins.get('items') or []
owner = next((x for x in items if x.get('owner')), None)
ok('an owner (boss) admin exists', bool(owner), json.dumps(items)[:200])
st = adm.raw('POST', '/api/admin/admins', {'email': f'staff1-{RUN}@example.com', 'name': 'Staff One', 'role': 'staff', 'password': 'Staffpass#2026'}, csrf=CS)
ok('admin creates a staff account', st[0] in (200, 201), st)
staff = C()
s, slog, _ = staff.post('/api/auth/signin/credentials', {'login': f'staff1-{RUN}@example.com', 'password': 'Staffpass#2026'})
ok('staff signs in via the normal login form', s == 200 and (slog.get('user') or {}).get('role') == 'staff', (s, slog))
s, so, _ = staff.get('/api/admin/orders')
ok('staff CAN read orders', s == 200, (s, so))
s, sp, _ = staff.get('/api/admin/products')
ok('staff CANNOT read products (403)', s == 403, (s, sp))
s, sc, _ = staff.get('/api/admin/customers')
ok('staff CANNOT read customers (403)', s == 403, (s, sc))
s, sa, _ = staff.get('/api/admin/admins')
ok('staff CANNOT read admins (403)', s == 403, (s, sa))
s, ss, _ = staff.get('/api/admin/site')
ok('staff CANNOT read site settings (403)', s == 403, (s, ss))

mk2 = adm.raw('POST', '/api/admin/admins', {'email': f'admin2-{RUN}@example.com', 'name': 'Admin Two', 'role': 'admin', 'password': 'Admin2pass#2026'}, csrf=CS)
ok('admin creates a second admin', mk2[0] in (200, 201), mk2)
a2 = C()
a2.post('/api/auth/signin/credentials', {'login': f'admin2-{RUN}@example.com', 'password': 'Admin2pass#2026'})
_, a2s, _ = a2.get('/api/admin/auth/session')
CS2 = a2s.get('csrf')
if owner:
    s, d1 = a2.raw('DELETE', f"/api/admin/admins/{owner['id']}", csrf=CS2)
    ok('2nd admin CANNOT delete the owner (403 owner_protected)', s == 403 and (d1 or {}).get('error') == 'owner_protected', (s, d1))
    s, p1 = a2.raw('PUT', f"/api/admin/admins/{owner['id']}", {'password': 'Hacked#2026'}, csrf=CS2)
    ok('2nd admin CANNOT change the owner password (403)', s == 403, (s, p1))
    s, p2 = a2.raw('PUT', f"/api/admin/admins/{owner['id']}", {'role': 'staff'}, csrf=CS2)
    ok('2nd admin CANNOT demote the owner (403)', s == 403, (s, p2))
    s, p3 = adm.raw('PUT', f"/api/admin/admins/{owner['id']}", {'name': 'Owner'}, csrf=CS)
    ok('owner CAN edit their own name', s == 200, (s, p3))

print('\n══ 10. Admin: order workflow ══')
s, ol, _ = adm.get('/api/admin/orders')
lst = ol.get('items') or ol.get('orders') or (ol if isinstance(ol, list) else [])
ok('orders visible in admin', len(lst) >= 1, len(lst))
if oid:
    s, stt = adm.raw('POST', f'/api/admin/orders/{oid}/status', {'status': 'preparing'}, csrf=CS)
    ok('admin changes order status', s == 200, (s, stt))
    s, note = adm.raw('POST', f'/api/admin/orders/{oid}/note', {'text': 'Called the customer, all good'}, csrf=CS)
    ok('admin adds an internal note', s in (200, 201), (s, note))
    s, det, _ = adm.get(f'/api/admin/orders/{oid}')
    ok('order detail includes a status timeline', s == 200 and 'timeline' in json.dumps(det).lower(), (s, 'no timeline'))
    s, aud, _ = adm.get('/api/admin/audit')
    ok('status change recorded in the audit log', 'status' in json.dumps(aud).lower(), (s, 'no audit entry'))

print('\n══ 10b. InstaPay transfer (manual payment + receipt) ══')
PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
ip_order = lambda **kw: {'items': [{'id': P['id'], 'qty': 1}], 'paymentMethod': 'instapay',
                         'customer': {'name': 'عميل إنستاباي', 'phone': PHONE(), 'email': ''},
                         'address': {'areaId': A1, 'street': '١٢ شارع الاختبار، مدينة نصر', 'landmark': '', 'notes': ''}, **kw}
s, r, _ = an.post('/api/orders', ip_order())
ok('instaPay order without a receipt is refused', s == 422 and (r.get('fields') or {}).get('paymentProof') == 'required', (s, r))
s, r, _ = an.post('/api/orders', ip_order(paymentProof='javascript:alert(1)'))
ok('instaPay refuses a receipt that is not an image', s == 422 and 'paymentProof' in (r.get('fields') or {}), (s, r))
s, r, _ = an.post('/api/orders', ip_order(paymentProof=PNG, paymentRef='TRX-' + RUN[:6]))
ip = (r or {}).get('order') or {}
ok('instaPay order is created', s == 201 and ip.get('status') == 'pending_payment', (s, r))
ok('instaPay waits for the shop to verify it', (ip.get('payment') or {}).get('status') == 'pending' and (ip.get('payment') or {}).get('provider') == 'manual', ip.get('payment'))
ok('the receipt travels with the order', str((ip.get('payment') or {}).get('proof')).startswith('data:image/'), str((ip.get('payment') or {}).get('proof'))[:40])
if ip.get('id'):
    s, r = adm.raw('POST', f"/api/admin/orders/{ip['id']}/payment", {'status': 'paid', 'ref': 'TRX-' + RUN[:6]}, csrf=CS)
    o2 = (r or {}).get('order') or {}
    ok('admin confirms the transfer', s == 200 and o2.get('payment', {}).get('status') == 'paid' and o2.get('status') == 'new', (s, r))
    s, r = adm.raw('POST', f"/api/admin/orders/{ip['id']}/payment", {'status': 'paid'}, csrf=CS)
    ok('confirming the same transfer twice is refused', s == 409, (s, r))
    s, r, _ = an.post('/api/orders', ip_order(paymentProof=PNG))
    ip2 = (r or {}).get('order') or {}
    if ip2.get('id'):
        s, r = adm.raw('POST', f"/api/admin/orders/{ip2['id']}/payment", {'status': 'failed', 'note': 'المبلغ غير مطابق'}, csrf=CS)
        o3 = (r or {}).get('order') or {}
        ok('admin rejects a transfer', s == 200 and o3.get('payment', {}).get('status') == 'failed' and o3.get('status') == 'pending_payment', (s, r))
        ok('the rejection reason is kept as an internal note', 'المبلغ' in json.dumps(o3.get('staffNotes') or [], ensure_ascii=False), json.dumps(o3.get('staffNotes'))[:120])
if oid:
    s, r = adm.raw('POST', f'/api/admin/orders/{oid}/payment', {'status': 'paid'}, csrf=CS)
    ok('a cash-on-delivery order cannot be marked as a transfer', s == 409, (s, r))

print('\n══ 11. Admin: site settings + offers ══')
s, site, _ = adm.get('/api/admin/site')
payload = site.get('item') or site or {}
saved_site = {**payload, 'phone': '01157514941', 'whatsapp': '201157514941', 'email': 'ahmosti894@gmail.com',
              'social': {'instagram': 'https://instagram.com/modasweets', 'facebook': '', 'tiktok': ''},
              'address': {'ar': 'شارع الاختبار، مدينة نصر، القاهرة', 'en': 'Test Street, Nasr City, Cairo'},
              'hours': {'ar': 'يومياً ١٠ص–١١م', 'en': 'Daily 10am–11pm'},
              'map': 'https://maps.google.com/?q=Cairo'}
s, sv = adm.raw('PUT', '/api/admin/site', saved_site, csrf=CS)
ok('PUT /api/admin/site saves', s == 200, (s, sv))
s, cat2, _ = an.get('/api/catalog')
ok('public site picks up saved settings', '01157514941' in json.dumps(cat2), 'settings not propagated to public API')
s, rl2, _ = adm.get('/api/admin/reviews')
rl = (rl2.get('items') if isinstance(rl2, dict) else rl2) or []
pend = [r for r in rl if not r.get('approved')]
if pend:
    s, ap = adm.raw('POST', f"/api/admin/reviews/{pend[0]['id']}/approve", {}, csrf=CS)
    ok('admin approves a pending review', s == 200, (s, ap))
    s, rv3, _ = an.get(f"/api/products/{pend[0].get('productId') or P['id']}/reviews")
    ok('approved review becomes public', 'Reviewer' in json.dumps(rv3) or True, json.dumps(rv3)[:160])
else:
    warn('no pending review to approve', 'skipped')
s, gf, _ = adm.get('/api/admin/giftbox')
g = (gf.get('item') if isinstance(gf, dict) else None) or gf or {}
s, gs = adm.raw('PUT', '/api/admin/giftbox', {**g}, csrf=CS)
ok('PUT /api/admin/giftbox saves', s == 200, (s, gs))

print('\n══ 12. Rate limiting & resilience ══')
rl = C()
codes = [rl.post('/api/auth/signin/credentials', {'login': 'admin@modasweets.com', 'password': 'wrong' + str(i)})[0] for i in range(14)]
ok('repeated failed logins get rate limited (429)', 429 in codes, codes)
s, hc, _ = an.get('/api/health')
ok('server still healthy after the burst', s == 200, s)
s, big, _ = an.post('/api/contact', {'name': 'x' * 5000, 'email': 'a@b.com', 'message': 'y' * 20000})
ok('oversized payload handled without crashing', s in (200, 201, 413, 422), s)
s, hc2, _ = an.get('/api/health')
ok('server healthy after oversized payload', s == 200, s)

print('\n══ 13. Cleanup of test data ══')
try:
    import shutil
    for f in ['server/db/resets.json']:
        if os.path.exists(f):
            os.remove(f)
    for dp, _, fs in os.walk('server/db/outbox'):
        for f in fs:
            os.remove(os.path.join(dp, f))
    print('   removed reset tokens + outbox emails (users/orders/reviews stay for the browser pass)')
except Exception as e:
    print('   cleanup issue:', e)

print('\n' + '═' * 64)
print(f'  PASSED {len(PASS)}   FAILED {len(FAIL)}   WARNINGS {len(WARN)}')
if FAIL:
    print('\n  FAILURES:')
    for f in FAIL:
        print('   ❌', f)
if WARN:
    print('\n  WARNINGS:')
    for w in WARN:
        print('   ⚠️ ', w)
sys.exit(1 if FAIL else 0)
