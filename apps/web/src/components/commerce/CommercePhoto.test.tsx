import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CommercePhoto } from "./CommercePhoto";
import { commerceDisplayPrice } from "@/lib/commerce-display-price";
afterEach(cleanup);
describe("commerce visual truth", () => {
  it("uses the attached image with a concise alt and no external substitute on failure", () => {
    const { container, rerender } = render(<CommercePhoto src="/merchant/first.jpg" name="Coffee beans" />);
    const photo = screen.getByRole("img", {name:"Coffee beans"});
    expect(photo).toHaveAttribute("src","/merchant/first.jpg");
    fireEvent.error(photo);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector(".commerce-photo-placeholder")).toHaveAttribute("aria-hidden","true");
    rerender(<CommercePhoto src="/merchant/second.jpg" name="Coffee beans" />);
    expect(screen.getByRole("img")).toHaveAttribute("src","/merchant/second.jpg");
  });
  it("uses a neutral placeholder with no invented product illustration", () => {
    const { container } = render(<CommercePhoto name="Coffee beans" />);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(container.querySelector(".commerce-photo-placeholder")).toBeInTheDocument();
  });
  it.each([[12,undefined],[12,""],[12,"ZZZ"],[-1,"USD"],[Infinity,"USD"],[null,"USD"],["12","USD"]])("does not invent a price for %s %s", (amount, currency) => {
    expect(commerceDisplayPrice(amount,currency,"en")).toBeNull();
  });
  it.each(["en","es-419","pt-BR"])("uses stored currency and localized formatting in %s",locale=>{
    expect(commerceDisplayPrice(25,"JMD",locale)).toBe(new Intl.NumberFormat(locale,{style:"currency",currency:"JMD"}).format(25));
  });
});
