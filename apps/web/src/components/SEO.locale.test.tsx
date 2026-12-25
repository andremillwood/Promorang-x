import type { ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import SEO from "./SEO";
import { seoEquivalentLocales } from "@/lib/seo-locale-policy.mjs";

const site = "https://www.promorang.co";
const canonical = () => document.head.querySelector('link[rel="canonical"]')?.getAttribute("href");
const alternates = () => Array.from(document.head.querySelectorAll('link[rel="alternate"]')).map(el => [el.getAttribute("hreflang"), el.getAttribute("href")]);
const meta = (name: string, property = "name") => document.head.querySelector(`meta[${property}="${name}"]`)?.getAttribute("content");
const schema = () => JSON.parse(document.head.querySelector('script[type="application/ld+json"]')?.textContent || "null");
const view = (props: ComponentProps<typeof SEO>) => render(<HelmetProvider><SEO {...props} /></HelmetProvider>);
beforeEach(() => { document.head.querySelectorAll("[data-rh]").forEach(el => el.remove()); });
afterEach(() => { cleanup(); document.head.querySelectorAll("[data-rh]").forEach(el => el.remove()); window.history.replaceState({}, "", "/"); });

describe("hydrated SEO canonical and alternate parity", () => {
  it.each([
    ["/es/for-merchants?claim=venue", "es-419", "/es/for-merchants", "Captación de clientes, reservas y prospectos"],
    ["/pt-br/shop/category/products", "pt-BR", "/pt-br/shop/category/products", "Compre produtos locais"],
    ["/es/brands", "es-419", "/es/brands", "Directorio de Marcas"],
    ["/pt-br/contact", "pt-BR", "/pt-br/contact", "Entre em contato"],
  ])("retains the verified locale on %s", async (url, lang, path, title) => {
    window.history.replaceState({}, "", url);
    view({title:"Prior runtime title",description:"Prior runtime copy",schema:{"@context":"https://schema.org","@type":"WebPage","@id":site+path.replace(/^\/(es|pt-br)/,"")+"#webpage",url:site+path.replace(/^\/(es|pt-br)/,""),name:"English"}});
    await waitFor(() => expect(canonical()).toBe(site+path));
    expect(document.title).toBe(title+" | Promorang");
    expect(meta("og:url","property")).toBe(site+path);
    expect(alternates().map(x=>x[0])).toEqual(["x-default","en","es-419","pt-BR"]);
    expect(schema().url).toBe(site+path);
    expect(schema()["@id"]).toBe(site+path+"#webpage");
    expect(schema().inLanguage).toBe(lang);
    expect(schema().name).toBe(title);
    expect(schema().description).toBe(meta("description"));
  });

  it("preserves the source language/canonical on an imported event without changing dates or external URLs", async () => {
    window.history.replaceState({}, "", "/pt-br/moments/source");
    document.head.innerHTML += '<link data-rh="true" rel="alternate" hreflang="pt-BR" href="https://www.promorang.co/pt-br/moments/source">';
    const input={"@context":"https://schema.org","@type":"Event",url:site+"/moments/source","@id":site+"/moments/source#event",name:"Authentic event",description:"Authentic organizer words",startDate:"2030-01-02T20:00:00-05:00",offers:{url:"https://tickets.example/source"}};
    const original=JSON.stringify(input);
    view({title:input.name,description:input.description,url:site+"/moments/source",schema:input});
    await waitFor(() => expect(canonical()).toBe(site+"/moments/source"));
    expect(alternates()).toEqual([]);
    expect(meta("description")).toBe(input.description);
    expect(schema()).toEqual({...input,inLanguage:"en"});
    expect(JSON.stringify(input)).toBe(original);
    expect(meta("robots")).toBe("index, follow, max-image-preview:large");
  });

  it("keeps source venue indexable but consolidates the unsupported locale", async () => {
    window.history.replaceState({}, "", "/es/venues/source");
    view({ title:"Real venue",description:"Original description",schema:{"@type":"Place",name:"Real venue"} });
    await waitFor(() => expect(canonical()).toBe(site+"/venues/source"));
    expect(alternates()).toEqual([]);
    expect(schema().url).toBe(site+"/venues/source");
    expect(meta("robots")).toBe("index, follow, max-image-preview:large");
  });

  it("does not advertise the English help page as a verified translation", async () => {
    window.history.replaceState({}, "", "/es/help");
    view({ title:"PROMORANG Help",description:"Plain-English guidance" });
    await waitFor(() => expect(canonical()).toBe(site+"/help"));
    expect(alternates()).toEqual([]);
    expect(seoEquivalentLocales("/help")).toEqual(["en"]);
  });

  it("uses existing canonical discovery route instead of a redirecting alias and normalizes graph page identity", async () => {
    window.history.replaceState({}, "", "/es/discover/venues");
    const external={ "@type":"Organization", "@id":"https://partner.example/#org", url:"https://partner.example" };
    view({ title:"Venues",description:"Places",url:site+"/explore/venues",schema:{"@context":"https://schema.org","@graph":[{"@type":"CollectionPage","@id":site+"/explore/venues#collection",url:site+"/explore/venues",name:"English"},external]} });
    await waitFor(() => expect(canonical()).toBe(site+"/es/discover/venues"));
    expect(schema()["@graph"][0]["@id"]).toBe(site+"/es/discover/venues#collection");
    expect(schema()["@graph"][0].url).toBe(site+"/es/discover/venues");
    expect(schema()["@graph"][1]).toEqual(external);
    expect(alternates().every(x=>!x[1]?.includes("/explore/venues"))).toBe(true);
  });

  it("preserves a noindex unavailable state and unknown runtime locale URLs without fabricating alternates", async () => {
    window.history.replaceState({}, "", "/pt-br/venues/missing");
    const result=view({title:"Local não encontrado",description:"Indisponível",noindex:true});
    await waitFor(() => expect(canonical()).toBe(site+"/venues/missing"));
    expect(meta("robots")).toBe("noindex, follow");
    expect(alternates()).toEqual([]);
    expect(schema()).toBeNull();
    window.history.replaceState({}, "", "/pt-br/unverified-runtime-example");
    result.rerender(<HelmetProvider><SEO title="Outro" description="Conteúdo" /></HelmetProvider>);
    await waitFor(() => expect(canonical()).toBe(site+"/pt-br/unverified-runtime-example"));
    expect(meta("robots")).toBe("index, follow, max-image-preview:large");
    expect(alternates()).toEqual([]);
  });

  it("keeps shared website and organization IDs on localized home", async () => {
    window.history.replaceState({}, "", "/es/");
    view({title:"Home",description:"Home"});
    await waitFor(() => expect(canonical()).toBe(site+"/es/"));
    expect(schema()["@graph"].map((node: Record<string,string>)=>node["@id"])).toEqual([site+"/#website",site+"/#organization",site+"/es/#webpage"]);
  });
});
