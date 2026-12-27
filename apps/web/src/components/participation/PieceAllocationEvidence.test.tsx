import React from "react";
import { afterEach, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { I18nProvider } from "@/i18n/I18nContext";
import { MomentPieceAllocation, PieceAllocationEvidence } from "./PieceAllocationEvidence";

const moment={id:"11111111-2222-4333-8444-555555555555",content_origin:"stakeholder_created",ownership_status:"owned",host_id:"fixture-host"};
function view(node:React.ReactNode,locale="en") { localStorage.setItem("promorang:locale",locale);localStorage.setItem("promorang:locale_explicit","1"); return render(<I18nProvider>{node}</I18nProvider>); }
afterEach(()=>{cleanup();localStorage.clear()});

it("shows one literal unknown statement without numeric value or an action",()=>{
  view(<MomentPieceAllocation moment={moment}/>);
  const panel=screen.getByRole("region",{name:"Complimentary Pieces"});
  expect(within(panel).getByText("No complimentary allocation is verified for this Moment.")).toBeTruthy();
  expect(panel.querySelector("a,button,dd")).toBeNull();
  expect(panel.textContent).not.toMatch(/\d|price|claim/i);
});
it.each([
  {...moment,id:"demo-event"}, {...moment,is_curated_editorial:true},
  {...moment,content_origin:"demo"}, {...moment,content_origin:"imported",ownership_status:"unclaimed",host_id:null},
  {...moment,content_origin:"scraped",ownership_status:"owned",claim_status:"pending"}
])("does not suggest involvement on unverified illustrative or external records",m=>{
  view(<MomentPieceAllocation moment={m}/>);
  expect(screen.queryByRole("region")).toBeNull();
});
it("claimed external Moment has the same unknown read-only statement",()=>{
  view(<MomentPieceAllocation moment={{...moment,content_origin:"imported",claim_status:"verified"}}/>);
  expect(screen.getByText("No complimentary allocation is verified for this Moment.")).toBeTruthy();
});
it.each([["es-419","No se ha verificado una asignación gratuita para este Momento."],["pt-BR","Nenhuma alocação gratuita foi verificada para este Momento."]])("localizes detail in %s",(locale,text)=>{
  view(<MomentPieceAllocation moment={moment}/>,locale);
  expect(screen.getByText(text)).toBeTruthy();
});
it.each([["withheld","Complimentary availability is not disclosed."],["unavailable","Complimentary availability could not be checked."]] as const)("distinct %s state without arbitrary count",(state,text)=>{
  view(<PieceAllocationEvidence scope="content" state={state}/>);
  expect(screen.getByText(text)).toBeTruthy();
  expect(screen.getByRole("region").querySelector("a,button,dd")).toBeNull();
});
