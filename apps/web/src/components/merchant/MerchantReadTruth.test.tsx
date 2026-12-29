import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { translations } from "@/i18n/translations";
const state=vi.hoisted(()=>({owner:"owner-a",fetch:vi.fn()}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({session:{user:{id:state.owner},access_token:"token-"+state.owner},user:{id:state.owner}})}));
vi.mock("@/hooks/use-toast",()=>({useToast:()=>({toast:vi.fn()})}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({t:(key:keyof typeof translations.en,vars:Record<string,string|number>={})=>(translations.en[key]||key).replace(/\{\{(\w+)\}\}/g,(_,k)=>String(vars[k]??k)),formatNumber:String}),useLocalizedText:()=> (key:keyof typeof translations.en)=>translations.en[key]||key}));
import ProductCatalogManager from "./ProductCatalogManager";
import { MerchantCommerceConsole } from "./MerchantCommerceConsole";
import { API_BASE_URL } from "@/lib/api";
const receipt=(id:string,amount:number,currency:string)=>({id,status:"fulfilled",receipt_type:"purchase",amount,currency,occurred_at:"2026-12-27T14:00:00Z",merchant_products:{name:id}});
const response=(data:unknown,ok=true)=>Promise.resolve({ok,json:()=>Promise.resolve(data)});
function allReads(input:string){
 if(input.endsWith("/sales"))return response([]);
 if(input.endsWith("/receipts"))return response({receipts:[receipt("fixture-jmd",2500,"JMD"),receipt("fixture-usd",5,"USD")]});
 if(input.endsWith("/live-ops"))return response({listings:[],receipts:[],moments:[],live_moment_ids:[]});
 if(input.endsWith("/merchant-payment-orders"))return response({orders:[]});
 if(input.endsWith("/direct-payment-methods"))return response({methods:[]});
 if(input.endsWith("/commerce-cases"))return response({cases:[]});
 return response([],false);
}
const mount=(child:React.ReactNode,client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:300000}}}))=>render(<QueryClientProvider client={client}><MemoryRouter>{child}</MemoryRouter></QueryClientProvider>);
beforeEach(()=>{state.owner="owner-a";state.fetch.mockReset();vi.stubGlobal("fetch",state.fetch);});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
it("catalog read uses canonical API and error does not display empty catalog or product count",async()=>{state.fetch.mockImplementation(()=>response({},false));mount(<ProductCatalogManager/>);expect(await screen.findByRole("alert")).toHaveTextContent("Could not load the product catalog");expect(state.fetch.mock.calls[0][0]).toBe(`${API_BASE_URL}/merchant/products`);expect(screen.queryByText(/No products yet/)).not.toBeInTheDocument()});
it("catalog retry recovers a genuine empty response",async()=>{state.fetch.mockImplementationOnce(()=>response({},false)).mockImplementation(()=>response([]));mount(<ProductCatalogManager/>);await screen.findByRole("alert");fireEvent.click(screen.getByRole("button",{name:"Refresh"}));await screen.findByText(/No products yet/);expect(screen.getByText("Products returned: 0")).toBeVisible()});
it("catalog owner change cannot render previous owner's cached product",async()=>{state.fetch.mockImplementation((_url:string,opts:any)=>response(opts.headers.Authorization==="Bearer token-owner-a"?[{id:"a",name:"Merchant A item",is_active:true,total_sales:0}]:[]));const client=new QueryClient({defaultOptions:{queries:{retry:false}}});const view=mount(<ProductCatalogManager/>,client);await screen.findByText("Merchant A item");state.owner="owner-b";view.rerender(<QueryClientProvider client={client}><MemoryRouter><ProductCatalogManager/></MemoryRouter></QueryClientProvider>);expect(screen.queryByText("Merchant A item")).not.toBeInTheDocument();await screen.findByText(/No products yet/)});
it("commerce waits for all six reads before enabling controls",async()=>{let release:()=>void;state.fetch.mockImplementation((url:string)=>url.endsWith("/direct-payment-methods")?new Promise(r=>{release=()=>r({ok:true,json:async()=>({methods:[]})})}):allReads(url));mount(<MerchantCommerceConsole/>);await waitFor(()=>expect(state.fetch).toHaveBeenCalledTimes(6));expect(state.fetch.mock.calls.every(([url])=>String(url).startsWith(API_BASE_URL+"/"))).toBe(true);expect(screen.getByRole("status")).toHaveTextContent("Loading");expect(screen.queryByText("Cash on pickup")).not.toBeInTheDocument();release!();await screen.findByText("Cash on pickup")});
it("merchant payment methods failure does not falsely show disabled controls",async()=>{state.fetch.mockImplementation((url:string)=>url.endsWith("/direct-payment-methods")?response({success:false},false):allReads(url));mount(<MerchantCommerceConsole/>);await screen.findByRole("alert");expect(screen.queryByText("Cash on pickup")).not.toBeInTheDocument();expect(screen.queryByText("Nothing waiting")).not.toBeInTheDocument()});
it("merchant values show explicit JMD and USD rather than an assumed single sum",async()=>{state.fetch.mockImplementation(allReads);mount(<MerchantCommerceConsole/>);await screen.findByText(/Commerce totals reflect only the returned records/);expect(screen.getAllByText(/JMD.*2,500/).length).toBeGreaterThan(0);expect(screen.getAllByText(/USD.*5/).length).toBeGreaterThan(0);expect(screen.queryByText(/USD.*2,505/)).not.toBeInTheDocument()});
it("keeps explicitly owned pending receipt facts visible while all mutation controls stay locked on payment-order outage",async()=>{
 state.fetch.mockImplementation((url:string)=>url.endsWith("/merchant-payment-orders")?response({success:false},false):
 url.endsWith("/receipts")?response({receipts:[{id:"receipt-1",merchant_id:state.owner,status:"pending",receipt_type:"reservation",occurred_at:"2026-12-27T14:00:00Z",redemption_code:"PRIVATE_CODE",amount:2500,currency:"JMD"}]}):allReads(url));
 mount(<MerchantCommerceConsole/>);
 await screen.findByText("Pending receipts returned");
 expect(screen.getByRole("alert")).toHaveTextContent("Record review only.");
 expect(screen.getByText("Reservation")).toBeVisible();
 expect(screen.queryByText("PRIVATE_CODE")).not.toBeInTheDocument();
 expect(screen.queryByText("Cash on pickup")).not.toBeInTheDocument();
 expect(screen.queryByText("Nothing waiting")).not.toBeInTheDocument();
});
