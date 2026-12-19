"""Capture and exercise the real Reign 1450 browser surface on two desktop sizes."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import argparse
import threading
import json

parser = argparse.ArgumentParser()
parser.add_argument('root', type=Path)
parser.add_argument('phase', choices=['before','after'])
args = parser.parse_args()
out = Path('verification/atlas') / args.phase
out.mkdir(parents=True, exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

ThreadingHTTPServer.request_queue_size = 128
server = ThreadingHTTPServer(('127.0.0.1',0), partial(Quiet,directory=str(args.root.resolve())))
threading.Thread(target=server.serve_forever,daemon=True).start()
base = 'http://127.0.0.1:' + str(server.server_port)
failures = []
try:
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for width,height in [(1280,720),(1920,1080)]:
            page = browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1)
            page.set_default_timeout(15000)
            page.on('pageerror',lambda error: failures.append(str(error)))
            def shot(name):
                page.screenshot(path=out/f'{width}-{name}.png',animations='disabled')
            def click(key):
                page.locator('#'+key).click()
            try:
                page.goto(base,wait_until='domcontentloaded')
                page.wait_for_function("document.querySelectorAll('#start-faction option').length>44")
                page.select_option('#start-faction','france')
                page.locator('#campaign-seed').evaluate("(e)=>{e.value='1450'}")
                shot('menu')
                click('start-new')
                page.wait_for_function("document.body.dataset.state==='playing'")
                page.keyboard.press('Escape')
                page.wait_for_timeout(400)
                shot('campaign')
                for destination in ['realm','court','diplomacy','economy','military','chronicle']:
                    page.locator(f'#quick-nav [data-priority-tab="{destination}"]').click()
                    page.locator('#management-panel').wait_for(state='visible')
                    shot(destination)
                    page.keyboard.press('Escape')
                page.locator('#battle-showcase').evaluate('button=>button.click()')
                page.wait_for_function('window.__activeBattle?.ctx?.spritesReady')
                shot('deployment')
                click('battle-start')
                click('battle-pause')
                page.wait_for_function('window.__activeBattle.paused')
                coords=page.evaluate("""() => {
                  const b=window.__activeBattle;
                  b.selectGroups(b.groups.filter(g=>g.side==='attacker'&&!g.reserve).slice(0,2).map(g=>g.id));
                  return [[-28,12],[-18,5]].map(([x,z])=>b.ctx.project(b,x,z));
                }""")
                page.mouse.click(*coords[0],button='right')
                page.keyboard.down('Shift')
                page.mouse.click(*coords[1],button='right')
                page.keyboard.up('Shift')
                page.wait_for_timeout(120)
                orders=page.evaluate('window.__activeBattle.selectedGroups().map(g=>[g.fieldOrder,g.waypoints?.length||0])')
                print(width, args.phase, orders, flush=True)
                shot('orders')
                if args.phase=='after':
                    assert orders==[['move',1],['move',1]],orders
                    for action in ['stop','hold','fallback','sweep','delegate']:
                        page.locator(f'[data-field-order="{action}"]').click()
                    assert page.evaluate('window.__activeBattle.delegated')
                    page.select_option('#battle-formation','deep')
                    assert page.evaluate("window.__activeBattle.selectedGroup().formationId==='deep'")
                click('battle-pause')
                page.wait_for_timeout(2400)
                shot('engagement')
                page.evaluate('window.__activeBattle.autoResolve()')
                page.locator('#battle-return').wait_for(state='visible')
                shot('result')
                click('battle-return')
                click('next-month')
                page.wait_for_timeout(600)
                shot('next-month')
                click('save-game')
                page.wait_for_timeout(900)
                page.reload()
                page.locator('#load-existing').wait_for(state='visible')
                click('load-existing')
                page.wait_for_function("document.body.dataset.state==='playing'")
                shot('reload')
            except Exception as exc:
                print(width, args.phase, str(exc)[:1200],flush=True)
                failures.append(f'{width}: {exc}')
                shot('error')
            finally:
                page.close()
                print('Browser failures', failures[:3],flush=True)
        browser.close()
finally:
    server.shutdown()
    (out/'errors.json').write_text(json.dumps(failures,indent=2))
if failures:
    raise RuntimeError(failures)
