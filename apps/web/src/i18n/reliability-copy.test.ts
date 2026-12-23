import { describe, expect, it } from "vitest";
import { translate } from "./I18nContext";
import { reliabilityEn, reliabilityEs, reliabilityPtBR } from "./reliability-copy";
import { supportedLocales } from "./translations";

describe("localized build-reliability copy", () => {
  it("registers every migrated English message in each supported locale", () => {
    expect(Object.keys(reliabilityEs)).toEqual(Object.keys(reliabilityEn));
    expect(Object.keys(reliabilityPtBR)).toEqual(Object.keys(reliabilityEn));
    for (const key of Object.keys(reliabilityEn)) {
      for (const locale of supportedLocales) expect(translate(key, {}, locale)).not.toBe(key);
    }
  });

  it("preserves every interpolation placeholder in each translated template", () => {
    const placeholders = (template: string) => [...template.matchAll(/\{\{(\w+)\}\}/g)].map(match => match[1]).sort();
    for (const key of Object.keys(reliabilityEn) as (keyof typeof reliabilityEn)[]) {
      const expected = placeholders(reliabilityEn[key]);
      expect(placeholders(reliabilityEs[key]), key).toEqual(expected);
      expect(placeholders(reliabilityPtBR[key]), key).toEqual(expected);
      const variables = Object.fromEntries(expected.map(name => [name, "fixture-" + name]));
      for (const locale of supportedLocales) {
        const rendered = translate(key, variables, locale);
        for (const value of Object.values(variables)) expect(rendered, key).toContain(value);
        expect(rendered, key).not.toMatch(/\{\{\w+\}\}/);
      }
    }
  });

  it.each([
    ["en", "1 benefit ready to use", "2 benefits ready to use"],
    ["es-419", "1 beneficio listo para usar", "2 beneficios listos para usar"],
    ["pt-BR", "1 benefício pronto para usar", "2 benefícios prontos para usar"],
  ] as const)("preserves counts and plural forms in %s", (locale, one, other) => {
    expect(translate("reliability.promocard.readyCount.one", { count: 1 }, locale)).toBe(one);
    expect(translate("reliability.promocard.readyCount.other", { count: 2 }, locale)).toBe(other);
  });
});
