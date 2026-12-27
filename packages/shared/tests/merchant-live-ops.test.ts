import { describe, expect, it } from "vitest";
import { summarizeMerchantLiveOps, summarizeFulfilledPurchaseValue, readMerchantMoney } from "../src";
describe("merchant live operations", () => {
  it("separates stock pressure, counter work, and fulfilled value", () => {
    const summary = summarizeMerchantLiveOps([
      { id: "1", name: "Meal", inventory_quantity: 3, is_active: true },
      { id: "2", name: "Drink", inventory_quantity: 0, is_active: true },
    ], [
      { id: "r1", receipt_type: "claim", status: "pending" },
      { id: "r2", receipt_type: "purchase", status: "fulfilled", amount: 2500, currency:"JMD" },
    ]);
    expect(summary).toMatchObject({ activeListings: 2, lowStock: 1, soldOut: 1, needsAction: 1, fulfilled: 1, fulfilledPurchaseValue: {amounts:[{currency:"JMD",amount:2500}],unavailableCount:0} });
  });
  const row=(amount:unknown,currency:unknown,status="fulfilled",type="purchase")=>({id:"x",status,receipt_type:type,amount:amount as number,currency:currency as string});
  it("groups currencies without converting or combining",()=>expect(summarizeFulfilledPurchaseValue([row(2500,"JMD"),row("5.25","USD"),row(500,"JMD")])).toEqual({amounts:[{currency:"JMD",amount:3000},{currency:"USD",amount:5.25}],unavailableCount:0}));
  it("does not count pending/cancelled or redeemed non-purchases",()=>expect(summarizeFulfilledPurchaseValue([row(99,"USD","pending"),row(100,"JMD","cancelled"),row(5,"USD","fulfilled","redemption")])).toEqual({amounts:[],unavailableCount:0}));
  it("does not substitute USD or zero for missing/invalid inputs",()=>expect(summarizeFulfilledPurchaseValue([row(20,null),row(null,"JMD"),row("", "USD"),row("not a number","JMD"),row(20,"ZZZ"),row(-8,"JMD")])).toEqual({amounts:[],unavailableCount:6}));
  it("preserves known currency totals separately from unknown records",()=>expect(summarizeFulfilledPurchaseValue([row(20,"USD"),row(20,null)])).toEqual({amounts:[{currency:"USD",amount:20}],unavailableCount:1}));
  it("preserves explicit recorded zero",()=>expect(readMerchantMoney(0,"JMD")).toEqual({currency:"JMD",amount:0}));
  it("unknown or malformed currency and nonnumber are unavailable",()=>{for(const [a,c] of [[true,"USD"],[" ","USD"],[0,"XX"],[Infinity,"USD"],[15,"jmd"]])expect(readMerchantMoney(a,c)).toBeNull()});
  it("counts all returned rows instead of a displayed slice",()=>expect(summarizeMerchantLiveOps([],Array.from({length:9},(_,i)=>({id:String(i),status:"pending",receipt_type:"claim"}))).needsAction).toBe(9));
});
