"""Local synthetic public landing review. No credentials or network requests to external services."""
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright
import sys, json, os, threading

stage, dist_path=sys.argv[1:3]
dist=Path(dist_path).resolve()
assert (dist/'index.html').exists()
out=Path('docs/design/v3/evidence/public-landing-editorial')
out.mkdir(parents=True,exist_ok=True)
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):super().__init__(*args,directory=str(dist),**kw)
    def do_GET(self):
        path=urlparse(self.path).path
        if not (dist/path.lstrip('/')).is_file(): self.path='/index.html'
        return super().do_GET()
    def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f'http://127.0.0.1:{server.server_port}'
photo=next((dist/'assets').glob('moment-concert-*.jpg'),None)
moments=[{"id":f"11111111-1111-4111-8111-11111111111{i}","title":title,"slug":f"review-{i}","starts_at":f"2030-04-{10+i}T23:00:00Z","effective_ends_at":f"2030-04-{11+i}T02:00:00Z","venue_name":"Kingston review fixture","category":cat,"city":"Kingston","country":"JM","image_url":f"/assets/{photo.name}" if photo else None,"status":"published","description":"Synthetic local review inventory","lifecycle":"upcoming","schedule_precision":"exact","timezone":"America/Jamaica","participant_count":0} for i,(title,cat) in enumerate(zip(["Live music review","Dining review","Art workshop review","Weekend review"],["Music","Food","Culture","Nightlife"]),1)]
rows=[]
scenarios=[(390,844,'dark','en'),(1440,900,'dark','en')] if stage=='before' else [(w,h,t,'en') for w,h in [(320,720),(390,844),(768,1024),(1024,768),(1440,900)] for t in ('dark','light')]+[(390,844,'dark','es-419'),(390,844,'light','pt-BR')]
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH","/usr/bin/chromium"),args=['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-component-update','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'])
    for w,h,theme,locale in scenarios:
        ctx=browser.new_context(viewport={'width':w,'height':h},service_workers='block',reduced_motion='reduce')
        page=ctx.new_page(); errors=[]; forbidden=[]; sceneRequests=[]; missionRequests=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script(f"localStorage.theme={json.dumps(theme)};localStorage['promorang:locale']={json.dumps(locale)};localStorage['promorang:locale_explicit']='1';localStorage['promorang:selected_city']='kingston';")
        def intercept(r):
            u=urlparse(r.request.url); path=u.path
            if r.request.method not in ('GET','HEAD','OPTIONS'):
                forbidden.append(path); return r.fulfill(status=403,json={"error":"Read-only fixture"})
            if 'moments/feed' in path:return r.fulfill(json={"data":{"moments":moments,"live":[],"upcoming":moments}})
            if '/offers/public' in path:return r.fulfill(json={"success":True,"data":[{"id":"fixture-offer","title":"Dining offer review","status":"active","starts_at":"2020-01-01","quantity_reserved":0,"quantity_redeemed":0,"reward_type":"coupon","fulfillment_type":"code","offer_distributions":[{"channel":"direct","trigger_event":"claim","is_active":True}]}]})
            if '/o2o/feed' in path:
                missionRequests.append(path);return r.fulfill(status=404,json={"error":"Legacy route absent"})
            if path.endswith('/rest/v1/scenes') and r.request.method=='GET':
                sceneRequests.append(path);return r.fulfill(json=[{"id":"scene-fixture","slug":"kingston-food-review","title":"Kingston food Scene review","description":"Synthetic public review fixture","city":"Kingston","country":"Jamaica","visibility":"public","status":"active","metadata":{},"image_url":f"/assets/{photo.name}" if photo else None}])
            if path.startswith('/api/') or u.netloc!=urlparse(origin).netloc:
                if r.request.resource_type in ('image','font','stylesheet','script'):return r.abort()
                if path.endswith('/auth/v1/user'):return r.fulfill(status=401,json={})
                return r.fulfill(json=[] if '/rest/v1/' in path else {"success":True,"data":[]})
            return r.continue_()
        page.route('**/*',intercept)
        page.goto(origin+'/',wait_until='domcontentloaded')
        page.locator('main').first.wait_for(timeout=15000)
        page.locator('main h1').first.wait_for(state='attached',timeout=15000)
        if stage=='after':page.locator('.acquisition-hero').wait_for(timeout=12000)
        page.locator('#moments').wait_for(timeout=12000)
        page.evaluate('document.fonts.ready')
        page.screenshot(path=str(out/f'{stage}-{theme}-{locale}-{w}-hero.jpg'),quality=85)
        result=page.evaluate("""() => ({title: document.querySelector('main h1').innerText,overflow:document.documentElement.scrollWidth-innerWidth,hero:document.querySelector('main header')?.getBoundingClientRect().height,navTop:[...document.querySelectorAll('nav')].filter(x=>getComputedStyle(x).position==='fixed'&&x.getBoundingClientRect().top>0).map(x=>x.getBoundingClientRect().top),cta:[...document.querySelectorAll('.acquisition-hero .acquisition-actions a')].map(x=>({text:x.innerText,top:x.getBoundingClientRect().top,bottom:x.getBoundingClientRect().bottom,h:x.getBoundingClientRect().height,href:x.getAttribute('href')})),inventory:document.querySelectorAll('#moments .public-home-item').length,h1:document.querySelectorAll('main h1').length})""")
        result.update(stage=stage,theme=theme,locale=locale,width=w,pageErrors=errors)
        rows.append(result);print(json.dumps(result),flush=True)
        assert result['overflow']==0 and result['h1']==1 and not errors,result
        if stage=='after':
            # Every CTA is a real route; primary must be within first usable viewport.
            assert len(result['cta'])==2 and result['cta'][0]['href']=='/discover' and result['cta'][1]['href']=='/auth?mode=signup&role=participant&next=/card'
            assert all(cta['h']>=44 for cta in result['cta'])
            assert result['cta'][0]['bottom']<min(result['navTop']+[h]),result
            assert result['inventory']==3,result
            tabs=page.locator('.acquisition-highlight-tabs')
            assert tabs.count()==1 and page.locator('.home-opportunities').count()==1
            assert tabs.locator('button[aria-selected=true]').count()==1
            panel=page.locator('.acquisition-highlight-panel');panel.locator('a[href^="/moments/"]').wait_for()
            heroBounds=page.locator('.acquisition-hero').bounding_box();highlightBounds=page.locator('.acquisition-highlight').bounding_box()
            result['highlightBottom']=highlightBounds['y']+highlightBounds['height'];result['highlightTop']=highlightBounds['y'];result['highlightWithinHero']=highlightBounds['y']>=heroBounds['y'] and highlightBounds['y']+highlightBounds['height']<=heroBounds['y']+heroBounds['height']+1
            assert result['highlightWithinHero'],result
            assert highlightBounds['y']+44 < min(result['navTop']+[h]),result
            assert result['highlightBottom']<=min(result['navTop']+[h])+4,result
            tabs.locator('button').nth(0).focus();page.keyboard.press('ArrowRight')
            assert tabs.locator('button').nth(1).get_attribute('aria-selected')=='true'
            panel.locator('a[href="/offers/fixture-offer"]').wait_for()
            if (w,theme,locale) in [(390,'dark','en'),(1440,'dark','en')]:page.screenshot(path=str(out/f'after-{w}-offer-tab.jpg'),quality=85)
            page.keyboard.press('ArrowRight');panel.locator('a[href="/scenes/kingston-food-review"]').wait_for()
            assert tabs.locator('button').nth(2).inner_text()=={'en':'Scenes','es-419':'Escenas','pt-BR':'Cenas'}[locale]
            assert len(sceneRequests)==1 and len(missionRequests)==0,(sceneRequests,missionRequests)
            result['sceneReadCount']=len(sceneRequests);result['legacyMissionReadCount']=len(missionRequests)
            result['sceneHighlightBottom']=page.locator('.acquisition-highlight').bounding_box()['y']+page.locator('.acquisition-highlight').bounding_box()['height'];assert result['sceneHighlightBottom']<=min(result['navTop']+[h])+4,result
            if (w,theme,locale) in [(320,'dark','en'),(390,'dark','en'),(1440,'dark','en')]:page.screenshot(path=str(out/f'after-{w}-scene-tab.jpg'),quality=85)
            if (w,theme,locale)==(390,'dark','en'):
                panel.locator('a[href="/scenes/kingston-food-review"]').click();page.wait_for_url('**/scenes/kingston-food-review');page.go_back();page.locator('.acquisition-highlight').wait_for();tabs=page.locator('.acquisition-highlight-tabs');panel=page.locator('.acquisition-highlight-panel');tabs.locator('button').nth(2).click();panel.locator('a[href="/scenes/kingston-food-review"]').wait_for()
                result['sceneRouteBack']=True
            page.keyboard.press('End');assert panel.locator('a[href="#request-offer"]').count()==1
            page.keyboard.press('Home');assert panel.locator('a[href^="/moments/"]').count()==1
            if w>=1024 and locale=='en':
                for label in ['Discover menu','Offers menu','For business menu']:
                    trigger=page.get_by_role('button',name=label,exact=True);trigger.focus();page.keyboard.press('Enter');menu=page.get_by_role('menu');menu.wait_for();box=menu.bounding_box();assert box['x']>=0 and box['x']+box['width']<=w+1 and box['y']+box['height']<=h+1,(label,box)
                    assert menu.get_by_role('menuitem').count()>=3
                    if w==1440 and theme=='dark':page.screenshot(path=str(out/f'after-{w}-{label.replace(" ","-")}.jpg'),quality=85)
                    page.keyboard.press('Escape');menu.wait_for(state='hidden');assert trigger.evaluate('x=>document.activeElement===x')
                if w==1440 and theme=='dark':
                    trigger=page.get_by_role('button',name='For business menu',exact=True);trigger.click();menu=page.get_by_role('menu');menu.wait_for();menu.get_by_role('menuitem',name='For Merchants').click();page.wait_for_url('**/for-merchants');page.go_back();page.locator('.acquisition-highlight').wait_for();assert page.get_by_role('menu').count()==0
                    trigger=page.get_by_role('button',name='Offers menu',exact=True);trigger.click();page.get_by_role('menu').get_by_role('menuitem',name='Get your PromoCard').click();page.wait_for_url('**/auth?**');assert 'next=/card' in page.url;page.go_back();page.locator('.acquisition-highlight').wait_for();assert page.get_by_role('menu').count()==0
            if (w,theme,locale)==(390,'dark','en'):
                tabs.locator('button').nth(3).click();panel.locator('a[href="#request-offer"]').click();page.locator('#request-offer').wait_for();assert '#request-offer' in page.url
                page.goto(origin+'/',wait_until='domcontentloaded');page.locator('.acquisition-highlight').wait_for();tabs=page.locator('.acquisition-highlight-tabs')

            for section,label in [('.acquisition-card-feature','card'),('.acquisition-benefits','benefits'),('#feed-start','proof'),('.acquisition-editorial-story','loop'),('.acquisition-partner-spread','partners'),('#scenes','scenes'),('.acquisition-request-section','request'),('.acquisition-extra-paths','utility'),('.acquisition-close','close')]:
                if (w,theme,locale) in [(390,'dark','en'),(1440,'dark','en'),(1440,'light','en')]:
                    page.locator(section).scroll_into_view_if_needed()
                    page.locator(section).evaluate("x=>x.scrollIntoView({block:'start'})")
                    page.screenshot(path=str(out/f'{stage}-{theme}-{locale}-{w}-{label}.jpg'),quality=85)
            if (w,theme,locale)==(390,'dark','en'):
                # Optional interactive product preview opens in an accessible dialog instead of a stacked disclosure.
                trigger=page.locator('.acquisition-story-cta');assert page.locator('[data-experience-preview]').count()==0
                trigger.click();dialog=page.get_by_role('dialog');dialog.wait_for();assert dialog.locator('[data-experience-preview]').is_visible();assert dialog.locator('a[href="/how-it-works"]').count()==1
                page.keyboard.press('Escape');dialog.wait_for(state='hidden');assert trigger.evaluate('x=>document.activeElement===x')
                # Existing request composition retains category, editable text and canonical action URL.
                request=page.locator('#request-offer');request.get_by_role('button',name='Eat out').click();request.locator('textarea').fill('Local dinner review');assert request.locator('a[href^="/search?"][href*="recovery=request_something"]').count()==1
                page.locator('.acquisition-hero a').first.click()
                page.wait_for_url('**/discover',timeout=10000)
                page.go_back(); page.locator('.acquisition-hero').wait_for()
                page.locator('.acquisition-hero a').nth(1).click()
                page.wait_for_url('**/auth?**',timeout=12000)
                assert 'mode=signup' in page.url and 'next=/card' in page.url,page.url
                rows.append({'interaction':'Accessible dialog opens/closes and returns focus; request composition works; Explore goes to Discover; Back returns; PromoCard routes to signup/card.','locale':locale,'width':w,'theme':theme})
        if stage=='after':
            result['documentHeight']=page.evaluate('document.documentElement.scrollHeight')
        ctx.close()
    browser.close()
server.shutdown()
(out/f'{stage}.json').write_text(json.dumps(rows,indent=2))
