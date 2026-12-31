"""Local built-app checks. No request reaches a live provider."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse
import threading, os, json
root=Path.cwd(); dist=root/'apps/web/dist'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(dist),**kwargs)
 def do_GET(self):
  if not (dist/urlparse(self.path).path.lstrip('/')).is_file():self.path='/index.html'
  return super().do_GET()
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
host=f'http://127.0.0.1:{server.server_port}'
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox','--disable-dev-shm-usage'])
 for theme,width in [('dark',390),('light',1440)]:
  context=browser.new_context(viewport={'width':width,'height':900},service_workers='block')
  page=context.new_page()
  page.add_init_script(f"localStorage.theme='{theme}'; localStorage['promorang:locale']='en'; localStorage['promorang:locale_explicit']='1';")
  posts=[]; errors=[]
  page.on('pageerror',lambda error:errors.append(str(error)))
  def intercept(r):
   u=urlparse(r.request.url); path=u.path
   if path=='/api/email/contact' and r.request.method=='OPTIONS':
    r.fulfill(status=204,headers={'Access-Control-Allow-Origin':host,'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'Content-Type'});return
   if path=='/api/email/contact':
    posts.append(r.request.post_data_json)
    r.fulfill(status=400 if len(posts)==1 else 200,headers={'Access-Control-Allow-Origin':host},json={'error':'Synthetic retry'} if len(posts)==1 else {'success':True}); return
   if u.netloc!=urlparse(host).netloc and r.request.resource_type=='script':
    r.fulfill(body='',content_type='application/javascript');return
   if u.netloc!=urlparse(host).netloc and r.request.resource_type in ('image','font','stylesheet'):
    r.abort();return
   if path.startswith('/api/') or u.netloc!=urlparse(host).netloc:
    r.fulfill(json=[] if '/rest/v1/' in path else {'success':True,'data':[]});return
   r.continue_()
  page.route('**/*',intercept)
  page.goto(host+'/contact?service=campaign')
  page.get_by_role('heading',name='Get in touch').wait_for()
  page.evaluate('document.fonts.ready')
  assert page.locator('#topic').input_value()=='partnership'
  expected_subject=page.locator('#subject').input_value(); assert expected_subject
  for selector,value in [('#first-name','Fixture'),('#last-name','Visitor'),('#contact-email','fixture@example.invalid'),('#message','Synthetic local test only')]:page.locator(selector).fill(value)
  page.get_by_role('button',name='Send Message').evaluate('(x)=>x.scrollIntoView({block: "center", behavior: "instant"})');page.wait_for_timeout(300);page.get_by_role('button',name='Send Message').click()
  page.get_by_role('alert').filter(has_text='Synthetic retry').wait_for(timeout=5000)
  assert page.locator('#message').input_value()=='Synthetic local test only'
  page.get_by_role('button',name='Send Message').focus();page.get_by_role('button',name='Send Message').press('Enter')
  page.get_by_role('heading',name='Message Sent!').wait_for()
  assert len(posts)==2 and posts[0]==posts[1]
  assert posts[0]=={'first_name':'Fixture','last_name':'Visitor','email':'fixture@example.invalid','topic':'partnership','subject':expected_subject,'message':'Synthetic local test only'}
  page.goto(host+'/business/start')
  page.get_by_role('heading',name='Plan your next move.').wait_for()
  choice=page.get_by_role('button',name='Bring people in',exact=False);choice.focus();choice.press('Enter')
  heading=page.get_by_role('heading',name='What kind of business is this?');heading.wait_for()
  assert heading.evaluate('(x)=>document.activeElement===x')
  page.get_by_role('button',name='Change outcome',exact=False).click()
  page.get_by_role('button',name='Bring people in',exact=False).wait_for()
  tools=page.get_by_text('Skip the brief and go directly to business tools',exact=True)
  tools.focus();tools.press('Enter')
  assert page.locator('#business-tools').is_visible()
  assert page.get_by_role('link',name='Sell tickets').get_attribute('href')=='/merchant/acquisition?kind=paid'
  assert not errors,errors
  results.append({'theme':theme,'width':width,'contact':'prefill, pointer submit, keyboard retry, exact stubbed retry/success, no real send','brief':'keyboard selection, focus, return and existing fee tools','errors':errors})
  context.close()
 browser.close()
server.shutdown()
out=root/'docs/design/v3/evidence/public-conversion/interaction-results.json'
out.write_text(json.dumps(results,indent=2))
print(json.dumps(results))
