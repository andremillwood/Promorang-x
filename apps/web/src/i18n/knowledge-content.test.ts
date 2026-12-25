import { describe, expect, it } from "vitest";
import { getKnowledgeArticles } from "./knowledge-content";
import { supportedLocales, translations, type TranslationKey } from "./translations";

describe("Knowledge centre editorial localization", () => {
  const original = getKnowledgeArticles("en");
  it("contains all 30 unique guides", () => {
    expect(original).toHaveLength(30);
    expect(new Set(original.map(article => article.id)).size).toBe(30);
  });
  it.each(supportedLocales)("preserves destinations, roles and playbooks for %s", locale => {
    const articles = getKnowledgeArticles(locale);
    expect(articles.map(({id, role, href, playbook}) => ({id, role, href, playbook})))
      .toEqual(original.map(({id, role, href, playbook}) => ({id, role, href, playbook})));
    for (const article of articles) {
      expect(article.title && article.summary && article.action).toBeTruthy();
      expect(article.steps).toHaveLength(3);
      expect(article.steps.every(Boolean)).toBe(true);
      expect(translations[locale][`knowledge.role.${article.role}` as TranslationKey]).toBeTruthy();
    }
    if (locale !== "en") expect(articles.every((article, index) => article.title !== original[index].title)).toBe(true);
  });
});
