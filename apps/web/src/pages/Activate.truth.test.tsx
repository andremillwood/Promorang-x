import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { withI18n } from "@/test/withI18n";
import Activate from "./Activate";
vi.mock("@/contexts/AuthContext",()=>({useAuth:()=>({user:null,loading:false})}));
vi.mock("@/components/SEO",()=>({default:()=>null}));
afterEach(cleanup);
function Location(){const l=useLocation();return <output data-testid="location">{l.pathname+l.search}</output>;}
it("describes campaign targets and preserves package prices without fabricating live counts or guarantees",()=>{
 render(withI18n(<MemoryRouter initialEntries={["/activate?origin_discovery=fixture"]}><Activate/><Location/></MemoryRouter>));
 expect(screen.getByRole("heading",{name:/Bring people to your brand/})).toBeVisible();
 expect(screen.getByText("Target: 100 eligible human engagements")).toBeVisible();
 expect(screen.getByText("JMD $25,000")).toBeVisible();
 expect(screen.getByText(/No outcome or action count is guaranteed/)).toBeVisible();
 expect(screen.queryByText(/12,482|85 active brands|5 Days — Guaranteed/)).toBeNull();
 expect(screen.getAllByRole("button",{name:"Plan an activation"}).length).toBeGreaterThan(0);
 fireEvent.click(screen.getAllByRole("button",{name:"Plan an activation"})[0]);
 expect(screen.getByTestId("location")).toHaveTextContent("/auth?role=brand&next=%2Fcreate%2Fcampaign%3Forigin_discovery%3Dfixture");
});
it("Spanish and Portuguese preserve outcome uncertainty",()=>{
 render(withI18n(<MemoryRouter><Activate/></MemoryRouter>,"es-419"));expect(screen.getByText(/No se garantiza ningún resultado/)).toBeVisible();
 cleanup();render(withI18n(<MemoryRouter><Activate/></MemoryRouter>,"pt-BR"));expect(screen.getByText(/Nenhum resultado ou número de ações é garantido/)).toBeVisible();
});
it("shows a concrete illustrative campaign rather than claiming recorded customer actions",()=>{
 render(withI18n(<MemoryRouter><Activate/></MemoryRouter>));
 expect(screen.getByText("Illustrative campaign")).toBeVisible();
 expect(screen.getByText("A coffee tasting at a café")).toBeVisible();
 expect(screen.getByText("Record verified visits")).toBeVisible();
 expect(screen.getByText("Example only. No campaign, attendance or result is recorded.")).toBeVisible();
 expect(screen.getAllByRole("button",{name:"Plan an activation"})).toHaveLength(3);
});
