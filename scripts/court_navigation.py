"""Exercise the campaign rail with real pointer input at desktop and phone widths."""
import json
import os
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from subprocess import check_output
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SIZES = [(1920,1080),(1440,900),(1366,768),(1280,720),(1024,768),
         (768,1024),(390,844),(360,800),(320,640)]


def exercise(browser, engine, width, height, url, output):
    context = browser.new_context(viewport={'width': width, 'height': height},
                                  has_touch=width <= 768,
                                  is_mobile=width <= 768 and engine != 'firefox')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(10000)
    prefix = output / f'{engine}-{width}x{height}'
    try:
        page.goto(url, wait_until='domcontentloaded')
        page.select_option('#start-faction', 'england')
        page.select_option('#start-difficulty', 'peaceful')
        page.fill('#campaign-seed', '1450')
        page.click('#start-new')
        panel = page.locator('#management-panel')
        expect(panel).to_be_hidden()
        page.click('#open-search')
        page.fill('#campaign-query', 'council')
        page.click('.finder-row[data-priority-tab=council]')
        council = page.locator('[id^=council-candidate-]').first
        expect(council).to_be_attached()
        if width <= 820:
            page.click('#close-management')
        page.click('#quick-nav [data-priority-tab=realm]')
        expect(page.locator('.campaign-hub')).to_be_visible()
        page.click('#nav-back')
        expect(council).to_be_attached()
        page.click('#nav-forward')
        expect(page.locator('.campaign-hub')).to_be_visible()
        page.click('#close-management')
        expect(panel).to_be_hidden()
        expect(page.locator('#panel-scrim')).to_be_hidden()
        court = page.locator('#quick-nav [data-priority-tab=court]')
        court.click()
        expect(panel).to_be_visible()
        page.screenshot(path=f'{prefix}-court.png')
        # A desktop user must also be able to switch workspace without closing.
        if width > 820:
            page.click('#quick-nav [data-priority-tab=realm]')
            court.click()
        page.click('#tabs [data-tab=characters]')
        expect(page.locator('.directory-list .person-row').first).to_be_visible()
        page.click('#tabs [data-tab=dynasty]')
        expect(page.locator('.family-generation')).to_have_count(4)
        expect(page.locator('royal-lineage .lineage-person').first).to_be_attached()
        page.get_by_text('Family and inheritance status', exact=True).click()
        children = page.locator('.family-generation').filter(has=page.get_by_text('Children', exact=True))
        children.locator('[data-character]').first.click()
        page.get_by_text('Crown succession rights', exact=True).click()
        expect(page.locator('#tab-content [data-type=disinherit]')).to_be_visible()
        page.screenshot(path=f'{prefix}-succession.png')
        page.click('#close-management')
        expect(court).to_be_focused()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        assert not errors, errors
    except Exception:
        page.screenshot(path=f'{prefix}-failure.png')
        raise
    finally:
        context.close()


if __name__ == '__main__':
    engine = os.getenv('CROWN_BROWSER', 'chromium')
    output = Path(os.getenv('QA_OUTPUT', ROOT/'dist'/'navigation'))
    output.mkdir(exist_ok=True, parents=True)
    ThreadingHTTPServer.request_queue_size = 128
    with ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(ROOT))) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = getattr(pw, engine).launch(executable_path=os.getenv('BROWSER_PATH'))
        results = {}
        for w,h in SIZES:
            try:
                exercise(browser, engine, w, h, f'http://127.0.0.1:{server.server_port}', output)
                results[str(w)] = 'pass'
            except Exception as exc:
                results[str(w)] = str(exc)
            print(w, results[str(w)][:450], flush=True)
        browser.close()
        server.shutdown()
        report = dict(commit=check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),
                      engine=engine, version=browser.version, results=results)
        (output/f'{engine}.json').write_text(json.dumps(report,indent=2))
        if any(value != 'pass' for value in results.values()):
            raise SystemExit(1)
