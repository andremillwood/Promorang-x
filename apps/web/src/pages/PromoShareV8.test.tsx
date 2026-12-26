import {cleanup,fireEvent,render,screen,waitFor,within} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import PromoShare from "./PromoShare";
import {PromoShareTicketDrawModal} from "@/components/promoshare/PromoShareTicketDrawModal";
import {translations} from "@/i18n/translations";
const fixture=vi.hoisted(()=>({signedIn:true,owner:"test-user",locale:"en",response:{} as any}));
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:fixture.signedIn?{id:fixture.owner}:null,session:fixture.signedIn?{access_token:"synthetic-"+fixture.owner}:null,activeRole:"participant"})}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:fixture.locale,t:(key:string)=>(translations[fixture.locale as keyof typeof translations] as Record<string,string>)[key]||key,formatNumber:(n:number)=>String(n)})}));
vi.mock("@/i18n/geo-locale",()=>({currentUiLocale:()=>"en-US"}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
vi.mock("@/components/guidance/GuidanceDisclosure",()=>({GuidanceDisclosure:({children}:any)=><section>{children}</section>}));
vi.mock("@/components/promoshare/PromoShareEligibilityPanel",()=>({PromoShareEligibilityPanel:()=>null}));
vi.mock("@/components/featured/SponsoredBadge",()=>({SponsoredPoolBanner:()=>null}));
vi.mock("@/lib/api",()=>({API_BASE_URL:"https://example.invalid"}));
const row={id:"entry-1",source_type:"moment",source_action:"verified_join",entry_count:2,weight_value:5,created_at:"2026-12-25T16:00:00Z",cycles:{cycle_name:"Recorded cycle"}};
const draw={id:"draw-1",cycle_type:"weekly",end_at:"2027-01-01T12:00:00Z",jackpot_amount:7,userTickets:2,totalTickets:11,poolItems:[]};
const data={draws:[draw], user_stats_by_cycle:[{cycle_id:"one",cycle_type:"weekly",cycle_name:"Recorded cycle",eligible:false,status:"not_qualified",weight:5,total_entries:2,entries_breakdown:{},progress_to_qualify:{}}],recent_entries:[row],history:[{id:"result-1",prize_description:"Recorded benefit",selection_bucket:"Recorded selection",claimed:false,created_at:"2026-12-25T16:00:00Z"}]};
let fetchMock:ReturnType<typeof vi.fn>;
beforeEach(()=>{fixture.signedIn=true;fixture.owner="test-user";fixture.locale="en";fixture.response={success:true,data};fetchMock=vi.fn(async (req:string)=>({ok:true,json:async()=>req.includes("featured-marketplace")?{success:true,placements:[]}:fixture.response}));vi.stubGlobal("fetch",fetchMock)});
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
const show=()=>render(<MemoryRouter><PromoShare/></MemoryRouter>);
async function ready(){await screen.findByRole("tab",{name:"Entries"});}
function tab(name:string){const el=screen.getByRole("tab",{name});fireEvent.mouseDown(el,{button:0,ctrlKey:false});fireEvent.click(el);}
it("renders recorded entry count and weight separately, with responsive tab grid and record-only language",async()=>{show();await ready();expect(screen.getByRole("heading",{level:1,name:"PromoShare"})).toBeInTheDocument();expect(screen.getByText(/not event admission tickets/i)).toBeInTheDocument();tab("Entries");const list=await screen.findByRole("list");expect(within(list).getByText("verified join")).toBeInTheDocument();expect(within(list).getByText("2")).toBeInTheDocument();expect(within(list).getByText("Recorded weight: 5")).toBeInTheDocument();expect(screen.getByRole("tablist").className).not.toContain("min-w-[560px]");});
it("distinguishes missing entry history and cycle data from successful empty arrays",async()=>{fixture.response={success:true,data:{}};show();await ready();tab("Entries");expect(await screen.findByRole("heading",{name:"Entry history unavailable"})).toBeInTheDocument();expect(screen.queryByText("No entries recorded")).not.toBeInTheDocument();});
it("successful empty arrays show recorded empty state, not error",async()=>{fixture.response={success:true,data:{user_stats_by_cycle:[],recent_entries:[],draws:[],history:[]}};show();await ready();tab("Entries");expect(await screen.findByRole("heading",{name:"No entries recorded"})).toBeInTheDocument();});
it("failed read offers retry rather than displaying recorded totals",async()=>{fixture.response={success:false};show();expect(await screen.findByRole("heading",{name:"PromoShare could not load"})).toBeInTheDocument();fixture.response={success:true,data};fireEvent.click(screen.getByRole("button",{name:"Try again"}));await ready();});
it("signed-out does not request personal records",async()=>{fixture.signedIn=false;show();expect(await screen.findByRole("heading",{name:"Sign in to view your record"})).toBeInTheDocument();expect(screen.getByRole("link",{name:/^sign in$/i}).getAttribute("href")).toContain("/auth?mode=login");expect(fetchMock.mock.calls.some(([url])=>String(url).includes("/promoshare/dashboard"))).toBe(false);});
it("cycles show recorded data only, not a fabricated odds calculation",async()=>{show();await ready();tab("Cycles");expect(await screen.findByText("Recorded pool")).toBeInTheDocument();expect(screen.queryByText("Your Chance")).not.toBeInTheDocument();expect(screen.getByText("Amount recorded; reward unit not confirmed here.")).toBeInTheDocument();});
it("result history describes claim status without equating it to settlement",async()=>{show();await ready();tab("Results");expect(await screen.findByText("Selected · claim pending")).toBeInTheDocument();expect(screen.getByText(/claim does not establish settlement/i)).toBeInTheDocument();});
it("read-only detail distinguishes unknown and verified zero; never exposes a submit action",()=>{render(<PromoShareTicketDrawModal userTickets={0}/>);fireEvent.click(screen.getByRole("button",{name:"View recorded cycle information"}));const dialog=screen.getByRole("dialog");expect(within(dialog).getByText("0")).toBeInTheDocument();expect(within(dialog).getByText("Not reported")).toBeInTheDocument();expect(within(dialog).getByText(/does not spend entries/i)).toBeInTheDocument();expect(dialog.querySelector('button[type="submit"]')).toBeNull();});
it.each([["es-419","Entradas"],["pt-BR","Entradas"]])("localizes entry navigation %s",async(locale,label)=>{fixture.locale=locale;show();expect(await screen.findByRole("tab",{name:label})).toBeInTheDocument();});

it("a changed signed-in owner never keeps the prior owner's records",async()=>{const view=show();await ready();tab("Entries");expect(await screen.findByText("verified join")).toBeInTheDocument();fixture.owner="another-user";fixture.response={success:true,data:{user_stats_by_cycle:[],recent_entries:[],history:[],draws:[]}};view.rerender(<MemoryRouter><PromoShare/></MemoryRouter>);expect(screen.queryByText("verified join")).toBeNull();await screen.findByRole("tab",{name:"Entries"});expect(screen.queryByText("verified join")).toBeNull();});
