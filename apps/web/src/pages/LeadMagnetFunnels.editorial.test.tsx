import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { withI18n } from "@/test/withI18n";
import type { Locale } from "@/i18n/translations";
import { diagnosticCopy, localizedPlan, localizedDemandBoard } from "@/i18n/diagnostic-copy";
import LeadMagnetFunnels from "./LeadMagnetFunnels";
import { writeSponsorBrief } from "@/lib/commercial-intent";

vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"https://invalid.example"}));
vi.mock("@/lib/marketing-attribution",()=>({
 rememberMarketingIntent:vi.fn(),captureGrowthAttribution:()=>({lastTouch:{utm_source:"synthetic",sourcePath:"/free/demand?email=private@example.test",referrer:"https://example.test/private?x=secret",utm_term:"bad term with spaces"}}),
 getAnonymousId:()=>"synthetic",trackGrowthEvent:vi.fn().mockResolvedValue(undefined),
}));
vi.mock("@/lib/commercial-intent",()=>({BRAND_LANDING_PATH:"/for-brands?from=sponsor",rememberBrandEntry:vi.fn(),writeSponsorBrief:vi.fn()}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();localStorage.clear();sessionStorage.clear();});
function open(key="demand",locale:Locale="en"){
 return render(withI18n(<MemoryRouter initialEntries={["/free/"+key]}><Routes><Route path="/free/:funnel" element={<LeadMagnetFunnels/>}/></Routes></MemoryRouter>,locale));
}
function answer(key:keyof typeof diagnosticCopy.en.funnels,locale:Locale="en"){
 const copy=diagnosticCopy[locale]; const intro=copy.funnels[key];
 for(let i=0;i<4;i++){
  fireEvent.click(screen.getByRole("button",{name:intro.questions[i][2][0]}));
  fireEvent.click(screen.getByRole("button",{name:i===3?copy.result:copy.next}));
 }
}
it("does not advance on selection; allows revision and resets across funnel routes",()=>{
 open("scene");
 const intro=diagnosticCopy.en.funnels.scene;
 expect(screen.getByRole("button",{name:"Next question"})).toBeDisabled();
 fireEvent.click(screen.getByRole("button",{name:intro.questions[0][2][0]}));
 expect(screen.getByRole("button",{name:intro.questions[0][2][0]})).toHaveAttribute("aria-pressed","true");
 fireEvent.click(screen.getByRole("button",{name:"Next question"}));
 fireEvent.click(screen.getByRole("button",{name:"Previous question"}));
 expect(screen.getByRole("button",{name:intro.questions[0][2][0]})).toHaveAttribute("aria-pressed","true");
 fireEvent.click(screen.getByRole("link",{name:diagnosticCopy.en.funnels.demand.title}));
 expect(screen.getByRole("button",{name:"Next question"})).toBeDisabled();
});
it("does not display a numeric score or verified demand; keeps canonical merchant handoff",()=>{
 open("demand");
 answer("demand");
 expect(screen.getByRole("heading",{name:"Test for first-time visits"})).toBeVisible();
 expect(screen.getByText("A visit hypothesis to test")).toBeVisible();
 expect(screen.queryByText(/\/100|what the demand actually is/i)).toBeNull();
 expect(screen.getByRole("link",{name:"Explore merchant tools"})).toHaveAttribute("href",expect.stringContaining("business=Food+or+drink"));
 expect(JSON.parse(sessionStorage.getItem("promorang_merchant_demand")||"{}")).toMatchObject({business:"Food or drink"});
 fireEvent.click(screen.getByRole("button",{name:"Previous question"}));
 expect(screen.getByRole("heading",{name:diagnosticCopy.en.funnels.demand.questions[3][0]})).toBeVisible();
});
it("sends only explicit contact data and canonical answers, preserves optional unchecked marketing consent",async()=>{
 const mock=vi.fn().mockResolvedValue({ok:true,json:async()=>({data:{saved:true,leadId:"synthetic-lead"}})});
 vi.stubGlobal("fetch",mock); open("demand");answer("demand");
 expect(mock).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText("Keep a copy (optional)"));
 fireEvent.change(screen.getByRole("textbox",{name:"Email"}),{target:{value:"test@example.test"}});
 expect(screen.getByRole("checkbox")).not.toBeChecked();
 fireEvent.click(screen.getByRole("button",{name:"Save and request report"}));
 await waitFor(()=>expect(screen.getByRole("status")).toHaveTextContent("Email delivery is not confirmed"));
 const body=JSON.parse(mock.mock.calls[0][1].body);
 expect(body).toMatchObject({email:"test@example.test",marketingConsent:false,answers:{business:"Food or drink"},landingPath:"/free/demand",referrerUrl:null,attribution:{utm_source:"synthetic"},result:{score:89}});
 expect(JSON.stringify(body.attribution)).not.toMatch(/private|secret|bad term/);
 expect(localStorage.getItem("promorang_lead_demand")).not.toMatch(/test@example|answers/);
});
it.each(["es-419","pt-BR"] as const)("preserves localized questions, result, disclosure and canonical route in %s",locale=>{
 open("creator",locale); answer("creator",locale);
 expect(screen.getByText(diagnosticCopy[locale].truth)).toBeVisible();
 expect(screen.getByRole("link",{name:diagnosticCopy[locale].funnels.creator.cta})).toHaveAttribute("href","/for-creators");
});

it.each(["scene","moment","demand","creator","sponsor"] as const)("opens %s directly as a question, distinguishes the sample from actual plan and requires no report email",key=>{
 const mock=vi.fn();vi.stubGlobal("fetch",mock);
 open(key);
 const intro=diagnosticCopy.en.funnels[key];
 expect(screen.getByRole("heading",{name:intro.title})).toBeVisible();
 expect(screen.getByText("Example plan")).toBeVisible();
 expect(screen.queryByRole("button",{name:diagnosticCopy.en.start})).toBeNull();
 expect(screen.getByRole("button",{name:diagnosticCopy.en.next})).toBeDisabled();
 expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow","0");
 answer(key);
 expect(screen.getByText("Based on your answers")).toBeVisible();
 expect(screen.getByRole("link",{name:intro.cta})).toBeVisible();
 expect(screen.getByText(diagnosticCopy.en.truth)).toBeVisible();
 expect(mock).not.toHaveBeenCalled();
});
it("renders a safe Scene exercise for unknown and prototype-like paths",()=>{
 open("constructor");
 expect(screen.getByRole("heading",{name:diagnosticCopy.en.funnels.scene.title})).toBeVisible();
});

it("writes natural, action-specific Scene advice instead of inserting title-cased answer labels",()=>{
 expect(localizedPlan("en","scene",[0,1,2,3]).title).toBe("Try a small gathering");
 expect(localizedPlan("en","scene",[0,1,2,3]).insight).toBe("Try a small, curated table on a relaxed Sunday for fresh energy and surprise. Prioritize making a memory worth keeping.");
 expect(localizedPlan("es-419","scene",[0,1,2,3]).insight).toBe("Prueba una mesa pequeña y selecta un domingo tranquilo para encontrar energía y sorpresa. Prioriza crear un recuerdo.");
 expect(localizedPlan("pt-BR","scene",[0,1,2,3]).insight).toBe("Experimente uma mesa pequena e selecionada em um domingo tranquilo para encontrar energia e surpresa. Priorize criar uma lembrança.");
});
it.each(["en","es-419","pt-BR"] as const)("produces a distinct, complete, punctuated result for all 256 answer combinations across every tool in %s",locale=>{
 for(const key of Object.keys(diagnosticCopy[locale].funnels) as (keyof typeof diagnosticCopy.en.funnels)[]){
  const results=new Set<string>();
  for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){
   const plan=localizedPlan(locale,key,[a,b,c,d]);
   expect(plan.insight).not.toMatch(/undefined|null|NaN|\s{2,}|[a-z] (?:New energy|A small|Sunday reset|I drive)|\$[0-9]|\d+%/);
   expect(plan.insight).toMatch(/[.!?]$/);
   expect(plan.moves).toHaveLength(3);
   expect(plan.moves[0]).not.toMatch(/undefined|null|NaN/);
   results.add(plan.insight);
  }
  expect(results.size).toBe(256);
  expect(localizedPlan(locale,key,[0,0,0,0]).moves[0]).not.toBe(localizedPlan(locale,key,[3,3,3,3]).moves[0]);
  expect(localizedPlan(locale,key,[0,0,0,0]).title).not.toBe(localizedPlan(locale,key,[3,3,3,3]).title);
 }
});
it.each(["en","es-419","pt-BR"] as const)("gives a conditional merchant hypothesis without invented demand, currency, or capacity in %s",locale=>{
 for(let a=0;a<4;a++)for(let b=0;b<4;b++)for(let c=0;c<4;c++)for(let d=0;d<4;d++){
  const board=localizedDemandBoard(locale,[a,b,c,d]);expect(board).toHaveLength(5);
  expect(board[0][1]).toBe(diagnosticCopy[locale].funnels.demand.questions[1][2][b]);
  expect(board[3][1]).toBe(diagnosticCopy[locale].funnels.demand.questions[3][2][d]);
  expect(board.flat().join(" ")).not.toMatch(/\$|%|[0-9]|undefined|null/);
 }
});
it("passes the same natural sponsor plan downstream while retaining the canonical answer labels",()=>{
 open("sponsor");answer("sponsor");
 const plan=localizedPlan("en","sponsor",[0,0,0,0]);
 expect(screen.getByText(plan.insight)).toBeVisible();
 expect(writeSponsorBrief).toHaveBeenLastCalledWith({human:"They discover something new",action:"Qualified attendance",role:"Enable the experience",proof:"What people actually did",insight:plan.insight,name:plan.title});
});
