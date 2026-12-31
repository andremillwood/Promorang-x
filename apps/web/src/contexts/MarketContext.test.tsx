import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { MarketProvider, useMarket } from "./MarketContext";

const mocks=vi.hoisted(()=>({place:{city:"London",country:"United Kingdom",countryCode:"GB",label:"London"},setLocale:vi.fn(),visitorEnabled:vi.fn()}));
vi.mock("@/hooks/useVisitorLocation",()=>({useVisitorPlace:(enabled:boolean)=>{mocks.visitorEnabled(enabled);return mocks.place;}}));
vi.mock("@/i18n/I18nContext",()=>({useI18n:()=>({locale:"en",setLocale:mocks.setLocale})}));
function Probe(){
 const {city,country,setCity}=useMarket(); const nav=useNavigate();
 return <><output>{country.code}:{city.id}</output><button onClick={()=>nav("/locations/jamaica/montego-bay")}>Destination</button><button onClick={()=>nav("/locations")}>Directory</button><button onClick={()=>setCity("atlanta")}>Manual</button></>;
}
const renderProvider=(path:string)=>render(<MemoryRouter initialEntries={[path]}><MarketProvider><Probe/></MarketProvider></MemoryRouter>);
afterEach(()=>{cleanup();localStorage.clear();mocks.setLocale.mockClear();mocks.visitorEnabled.mockClear()});
describe("location route precedence and stable manual selection",()=>{
 it("uses deep link while visiting, without writing manual city or language",async()=>{
  localStorage.setItem("promorang:selected_city","london");localStorage.setItem("promorang:country","GB");
  renderProvider("/locations/jamaica/montego-bay");
  expect(screen.getByText("JM:montego-bay")).toBeVisible();
  expect(localStorage.getItem("promorang:selected_city")).toBe("london");
  expect(localStorage.getItem("promorang:country")).toBe("GB");
  expect(mocks.setLocale).not.toHaveBeenCalled();
  expect(mocks.visitorEnabled).toHaveBeenLastCalledWith(false);
  fireEvent.click(screen.getByText("Directory"));
  expect(screen.getByText("GB:london")).toBeVisible();
 });
 it("uses the existing coarse inference only in the absence of manual or route choice",async()=>{
  renderProvider("/locations");
  await waitFor(()=>expect(screen.getByText("GB:london")).toBeVisible());
  expect(mocks.visitorEnabled).toHaveBeenCalledWith(true);
  fireEvent.click(screen.getByText("Manual"));
  expect(screen.getByText("US:atlanta")).toBeVisible();
  fireEvent.click(screen.getByText("Destination"));
  expect(screen.getByText("JM:montego-bay")).toBeVisible();
  fireEvent.click(screen.getByText("Directory"));
  expect(screen.getByText("US:atlanta")).toBeVisible();
 });
 it("does not write any preference on a fresh direct URL before IP inference",()=>{
  renderProvider("/locations/jamaica");
  expect(screen.getByText("JM:all-jamaica")).toBeVisible();
  expect(localStorage.getItem("promorang:selected_city")).toBeNull();
  expect(localStorage.getItem("promorang:country")).toBeNull();
  expect(mocks.setLocale).not.toHaveBeenCalled();
  expect(mocks.visitorEnabled).toHaveBeenLastCalledWith(false);
 });
});
