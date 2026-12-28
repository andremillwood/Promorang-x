import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {render,screen,cleanup,fireEvent} from "@testing-library/react";
import {MemoryRouter,useLocation} from "react-router-dom";
import {withI18n} from "@/test/withI18n";
import {PublicMomentsExperience} from "./PublicMomentsExperience";
const fixture=vi.hoisted(()=>({loading:false,error:false,retry:vi.fn()}));
vi.mock("@/hooks/useCanonicalMomentFeed",()=>({useCanonicalMomentFeed:()=>({isLoading:fixture.loading,isError:fixture.error,refetch:fixture.retry,data:{moments:[{id:"fixture-a",slug:"fixture-a",title:"Local music (fixture)",city:"Kingston",country:"Jamaica",country_code:"JM",category:"Music",starts_at:"2090-01-01T20:00:00-05:00",effective_ends_at:"2090-01-02T02:00:00-05:00",timezone:"America/Jamaica",schedule_precision:"date",lifecycle:"upcoming",content_origin:"imported"}]}})}));
vi.mock("@/contexts/MarketContext",()=>({useMarket:()=>({city:{id:"kingston",name:"Kingston & St. Andrew",countryCode:"JM",countryName:"Jamaica",category:"jamaica"}})}));
vi.mock("@/components/media/BrandImage",()=>({BrandImage:()=>null}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
function Probe(){return <output>{useLocation().search}</output>};
function mount(path="/discover/moments",signedIn=false){return render(withI18n(<MemoryRouter initialEntries={[path]}><PublicMomentsExperience signedIn={signedIn}/><Probe/></MemoryRouter>))}
beforeEach(()=>{fixture.loading=false;fixture.error=false;fixture.retry.mockReset()});afterEach(cleanup);
it("shows real Moment inventory above marketing and preserves a truthful imported route",()=>{mount();expect(screen.getByRole("heading",{name:"Moments"})).toBeVisible();const card=screen.getByRole("link",{name:/Local music/});expect(card).toHaveAttribute("href","/moments/fixture-a");expect(card.textContent).not.toMatch(/8:00 PM|Join|reward/i);expect(screen.queryByText(/Show up to/)).toBeNull()});
it("retains filters in URL and separates recent/empty",()=>{mount("/discover/moments?q=music");expect(screen.getByRole("textbox",{name:"Search Moments"})).toHaveValue("music");fireEvent.click(screen.getByRole("button",{name:"Music"}));expect(screen.getByText(/category=Music/)).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Recently happened"}));expect(screen.queryByRole("link",{name:/Local music/})).toBeNull();expect(screen.getByText(/No Moments match|No matching Moments/)).toBeTruthy()});
it("does not flash empty while loading or imply empty on errors",()=>{fixture.loading=true;const v=mount();expect(screen.getByRole("status",{name:"Loading..."})).toBeTruthy();expect(screen.queryByText(/No matching Moments/)).toBeNull();v.unmount();fixture.loading=false;fixture.error=true;mount();expect(screen.getByRole("alert")).toBeTruthy();fireEvent.click(screen.getByRole("button",{name:"Try again"}));expect(fixture.retry).toHaveBeenCalled()});
it("signed-in examples are explicitly separate and cannot masquerade as live records",()=>{mount("/discover/moments?view=examples",true);expect(screen.getByText("Illustrative examples, not live events.")).toBeVisible();expect(screen.queryByRole("link",{name:/Local music/})).toBeNull();expect(screen.getByRole("link",{name:"Create a Moment"})).toHaveAttribute("href","/create/moment")});
