import { describe, expect, it } from "vitest";
import { interfaceClarityCatalog, interfaceClarityCopy, outcomeLabel } from "./interface-clarity-copy";
import { supportedLocales } from "./translations";
describe("scoped interface copy", () => {
  it("contains a complete no-fallback catalog for each shipping locale",()=>{
    for(const locale of supportedLocales){
      const copy=interfaceClarityCatalog[locale];
      expect(Object.keys(copy).sort()).toEqual(Object.keys(interfaceClarityCatalog.en).sort());
      expect(copy.stepLabels).toHaveLength(5);
      expect(Object.keys(copy.outcomes).sort()).toEqual(Object.keys(interfaceClarityCatalog.en.outcomes).sort());
      expect(outcomeLabel(copy,"move-this","fallback")).not.toBe("fallback");
      expect(Object.entries(copy).filter(([,value])=>value==="")).toHaveLength(0);
    }
    expect(interfaceClarityCopy("es-419").shopError).not.toBe(interfaceClarityCopy("en").shopError);
    expect(interfaceClarityCopy("pt-BR").shopError).not.toBe(interfaceClarityCopy("en").shopError);
  });
});
