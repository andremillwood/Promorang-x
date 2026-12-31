"""Built-app fixture only, never production user or provider. Run in loopback-only network namespace."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlparse
import os,sys,json,threading
dist=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
baseline=sys.argv[3]=="before"
assert (dist/"index.html").is_file()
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
mid="11111111-1111-4111-8111-111111111111";actor="22222222-2222-4222-8222-222222222222";rid="33333333-3333-4333-8333-333333333333";pid="44444444-4444-4444-8444-444444444444"
when="2026-12-31T19:00:00Z"
memory={"id":pid,"title":"Kingston listening session","moment_id":mid,"issued_at":when,"rarity":"common","metadata":{}}
moment={"id":mid,"title":"Kingston listening session","description":"Private fixture used only for visual journey verification.","status":"published","location":"Kingston · fixture","host_id":None,"slug":"review-night","starts_at":"2030-01-01T02:00:00Z","ends_at":"2030-01-01T05:00:00Z","venue_name":"Review venue","is_active":True,"ownership_status":"owned","content_origin":"stakeholder_created","visibility":"open","max_participants":100}
quote={"object_type":"moment","object_id":mid,"access_type":"join","allowed":True,"already_unlocked":False,"final_key_cost":0}
receipt={"id":rid,"user_id":actor,"lifecycle_status":"available","source_type":"proof_submission","source_id":rid,"headline":"Verified proof added to your Vault","description":"Kingston listening session is part of your retained record.","proof":{"moment_id":mid,"proof_submission_id":rid,"memory_id":pid},"rewards":[{"currency":"memory","amount":1}],"created_at":when}
profile={"id":actor,"user_id":actor,"full_name":"Review Participant","display_name":"Review Participant","name":"Review Participant","onboarding_completed":True,"username":"review-participant"}
results=[]
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ["REVIEW_BROWSER"],args=["--no-sandbox"])
 for width,height,theme in [(390,844,"dark"),(1440,900,"dark"),(390,844,"light"),(320,720,"light")]:
  ctx=browser.new_context(viewport={"width":width,"height":height},service_workers="block");page=ctx.new_page();errors=[];state={"empty":False}
  page.on("pageerror",lambda e:errors.append(str(e)[:200]))
  session={"access_token":"local-review","refresh_token":"local","expires_at":2000000000,"token_type":"bearer","user":{"id":actor,"email":"fixture@example.invalid","user_metadata":{"full_name":"Review Participant"},"app_metadata":{}}}
  page.add_init_script(f"""localStorage.setItem('theme',{json.dumps(theme)});localStorage.setItem('promorang:locale','en');localStorage.setItem('promorang:locale_explicit','1');localStorage.setItem('promorang_active_role','participant');localStorage.setItem('sb-example-auth-token',JSON.stringify({json.dumps(session)}));""")
  def intercept(r):
   u=urlparse(r.request.url);path=u.path;empty=state["empty"]
   if u.netloc==urlparse(origin).netloc and not path.startswith(("/rest/","/api/")):return r.continue_()
   if path.endswith("/rest/v1/user_roles"):return r.fulfill(json=[{"role":"participant"}])
   if path.endswith("/rest/v1/profiles"):return r.fulfill(json=profile)
   if path.endswith("/rest/v1/users"):return r.fulfill(json=profile)
   if path.endswith("/rest/v1/economy_wallets"):return r.fulfill(json=None if empty else {"user_id":actor,"points":125,"promokeys":2})
   if path.endswith("/rest/v1/user_balances"):return r.fulfill(json=None if empty else {"user_id":actor,"balance":5,"balance_type":"gems","currency":"GEMS"})
   if path.endswith("/rest/v1/reward_receipts"):return r.fulfill(json=[] if empty else [receipt])
   if path.endswith("/rest/v1/world_crew_members"):return r.fulfill(json=[] if empty else [{"crew_id":rid}])
   if path.endswith("/rest/v1/world_crews"):return r.fulfill(json=[{"id":rid,"name":"Review Crew"}])
   if path.endswith("/rest/v1/scene_memberships"):return r.fulfill(json=[] if empty else [{"scene_id":pid}])
   if path.endswith("/rest/v1/scenes"):return r.fulfill(json=[{"id":pid,"slug":"review-scene","title":"Review Scene"}])
   if path.endswith("/vault"):return r.fulfill(json={"success":True,"vault":{"memories":[] if empty else [memory],"summary":{"total_memories":0 if empty else 1},"active_perks":[]}})
   if path.endswith("/pioneer-points/public/leaderboard"):return r.fulfill(json={"season":{"name":"Review season","status":"active"},"entries":[]})
   if path.endswith(f"/participation/moments/{mid}/journey"):
    return r.fulfill(json={"success":True,"facts":{"moment_id":mid,"joined_at":None if empty else when,"checked_in_at":None if empty else when,"participation_status":None if empty else "joined","proof_state":"needed" if empty else "verified","memory_id":None if empty else pid}})
   if path.endswith("/rest/v1/moments") and ("select=%2A" in u.query or "select=*" in u.query):return r.fulfill(json=moment)
   if path.endswith("/rest/v1/rpc/acquisition_action"):return r.fulfill(json=[])
   if path.endswith(f"/participation/moments/{mid}/status"):return r.fulfill(json={"success":True,"joined":True,"checked_in":True,"participation":{"status":"joined","joined_at":when,"checked_in_at":when},"access_quote":quote})
   if path.endswith(f"/moment-economy/moments/{mid}"):return r.fulfill(json={"success":True,"economics":None,"moves":[]})
   if path.endswith(f"/proof/moments/{mid}/requirements"):return r.fulfill(json={"success":True,"requirements":[]})
   if path.endswith(f"/commerce/moments/{mid}/context"):return r.fulfill(json={"success":True,"data":{"moment_id":mid,"participation":{"state":"joined"},"commerce":[],"moves":[],"promoshare":{"ticket_count":0,"active_draw_count":0}}})
   if path.endswith("/experience/progress"):return r.fulfill(json={"success":True,"world":{"path":{"counts":{}},"health":[]}})
   if r.request.method not in ("GET","HEAD","OPTIONS"):return r.fulfill(status=403,json={"error":"No real writes"})
   if u.netloc!=urlparse(origin).netloc or path.startswith("/rest/") or path.startswith("/api/"):return r.fulfill(json=[])
   return r.continue_()
  page.route("**/*",intercept)
  page.goto(origin+"/progress",wait_until="domcontentloaded",timeout=30000)
  if baseline:
   page.wait_for_timeout(2500);page.screenshot(path=str(out/f"before-{width}-{theme}.jpg"),quality=85,full_page=False,timeout=10000)
   results.append({"width":width,"theme":theme,"baseline":True,"title":page.title(),"body":page.locator('body').inner_text()[:400],"errors":errors.copy()})
  else:
   page.get_by_role("heading",name="Your progress",exact=True).wait_for(timeout=30000)
   page.get_by_text("Participation verified",exact=True).wait_for(timeout=20000)
   assert page.get_by_text("125",exact=True).is_visible()
   assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
   page.screenshot(path=str(out/f"after-{width}-{theme}.jpg"),quality=85,full_page=False,timeout=10000)
   page.get_by_role("tab",name="My circles").click();page.get_by_role("link",name="Review Scene").wait_for()
   assert page.get_by_role("link",name="Review Scene").get_attribute("href")=="/scenes/review-scene"
   page.screenshot(path=str(out/f"circles-{width}-{theme}.jpg"),quality=85,full_page=False,timeout=10000)
   page.get_by_role("tab",name="Standings").click();page.get_by_text("No positive member rankings returned for this season.").wait_for()
   page.screenshot(path=str(out/f"standing-{width}-{theme}.jpg"),quality=85,full_page=False,timeout=10000)
   page.goto(origin+"/progress?moment="+mid);page.get_by_role("heading",name="Your participation in this Moment").wait_for()
   page.get_by_text("Participation verified",exact=True).wait_for();assert page.get_by_role("link",name="Return to Moment",exact=True).get_attribute("href")=="/moments/"+mid
   page.screenshot(path=str(out/f"moment-progress-{width}-{theme}.jpg"),quality=85,full_page=False,timeout=10000)
   if width in (390,1440) and theme=="dark":
    for name,path in [("today","/today"),("profile","/profile"),("vault","/vault"),("moment","/moments/"+mid)]:
     page.goto(origin+path,wait_until="domcontentloaded");page.wait_for_timeout(1700)
     l=page.locator('a[href^="/progress"]').filter(has_text="Your participation in this Moment" if name=="moment" else "My progress")
     l.first.wait_for(timeout=15000);visible=l.count()>0
     if visible:l.first.scroll_into_view_if_needed()
     page.screenshot(path=str(out/f"entry-{name}-{width}-{theme}.jpg"),quality=85,full_page=False,timeout=10000)
     results.append({"entry":name,"width":width,"visible":visible,"path":page.url.replace(origin,"")})
   results.append({"width":width,"theme":theme,"progress":True,"overflow":page.evaluate("document.documentElement.scrollWidth-innerWidth"),"errors":errors.copy()})
  ctx.close()
 browser.close()
(out/"browser-results.json").write_text(json.dumps(results,indent=2))
print(json.dumps(results,indent=2))
server.shutdown()
