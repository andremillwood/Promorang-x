from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
import sys, json, threading, os
# Local browser-only synthetic inventory. Every non-bundled network request is intercepted.
root=Path.cwd()
stage=sys.argv[1]
output=root/'docs/design/v3/evidence/public-conversion'
output.mkdir(parents=True,exist_ok=True)
dist=root/'apps/web/dist'
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs): super().__init__(*args,directory=str(dist),**kwargs)
    def do_GET(self):
        from urllib.parse import urlparse
        p=urlparse(self.path).path
        if not (dist/p.lstrip('/')).is_file(): self.path='/index.html'
        return super().do_GET()
    def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
host=f'http://127.0.0.1:{server.server_port}'
assets=list((dist/'assets').glob('moment-*.jpg'))
moments=[{"id":f"11111111-1111-4111-8111-11111111111{i}","title":title,"slug":f"review-{i}","starts_at":f"2027-04-{10+i}T23:00:00Z","effective_ends_at":f"2027-04-{11+i}T02:00:00Z","venue_name":"Kingston review fixture","category":cat,"city":"Kingston","country":"JM","image_url":f"/assets/{asset.name}","status":"published","description":"Synthetic local review inventory","lifecycle":"upcoming","schedule_precision":"exact","timezone":"America/Jamaica","participant_count":0} for i,(title,cat,asset) in enumerate(zip(["Live music review","Dining review","Art workshop review","Weekend review"],["Music","Food","Culture","Nightlife"],assets),1)]
routes=['about','pricing','contact','business/start']
if len(sys.argv)>2: routes=sys.argv[2:]
if stage not in ('before','after'): raise ValueError('Use before or after')
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for theme in ['dark','light']:
  for width,height,locale in [(320,780,'es-419'),(390,844,'en'),(768,1024,'pt-BR'),(1440,900,'en'),(1440,900,'es-419'),(390,844,'pt-BR')]:
   if stage=='before' and theme=='light':continue
   for route in routes:
    context=browser.new_context(viewport={'width':width,'height':height},service_workers='block')
    page=context.new_page()
    page.add_init_script(f"localStorage.theme='{theme}'; localStorage['promorang:locale']='{locale}'; localStorage['promorang:locale_explicit']='1';")
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)[:180]))
    def intercept(r):
     from urllib.parse import urlparse
     u=urlparse(r.request.url); path=u.path
     if 'moments/feed' in path:
      r.fulfill(json={"data":{"moments":moments,"live":[],"upcoming":[]}});return
     if u.netloc!=urlparse(host).netloc and r.request.resource_type=='script':
      r.fulfill(body='',content_type='application/javascript');return
     if u.netloc!=urlparse(host).netloc and r.request.resource_type in ('image','font','stylesheet'):
      r.abort();return
     if path.startswith('/api/') or u.netloc!=urlparse(host).netloc:
      if path.endswith('/auth/v1/user'):r.fulfill(status=401,json={});return
      r.fulfill(json= [] if '/rest/v1/' in path else {"success":True,"data":[]});return
     r.continue_()
    page.route('**/*',intercept)
    page.goto(host+'/'+route,wait_until='domcontentloaded')
    try:
     page.locator('main').first.wait_for(timeout=12000)
     page.locator('h1').first.wait_for(timeout=10000,state='attached')
     page.evaluate("document.fonts.ready")
     page.wait_for_timeout(400)
     name=route.replace('/','-') or 'home'
     page.screenshot(path=str(output/f'{stage}-{theme}-{name}-{width}-{locale}.jpg'),type='jpeg',quality=75)
     data=page.evaluate('''() => ({title:document.querySelector('h1')?.innerText,scrollWidth:document.documentElement.scrollWidth,viewport:innerWidth,main:!!document.querySelector('main'),mainColor:getComputedStyle(document.querySelector('main')).color,mainBackground:getComputedStyle(document.querySelector('main')).backgroundColor,primary:[...document.querySelectorAll('main .public-product-primary,main .conversion-submit,main .marketing-outcome-row')].slice(0,1).map(x=>({text:x.innerText.trim(),top:x.getBoundingClientRect().top,height:x.getBoundingClientRect().height,fg:getComputedStyle(x).color,bg:getComputedStyle(x).backgroundColor})),buttons:[...document.querySelectorAll('main a')].slice(0,6).map(x=>({label:x.innerText.trim(),href:x.getAttribute('href')}))})''')
    except Exception as e: data={'error':str(e)[:180]}
    data.update({'route':'/'+route,'theme':theme,'width':width,'locale':locale,'pageErrors':errors})
    results.append(data);print(json.dumps(data),flush=True);context.close()
 browser.close()
server.shutdown()
(output/f'{stage}-results.json').write_text(json.dumps(results,indent=2))
