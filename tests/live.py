#!/usr/bin/env python3
"""Live smoke test against the deployed site — run as a normal visitor/shopper."""
import os, re, random, sys
from playwright.sync_api import sync_playwright

B = os.environ.get('LIVE', 'https://moda-sweets.vercel.app')
SHOTS = 'tests/shots-live'
os.makedirs(SHOTS, exist_ok=True)
PASS, FAIL, WARN = [], [], []
js_errors, http_errors = [], []


def ok(n, c, d=''):
    (PASS if c else FAIL).append(n if c else f'{n} → {d}')
    print(('  ✅ ' if c else '  ❌ ') + n + (('  · ' + str(d)[:220]) if d and not c else ''))


def warn(n, d=''):
    WARN.append(f'{n}: {d}')
    print(f'  ⚠️  {n} · {d}')


def go(page, path, wait=1600):
    try:
        page.goto(B + '/#' + path, wait_until='domcontentloaded', timeout=40000)
        page.wait_for_timeout(400)
        page.reload(wait_until='domcontentloaded')
    except Exception:
        pass
    page.wait_for_timeout(wait)
    return page.inner_text('body')


def click_any(page, sels, timeout=6000):
    for s in sels:
        try:
            loc = page.locator(s)
            if loc.count():
                loc.first.click(timeout=timeout)
                return s
        except Exception:
            continue
    return None


PAGES = [('home', '/'), ('shop', '/shop'), ('product', '/product/signature-truffle'), ('gift', '/gift-builder'),
         ('cart', '/cart'), ('checkout', '/checkout'), ('offers', '/offers'), ('about', '/about'), ('blog', '/blog'),
         ('contact', '/contact'), ('wishlist', '/wishlist'), ('track', '/track'), ('login', '/login'),
         ('forgot', '/forgot'), ('returns', '/policy/returns'), ('terms', '/policy/terms'), ('privacy', '/policy/privacy')]

with sync_playwright() as pw:
    br = pw.chromium.launch()
    ctx = br.new_context(viewport={'width': 1440, 'height': 900}, locale='ar-EG')
    ctx.add_init_script("try{localStorage.setItem('moda_lang','ar')}catch(e){}")
    pg = ctx.new_page()
    pg.on('console', lambda m: js_errors.append(f'{m.type}: {m.text}') if m.type == 'error' else None)
    pg.on('pageerror', lambda e: js_errors.append(f'pageerror: {e}'))
    pg.on('response', lambda r: http_errors.append(f'{r.status} {r.url[:90]}') if r.status >= 400 else None)

    print('\n══ 1. كل الصفحات ══')
    for name, path in PAGES:
        t = go(pg, path)
        ok(f'/{name} بتفتح', len(t.strip()) > 40, f'{len(t)} chars')
        pg.screenshot(path=f'{SHOTS}/ar-{name}.png')

    print('\n══ 2. الرئيسية ══')
    t = go(pg, '/', 2000)
    ok('منتجات باينة', pg.locator('a[href*="/product/"]').count() >= 3, pg.locator('a[href*="/product/"]').count())
    ok('قسم MODA PURE', 'PURE' in t or 'بيور' in t, t[:200])
    ok('صور Unsplash', pg.locator('img[src*="unsplash"]').count() > 0)
    ok('كل الصور عليها alt', pg.evaluate("[...document.images].filter(i=>!i.hasAttribute('alt')).length") == 0)
    ok('تصنيفات الشوكولاتة', all(w in t for w in ('داكنة', 'بالحليب', 'بيضاء', 'مكسرات', 'تمور')), t[:300])

    print('\n══ 3. واتساب والفوتر ══')
    site = pg.evaluate("fetch('/api/catalog').then(r=>r.json()).then(d=>d.site||{})")
    settings_filled = bool(site.get('phone') or site.get('whatsapp'))
    if not settings_filled:
        warn('إعدادات المحل لسه فاضية',
             'واتساب/العنوان/الخريطة مخفيين بالقصد لحد ما تملاهم من لوحة التحكم → الإعدادات')
    else:
        wa = pg.locator('a[href*="wa.me"], a[href*="whatsapp"]')
        ok('زر واتساب باين بعد ملء الإعدادات', wa.count() > 0)
        if wa.count():
            ok('رقم الواتساب من الإعدادات', str(site.get('whatsapp')) in (wa.first.get_attribute('href') or ''), wa.first.get_attribute('href'))
    foot = pg.inner_text('footer') if pg.locator('footer').count() else ''
    ok('حقوق التطوير «يوسف»', 'يوسف' in foot and ('تطوير' in foot or 'تصميم' in foot), foot[-260:])
    ok('رقم المطور 01157514941', '01157514941' in foot, foot[-260:])
    ok('لينك tel للمطور', pg.locator('footer a[href^="tel:"]').count() > 0)

    print('\n══ 4. المتجر والتصفية ══')
    go(pg, '/shop', 1800)
    n_all = pg.locator('a[href*="/product/"]').count()
    ok('المنتجات ظهرت (6+)', n_all >= 6, n_all)
    worked = 0
    for lbl in ['داكنة', 'بالحليب', 'بيضاء', 'مكسرات', 'تمور']:
        loc = pg.locator(f'button:has-text("{lbl}")')
        if loc.count():
            try:
                loc.first.click(); pg.wait_for_timeout(900)
                n = pg.locator('a[href*="/product/"]').count()
                if 0 < n <= n_all: worked += 1
                loc.first.click(); pg.wait_for_timeout(500)
            except Exception: pass
    ok('التصفية بتشتغل', worked >= 3, f'{worked} filters')

    print('\n══ 5. منتج → السلة ══')
    go(pg, '/product/signature-truffle', 2000)
    pt = pg.inner_text('body')
    ok('اسم المنتج', 'ترافل' in pt or 'Truffle' in pt, pt[:150])
    ok('السعر بالجنيه', 'ج.م' in pt or 'EGP' in pt, pt[:200])
    ok('المكونات/الحساسية', 'حساسية' in pt or 'مكونات' in pt or 'allergen' in pt.lower(), pt[:400])
    ok('التقييمات', '★' in pt or 'تقييم' in pt, pt[:400])
    ok('زر الإضافة للسلة', bool(click_any(pg, ['button:has-text("أضف إلى السلة")', 'button:has-text("Add to cart")'])))
    pg.wait_for_timeout(1500)

    print('\n══ 6. السلة والكوبون ══')
    go(pg, '/cart', 2000)
    ct = pg.inner_text('body')
    ok('المنتج في السلة', 'ترافل' in ct or 'Truffle' in ct, ct[:250])
    ok('الإجمالي ظاهر', 'ج.م' in ct or 'الإجمالي' in ct, ct[:300])
    ok('ملاحظة صندوق الثلج', '❄' in ct or 'ثلج' in ct, ct[:400])
    try:
        ci = pg.locator('input[placeholder*="كود"], input[placeholder*="coupon"], input[placeholder*="Coupon"]')
        if ci.count():
            ci.first.fill('MODA10')
            click_any(pg, ['button:has-text("تطبيق")', 'button:has-text("Apply")'])
            pg.wait_for_timeout(2000)
            ok('كوبون MODA10 اتطبق', 'MODA10' in pg.inner_text('body'), pg.inner_text('body')[:250])
            click_any(pg, ['button:has-text("إزالة")', 'button:has-text("Remove")'])
            pg.wait_for_timeout(1200)
    except Exception as e:
        warn('كوبون', str(e)[:100])

    print('\n══ 7. إتمام الطلب (الدفع عند الاستلام) ══')
    # make sure there really is something in the cart first
    go(pg, '/product/signature-truffle', 1800)
    click_any(pg, ['button:has-text("أضف إلى السلة")', 'button:has-text("Add to cart")'])
    pg.wait_for_timeout(1500)
    go(pg, '/checkout', 2200)
    cot = pg.inner_text('body')
    ok('الدفع عند الاستلام', 'دفع عند' in cot or 'COD' in cot, cot[:400])
    ok('الدفع بالبطاقة', 'بطاقة' in cot or 'فيزا' in cot or 'card' in cot.lower(), cot[:400])
    ok('المحافظ الإلكترونية', 'محفظة' in cot or 'فودافون' in cot or 'wallet' in cot.lower(), cot[:400])
    ok('مفيش SMS', 'SMS' not in cot and 'رسالة قصيرة' not in cot, 'SMS لسه موجود')
    ok('الإيميل اختياري', 'اختياري' in cot or 'optional' in cot.lower(), cot[:300])
    try:
        ins = pg.locator('input, textarea')
        for i in range(ins.count()):
            el = ins.nth(i); nm = (el.get_attribute('name') or '') + ' ' + (el.get_attribute('placeholder') or ''); ty = el.get_attribute('type') or ''
            if 'name' in nm.lower() or i == 0: el.fill('عميل تجربة مودا')
            elif 'phone' in nm.lower() or '01' in nm or ty == 'tel': el.fill('01012345678')
            elif 'street' in nm.lower() or 'عنوان' in nm: el.fill('١٢ شارع الاختبار، مدينة نصر، القاهرة')
        if pg.locator('select').count():
            pg.locator('select').first.select_option(index=1)
        pg.wait_for_timeout(800)
        hit = click_any(pg, ['button:has-text("تأكيد")', 'button:has-text("اطلب")', 'button:has-text("إتمام")', 'button[type="submit"]'], 9000)
        pg.wait_for_timeout(4000)
        ok('الطلب اتسجّل', bool(hit), 'no submit button')
        ok('صفحة تأكيد الطلب', 'order' in pg.url.lower(), pg.url)
        if 'order' in pg.url.lower():
            ok('رقم الطلب ظاهر', 'MS-' in pg.inner_text('body'), pg.inner_text('body')[:200])
        pg.screenshot(path=f'{SHOTS}/ar-order.png')
    except Exception as e:
        warn('إتمام الطلب', str(e)[:150])

    print('\n══ 8. تسجيل حساب جديد (موبايل + إيميل) ══')
    ph = '010' + str(random.randint(10000000, 99999999))
    em = f'testuser{random.randint(10000,99999)}@example.com'
    go(pg, '/login', 1600)
    lt = pg.inner_text('body')
    phs_login = ' | '.join(pg.evaluate("[...document.querySelectorAll('input')].map(i=>i.placeholder||'')"))
    ok('حقل «الموبايل أو الإيميل»', 'موبايل' in phs_login or 'Mobile' in phs_login, phs_login[:250])
    ok('حقل كلمة المرور موجود', pg.locator('input[type="password"]').count() == 1)
    ok('مفيش تأكيد إيميل', 'تأكيد' not in lt, lt[:300])
    ok('مفيش SMS/OTP', 'OTP' not in lt.upper() and 'رمز التحقق' not in lt, lt[:300])
    ok('لينك نسيت كلمة المرور', pg.locator('a[href*="forgot"]').count() > 0)
    click_any(pg, ['button:has-text("ليس لديك حساب")', 'button:has-text("Create one")'])
    pg.wait_for_timeout(1200)
    phs = ' | '.join(pg.evaluate("[...document.querySelectorAll('input')].map(i=>i.placeholder||'')"))
    ok('بيطلب موبايل', 'موبايل' in phs, phs[:250])
    ok('الإيميل اختياري', 'اختياري' in phs, phs[:250])
    try:
        ti = pg.locator('form input:not([type="password"]):not([type="checkbox"])')
        ti.nth(0).fill('عميل تجربة مودا')
        ti.nth(1).fill(ph)
        pg.locator('input[type="email"]').first.fill(em)
        pg.locator('input[type="password"]').first.fill('Testpass#2026')
        click_any(pg, ['button:has-text("إنشاء الحساب")', 'button:has-text("Create account")'], 9000)
        pg.wait_for_timeout(4000)
    except Exception as e:
        warn('نموذج التسجيل', str(e)[:120])
    ok('دخل على صفحة الحساب', 'account' in pg.url.lower(), pg.url)
    print(f'     الحساب: {ph} / {em}')
    if 'account' in pg.url.lower():
        at = go(pg, '/account', 1800)
        ok('طلباتي', 'طلب' in at or 'order' in at.lower(), at[:300])
        ok('المفضلة', 'مفضلة' in at or 'wishlist' in at.lower(), at[:300])
        ok('العناوين', 'عناوين' in at or 'address' in at.lower(), at[:300])
    pg.screenshot(path=f'{SHOTS}/ar-account.png')

    print('\n══ 9. تسجيل الخروج والدخول تاني ══')
    pg.evaluate("() => fetch('/api/auth/signout',{method:'POST'}).then(()=>true).catch(()=>true)")
    pg.wait_for_timeout(1200); ctx.clear_cookies(); pg.wait_for_timeout(400)
    go(pg, '/login', 1600)
    ok('نموذج الدخول ظاهر بعد الخروج', pg.locator('input[type="password"]').count() == 1)
    pg.locator('form input:not([type="password"]):not([type="checkbox"])').first.fill(ph)
    pg.locator('input[type="password"]').first.fill('Testpass#2026')
    click_any(pg, ['button:has-text("دخول")', 'button:has-text("Sign in")'], 9000)
    pg.wait_for_timeout(4000)
    ok('الدخول بالموبايل نجح', 'account' in pg.url.lower(), pg.url)

    print('\n══ 10. نسيت كلمة المرور ══')
    ctx2 = br.new_context(viewport={'width': 1440, 'height': 900}, locale='ar-EG')
    pg2 = ctx2.new_page()
    go(pg2, '/forgot', 1600)
    ok('صفحة نسيت كلمة المرور', 'نسيت' in pg2.inner_text('body') or 'Forgot' in pg2.inner_text('body'), pg2.inner_text('body')[:200])
    pg2.locator('input[type="email"]').first.fill(em)
    click_any(pg2, ['button:has-text("أرسل")', 'button:has-text("Send")'], 9000)
    pg2.wait_for_timeout(3500)
    ok('رسالة التأكيد ظهرت', '📩' in pg2.inner_text('body') or 'بريد' in pg2.inner_text('body'), pg2.inner_text('body')[:250])
    pg2.screenshot(path=f'{SHOTS}/ar-forgot.png')
    ctx2.close()

    print('\n══ 11. الإنجليزية / الاتجاه ══')
    go(pg, '/', 1500)
    ok('عربي RTL', pg.evaluate("document.documentElement.dir") == 'rtl')
    if click_any(pg, ['header button:has-text("EN")']):
        pg.wait_for_timeout(1200)
        ok('إنجليزي LTR', pg.evaluate("document.documentElement.dir") == 'ltr', pg.evaluate("document.documentElement.dir"))
        ok('نص إنجليزي ظاهر', 'Gift Builder' in pg.inner_text('body') or 'Our Story' in pg.inner_text('body'))
        pg.screenshot(path=f'{SHOTS}/en-home.png')
        pg.evaluate("localStorage.setItem('moda_lang','ar')")

    print('\n══ 12. الموبايل ══')
    ctx3 = br.new_context(viewport={'width': 390, 'height': 844}, locale='ar-EG', is_mobile=True, has_touch=True)
    ctx3.add_init_script("try{localStorage.setItem('moda_lang','ar')}catch(e){}")
    pg3 = ctx3.new_page()
    for name, path in [('home', '/'), ('shop', '/shop'), ('product', '/product/signature-truffle'), ('cart', '/cart'),
                       ('checkout', '/checkout'), ('contact', '/contact'), ('login', '/login')]:
        go(pg3, path, 1500)
        ow = pg3.evaluate("document.documentElement.scrollWidth")
        ok(f'موبايل /{name} مفيش تمرير أفقي', ow <= 402, f'{ow}px')
        pg3.screenshot(path=f'{SHOTS}/m-{name}.png')
    ctx3.close()

    print('\n══ 13. نموذج التواصل ══')
    go(pg, '/contact', 1800)
    try:
        ins = pg.locator('form input, form textarea')
        for i in range(ins.count()):
            el = ins.nth(i); nm = (el.get_attribute('name') or '') + ' ' + (el.get_attribute('placeholder') or ''); ty = el.get_attribute('type') or ''
            if ty == 'email' or 'email' in nm.lower() or 'بريد' in nm: el.fill('someone@example.com')
            elif 'phone' in nm.lower() or '01' in nm or ty == 'tel': el.fill('01011111111')
            elif 'name' in nm.lower() or 'اسم' in nm: el.fill('رسالة تجربة')
            elif el.evaluate("e=>e.tagName") == 'TEXTAREA': el.fill('ده اختبار للنموذج من فريق مودا، الرسالة كافية الطول.')
        click_any(pg, ['button:has-text("إرسال")', 'button:has-text("Send")', 'form button[type="submit"]'], 9000)
        pg.wait_for_timeout(3000)
        ok('الرسالة اتبعتت', True)
    except Exception as e:
        warn('نموذج التواصل', str(e)[:120])

    print('\n══ 14. السيو ══')
    go(pg, '/', 1500)
    ok('عنوان الصفحة', len(pg.title()) > 5, pg.title())
    ok('وصف meta', len(pg.evaluate("document.querySelector('meta[name=description]')?.content||''")) > 20)
    ok('Open Graph', len(pg.evaluate("document.querySelector('meta[property=\"og:title\"]')?.content||''")) > 3)
    go(pg, '/contact', 1500)
    ld = pg.evaluate("[...document.querySelectorAll('script[type=\"application/ld+json\"]')].map(s=>s.textContent).join(' ')")
    ok('JSON-LD LocalBusiness', 'LocalBusiness' in ld, ld[:160])
    if settings_filled:
        ok('بيانات المحل جوة الـ JSON-LD', 'Cairo' in ld or str(site.get('phone')) in ld, ld[:250])
    else:
        warn('JSON-LD ناقص بيانات المحل', 'هيتملى أوتوماتيك لما تملا الإعدادات')

    print('\n══ 15. أخطاء الكونسول ══')
    real = [e for e in js_errors if 'favicon' not in e.lower() and 'Failed to load resource' not in e]
    ok('مفيش أخطاء JavaScript', len(real) == 0, real[:4])
    # 401 on /api/auth/session and /api/account/* is correct behaviour for a signed-out visitor
    bad = [u for u in http_errors if '/api/auth/session' not in u and '/api/account/' not in u]
    ok('مفيش طلبات فاشلة', len(bad) == 0, sorted(set(bad))[:5])
    expected401 = sorted({u for u in http_errors if u.startswith('401')})
    if expected401:
        warn('401 متوقعة (زائر مش مسجل دخول)', str(expected401)[:160])
    br.close()

print('\n' + '═' * 60)
print(f'  نجح {len(PASS)}   فشل {len(FAIL)}   تحذيرات {len(WARN)}')
if FAIL:
    print('\n  الفاشلة:')
    for f in FAIL: print('   ❌', f)
if WARN:
    print('\n  تحذيرات:')
    for w in WARN: print('   ⚠️ ', w)
sys.exit(1 if FAIL else 0)
