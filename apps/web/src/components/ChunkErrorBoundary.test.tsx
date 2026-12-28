import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation, useNavigate } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useState } from "react";
import { withI18n } from "@/test/withI18n";
import RouteErrorBoundary, { RouteLoading } from "./ChunkErrorBoundary";
import {isRecoverableChunkError} from "@/lib/chunk-recovery";

let online = true;
const reload = vi.fn();
beforeEach(() => {
  online = true;
  reload.mockClear();
  vi.spyOn(navigator, "onLine", "get").mockImplementation(() => online);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Fault({ type }: { type: "chunk" | "generic" }) {
  throw new Error(type === "chunk" ? "Failed to fetch dynamically imported module: /assets/example.js" : "Ordinary view failure");
}
function AtRoute({type="chunk"}: {type?: "chunk" | "generic"}) {
  const path = useLocation().pathname;
  return path === "/" ? <div>Healthy home</div> : <Fault type={type}/>;
}
const mount = (type: "chunk" | "generic" = "chunk", path = "/broken") =>
  render(withI18n(<MemoryRouter initialEntries={[path]}><RouteErrorBoundary reloadPage={reload}><AtRoute type={type}/></RouteErrorBoundary></MemoryRouter>));

it("shows an honest chunk failure without automatically reloading", () => {
  mount();
  expect(screen.getByRole("heading", {name: "Couldn't load this screen"})).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent("Unsaved changes may be lost");
  expect(reload).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button",{name:"Reload app"}));
  expect(reload).toHaveBeenCalledTimes(1);
});

it("never reloads or retries when the browser reports offline and does not auto reload on reconnect", () => {
  online = false;
  mount();
  const button = screen.getByRole("button", {name:"Reload app"});
  expect(button).toBeDisabled();
  expect(screen.getByRole("alert")).toHaveTextContent("Reconnect before trying again");
  fireEvent.click(button);
  expect(reload).not.toHaveBeenCalled();
  act(() => { online=true; window.dispatchEvent(new Event("online")); });
  expect(button).toBeEnabled();
  expect(reload).not.toHaveBeenCalled();
  fireEvent.click(button);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("offers a safe internal Home route and resets the failed boundary when navigation changes", () => {
  mount();
  fireEvent.click(screen.getByRole("link", {name:"Go to Home"}));
  expect(screen.getByText("Healthy home")).toBeVisible();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(reload).not.toHaveBeenCalled();
});

it("retrieves a generic view error with a deliberate retry, not a stale-update claim", () => {
  let fails=true;
  function Flaky() { if(fails) throw Error("ordinary bug"); return <div>Recovered view</div>; }
  render(withI18n(<MemoryRouter><RouteErrorBoundary reloadPage={reload}><Flaky/></RouteErrorBoundary></MemoryRouter>));
  expect(screen.getByRole("heading",{name:"Something went wrong"})).toBeVisible();
  fails=false;
  fireEvent.click(screen.getByRole("button",{name:"Try again"}));
  expect(screen.getByText("Recovered view")).toBeVisible();
  expect(reload).not.toHaveBeenCalled();
});

it("keeps healthy mounted child state through navigation", () => {
  function Healthy() {
    const [count, setCount]=useState(0);
    const navigate=useNavigate();
    return <><button onClick={()=>setCount(x=>x+1)}>count {count}</button><button onClick={()=>navigate("/second")}>Navigate</button></>;
  }
  render(withI18n(<MemoryRouter><RouteErrorBoundary reloadPage={reload}><Healthy/></RouteErrorBoundary></MemoryRouter>));
  fireEvent.click(screen.getByText("count 0"));
  fireEvent.click(screen.getByText("Navigate"));
  expect(screen.getByText("count 1")).toBeVisible();
});

it("exposes route loading as a status with reduced-motion-safe visual", () => {
  render(withI18n(<RouteLoading/>));
  const status=screen.getByRole("status");
  expect(status).toHaveTextContent("Loading screen");
  expect(status.firstElementChild).toHaveClass("motion-safe:animate-spin");
});

it("classifies Vite CSS preload errors but not arbitrary API failures",()=>{
 expect(isRecoverableChunkError("Unable to preload CSS for /assets/route.css")).toBe(true);
 expect(isRecoverableChunkError("Failed to fetch")).toBe(false);
});
