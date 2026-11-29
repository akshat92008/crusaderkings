"""Royal Cartographer resolution and local-font gate (no external requests)."""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'qa-screenshots';OUT.mkdir(exist_ok=True)
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(ROOT)))
server.daemon_threads=True
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(server.server_port)
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
  for width,height in [(1280,720),(1366,768),(1920,1080),(2560,1440),(3440,1440)]:
   context=browser.new_context(viewport={'width':width,'height':height},reduced_motion='reduce',device_scale_factor=1)
   context.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base) else route.abort())
   page=context.new_page();errors=[];missing=[]
   page.on('pageerror',lambda e:errors.append(str(e)))
   page.on('response',lambda r:missing.append(r.url) if r.status>=400 and ('/ui-v2/' in r.url or '/assets/game-art/ui/' in r.url) else None)
   page.goto(base,wait_until='domcontentloaded',timeout=45000)
   page.locator('#start-faction option').first.wait_for(state='attached',timeout=45000)
   page.select_option('#start-faction','england');page.select_option('#start-difficulty','peaceful')
   page.click('#start-new');page.locator('#quick-nav').wait_for(state='visible')
   fonts=page.evaluate("""async()=>{const a=await document.fonts.load('400 16px "Reign Source Serif"');const b=await document.fonts.load('400 16px "Reign Source Sans"');return a.some(f=>f.status==='loaded')&&b.some(f=>f.status==='loaded')}""")
   assert fonts,'Local font load failed'
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
   assert page.locator('#world-map').bounding_box()['height']>=height*.55
   page.screenshot(path=str(OUT/f'v2-{width}x{height}-atlas.png'),timeout=45000)
   page.click('#open-priorities');assert page.locator('#crown-dispatch').is_visible()
   back=page.locator('#nav-back');box=back.bounding_box()
   assert page.evaluate('([x,y])=>!!document.elementFromPoint(x,y)?.closest("#nav-back")',[box['x']+box['width']/2,box['y']+box['height']/2]),'Drawer navigation is obscured'
   page.click('#close-management');page.click('#open-province');assert page.locator('#province-panel [data-v2-province-section="recruit"]').is_visible()
   page.locator('[data-v2-province-section="recruit"]').click()
   assert page.locator('[data-section="recruit"]').get_attribute('open') is not None
   page.screenshot(path=str(OUT/f'v2-{width}x{height}-province.png'),timeout=45000)
   assert not missing,missing
   assert not errors,errors
   print(f'PASS UI v2 {width}x{height}: fonts, atlas, dispatch, drawer, contextual action')
   context.close()
  page=browser.new_page(viewport={'width':1280,'height':900})
  page.goto(base+'/ui-gallery.html')
  page.wait_for_function("document.querySelector('#gallery-manifest').textContent.includes('registered runtime assets')")
  assert page.locator('#gallery-tiles img').count()==16
  page.wait_for_function("Array.from(document.querySelectorAll('#gallery-tiles img')).every(i=>i.complete&&i.naturalWidth>0)")
  page.screenshot(path=str(OUT/'v2-component-gallery.png'),full_page=True,timeout=45000)
  browser.close()
finally:
 server.shutdown()
