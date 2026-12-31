import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { withI18n } from "@/test/withI18n";
import { translations } from "@/i18n/translations";
import { ActivationCommercialEvidence } from "./ActivationCommercialEvidence";
import type { CommercialEvidence, CommercialRule, CommercialAllocation } from "@/hooks/useActivationOperations";

afterEach(cleanup);
const evidence: CommercialEvidence = {proposal_id:"fixture", reservations:1,purchases:2,fulfilled:1,refunds:0,gross_amount:null,refunded_amount:null,currency:null,attributed_channels:null,last_commerce_at:null};
const rule: CommercialRule = {id:"funded",bucket:"operator",recipient_user_id:"fixture",amount:10,percentage:null,currency:"USD",required_evidence:"purchase",funded:true,active:true,terms:null};
const allocation=(currency:string,amount:number,id:string):CommercialAllocation=>({id,receipt_id:"fixture",bucket:"operator",recipient_user_id:"fixture",amount,currency,evidence_level:"purchase",status:"earned",created_at:"2026-12-30"});
describe.each(["en","es-419","pt-BR"] as const)("private receipt totals in %s",locale=>{
  it("does not display mixed-currency total or raw buyer data, and counts earned records",()=>{
    render(withI18n(<ActivationCommercialEvidence evidence={evidence} rules={[rule]} allocations={[allocation("USD",200,"a"),allocation("GBP",300,"b")]} />,locale));
    const c=translations[locale];
    expect(screen.getAllByText(c["activationCommerce.notRecorded"]).length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText(c["activationCommerce.sourceNote"])).toBeVisible();
    expect(screen.getByText(c["activationCommerce.pending"]).parentElement).toHaveTextContent("2");
    expect(screen.queryByText(/500/)).not.toBeInTheDocument();
  });
  it("renders known single-currency total without summing allocation currencies",()=>{
    render(withI18n(<ActivationCommercialEvidence evidence={{...evidence,gross_amount:42,currency:"USD"}} rules={[rule]} allocations={[allocation("USD",200,"a"),allocation("GBP",300,"b")]} />,locale));
    expect(screen.getByText(translations[locale]["activationCommerce.gross"]).parentElement).toHaveTextContent(/42/);
    expect(screen.getByText(translations[locale]["activationCommerce.pending"]).parentElement).toHaveTextContent("2");
    expect(screen.queryByText(/500/)).not.toBeInTheDocument();
  });
  it("does not crash on a non-currency legacy denomination",()=>{
    render(withI18n(<ActivationCommercialEvidence evidence={{...evidence,gross_amount:42,currency:"GEMS"}} />,locale));
    expect(screen.getByText(translations[locale]["activationCommerce.gross"]).parentElement).toHaveTextContent(translations[locale]["activationCommerce.notRecorded"]);
  });
});
