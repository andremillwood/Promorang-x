"""Synthetic authenticated Host Door Board journey; every API request intercepted."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse, parse_qs
import os,sys,json,threading

stage,dist_path=sys.argv[1:3]
dist=Path(dist_path).resolve()
assert (dist/"index.html").is_file(),dist
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(dist),**kwargs)
    def do_GET(self):
        path=urlparse(self.path).path
        if not (dist/path.lstrip("/")).is_file():self.path="/index.html"
        return super().do_GET()
    def log_message(self,*args):pass
server=ThreadingHTTPServer(("127.0.0.1",0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{server.server_port}"
mid="11111111-1111-4111-8111-111111111111"
actor="22222222-2222-4222-8222-222222222222"
routepath=f"/host/moments/{mid}/guests"
moment={"id":mid,"title":"Review Night Show","status":"published","location":"Kingston · fixture","host_id":actor,"slug":"review-night-show","starts_at":"2030-01-01T02:00:00Z","effective_ends_at":"2030-01-01T05:00:00Z","venue_name":"Review venue","lifecycle":"upcoming","participant_count":0}
alice={"id":"a","full_name":"Alice Review","status":"confirmed","guest_count":2,"group_name":"Review party","pass_code":"PR-ALICE"}
bob={"id":"b","full_name":"Bob Review","status":"checked_in","guest_count":1,"pass_code":"PR-BOB","checked_in_at":"2030-01-01T02:10:00Z"}
carmen={"id":"c","full_name":"Carmen Review","status":"cancelled","guest_count":1,"pass_code":"PR-CARMEN"}
delivery={"id":"d","rsvp_id":"a","status":"failed","updated_at":"2030-01-01T01:10:00Z"}
out=Path("docs/design/v3/evidence/host-door-tabs")
out.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as p:
    exe=os.getenv("HOST_DOOR_BROWSER_EXECUTABLE")
    browser=p.chromium.launch(**({"executable_path":exe} if exe else {}),args=["--no-sandbox"])
    sizes=[(390,844),(1440,900)] if stage=="before" else [(320,720),(390,844),(768,1024),(1440,900)]
    for width,height in sizes:
      for theme in ["dark","light"]:
        context=browser.new_context(viewport={"width":width,"height":height},service_workers="block")
        page=context.new_page();errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)[:140]))
        session={"access_token":"local-review","refresh_token":"local","expires_at":2000000000,"token_type":"bearer","user":{"id":actor,"email":"review@example.test","user_metadata":{"full_name":"Review Host"},"app_metadata":{}}}
        page.add_init_script(f"""localStorage.setItem('theme',{json.dumps(theme)});localStorage.setItem('promorang:locale','en');localStorage.setItem('promorang:locale_explicit','1');localStorage.setItem('promorang_active_role','host');localStorage.setItem('sb-unavailable-auth-token',JSON.stringify({json.dumps(session)}));""")
        mode={"error":False,"pending":False}
        def intercept(r):
            u=urlparse(r.request.url);path=u.path
            if path.endswith("/rest/v1/user_roles"):return r.fulfill(json=[{"role":"host"}])
            if path.endswith("/rest/v1/profiles"):return r.fulfill(json={"user_id":actor,"full_name":"Review Host"})
            if "/moments/feed" in path:return r.fulfill(json={"data":{"moments":[moment],"live":[],"upcoming":[moment]}})
            if "/api/" in path and path.endswith(f"/guest-rsvp/moments/{mid}/operations"):
                if mode["error"]:return r.fulfill(status=503,json={"error":"Synthetic source failure"})
                return r.fulfill(json={"moment":moment,"summary":{"places_held":2,"checked_in":1,"reservations":1,"cancelled":1,"delivery_failures":1},"guests":[alice,bob,carmen],"deliveries":[delivery]})
            if r.request.method not in ("GET","HEAD","OPTIONS"):
                # The browser test performs no writes. Explicitly intercept everything.
                return r.fulfill(status=403,json={"error":"Read-only fixture"})
            if path.startswith("/rest/") or path.startswith("/api/") or u.netloc!=urlparse(origin).netloc:return r.fulfill(json=[])
            return r.continue_()
        page.route("**/*",intercept)
        page.goto(origin+routepath+"?source=review",wait_until="domcontentloaded",timeout=30000)
        page.get_by_role("heading",name="Review Night Show").wait_for(timeout=30000)
        page.wait_for_timeout(150)
        if stage=="before":
            box=page.get_by_role("textbox",name="Pass code").bounding_box()
            search=page.get_by_role("textbox",name="Search guests").bounding_box()
            result={"stage":stage,"width":width,"theme":theme,"passInputY":box["y"],"searchInputY":search["y"],"overflow":page.evaluate("document.documentElement.scrollWidth-innerWidth")}
            results.append(result);print(json.dumps(result),flush=True)
            page.screenshot(path=str(out/f"before-{theme}-{width}.jpg"),quality=85)
        else:
            tabs=page.get_by_role("tablist",name="Door Board views")
            tabs.wait_for(timeout=12000)
            for view,title in [("check-in","Check in"),("guests","Guests"),("messages","Messages")]:
                tab=tabs.get_by_role("tab",name=title,exact=view!="messages")
                if view!="check-in":tab.click()
                if view=="check-in":action=page.get_by_role("textbox",name="Pass code")
                elif view=="guests":action=page.get_by_role("textbox",name="Search guests")
                else:action=page.get_by_role("button",name="Retry message")
                action.wait_for()
                box=action.bounding_box()
                state=page.evaluate("""()=>({overflow:document.documentElement.scrollWidth-innerWidth,h1:[...document.querySelectorAll('h1')].map(x=>x.innerText),navBottom:[...document.querySelectorAll('nav')].filter(e=>getComputedStyle(e).position==='fixed'&&e.getBoundingClientRect().top>0).map(e=>e.getBoundingClientRect().top)})""")
                bottom=min(state["navBottom"]+[height])
                # Measure actual action visibility, not merely DOM presence.
                if not (box["y"]>=0 and box["y"]+box["height"]<bottom): page.screenshot(path=str(out/f"debug-{view}-{theme}-{width}.jpg"),quality=85)
                assert box["y"]>=0 and box["y"]+box["height"]<bottom,(width,theme,view,box,bottom)
                primary=page.get_by_role("button",name="Confirm arrival",exact=True).first if view in ("check-in","guests") else action
                primarybox=primary.bounding_box()
                if not (primarybox["y"]+primarybox["height"]<bottom):page.screenshot(path=str(out/f"debug-primary-{view}-{theme}-{width}.jpg"),quality=85)
                assert primarybox["height"]>=44 and primarybox["y"]+primarybox["height"]<bottom,(width,theme,view,primarybox,bottom)
                assert box["height"]>=44 and state["overflow"]<=0 and state["h1"]==["Review Night Show"],(width,theme,view,state)
                assert tabs.get_by_role("tab",selected=True).count()==1
                assert page.locator('[role=tabpanel]:visible').count()==1
                assert page.get_by_role('textbox',name='Pass code').count()==(1 if view=="check-in" else 0)
                assert page.get_by_role('textbox',name='Search guests').count()==(1 if view=="guests" else 0)
                assert page.get_by_role('button',name='Retry message').count()==(1 if view=="messages" else 0)
                assert not errors,errors
                result={"stage":stage,"width":width,"theme":theme,"view":view,"actionY":box["y"],"primaryY":primarybox["y"],"primaryHeight":primarybox["height"],"actionHeight":box["height"],"navTop":bottom,"overflow":state["overflow"],"h1":state["h1"],"pageErrors":errors.copy()}
                results.append(result);print(json.dumps(result),flush=True)
                page.screenshot(path=str(out/f"after-{view}-{theme}-{width}.jpg"),quality=85)
            if width==390 and theme=="dark":
                tabs.get_by_role("tab",name="Check in",exact=True).click()
                page.get_by_role("textbox",name="Pass code").fill("draft")
                check=tabs.get_by_role("tab",name="Check in",exact=True);check.focus();check.press("ArrowRight")
                assert tabs.get_by_role("tab",name="Guests",exact=True).evaluate("x=>x===document.activeElement")
                assert check.get_attribute("aria-selected")=="true"
                tabs.get_by_role("tab",name="Guests",exact=True).press("Enter")
                assert parse_qs(urlparse(page.url).query)=={"source":["review"],"view":["guests"]}
                page.get_by_role("textbox",name="Search guests").fill("Alice")
                assert page.get_by_text("Alice Review",exact=True).is_visible() and page.get_by_text("Bob Review",exact=True).count()==0
                check.click();assert page.get_by_role("textbox",name="Pass code").input_value()=="DRAFT"
                page.go_back();page.get_by_role("textbox",name="Search guests").wait_for();assert page.get_by_role("textbox",name="Search guests").input_value()=="Alice"
                page.goto(origin+routepath+"?view=messages",wait_until="domcontentloaded");page.get_by_role("button",name="Retry message").wait_for()
                mode["error"]=True;page.reload(wait_until="domcontentloaded");page.get_by_role("alert").filter(has_text="Guest list unavailable").wait_for()
                assert page.get_by_text("Alice Review",exact=True).count()==0
                results.append({"stage":stage,"width":width,"theme":theme,"keyboardManualActivation":True,"urlBackInputContinuity":True,"directLink":True,"sourceErrorHidesRoster":True})
        context.close()
    browser.close()
(out/f"{stage}.json").write_text(json.dumps(results,indent=2))
server.shutdown()
