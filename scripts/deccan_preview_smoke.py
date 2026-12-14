from pathlib import Path
from playwright.sync_api import sync_playwright
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL", "chrome"), headless=True)
    for width, route in [(1280, "treaty"), (390, "defence")]:
        page = browser.new_page(viewport={"width": width, "height": 850})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(3000)
        page.goto((Path(__file__).resolve().parents[1]/"dist/Reign-1450-Deccan.html").as_uri())
        assert not errors, errors
        def order(k):
            page.locator(f'[data-order="{k}"]').first.click()
        def chapter(k):
            return page.locator(f'[data-action="deccan"][data-type="{k}"]')
        chapter(route).click()
        for _ in range(24):
            if chapter("review").count():
                chapter("review").click()
            if chapter("build").count():
                chapter("build").click()
            if chapter("charter").count():
                break
            order("advance")
        chapter("charter").click()
        order("save")
        assert "Saved" in page.locator("#note").inner_text()
        order("advance")
        order("load")
        assert "restored" in page.locator("#note").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        order("infantry")
        page.locator('[data-order^="march-"]').first.click()
        order("shield_wall")
        assert chapter("relief").count(), page.locator("#note").inner_text()
        chapter("relief").click()
        assert not chapter("relief").count()
        assert not errors, errors
        print(width, route, page.locator("#note").inner_text())
        page.close()
    browser.close()
