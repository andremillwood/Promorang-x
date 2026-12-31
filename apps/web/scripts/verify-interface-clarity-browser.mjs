// Runs only against the same loopback, credential-free preview as Web Build.
// It uses the already locked ws package and the hosted CI's existing browser.
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import WebSocket from "ws";
import { readFileSync } from "node:fs";

// The Node 20 runner cannot import the TypeScript locale module directly.
const conversionSource = readFileSync(new URL("../src/i18n/public-conversion-copy.ts", import.meta.url), "utf8");
const english = conversionSource.split(/\ben:\s*\{/)[1]?.split(/\n  \},/)[0];
const businessHeading = english?.match(/\bbusiness:\s*"([^"]+)"/)?.[1];
assert.ok(businessHeading?.trim(), "Expected an English Business Start heading");

const base = new URL(process.env.FIND_OR_ASK_BASE_URL || "http://127.0.0.1:4173");
assert.ok(["127.0.0.1","localhost"].includes(base.hostname), "Only the local, non-production preview is eligible.");
const chrome = ["google-chrome","google-chrome-stable","chromium","chromium-browser"].find((name) =>
  spawnSync("bash", ["-lc", `command -v ${name}`]).status === 0);
assert.ok(chrome, "Chromium or Chrome must already be installed");
const profile = mkdtempSync(join(tmpdir(), "promorang-interface-"));
const processHandle = spawn(chrome, ["--headless=new","--no-sandbox","--disable-gpu","--disable-dev-shm-usage",
  "--remote-debugging-port=0",`--user-data-dir=${profile}`,"--no-first-run","--no-default-browser-check","about:blank"], {stdio:["ignore","ignore","pipe"]});
let socket;
const pending = new Map();
let nextId = 0;
function call(method, params = {}, sessionId) {
  return new Promise((resolve,reject)=>{
    const id = ++nextId;
    const timer = setTimeout(()=>{ pending.delete(id);reject(new Error(`CDP timeout: ${method}`)); },15000);
    pending.set(id,{resolve,reject,timer});
    socket.send(JSON.stringify({id,method,params,...(sessionId?{sessionId}:{})}));
  });
}
const pause = (ms)=>new Promise(resolve=>setTimeout(resolve,ms));
function contrast(fg,bg){
  const luminance=(color)=>color.match(/\d+(?:\.\d+)?/g).slice(0,3).map(Number).map(x=>x/255)
    .map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4)
    .reduce((a,x,i)=>a+x*[.2126,.7152,.0722][i],0);
  const values=[luminance(fg),luminance(bg)].sort((a,b)=>b-a);
  return (values[0]+.05)/(values[1]+.05);
}
async function pressKey(sessionId,key,code,keyCode){
  // Chrome's native Enter key produces a character/keypress event before the
  // default activation of a focused button. A rawKeyDown without text omits
  // that part of the interaction. Use the full keyDown event for Enter only;
  // Tab remains a raw navigation key. The actual UI transition and focus below
  // are still required, not simulated with a click or weakened assertions.
  const text = key === "Enter" ? "\r" : undefined;
  await call("Input.dispatchKeyEvent",{type:text ? "keyDown" : "rawKeyDown",key,code,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode,...(text ? {text,unmodifiedText:text} : {})},sessionId);
  await call("Input.dispatchKeyEvent",{type:"keyUp",key,code,windowsVirtualKeyCode:keyCode,nativeVirtualKeyCode:keyCode},sessionId);
}
async function focusThenTab(sessionId,selector){
  const focused=(await call("Runtime.evaluate",{expression:`(() => {let el=document.querySelector(${JSON.stringify(selector)}); if(!el)return false; el.focus();return document.activeElement===el})()`,returnByValue:true},sessionId)).result.value;
  assert.ok(focused,`Native focus target missing: ${selector}`);
  await pressKey(sessionId,"Tab","Tab",9);
}

async function waitFor(session, expression, label) {
  for (let n=0;n<90;n++) {
    const response=await call("Runtime.evaluate",{expression,returnByValue:true},session);
    if(response.result?.value) return response.result.value;
    await pause(250);
  }
  throw new Error(`Timed out waiting for ${label}`);
}
try {
  const wsUrl=await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error("Chrome did not report a debugging socket")),15000);
    let output="";
    processHandle.stderr.on("data",data=>{
      output += data.toString();
      const match=output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if(match){clearTimeout(timer);resolve(match[1]);}
    });
    processHandle.once("error",error=>{clearTimeout(timer);reject(error)});
    processHandle.once("exit",code=>{clearTimeout(timer);reject(new Error(`Chrome exited ${code}: ${output}`))});
  });
  socket=new WebSocket(wsUrl);
  socket.on("message",data=>{
    const response=JSON.parse(data.toString());
    if(!response.id || !pending.has(response.id)) return;
    const entry=pending.get(response.id);pending.delete(response.id);clearTimeout(entry.timer);
    response.error?entry.reject(new Error(JSON.stringify(response.error))):entry.resolve(response.result);
  });
  await new Promise((resolve,reject)=>{socket.once("open",resolve);socket.once("error",reject)});
  const {targetId}=await call("Target.createTarget",{url:"about:blank"});
  const {sessionId}=await call("Target.attachToTarget",{targetId,flatten:true});
  await call("Page.enable",{},sessionId);
  for(const viewport of [{width:390,height:844},{width:1440,height:1000}]){
    await call("Emulation.setDeviceMetricsOverride",{...viewport,deviceScaleFactor:1,mobile:false},sessionId);
    const compactBusiness = {
      "/for-merchants": {
        heading: "Tools for merchants",
        primary: "/business/start?outcome=bring-people-in",
        quickLabels: ["Table bookings", "Add product", "Coupons"],
        quickHrefs: ["/merchant/acquisition?kind=table", "/dashboard/products/add", "/merchant/acquisition?kind=coupon"],
        fees: ["J$500 / accepted lead", "J$200 / fulfilled booking"],
      },
      "/for-brands": {
        heading: "Campaigns for brands",
        primary: "/business/start?outcome=try-it",
        quickLabels: ["Draft campaign", "Sponsor pricing", "Request quote"],
        quickHrefs: ["/create/campaign", "/business/billing?tab=sponsor", "/contact?service=campaign"],
        fees: ["Sponsor an activation · 15%", "Organization reports · J$5,000 monthly"],
      },
      "/solutions": {
        heading: "For business",
        primary: "/business/start",
        quickLabels: ["Sell tickets", "Table bookings", "Draft campaign"],
        quickHrefs: ["/merchant/acquisition?kind=paid", "/merchant/acquisition?kind=table", "/create/campaign"],
        fees: ["3% of card sales", "optional 5%", "Extra blocks of 100 cost J$1,000 each.", "J$500 / accepted lead", "J$200 / fulfilled booking", "Sponsor an activation · 15%", "Organization reports · J$5,000 monthly"],
      },
    };
    for(const [path, expected, selector] of [
      ...Object.entries(compactBusiness).map(([path, config])=>[path,config.heading,".compact-business-primary"]),
      ["/business/start",businessHeading,".clarity-intake-progress"],
      ["/shop","Market",".marketplace-heading input[type=search]"],
    ]){
      await call("Page.navigate",{url:new URL(path+"?lang=en",base).href},sessionId);
      await waitFor(sessionId,`document.querySelector("h1")?.textContent.trim() === ${JSON.stringify(expected)} && !!document.querySelector(${JSON.stringify(selector)})`,path);
      await call("Runtime.evaluate",{expression:"document.fonts.ready.then(()=>true)",awaitPromise:true,returnByValue:true},sessionId);
      if(path==="/shop") await waitFor(sessionId,'document.querySelector(".marketplace-results")?.getAttribute("aria-busy") === "false"',"settled marketplace");
      const expression=`(() => {
        const main=document.querySelector("main");
        const rect=el=>({top:Math.round(el.getBoundingClientRect().top),height:Math.round(el.getBoundingClientRect().height),width:Math.round(el.getBoundingClientRect().width)});
        const action=main.querySelector(${JSON.stringify(selector)});
        const primary=main.querySelector(".compact-business-primary, .clarity-primary"), secondary=main.querySelector(".clarity-secondary");
        const nav=document.querySelector(".public-mobile-navigation");
        const visibleFold=nav&&getComputedStyle(nav).display!=="none"&&nav.getBoundingClientRect().height>0?nav.getBoundingClientRect().top:window.innerHeight;
        const quick=[...main.querySelectorAll(".compact-business-quick li a")].map(a=>({text:a.textContent.trim(),href:a.getAttribute("href"),foreground:getComputedStyle(a).color,background:getComputedStyle(a).backgroundColor,rect:rect(a)}));
        const option=main.querySelector(".marketing-outcome-row");
        return {
          heading:main.querySelector("h1")?.textContent.trim(),
          documentWidth:document.documentElement.scrollWidth,
          viewportWidth:window.innerWidth,
          action:rect(action),
          primary:primary?{foreground:getComputedStyle(primary).color,background:getComputedStyle(primary).backgroundColor,rect:rect(primary),href:primary.getAttribute("href")}:null,
          compactPrimaryCount:main.querySelectorAll(".compact-business-primary").length,
          quick, visibleFold,
          secondary:secondary?{foreground:getComputedStyle(secondary).color,rect:rect(secondary)}:null,
          firstChoice:option?rect(option):null,
          currentStep:main.querySelector(".clarity-intake-progress [aria-current=step]")?.textContent,
          fees:main.textContent.includes("J$500 / accepted lead")&&main.textContent.includes("J$200 / fulfilled booking"),
          states:main.querySelectorAll(".marketplace-state").length,
          searchHeight:main.querySelector("input[type=search]")?rect(main.querySelector("input[type=search]")).height:null,
          placeholder:main.querySelector("input[type=search]")?getComputedStyle(main.querySelector("input[type=search]"),"::placeholder").color:null,
          searchBackground:main.querySelector("input[type=search]")?getComputedStyle(main.querySelector("input[type=search]")).backgroundColor:null,
          planningNote:main.querySelector(".pp-business-header .pp-planning-note")?getComputedStyle(main.querySelector(".pp-business-header .pp-planning-note")).color:null,
          heroBackground:main.querySelector(".marketing-legacy-hero")?getComputedStyle(main.querySelector(".marketing-legacy-hero")).backgroundColor:getComputedStyle(main).backgroundColor
        };
      })()`;
      const metrics=(await call("Runtime.evaluate",{expression,returnByValue:true},sessionId)).result.value;
      assert.ok(metrics.documentWidth<=metrics.viewportWidth+2,`${path} horizontally overflows ${viewport.width}px: ${JSON.stringify(metrics)}`);
      if(compactBusiness[path]){
        const config=compactBusiness[path];
        const label=path;
        assert.equal(metrics.compactPrimaryCount,1,`${label} has one primary action`);
        assert.equal(metrics.primary.href,config.primary,`${label} primary destination`);
        // V3 onAction (ink950) and action (signal500) in packages/ui-tokens.
        assert.equal(metrics.primary.foreground,"rgb(11, 11, 12)");
        assert.equal(metrics.primary.background,"rgb(255, 85, 0)");
        assert.ok(metrics.primary.rect.height>=44,`${label} primary touch target`);
        assert.ok(metrics.primary.rect.top>=0&&metrics.primary.rect.top+metrics.primary.rect.height<=metrics.visibleFold,`${label} primary fully above the fold`);
        assert.ok(contrast(metrics.primary.foreground,metrics.primary.background)>=4.5,`${label} primary contrast`);
        assert.deepEqual(metrics.quick.map(a=>a.text),config.quickLabels,`${label} direct tool labels`);
        assert.deepEqual(metrics.quick.map(a=>a.href),config.quickHrefs,`${label} direct tool destinations`);
        assert.ok(metrics.quick.every(a=>a.rect.height>=44&&a.rect.top>=0&&a.rect.top+a.rect.height<=metrics.visibleFold),`${label} tools are touch targets in first fold`);
        assert.ok(metrics.quick.every(a=>contrast(a.foreground,a.background)>=4.5),`${label} tool label contrast against card surface`);
        await focusThenTab(sessionId,".compact-business-primary");
        await waitFor(sessionId,'document.activeElement?.matches(".compact-business-quick li:nth-child(1) a")',`${label} first quick tool keyboard focus`);
        for(const index of [2,3]){
          await pressKey(sessionId,"Tab","Tab",9);
          await waitFor(sessionId,`document.activeElement?.matches(".compact-business-quick li:nth-child(${index}) a")`,`${label} keyboard quick tool ${index}`);
        }
        const disclosureFocus=(await call("Runtime.evaluate",{expression:'(() => {const details=document.querySelector(".compact-business-fees"); const summary=details?.querySelector("summary"); if(!summary||details.open)return false; summary.focus(); return document.activeElement===summary})()',returnByValue:true},sessionId)).result.value;
        assert.ok(disclosureFocus,`${label} fees initially closed and keyboard focusable`);
        await pressKey(sessionId,"Enter","Enter",13);
        await waitFor(sessionId,'document.querySelector(".compact-business-fees")?.open===true',`${label} keyboard fee disclosure`);
        const visibleFees=(await call("Runtime.evaluate",{expression:`(() => {
          const tools=document.querySelector(".compact-business-fees #business-tools");
          if(!tools||!tools.getBoundingClientRect().height)return false;
          const visible=[...tools.querySelectorAll("p,a")].filter(el=>el.getBoundingClientRect().height>0&&getComputedStyle(el).visibility==="visible");
          return ${JSON.stringify(config.fees)}.every(fee=>visible.some(el=>el.textContent.includes(fee)));
        })()`,returnByValue:true},sessionId)).result.value;
        assert.ok(visibleFees,`${label} original published fee labels are visible after keyboard activation`);
        await pressKey(sessionId,"Enter","Enter",13);
        await waitFor(sessionId,'document.querySelector(".compact-business-fees")?.open===false',`${label} keyboard fee disclosure closes`);
      } else if(path==="/business/start"){
        assert.match(metrics.currentStep,/Goal/);
        assert.ok(metrics.firstChoice.top<viewport.height,`first outcome is below the fold at ${viewport.width}px: ${JSON.stringify(metrics)}`);
        assert.ok(metrics.firstChoice.height>=44);
        assert.ok(contrast(metrics.planningNote,metrics.heroBackground)>=4.5,"Business setup planning note contrast against hero base");
        // Verify keyboard activation and focus transfer in the closed local preview.
        const focusChoice=(await call("Runtime.evaluate",{expression:'(() => {const choice=document.querySelector("button.marketing-outcome-row"); if(!choice)return false; choice.focus(); return document.activeElement===choice})()',returnByValue:true},sessionId)).result.value;
        assert.ok(focusChoice);
        await pressKey(sessionId,"Enter","Enter",13);
        await waitFor(sessionId,'document.querySelector(".clarity-intake-progress [aria-current=step]")?.textContent.includes("Business type")',"keyboard Enter activation advances business step");
        await waitFor(sessionId,'document.activeElement?.hasAttribute("data-step-heading") && /business/i.test(document.activeElement.textContent)',"business type heading focus after Enter");
      } else {
        assert.ok(metrics.searchHeight>=44);
        assert.ok(contrast(metrics.placeholder,metrics.searchBackground)>=4.5,"Shop placeholder contrast");
        assert.ok(metrics.states<=1,"loading/unavailable/empty/search state must not overlap");
        const marketNavigation=(await call("Runtime.evaluate",{expression:`(() => {
          const nav=document.querySelector("nav.market-v8-nav");
          return nav?{label:nav.getAttribute("aria-label"),links:[...nav.querySelectorAll("a")].map(a=>({label:a.textContent.trim(),href:a.getAttribute("href"),current:a.getAttribute("aria-current"),height:a.getBoundingClientRect().height,visible:a.getBoundingClientRect().width>0&&getComputedStyle(a).visibility==="visible"}))}:null;
        })()`,returnByValue:true},sessionId)).result.value;
        assert.equal(marketNavigation?.label,"Market sections");
        assert.deepEqual(marketNavigation.links.map(a=>a.label),["Tickets","Offers","Shop","Bookings"]);
        assert.deepEqual(marketNavigation.links.map(a=>a.href),["/shop?view=tickets","/shop?view=offers","/shop","/shop?view=bookings"]);
        assert.deepEqual(marketNavigation.links.filter(a=>a.current==="page").map(a=>a.label),["Shop"]);
        assert.ok(marketNavigation.links.every(a=>a.visible&&a.height>=44),"All four market links must be visible touch targets");
        await focusThenTab(sessionId,".market-v8-nav a:nth-child(1)");
        await waitFor(sessionId,'document.activeElement?.matches(".market-v8-nav a:nth-child(2)")',"market Offers keyboard focus");
        await pressKey(sessionId,"Tab","Tab",9);
        await waitFor(sessionId,'document.activeElement?.matches(".market-v8-nav a:nth-child(3)")',"market Shop keyboard focus");
        await pressKey(sessionId,"Tab","Tab",9);
        await waitFor(sessionId,'document.activeElement?.matches(".market-v8-nav a:nth-child(4)")',"market Bookings keyboard focus");
        for(const [index,view] of [[1,"tickets"],[2,"offers"],[4,"bookings"],[3,"shop"]]){
          const routeSelector=".market-v8-nav a:nth-child("+index+")";
          const focused=(await call("Runtime.evaluate",{expression:`(() => {const link=document.querySelector(${JSON.stringify(routeSelector)});if(!link)return false;link.focus();return document.activeElement===link})()`,returnByValue:true},sessionId)).result.value;
          assert.ok(focused,"Native market link focus: "+view);
          await pressKey(sessionId,"Enter","Enter",13);
          await waitFor(sessionId,`(() => {
            const url=new URL(location.href),expected=${JSON.stringify(view)};
            return url.pathname==="/shop"&&(url.searchParams.get("view")||"shop")===expected
              &&document.querySelector(${JSON.stringify(routeSelector)})?.getAttribute("aria-current")==="page"
              &&(["shop","bookings"].includes(expected))===!!document.querySelector(".marketplace-heading input[type=search]")
              &&(expected!=="bookings"||(document.querySelector(".marketplace-heading h2")?.textContent.trim()==="Bookings"&&!document.querySelector(".marketplace-filters")));
          })()`,"market keyboard route "+view);
        }
        await waitFor(sessionId,'document.querySelector(".marketplace-results")?.getAttribute("aria-busy") === "false"',"settled marketplace after keyboard return");

      }
      console.log(`${viewport.width}x${viewport.height} ${path} ${JSON.stringify(metrics)}`);
    }
  }
  console.log("Commercial interface browser verification passed: desktop/mobile layout, direct CTA contrast, touch targets, outcome reach and state separation.");
} finally {
  socket?.close();
  processHandle.kill("SIGTERM");
  await pause(300);
  rmSync(profile,{recursive:true,force:true,maxRetries:2});
}
