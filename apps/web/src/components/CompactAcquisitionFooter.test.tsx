import { render,screen,cleanup,fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach,describe,expect,it } from "vitest";
import Footer,{usesCompactAcquisitionFooter} from "./Footer";
import { withI18n } from "@/test/withI18n";
afterEach(cleanup);
const mount=(path:string)=>render(withI18n(<MemoryRouter initialEntries={[path]}><Footer/></MemoryRouter>));
describe("non-Home compact acquisition footer",()=>{
 it.each(["/","/home","/discover","/economy/unknown","/free/unknown","/propose/new","/card","/wallet","/portfolio","/access","/crew","/passport","/presents","/promoshare","/referrals/activated","/content-drops","/strategies/example/nested","/auth","/dashboard","/business/billing","/terms","/privacy"])("preserves other route footer: %s",path=>expect(usesCompactAcquisitionFooter(path)).toBe(false));
 it("keeps Home unchanged",()=>{const {container}=mount("/");expect(container.querySelector(".compact-acquisition-footer")).toBeNull();expect(screen.getByRole("link",{name:"Terms"})).toBeVisible();expect(screen.getByRole("link",{name:"For Agencies"})).toBeVisible()});
 it.each(["/for-agencies","/solutions/hospitality","/careers/creators","/guides/guide","/economy","/economy/promocard","/economy/promoshare-gems","/economy/save-and-win","/free/scene","/free/moment","/free/demand","/free/creator","/free/sponsor","/propose","/activate","/nodes","/save-and-win","/sprint","/seasons/showdown","/value-studio","/simulator","/sandbox","/strategies","/strategies/example"])("uses compact footer on actual acquisition routes: %s",path=>{
  const {container}=mount(path);const footer=container.querySelector(".compact-acquisition-footer")!;
  expect(footer).toBeInTheDocument();expect(footer.querySelectorAll("details")).toHaveLength(4);
  expect(screen.getByRole("link",{name:"Terms"})).toBeVisible();expect(screen.getByRole("link",{name:"Privacy"})).toBeVisible();expect(screen.getByRole("link",{name:"Contact Us"})).toBeVisible();
  const partner=screen.getByText("For partners").closest("summary")!;fireEvent.click(partner);expect(screen.getByRole("link",{name:"For Agencies"})).toBeVisible();
  const tools=screen.getByText("Free tools").closest("summary")!;fireEvent.click(tools);expect(screen.getByRole("link",{name:"Find Your Scene"})).toHaveAttribute("href","/free/scene");
 });
});
