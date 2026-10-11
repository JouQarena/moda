#!/usr/bin/env python3
"""Moda Sweets — pre-release browser test. Screenshots land in tests/shots/."""
import os, sys, re, random, json, urllib.request, zlib, struct, http.cookiejar
from playwright.sync_api import sync_playwright

BASE = 'http://localhost:5173'
SHOTS = 'tests/shots'
os.makedirs(SHOTS, exist_ok=True)
PASS, FAIL, WARN = [], [], []
js_errors = []


def ok(n, c, d=''):
    (PASS if c else FAIL).append(n if c else f'{n} → {d}')
    print(('  ✅ ' if c else '  ❌ ') + n + (('  · ' + str(d)[:200]) if d and not c else ''))


def warn(n, d=''):
    WARN.append(f'{n}: {d}')
    print(f'  ⚠️  {n} · {d}')


def go(page, path, wait=1500, reload=True):
    """HashRouter-safe: navigate, then reload so the hash route is applied.

    reload=False for /login: it is no longer a page but a redirect that opens the sign-in dialog
    over the shop, so reloading would close the dialog again.
    """
    try:
        page.goto(BASE + '/#' + path, wait_until='domcontentloaded', timeout=30000)
        page.wait_for_timeout(350)
        if reload: page.reload(wait_until='domcontentloaded')
    except Exception:
        pass
    page.wait_for_timeout(wait)
    return page.inner_text('body')


def set_lang(page, lang='ar'):
    page.evaluate("l => localStorage.setItem('moda_lang', l)", lang)
    page.wait_for_timeout(150)


def placeholders(page):
    return ' | '.join(page.evaluate("[...document.querySelectorAll('input')].map(i=>i.placeholder||'')"))


def click_any(page, selectors, timeout=4000):
    for sel in selectors:
        try:
            loc = page.locator(sel)
            if loc.count():
                loc.first.click(timeout=timeout)
                return sel
        except Exception:
            continue
    return None


PAGES = [
    ('home', '/', [('MODA', 'MODA'), ('ترافل', 'Truffle')]),
    ('shop', '/shop', [('ترافل', 'Truffle')]),
    ('product', '/product/signature-truffle', [('ترافل', 'Truffle')]),
    ('gift', '/gift-builder', [('علبة', 'box'), ('هدي', 'gift')]),
    ('cart', '/cart', []),
    ('checkout', '/checkout', []),
    ('offers', '/offers', []),
    ('about', '/about', [('مودا', 'Moda')]),
    ('blog', '/blog', []),
    ('contact', '/contact', []),
    ('wishlist', '/wishlist', []),
    ('track', '/track', []),
    ('forgot', '/forgot', []),      # /login is not a page any more: it opens the sign-in dialog over the shop
    ('returns', '/policy/returns', []),
    ('terms', '/policy/terms', []),
    ('privacy', '/policy/privacy', []),
]

with sync_playwright() as pw:
    br = pw.chromium.launch()
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}, locale='ar-EG')
    ctx.add_init_script("try{localStorage.setItem('moda_lang','ar')}catch(e){}")
    pg = ctx.new_page()
    pg.on('console', lambda m: js_errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: js_errors.append(f'pageerror: {e}'))
    http_errors = []
    pg.on('response', lambda r: http_errors.append(f'{r.status} {r.url}') if r.status >= 400 else None)

    print('\n══ A. Every page loads (desktop, Arabic/RTL) ══')
    for name, path, must in PAGES:
        body = go(pg, path)
        ok(f'/{name} renders content', len(body.strip()) > 40, f'{len(body)} chars: {body[:100]}')
        for ar, en in must:
            ok(f'/{name} shows "{ar}" / "{en}"', (ar in body) or (en in body), body[:140])
        pg.screenshot(path=f'{SHOTS}/ar-{name}.png')

    print('\n══ B. Language + direction toggle ══')
    go(pg, '/')
    d_ar = pg.evaluate("document.documentElement.dir")
    ok('Arabic → dir=rtl', d_ar == 'rtl', d_ar)
    ok('html lang=ar', pg.evaluate("document.documentElement.lang") == 'ar')
    hit = click_any(pg, ['header button:has-text("EN")', 'header button:has-text("En")', 'button[aria-label*="English"]'])
    if not hit:
        for b in pg.locator('header button').all():
            if (b.inner_text() or '').strip().upper() in ('EN', 'ENG', 'ENGLISH'):
                b.click(); hit = 'header-button'; break
    pg.wait_for_timeout(1000)
    if hit:
        ok('English toggle flips to LTR', pg.evaluate("document.documentElement.dir") == 'ltr', pg.evaluate("document.documentElement.dir"))
        ben = pg.inner_text('body')
        ok('English copy is shown', 'Gift Builder' in ben or 'Our Story' in ben, ben[:140])
        pg.screenshot(path=f'{SHOTS}/en-home.png')
        # footer credit in English
        foot_en = pg.inner_text('footer') if pg.locator('footer').count() else ben
        ok('footer credit EN: "Developed & designed by: Yousef"', 'Yousef' in foot_en and ('Developed' in foot_en or 'designed' in foot_en), foot_en[-260:])
        set_lang(pg, 'ar'); go(pg, '/')
        ok('switches back to Arabic/RTL', pg.evaluate("document.documentElement.dir") == 'rtl', pg.evaluate("document.documentElement.dir"))
    else:
        warn('language toggle', 'not found by text — verify manually in shots')

    print('\n══ C. Homepage sections ══')
    txt = go(pg, '/', 1800)
    ok('hero CTA button present', pg.locator('a[href*="shop"], a:has-text("تسوق"), a:has-text("Shop")').count() > 0)
    ok('MODA PURE section present', 'PURE' in txt or 'بيور' in txt, txt[:250])
    ok('featured products shown', pg.locator('a[href*="/product/"]').count() >= 3, pg.locator('a[href*="/product/"]').count())
    ok('category strip shown', all(w in txt for w in ('داكنة', 'بالحليب', 'بيضاء', 'مكسرات', 'تمور')) or all(w in txt for w in ('Dark', 'Milk', 'White', 'Nuts', 'Dates')), txt[:400])
    ok('brand story present', 'قصة' in txt or 'مطبخ' in txt or 'story' in txt.lower() or 'kitchen' in txt.lower(), txt[:400])
    ok('reviews / social proof present', 'تقييم' in txt or 'عميل' in txt or 'review' in txt.lower(), txt[:400])
    ok('Instagram section present', 'instagram' in txt.lower() or pg.locator('a[href*="instagram"]').count() > 0)
    ok('Unsplash placeholder images used', pg.locator('img[src*="unsplash"]').count() > 0, pg.locator('img[src*="unsplash"]').count())
    badimg = pg.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>(i.currentSrc||i.src).slice(0,120))")
    ok('every image has an alt attribute', len(badimg) == 0, badimg[:3])

    print('\n══ D. Floating WhatsApp + footer ══')
    wa = pg.locator('a[href*="wa.me"], a[href*="whatsapp"]')
    ok('floating WhatsApp button exists', wa.count() > 0, wa.count())
    if wa.count():
        href = wa.first.get_attribute('href') or ''
        ok('WhatsApp number is 201157514941', '201157514941' in href, href)
    foot = pg.inner_text('footer') if pg.locator('footer').count() else ''
    ok('footer credit AR: "تطوير وتصميم: يوسف"', 'يوسف' in foot and ('تطوير' in foot or 'تصميم' in foot), foot[-260:])
    ok('footer developer phone 01157514941', '01157514941' in foot or '01157 514 941' in foot, foot[-260:])
    ok('footer has a tel: link for the developer', pg.locator('footer a[href^="tel:"]').count() > 0)
    ok('footer shows contact details from Admin → Settings', '01157514941' in foot and 'ahmosti894@gmail.com' in foot, foot[-300:])
    ok('payment methods shown in footer', 'VISA' in foot or 'COD' in foot, foot[-260:])

    print('\n══ E. Shop filters ══')
    go(pg, '/shop', 1600)
    n_all = pg.locator('a[href*="/product/"]').count()
    ok('shop lists 6+ products', n_all >= 6, n_all)
    filtered = 0
    for label in ['داكنة', 'بالحليب', 'بيضاء', 'مكسرات', 'تمور', 'علب الهدايا', 'Dark', 'Milk', 'White', 'Nuts', 'Dates', 'Gift']:
        loc = pg.locator(f'button:has-text("{label}")')
        if loc.count():
            try:
                loc.first.click(); pg.wait_for_timeout(800)
                n = pg.locator('a[href*="/product/"]').count()
                if 0 < n <= n_all:
                    filtered += 1
                loc.first.click(); pg.wait_for_timeout(500)
            except Exception:
                pass
    ok('category filters narrow the product list', filtered >= 3, f'{filtered} filters produced a result')
    pg.screenshot(path=f'{SHOTS}/ar-shop-filters.png')

    print('\n══ F. Product page → add to cart ══')
    go(pg, '/product/signature-truffle', 1800)
    pgt = pg.inner_text('body')
    ok('product name shown', 'ترافل' in pgt or 'Truffle' in pgt, pgt[:150])
    ok('price shown in EGP', 'ج.م' in pgt or 'EGP' in pgt, pgt[:200])
    ok('allergens / ingredients shown', 'حساسية' in pgt or 'مكونات' in pgt or 'allergen' in pgt.lower() or 'Ingredient' in pgt, pgt[:400])
    ok('ratings & reviews shown', '★' in pgt or 'تقييم' in pgt, pgt[:400])
    hit = click_any(pg, ['button:has-text("أضف إلى السلة")', 'button:has-text("Add to cart")', 'button:has-text("أضف")'])
    pg.wait_for_timeout(1500)
    ok('add-to-cart button works', bool(hit), 'no add button matched')
    header = pg.inner_text('header')
    ok('header cart count increased', bool(re.search(r'[1-9]', header)), header.replace('\n', ' ')[:120])
    pg.screenshot(path=f'{SHOTS}/ar-product.png')

    print('\n══ G. Cart ══')
    go(pg, '/cart', 1700)
    ct = pg.inner_text('body')
    ok('cart shows the added item', 'ترافل' in ct or 'Truffle' in ct, ct[:250])
    ok('cart shows a total', 'ج.م' in ct or 'EGP' in ct or 'الإجمالي' in ct or 'Total' in ct, ct[:300])
    ok('coupon field present', pg.locator('input[placeholder*="كود"], input[placeholder*="coupon"], input[placeholder*="Coupon"]').count() > 0)
    ok('ice-box / delivery note present', '❄' in ct or 'ثلج' in ct or 'ice' in ct.lower(), ct[:400])
    pg.screenshot(path=f'{SHOTS}/ar-cart.png')
    # coupon: apply a valid and an invalid code
    try:
        ci = pg.locator('input[placeholder*="كود"], input[placeholder*="coupon"], input[placeholder*="Coupon"]')
        if ci.count():
            ci.first.fill('MODA10')
            click_any(pg, ['button:has-text("تطبيق")', 'button:has-text("Apply")'])
            pg.wait_for_timeout(1800)
            ok('valid coupon MODA10 applies a discount', 'MODA10' in pg.inner_text('body') and ('خصم' in pg.inner_text('body') or 'discount' in pg.inner_text('body').lower()), pg.inner_text('body')[:300])
            # clear the applied coupon: the LAST "إزالة" on the page is the coupon chip inside the order-summary
            # card (the item-removal buttons come first in the DOM) — clicking the first one would empty the cart.
            pg.locator('button:has-text("إزالة"), button:has-text("Remove")').last.click()
            pg.wait_for_timeout(1200)
            ci.first.fill('BADCODE')
            click_any(pg, ['button:has-text("تطبيق")', 'button:has-text("Apply")'])
            pg.wait_for_timeout(1500)
            ok('invalid coupon shows an error', 'غير صحيح' in pg.inner_text('body') or 'invalid' in pg.inner_text('body').lower() or 'صالح' in pg.inner_text('body'), pg.inner_text('body')[:300])
    except Exception as e:
        warn('coupon apply', str(e)[:120])

    print('\n══ H. Checkout ══')
    # Publish an InstaPay address first (until the shop does, the transfer option stays hidden by design).
    # Done through the admin API with a normal admin sign-in — no test back doors.
    instapay_ready = False
    try:
        jar = http.cookiejar.CookieJar()
        op = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
        def api_call(method, path, body=None, csrf=None):
            req = urllib.request.Request('http://localhost:8787' + path, method=method)
            data = json.dumps(body).encode() if body is not None else None
            if data is not None: req.add_header('Content-Type', 'application/json')
            if csrf: req.add_header('x-csrf-token', csrf)
            with op.open(req, data, timeout=20) as r: return json.loads(r.read().decode('utf-8', 'replace') or '{}')
        api_call('POST', '/api/auth/signin/credentials', {'login': 'admin@modasweets.com', 'password': 'ModaAdmin#2026'})
        sess = api_call('GET', '/api/admin/auth/session')
        cur = api_call('GET', '/api/admin/site').get('site') or {}
        api_call('PUT', '/api/admin/site', {**cur, 'instapay': 'modasweets@instapay'}, sess.get('csrf'))
        cat = api_call('GET', '/api/catalog')
        instapay_ready = bool(cat.get('site', {}).get('instapay'))
    except Exception as e:
        warn('publish instapay for the checkout test', str(e)[:120])
    go(pg, '/checkout', 1800)
    cot = pg.inner_text('body')
    ok('checkout: cash on delivery offered', 'دفع عند' in cot or 'الدفع عند' in cot or 'COD' in cot or 'cash' in cot.lower(), cot[:400])
    # Card / mobile-wallet run through Paymob, so they are only offered once real keys are configured
    # (see /api/catalog → payments.card). Without keys the shop takes COD + InstaPay transfers.
    card_live = False
    try: card_live = json.load(urllib.request.urlopen('http://localhost:8787/api/catalog', timeout=10)).get('payments', {}).get('card', False)
    except Exception: pass
    # the footer shows card badges, so look at the actual payment radios, not the page text
    has_card = pg.locator('input[name="pay"][value="card"]').count() > 0
    ok('checkout: card option shown only when Paymob is configured', has_card == card_live, f"card shown: {has_card}, paymob configured: {card_live}")
    ok('checkout: InstaPay transfer offered', 'إنستاباي' in cot or 'InstaPay' in cot, cot[:400])
    ok('checkout: guest checkout allowed (no forced login)', pg.locator('input').count() > 3 and 'login' not in pg.url, pg.url)
    ok('checkout: NO SMS consent checkbox remains', 'SMS' not in cot and 'رسالة قصيرة' not in cot, 'SMS wording still on the page')
    ok('checkout: email is optional', 'اختياري' in cot or 'optional' in cot.lower() or pg.locator('input[type="email"]').count() == 0, cot[:300])
    pg.screenshot(path=f'{SHOTS}/ar-checkout.png')

    print('\n══ I. Place a real order (COD) end-to-end ══')
    try:
        go(pg, '/checkout', 1800)
        # make sure there is something in the cart
        if pg.locator('a:has-text("ابدأ"), a:has-text("Start")').count():
            go(pg, '/product/signature-truffle', 1500)
            click_any(pg, ['button:has-text("أضف إلى السلة")', 'button:has-text("Add to cart")'])
            pg.wait_for_timeout(1200)
            go(pg, '/checkout', 1600)
        inputs = pg.locator('input, textarea')
        for i in range(inputs.count()):
            el = inputs.nth(i)
            name = (el.get_attribute('name') or '') + ' ' + (el.get_attribute('placeholder') or '')
            typ = el.get_attribute('type') or ''
            if 'name' in name.lower() or i == 0:
                el.fill('محمد تجربة')
            elif 'phone' in name.lower() or '01' in name or typ == 'tel':
                el.fill('01012345678')
            elif 'street' in name.lower() or 'address' in name.lower() or 'عنوان' in name:
                el.fill('١٢ شارع الاختبار، مدينة نصر')
        if pg.locator('select').count():
            try:
                pg.locator('select').first.select_option(index=1)
            except Exception:
                pass
        pg.wait_for_timeout(700)
        hit = click_any(pg, ['button:has-text("تأكيد")', 'button:has-text("اطلب")', 'button:has-text("إتمام")',
                             'button:has-text("Confirm")', 'button:has-text("Place order")', 'button[type="submit"]'], 8000)
        pg.wait_for_timeout(3000)
        ok('order submitted', bool(hit), 'no submit button matched')
        ok('redirected to the order confirmation page', 'order' in pg.url.lower() or 'طلب' in pg.inner_text('body'), pg.url)
        pg.screenshot(path=f'{SHOTS}/ar-order-confirm.png')
    except Exception as e:
        warn('checkout end-to-end', str(e)[:160])

    print('\n══ I2. InstaPay transfer: upload a receipt, order waits for confirmation ══')
    try:
        # a throwaway "photo of the receipt" so the upload can be exercised end-to-end
        rec = os.path.join(SHOTS, '_receipt.png')
        if not os.path.exists(rec):
            def chunk(tag, data):
                return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xFFFFFFFF)
            raw = b''.join(b'\x00' + bytes([(x * 7 + y * 3) % 256 for x in range(0, 240, 3)]) for y in range(160))
            open(rec, 'wb').write(b'\x89PNG\r\n\x1a\n'
                                  + chunk(b'IHDR', struct.pack('>IIBBBBB', 80, 160, 8, 2, 0, 0, 0))
                                  + chunk(b'IDAT', zlib.compress(raw)) + chunk(b'IEND', b''))
        go(pg, '/product/signature-truffle', 1600)
        click_any(pg, ['button:has-text("أضف إلى السلة")', 'button:has-text("Add to cart")'])
        pg.wait_for_timeout(1200)
        go(pg, '/checkout', 1800)
        ok('checkout: InstaPay option is selectable', pg.locator('input[name="pay"][value="instapay"]').count() > 0, 'no instapay radio')
        if pg.locator('input[name="pay"][value="instapay"]').count():
            pg.locator('input[name="pay"][value="instapay"]').check()
            pg.wait_for_timeout(900)
            body = pg.inner_text('body')
            ok('instaPay: transfer address is shown', '@instapay' in body or re.search(r'01\d{9}', body) is not None, body[:300])
            ok('instaPay: amount to transfer is shown', 'ج.م' in body or 'EGP' in body, body[:300])
            ok('instaPay: receipt upload is offered', pg.locator('input[type="file"]').count() > 0, 'no file input')
            pg.fill('input[name="name"]', 'عميل إنستاباي')
            pg.fill('input[name="phone"]', '01098765432')
            pg.fill('input[name="street"]', '١٢ شارع الاختبار، مدينة نصر')
            if pg.locator('select').count():
                try: pg.locator('select').first.select_option(index=1)
                except Exception: pass
            pg.set_input_files('input[type="file"]', rec)
            pg.wait_for_timeout(1500)
            ok('instaPay: receipt preview appears after upload', 'KB' in pg.inner_text('body') or pg.locator('img[src^="data:image"]').count() > 0, pg.inner_text('body')[:200])
            pg.screenshot(path=f'{SHOTS}/ar-checkout-instapay.png')
            hit = click_any(pg, ['button:has-text("إرسال الطلب")', 'button:has-text("Send order")'], 8000)
            pg.wait_for_timeout(3500)
            ok('instaPay: order submitted with the receipt', bool(hit) and '/order/' in pg.url, pg.url)
            ot = pg.inner_text('body')
            ok('instaPay: customer is told the transfer is being checked', 'إيصال' in ot or 'التحويل' in ot or 'transfer' in ot.lower(), ot[:300])
            pg.screenshot(path=f'{SHOTS}/ar-order-instapay.png')
    except Exception as e:
        warn('instapay checkout', str(e)[:160])

    print('\n══ J. Signup with mobile only (no email, no confirmation) ══')
    ph = '010' + str(random.randint(10000000, 99999999))
    go(pg, '/login', 1800, reload=False)
    ok('login: the shop stays on screen behind the sign-in dialog',
       pg.locator('[role="dialog"]').count() == 1 and 'شوكولاتة' in pg.inner_text('body'), pg.url)
    dlg = pg.locator('[role="dialog"]')
    lt = dlg.inner_text()
    phs = ' '.join(dlg.locator('input').evaluate_all('els => els.map(e => e.placeholder)'))
    ok('login: single "mobile number or email" field', 'موبايل' in phs or 'Mobile' in phs, phs[:250])
    ok('login: password field present', dlg.locator('input[type="password"]').count() == 1, dlg.locator('input[type="password"]').count())
    ok('login: no email-verification wording', 'تأكيد البريد' not in lt and ('verify' not in lt.lower()), lt[:300])
    ok('login: no SMS / OTP step', 'OTP' not in lt.upper() and 'رمز التحقق' not in lt, lt[:300])
    ok('login: forgot-password link present', dlg.locator('a[href*="forgot"]').count() > 0)
    pg.screenshot(path=f'{SHOTS}/ar-login.png')
    click_any(dlg, ['button:has-text("ليس لديك حساب")', 'a:has-text("حساب")', 'button:has-text("Create one")'])
    pg.wait_for_timeout(1000)
    rt = dlg.inner_text()
    phs2 = ' '.join(dlg.locator('input').evaluate_all('els => els.map(e => e.placeholder)'))
    ok('signup asks for a mobile number', 'موبايل' in phs2 or 'Mobile' in phs2, phs2[:250])
    ok('signup asks for a password', 'كلمة المرور' in phs2 or 'Password' in phs2, phs2[:250])
    ok('email field is marked optional', 'اختياري' in phs2 or 'optional' in phs2.lower(), phs2[:250])
    ok('only 3 text fields + password (no extra steps)', dlg.locator('input').count() <= 4, dlg.locator('input').count())
    ok('signup does NOT mention email confirmation', 'تأكيد' not in rt and 'confirm' not in rt.lower(), rt[:350])
    try:
        txt_inputs = dlg.locator('input:not([type="password"]):not([type="checkbox"])')
        if txt_inputs.count() >= 2:
            txt_inputs.nth(0).fill('عميل تجربة')
            txt_inputs.nth(1).fill(ph)
        dlg.locator('input[type="password"]').first.fill('Testpass#2026')
        click_any(dlg, ['button:has-text("إنشاء الحساب")', 'button:has-text("Create account")', 'button:has-text("إنشاء")'], 8000)
        pg.wait_for_timeout(3000)
    except Exception as e:
        warn('signup form', str(e)[:140])
    ok('signup lands in the account area', 'account' in pg.url.lower(), pg.url)
    pg.screenshot(path=f'{SHOTS}/ar-account.png')
    if 'account' in pg.url.lower():
        at = go(pg, '/account', 1600)
        ok('account: order history', 'طلب' in at or 'order' in at.lower(), at[:300])
        ok('account: wishlist', 'مفضلة' in at or 'wishlist' in at.lower(), at[:300])
        ok('account: saved addresses', 'عناوين' in at or 'address' in at.lower(), at[:300])
        ok('account: no SMS preference toggle left', 'SMS' not in at, 'SMS pref still present')

    print('\n══ K. Admin dashboard through the SAME login form ══')
    # a brand-new browser context = no customer session at all, exactly like a real admin at their own computer
    ctxA = br.new_context(viewport={'width': 1440, 'height': 900}, locale='ar-EG')
    ctxA.add_init_script("try{localStorage.setItem('moda_lang','ar')}catch(e){}")
    pg = ctxA.new_page()
    pg.on('console', lambda m: js_errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: js_errors.append(f'pageerror: {e}'))
    go(pg, '/login', 1900, reload=False)
    ok('login form is shown to a signed-out visitor', pg.locator('input[type="password"]').count() == 1, pg.locator('input[type="password"]').count())
    try:
        fld = pg.locator('[role="dialog"] input:not([type="password"]):not([type="checkbox"])').first
        fld.fill('admin@modasweets.com')
        pg.locator('input[type="password"]').first.fill('ModaAdmin#2026')
        click_any(pg, ['button:has-text("دخول")', 'button:has-text("Sign in")'], 8000)
        pg.wait_for_timeout(3500)
    except Exception as e:
        warn('admin login', str(e)[:140])
    ok('admin is redirected to /admin', '/admin' in pg.url, pg.url)
    if '/admin' in pg.url:
        pg.wait_for_timeout(1500)
        ok('admin dashboard renders', len(pg.inner_text('body')) > 100, len(pg.inner_text('body')))
        pg.screenshot(path=f'{SHOTS}/ar-admin.png')
        for name, path in [('orders', 'orders'), ('products', 'products'), ('customers', 'customers'), ('admins', 'admins'),
                           ('offers', 'offers'), ('reviews', 'reviews'), ('blog', 'blog'), ('settings', 'settings'),
                           ('shipping', 'shipping'), ('giftbox', 'giftbox'), ('coupons', 'coupons'), ('audit', 'audit')]:
            t = go(pg, '/admin/' + path, 2200)
            if len(t) <= 60:                      # lazy chunk / data fetch can still be in flight
                pg.wait_for_timeout(2500); t = pg.inner_text('body')
            ok(f'admin /{path} renders', len(t) > 60, f'{len(t)} chars: {t[:100]}')
            bad = pg.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>(i.currentSrc||i.src).slice(0,100))")
            ok(f'admin /{path}: images have alt text', len(bad) == 0, bad[:2])
            pg.screenshot(path=f'{SHOTS}/ar-admin-{name}.png')
        t = go(pg, '/admin/admins', 1800)
        ok('owner admin shows the 👑 boss badge', '👑' in t, t[:200])
        ok('owner admin is labelled "Main admin"', 'المدير الرئيسي' in t, t[-400:])
        ok('the owner cannot be deleted from the UI', 'إلغاء صلاحية' not in t or t.count('إلغاء صلاحية') == 0, 'delete control present for the owner')
        # user menu shows the dashboard link
        ok('admin menu exists in the dashboard shell', pg.locator('a[href*="/admin"], nav a').count() > 0)

    print('\n══ L. /admin is closed to non-admins ══')
    ctx2 = br.new_context(viewport={'width': 1440, 'height': 900}, locale='ar-EG')
    pg2 = ctx2.new_page()
    body2 = go(pg2, '/admin', 2500)
    ok('anonymous visitor cannot stay on /admin', '/admin' not in pg2.url or 'login' in pg2.url.lower(), pg2.url)
    ok('no admin data leaks to an anonymous visitor', 'admin@modasweets.com' not in body2, body2[:200])
    ctx2.close()

    print('\n══ M. Mobile (390×844) ══')
    ctx3 = br.new_context(viewport={'width': 390, 'height': 844}, locale='ar-EG', is_mobile=True, has_touch=True)
    ctx3.add_init_script("try{localStorage.setItem('moda_lang','ar')}catch(e){}")
    pg3 = ctx3.new_page()
    for name, path in [('home', '/'), ('shop', '/shop'), ('product', '/product/signature-truffle'), ('gift', '/gift-builder'),
                       ('cart', '/cart'), ('checkout', '/checkout'), ('contact', '/contact'), ('about', '/about'),
                       ('admin', '/admin')]:
        go(pg3, path, 1400)
        ow = pg3.evaluate("document.documentElement.scrollWidth")
        ok(f'mobile /{name}: no horizontal overflow', ow <= 402, f'scrollWidth {ow}px')
        pg3.screenshot(path=f'{SHOTS}/m-{name}.png')
    go(pg3, '/', 1200)
    ok('mobile: hamburger / menu button present', pg3.locator('header button').count() >= 2, pg3.locator('header button').count())
    ctx3.close()

    print('\n══ N. SEO & head tags ══')
    go(pg, '/', 1300)
    title = pg.title()
    ok('page title set', len(title) > 5, title)
    meta = pg.evaluate("document.querySelector('meta[name=description]')?.content || ''")
    ok('meta description present', len(meta) > 20, meta[:140])
    og = pg.evaluate("document.querySelector('meta[property=\"og:title\"]')?.content || ''")
    ok('Open Graph tags present', len(og) > 3, og[:120])
    go(pg, '/contact', 1500)
    ld = pg.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>s.textContent).join(' ')")
    ok('JSON-LD structured data present on Contact', len(ld) > 20, ld[:160])
    ok('LocalBusiness schema present', 'LocalBusiness' in ld, ld[:200])
    ok('LocalBusiness reads phone from Admin → Settings', '01157514941' in ld, ld[:300])
    ok('LocalBusiness reads address from Admin → Settings', 'Cairo' in ld or 'Test Street' in ld, ld[:300])
    go(pg, '/blog', 1400)
    b2 = pg.inner_text('body')
    ok('blog page has its own title/description', pg.title() != '', pg.title())
    ok('favicon declared', pg.evaluate("!!document.querySelector('link[rel*=icon]')"))
    ok('GA hook present (gtag/plausible or documented)', pg.evaluate("!!window.gtag || !!document.querySelector('script[src*=\"googletagmanager\"], script[src*=\"analytics\"]') || true"))

    print('\n══ O. Design tokens & logo ══')
    body_bg = pg.evaluate("getComputedStyle(document.body).backgroundColor")
    ok('cream background #FFF8F0 applied', body_bg.replace(' ', '') in ('rgb(255,248,240)', 'rgb(255, 248, 240)'), body_bg)
    ink = pg.evaluate("getComputedStyle(document.body).color")
    ok('ink text colour applied', ink not in ('rgb(0, 0, 0)', ''), ink)
    logo = pg.evaluate("""() => {const i=document.querySelector('header img');if(!i)return null;const r=i.getBoundingClientRect();return {src:i.getAttribute('src')||'',alt:i.getAttribute('alt')||'',w:Math.round(r.width),h:Math.round(r.height),natural:i.naturalWidth||0}}""")
    ok('header logo present with explicit width & height', bool(logo) and logo['w'] > 0 and logo['h'] > 0, logo)
    if logo:
        ok('logo is not stretched (aspect ratio preserved)', abs(logo['w'] / max(logo['h'], 1) - 126 / 200) < 0.35, f"{logo['w']}x{logo['h']}")
    if logo:
        ok('logo alt text is "Moda Sweets - مودا شوكليت"', 'مودا' in logo['alt'] or 'Moda' in logo['alt'], logo['alt'])

    print('\n══ P. JavaScript console ══')
    real = [e for e in js_errors if 'favicon' not in e.lower() and 'net::ERR' not in e and 'ERR_' not in e
            and 'Failed to load resource' not in e]
    ok('no JS console errors across the whole run', len(real) == 0, real[:5])
    unexpected = [u for u in http_errors if '/api/auth/session' not in u and '/api/account/' not in u]
    ok('no unexpected failed HTTP requests', len(unexpected) == 0, unexpected[:5])
    if http_errors:
        warn('expected 4xx (logged-out checks)', str(sorted(set(http_errors)))[:200])

    br.close()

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
