import {render,screen,cleanup,fireEvent} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {afterEach,it,expect,vi} from "vitest";
import {withI18n} from "@/test/withI18n";
import type {FeedItem} from "@/services/feed";
import {FeedStream,checkedMomentDate} from "./FeedStream";
const product=(currency:unknown,price:unknown,id="x"):FeedItem=>({id,object_type:"product",entity_id:id,title:id,primary_cta:{action:"view",label:"Open",href:`/shop/${id}`},reason_labels:[],context:{},raw:{currency,price}});
afterEach(cleanup);
it("real currency and amount only; no guessed USD, fake save or PromoShare share link",()=>{
 render(withI18n(<MemoryRouter><FeedStream items={[product("JMD",1200,"jamaican"),product("USD",20,"us"),product(null,500,"unknown")]} isLoading={false}/></MemoryRouter>));
 expect(screen.getByRole("link",{name:/jamaican/}).textContent).toContain(new Intl.NumberFormat("en",{style:"currency",currency:"JMD"}).format(1200));
 expect(document.querySelector('a[href="/shop/us"]')?.textContent).toContain(new Intl.NumberFormat("en",{style:"currency",currency:"USD"}).format(20));
 expect(screen.getByRole("link",{name:/unknown/})).not.toHaveTextContent("500");
 expect(screen.queryByLabelText("Save this item")).toBeNull(); expect(screen.queryByLabelText("Share this story")).toBeNull();
});
it("no invented timezone or invalid date, and retries an honest empty state",()=>{
 expect(checkedMomentDate("2030-01-01T00:00:00Z",undefined,"en")).toBeNull();
 expect(checkedMomentDate("broken","America/Jamaica","en")).toBeNull();
 expect(checkedMomentDate("2030-01-01T00:00:00Z","America/Jamaica","en")).toContain("Dec 31");
 const refresh=vi.fn();
 render(withI18n(<MemoryRouter><FeedStream items={[]} isLoading={false} onRefresh={refresh}/></MemoryRouter>));
 expect(screen.getByText("No matching listings yet")).toBeVisible();fireEvent.click(screen.getByRole("button",{name:"Refresh"}));expect(refresh).toHaveBeenCalledOnce();
});
