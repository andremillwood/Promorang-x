import {cleanup,render,screen} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {afterEach,expect,it,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
import FeaturedBooking from "@/pages/FeaturedBooking";
import FeaturedPlacementsAdmin from "@/pages/admin/FeaturedPlacementsAdmin";
afterEach(()=>{cleanup();vi.unstubAllGlobals()});
it("public placement route is a truthful hold, no checkout or price request",()=>{
 const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
 render(withI18n(<MemoryRouter><FeaturedBooking/></MemoryRouter>));
 expect(screen.getByRole("heading",{name:"Paid promotion"})).toBeVisible();
 expect(screen.getByRole("status")).toHaveTextContent("temporarily unavailable");
 expect(screen.getByRole("link",{name:"Explore business opportunities"})).toHaveAttribute("href","/business/start");
 expect(screen.queryByRole("button",{name:/book|pay|checkout/i})).toBeNull();
 expect(fetch).not.toHaveBeenCalled();
});
it("admin reports unavailable rather than zero revenue or false activate control",()=>{
 const fetch=vi.fn();vi.stubGlobal("fetch",fetch);
 render(withI18n(<MemoryRouter><FeaturedPlacementsAdmin/></MemoryRouter>));
 expect(screen.getByRole("heading",{name:"Paid placement reporting"})).toBeVisible();
 expect(screen.getByText("A booking record is not confirmed revenue.")).toBeVisible();
 expect(screen.getByRole("link",{name:"Back to admin"})).toHaveAttribute("href","/admin");
 expect(screen.queryByText(/\$0/)).toBeNull();expect(fetch).not.toHaveBeenCalled();
});
it("Spanish and Portuguese hold copy is localized",()=>{
 render(withI18n(<MemoryRouter><FeaturedBooking/></MemoryRouter>,"es-419"));
 expect(screen.getByRole("heading",{name:"Promoción pagada"})).toBeVisible();
 cleanup();render(withI18n(<MemoryRouter><FeaturedBooking/></MemoryRouter>,"pt-BR"));
 expect(screen.getByRole("heading",{name:"Promoção paga"})).toBeVisible();
});
