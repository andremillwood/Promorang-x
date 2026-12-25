import { expect, it } from "vitest";
import { growthEn, growthEs, growthPtBR } from "./growth-copy";
import { translations } from "./translations";
it("localizes every growth label and preserves interpolation", () => {
  const tokens = (s:string) => [...s.matchAll(/\{\{(\w+)\}\}/g)].map(x=>x[1]).sort();
  for (const key of Object.keys(growthEn) as (keyof typeof growthEn)[]) {
    expect(growthEs[key]).toBeTruthy();
    expect(growthPtBR[key]).toBeTruthy();
    expect(tokens(growthEs[key])).toEqual(tokens(growthEn[key]));
    expect(tokens(growthPtBR[key])).toEqual(tokens(growthEn[key]));
    expect(translations["es-419"][key]).toBe(growthEs[key]);
    expect(translations["pt-BR"][key]).toBe(growthPtBR[key]);
  }
});
