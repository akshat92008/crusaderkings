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
        page.on("dialog", lambda dialog: dialog.accept())
        if width == 1280:
            page.fill("#campaign-seed", "951")
            order("restart")
            chapter(route).click()
            for _ in range(24):
                if chapter("review").count():
                    chapter("review").click()
                if chapter("build").count():
                    chapter("build").click()
                order("advance")
            assert "Capital project suspended" in page.locator("#court").inner_text()
            assert not chapter("review").count()
        seed = "1300426258"
        page.fill("#campaign-seed", seed)
        order("restart")
        assert "Seed " + seed in page.locator("#stats").inner_text()
        chapter(route).click()
        for _ in range(24):
            if chapter(route).count():
                chapter(route).click()
            if chapter("review").count():
                chapter("review").click()
            if chapter("build").count():
                chapter("build").click()
            if chapter("charter").count():
                break
            order("advance")
        assert chapter("charter").count(), page.locator("body").inner_text()[:1600]
        chapter("charter").click()
        before = page.locator("#stats").inner_text()
        order("save")
        assert "Saved" in page.locator("#note").inner_text()
        order("advance")
        order("load")
        assert before == page.locator("#stats").inner_text()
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
        for realm in ["ming", "france", "ottomans", "accession"]:
            page.select_option("#choice",realm)
            order("restart")
            assert page.locator("#realm").inner_text()
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            if realm == "accession":
                page.locator('[data-type^="pledge-"][data-type$="-break"]').click()
                assert "repudiated" in page.locator("#note").inner_text()
                page.locator('[data-order^="faction:"][data-order$=":negotiate"]').first.click()
                assert "reduced" in page.locator("#note").inner_text()
            else:
                page.locator('[data-type="guard"]').click()
                order("advance")
            assert not errors, errors
            print(width, realm, page.locator("#stats").inner_text())
        page.close()
    browser.close()
