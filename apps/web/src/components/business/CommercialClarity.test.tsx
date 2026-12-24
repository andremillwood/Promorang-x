import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { CommercialRoutes } from "./CommercialRoutes";

vi.mock("@/lib/useCommercialCopy",()=>({useCommercialCopy:()=> (s:string)=>s}));
vi.mock("@/lib/marketing-attribution",()=>({trackGrowthEvent:vi.fn()}));
afterEach(cleanup);
describe("business routes",()=>{
  it("preserves fee terms, direct accessible links and explicit destinations",()=>{
    render(<MemoryRouter><CommercialRoutes/></MemoryRouter>);
    expect(screen.getByText(/3% of card sales/)).toHaveTextContent(/optional 5%/);
    expect(screen.getByText(/3% of card sales/)).toHaveTextContent(/100 complimentary passes/);
    expect(screen.getByText(/3% of card sales/)).toHaveTextContent(/J\$1,000/);
    const region=screen.getByRole("region",{name:"Business tools"});
    expect(within(region).getByRole("link",{name:/J\$500 \/ accepted lead/})).toHaveAttribute("href","/business/billing");
    expect(within(region).getByRole("link",{name:"Tables"})).toHaveAttribute("href","/merchant/acquisition?kind=table");
    expect(within(region).getByRole("link",{name:"Add product"})).toHaveAttribute("href","/dashboard/products/add");
    expect(within(region).getByRole("link",{name:/15%/})).toHaveAttribute("href","/business/billing?tab=sponsor");
    expect(within(region).getByRole("link",{name:/J\$5,000/})).toHaveAttribute("href","/business/billing");
  });
});
