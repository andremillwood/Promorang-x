"""Synthetic, intercepted browser journeys; no production endpoints or transactions."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os, sys, threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from urllib.parse import urlparse

stage, dist_path = sys.argv[1:3]
dist=Path(dist_path).resolve()
assert (dist/"index.html").is_file(),dist
class StaticHandler(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(dist),**kwargs)
    def do_GET(self):
        path=urlparse(self.path).path
        if not (dist/path.lstrip("/")).is_file():self.path="/index.html"
        return super().do_GET()
    def log_message(self,*args):pass
server=ThreadingHTTPServer(("127.0.0.1",0),StaticHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{server.server_port}"
member_id = "22222222-2222-4222-8222-222222222222"
channel = {"tracking_link":"https://review.invalid/go/review", "tracking_code":"review",
           "metrics":{"clicks":4,"joins":2,"proof_verified":1},"label":"Review only"}
assignment = {"id":"assignment","status":"assigned","campaign":{"title":"Review street campaign","geo_label":"Kingston"}, "channel":channel,"flyer_url":"https://review.invalid/flyer"}
creator_link={"id":"link","campaign_id":"linked","label":"Fixture link","tracking_link":channel["tracking_link"],"metrics":channel["metrics"],"campaign":{"title":"Review creator campaign","status":"active"},"earnings":{"total":70,"pending":20,"paid":50}}
campaign={"id":"available","title":"Review available campaign","geo_label":"Kingston","geo_radius_meters":2000,"reward_rules":{"creator_verified_action_gems":2}}
outdir=Path("docs/design/v3/evidence/distribution-workspace");outdir.mkdir(parents=True,exist_ok=True)
results=[]
with sync_playwright() as playwright:
    executable=os.getenv("DISTRIBUTION_BROWSER_EXECUTABLE")
    options={"executable_path":executable} if executable else {}
    browser=playwright.chromium.launch(**options,args=["--no-sandbox"])
    for role in ["promoter","creator"]:
      for width,height in ([(390,844),(1440,900)] if stage=="before" else [(320,720),(390,844),(768,1024),(1440,900)]):
       for theme in ["dark","light"]:
        context=browser.new_context(viewport={"width":width,"height":height},service_workers="block",accept_downloads=True)
        p=context.new_page()
        session={"access_token":"local-review","refresh_token":"local","expires_at":2000000000,"token_type":"bearer","user":{"id":member_id,"email":"review@example.test","user_metadata":{"full_name":"Review Member"},"app_metadata":{}}}
        p.add_init_script(f"""localStorage.setItem("theme",{json.dumps(theme)});
          localStorage.setItem("promorang:locale","en");localStorage.setItem("promorang:locale_explicit","1");
          localStorage.setItem("promorang_active_role",{json.dumps(role)});
          localStorage.setItem("sb-unavailable-auth-token",JSON.stringify({json.dumps(session)}));""")
        mode={"name":"ready"}
        def route(r):
            u=urlparse(r.request.url);path=u.path
            if path.endswith("/rest/v1/user_roles"): return r.fulfill(json=[{"role":role}])
            if path.endswith("/rest/v1/profiles"): return r.fulfill(json={"user_id":member_id,"full_name":"Review Member"})
            if "/api/" in path and path.endswith("/promopush/promoter"):
                if mode["name"]=="error": return r.fulfill(status=503,json={"error":"Fixture failure"})
                return r.fulfill(json=[] if mode["name"]=="empty" else [assignment])
            if "/api/" in path and path.endswith("/promopush/creator-links"):
                if r.request.method=="POST": raise AssertionError("No mutation allowed in browser fixture")
                if mode["name"]=="error": return r.fulfill(status=503,json={"error":"Fixture failure"})
                return r.fulfill(json=[] if mode["name"]=="empty" else [creator_link])
            if "/api/" in path and path.endswith("/promopush/active-campaigns"):return r.fulfill(json=[] if mode["name"]=="empty" else [campaign])
            if path.startswith("/rest/") or path.startswith("/api/") or u.netloc!=urlparse(origin).netloc:return r.fulfill(json=[])
            return r.continue_()
        p.route("**/*", route)
        heading="Assigned street activations" if stage=="before" and role=="promoter" else "Street activations" if role=="promoter" else "Creator links"
        path="/promopush/"+role
        if stage!="before" and width==390 and theme=="dark":
            p.goto(origin+"/today",wait_until="domcontentloaded",timeout=60000)
            p.get_by_role("link",name="Street assignments" if role=="promoter" else "Creator links",exact=True).wait_for(timeout=30000)
            p.get_by_role("link",name="Street assignments" if role=="promoter" else "Creator links",exact=True).click()
            p.wait_for_url("**"+path)
        else:
            p.goto(origin+path,wait_until="domcontentloaded",timeout=60000)
        record="Review street campaign" if role=="promoter" else "Review creator campaign"
        try: p.get_by_text(record,exact=True).first.wait_for(timeout=30000)
        except Exception:
            print("Unexpected page",p.url,p.locator("body").inner_text()[:1500],flush=True)
            p.screenshot(path=str(outdir/f"{stage}-debug.jpg"))
            raise
        p.wait_for_timeout(250)
        observed=p.evaluate("""() => ({ heading:[...document.querySelectorAll("h1")].map(x=>x.innerText), overflow:document.documentElement.scrollWidth-innerWidth, theme:document.documentElement.className, visible:[...document.querySelectorAll("button")].filter(x=>x.getBoundingClientRect().top<innerHeight&&x.getBoundingClientRect().top>0).map(x=>x.innerText).filter(Boolean), font:getComputedStyle(document.querySelector("h1")).fontFamily })""")
        assert observed["overflow"]<=0,(role,width,theme,observed)
        if stage!="before":
          assert observed["heading"]==[heading], observed
          action=p.get_by_role("button",name="Download QR" if role=="promoter" else "Copy link",exact=True).first
          assert action.is_visible() and action.is_enabled()
          # Check focus via keyboard, and actual local file export on promoter desk.
          action.focus();assert action.evaluate("x=>x.matches(':focus')")
          box=action.bounding_box();assert box["height"]>=44
          if role=="promoter" and width==390 and theme=="dark":
            with p.expect_download() as download: action.click()
            assert download.value.suggested_filename.endswith(".svg")
          if role=="creator":
            assert p.get_by_text("Amounts are unavailable until currency-separated records can be verified.").is_visible()
          observed["primaryY"]=box["y"];observed["primaryHeight"]=box["height"]
        p.screenshot(path=str(outdir/f"{stage}-{role}-{theme}-{width}.jpg"),quality=85)
        results.append({"stage":stage,"role":role,"screen":width,"theme":theme,**observed})
        if stage!="before" and width==390 and theme=="dark":
          for state in ["empty","error"]:
            mode["name"]=state;p.reload(wait_until="domcontentloaded")
            if state=="empty":p.get_by_text("No assignments yet" if role=="promoter" else "No creator links yet",exact=True).wait_for(timeout=45000)
            else:
              p.get_by_role("alert").filter(has_text="Assignments are unavailable" if role=="promoter" else "Creator links are unavailable").wait_for(timeout=45000)
              assert p.get_by_text(record,exact=True).count()==0
            p.screenshot(path=str(outdir/f"{stage}-{role}-{state}-390.jpg"),quality=85)
            results.append({"stage":stage,"role":role,"screen":width,"theme":theme,"state":state,"observed":True})
        context.close()
    browser.close()
(outdir/f"{stage}.json").write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))

server.shutdown()
