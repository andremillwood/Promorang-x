import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Button } from "./button";
import { Badge } from "./badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";

afterEach(cleanup);

describe("Design Contract v2 action primitives", () => {
  it("uses separate filled and link ink, with an accessible action focus token", () => {
    render(<><Button>Primary</Button><Button variant="hero">Hero</Button><Button variant="link">Link</Button><Badge>Live</Badge></>);
    for (const name of ["Primary", "Hero"]) {
      const control = screen.getByRole("button", { name });
      expect(control.className).toContain("text-action-foreground");
      expect(control.className).toContain("focus-visible:ring-action-link");
      expect(control.className).toContain("motion-reduce:active:scale-100");
    }
    expect(screen.getByRole("button", { name: "Link" }).className).toContain("text-action-link");
    expect(screen.getByText("Live").className).toContain("text-action-foreground");
  });

  it("preserves callers' explicit colors/radius and native link semantics", () => {
    render(<Button asChild className="text-white rounded-full"><a href="/moments">Explore</a></Button>);
    const link = screen.getByRole("link", { name: "Explore" });
    expect(link.getAttribute("href")).toBe("/moments");
    expect(link.className).toContain("text-white");
    expect(link.className).not.toContain("text-action-foreground");
    expect(link.className).toContain("rounded-full");
    expect(link.className).not.toContain("rounded-[10px]");
  });

  it("keeps a 44px minimum and disabled behavior for all sizes", () => {
    const click = vi.fn();
    render(<><Button size="sm" disabled onClick={click}>Unavailable</Button><Button size="icon" aria-label="Action" /></>);
    const disabled = screen.getByRole("button", { name: "Unavailable" });
    fireEvent.click(disabled);
    expect(click).not.toHaveBeenCalled();
    expect(disabled.className).toContain("min-h-[44px]");
    expect(screen.getByRole("button", { name: "Action" }).className).toContain("w-11");
  });

  it("preserves actual tab selection and 44px targets without desktop shrinkage", () => {
    render(<Tabs defaultValue="one"><TabsList><TabsTrigger value="one">One</TabsTrigger><TabsTrigger value="two">Two</TabsTrigger></TabsList><TabsContent value="one">First</TabsContent><TabsContent value="two">Second</TabsContent></Tabs>);
    const two = screen.getByRole("tab", {name:"Two"});
    expect(two.className).toContain("min-h-[44px]");
    expect(two.className).not.toContain("md:min-h-9");
    fireEvent.mouseDown(two, {button:0});
    expect(two.getAttribute("aria-selected")).toBe("true");
    expect(screen.getByRole("tabpanel").textContent).toBe("Second");
  });
});
