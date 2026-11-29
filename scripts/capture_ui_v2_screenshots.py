"""Capture comprehensive UI v2 screenshots across all screens & viewports with zero-404 & console verification."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
import threading
import shutil
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ARTIFACT_OUT = Path('/Users/ashishsingh/.gemini/antigravity/brain/65f1181e-9566-4500-86bc-47655a7628b3/ui-v2-screenshots')
QA_OUT = ROOT / 'qa-screenshots' / 'ui-v2'
ARTIFACT_OUT.mkdir(parents=True, exist_ok=True)
QA_OUT.mkdir(parents=True, exist_ok=True)
CHROME = Path('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')

ThreadingHTTPServer.request_queue_size = 128
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT)))
server.daemon_threads = True
threading.Thread(target=server.serve_forever, daemon=True).start()
base = 'http://127.0.0.1:' + str(server.server_port)

errors = []
http_failures = []
external_requests = []

def save_shot(page, filename, full_page=False):
    p1 = QA_OUT / filename
    p2 = ARTIFACT_OUT / filename
    page.screenshot(path=str(p1), full_page=full_page)
    shutil.copy2(p1, p2)
    print(f'SAVED {filename}')

def attach_monitors(page):
    page.on('pageerror', lambda e: errors.append(f'pageerror: {e}'))
    page.on('console', lambda m: errors.append(f'console.{m.type}: {m.text}') if m.type == 'error' else None)
    page.on('response', lambda r: http_failures.append(f'{r.status} {r.url}') if r.status >= 400 and '/favicon.ico' not in r.url else None)
    def on_req(req):
        if req.url.startswith('http') and not req.url.startswith(base):
            external_requests.append(req.url)
    page.on('request', on_req)

try:
    with sync_playwright() as p:
        flags = [
            '--no-sandbox', '--disable-dev-shm-usage',
            '--enable-unsafe-swiftshader', '--enable-webgl',
            '--use-gl=angle', '--use-angle=swiftshader'
        ]
        kw = {'headless': True, 'args': flags}
        if CHROME.exists():
            kw['executable_path'] = str(CHROME)
        browser = p.chromium.launch(**kw)

        # 1. /ui-gallery (?ui-gallery=1)
        page = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        attach_monitors(page)
        page.goto(base + '/?ui-gallery=1', wait_until='domcontentloaded', timeout=45000)
        page.locator('#ui-gallery-overlay').wait_for(state='visible', timeout=30000)
        page.wait_for_timeout(300)
        save_shot(page, '01-ui-gallery-1440.png', full_page=True)
        page.close()

        # 2. Main Menu / Nation Select (1440x900)
        page = browser.new_page(viewport={'width': 1440, 'height': 900}, device_scale_factor=1)
        attach_monitors(page)
        page.goto(base, wait_until='domcontentloaded', timeout=45000)
        page.locator('#start-faction option').first.wait_for(state='attached', timeout=45000)
        page.wait_for_timeout(350)
        save_shot(page, '02-main-menu-1440.png')

        # 3-7. Responsive Desktop Map-First Shell Matrix
        for w, h, fname in [
            (1280, 720, '03-campaign-shell-1280x720.png'),
            (1366, 768, '04-campaign-shell-1366x768.png'),
            (1920, 1080, '05-campaign-shell-1920x1080.png'),
            (2560, 1440, '06-campaign-shell-2560x1440.png'),
            (3440, 1440, '07-campaign-shell-3440x1440.png'),
        ]:
            page.set_viewport_size({'width': w, 'height': h})
            if not page.evaluate("document.body.classList.contains('in-campaign')"):
                page.select_option('#start-faction', 'ottomans')
                page.select_option('#start-difficulty', 'peaceful')
                page.click('#start-new')
                page.wait_for_timeout(500)
            else:
                page.wait_for_timeout(250)
            if w == 1920:
                # Hover Treasury resource & press T twice to verify Level 3 Progressive Causal Tooltip
                res = page.locator('.topresources .resource:has(#resource-gold)')
                res.hover()
                page.wait_for_timeout(550)
                page.keyboard.press('t')
                page.keyboard.press('t')
                page.wait_for_timeout(150)
            save_shot(page, fname)
            if w == 1920:
                page.keyboard.press('Escape')
                page.wait_for_timeout(100)
            if w == 1920:
                page.keyboard.press('Escape')

        page.set_viewport_size({'width': 1440, 'height': 900})
        page.wait_for_timeout(200)

        # 8. Crown Dispatch Drawer
        page.click('#dispatch-toggle')
        page.locator('#dispatch-drawer').wait_for(state='visible', timeout=10000)
        page.wait_for_timeout(200)
        save_shot(page, '08-crown-dispatch-drawer.png')
        page.click('#close-dispatch-drawer')

        # 9. Province Context Drawer (capital is selected by default)
        page.click('#open-province')
        page.locator('#province-drawer').wait_for(state='visible', timeout=10000)
        page.wait_for_timeout(250)
        save_shot(page, '09-province-drawer-1440.png')
        page.click('#close-province')

        # 10. Vellum + Wax Seal Event Modal (advance months for major event or open queued event from Chronicle Alerts)
        for _ in range(18):
            if page.locator('#event-modal').is_visible():
                break
            page.click('#next-month')
            page.wait_for_timeout(120)
        if not page.locator('#event-modal').is_visible():
            page.locator('#quick-nav [data-priority-tab="chronicle"]').click()
            page.wait_for_timeout(200)
            page.locator('[data-journal-view="alerts"]').click()
            page.wait_for_timeout(150)
            ev_btn = page.locator('[data-journal-event]').first
            if ev_btn.count() > 0:
                ev_btn.click()
                page.wait_for_timeout(200)
        page.locator('#event-modal').wait_for(state='visible', timeout=8000)
        save_shot(page, '10-vellum-event-modal.png')
        page.click('#event-modal-defer')
        page.wait_for_timeout(150)

        # 11. Economy / Court Management View
        page.locator('#quick-nav [data-priority-tab="economy"]').click()
        page.locator('#management-panel').wait_for(state='visible', timeout=10000)
        page.wait_for_timeout(250)
        save_shot(page, '11-economy-ledger-1440.png')
        page.click('#close-management')

        # 12. Living Capital Screen (Wait for 3D 0 A.D. village & buildings)
        page.click('#capital-nav')
        page.locator('#hometown-screen').wait_for(state='visible', timeout=10000)
        try:
            page.locator('#hometown-screen .ht-scene-scroll.ht-3d-active').wait_for(state='visible', timeout=8000)
            page.wait_for_function("globalThis.__hometown3dReady === true", timeout=8000)
        except Exception:
            pass
        page.wait_for_timeout(1200)
        save_shot(page, '12-living-capital-1440.png')
        page.locator('[data-ht="close"]').click()

        # 13-15. Battle HUD Phases: DEPLOY -> ENGAGE -> AFTER_ACTION
        page.evaluate("document.querySelector('.map-options').open=true")
        page.click('#battle-showcase')
        page.locator('#battle-screen').wait_for(state='visible', timeout=25000)
        page.wait_for_function("globalThis.__activeBattle?.ctx?.modelsReady === true || globalThis.__activeBattle?.ctx?.isBannerRenderer === true", timeout=25000)
        page.wait_for_timeout(600)
        assert page.locator('#battle-screen').get_attribute('data-battle-phase') == 'deploy'
        save_shot(page, '13-battle-deploy-1440.png')

        page.click('#battle-start')
        page.wait_for_timeout(2000)
        assert page.locator('#battle-screen').get_attribute('data-battle-phase') == 'engage'
        assert page.locator('#battle-comparison').is_hidden()
        save_shot(page, '14-battle-engage-1440.png')

        # Trigger battle end via retreat/resolve for ceremonial After-Action dossier
        page.click('#battle-retreat')
        page.locator('#battle-result').wait_for(state='visible', timeout=10000)
        page.wait_for_timeout(300)
        assert page.locator('#battle-screen').get_attribute('data-battle-phase') == 'after_action'
        save_shot(page, '15-battle-after-action-1440.png')
        page.click('#battle-return')
        page.close()

        # 16-17. Mobile 390x844 Shell & Battle
        mctx = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, device_scale_factor=1)
        mpage = mctx.new_page()
        attach_monitors(mpage)
        mpage.goto(base + '/?autostart=1&realm=vijayanagara', wait_until='domcontentloaded', timeout=45000)
        mpage.locator('#quick-nav').wait_for(state='visible', timeout=45000)
        mpage.wait_for_timeout(450)
        save_shot(mpage, '16-mobile-shell-390x844.png')
        mpage.evaluate("document.querySelector('.map-options').open=true")
        mpage.click('#battle-showcase')
        mpage.locator('#battle-screen').wait_for(state='visible', timeout=25000)
        mpage.wait_for_timeout(500)
        save_shot(mpage, '17-mobile-battle-390x844.png')
        mctx.close()
        browser.close()

    assert not errors, f'Browser JS/Console errors: {errors}'
    assert not http_failures, f'HTTP >= 400 failures: {http_failures}'
    assert not external_requests, f'Unexpected external network calls: {external_requests}'
    print('ALL_UI_V2_SCREENSHOTS_VERIFIED_OK')
finally:
    server.shutdown()
