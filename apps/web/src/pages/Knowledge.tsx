import { useMemo } from "react";
import { Link, useParams, useSearchParams, useLocation } from "react-router-dom";
import SEO from "@/components/SEO";
import { getKnowledgeArticles } from "./knowledgeArticles";
import { useI18n } from "@/i18n/I18nContext";
import type { TranslationKey } from "@/i18n/translations";

export default function Knowledge() {
  const { t, locale, formatNumber } = useI18n();
  const knowledgeArticles = useMemo(() => getKnowledgeArticles(locale), [locale]);
  const roleLabel = (role: string) => t(`knowledge.role.${role}` as TranslationKey);
  const { slug } = useParams();
  const { pathname } = useLocation();
  const academy = pathname === "/academy";
  const playbooks = pathname === "/playbooks";
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const role = params.get("role") || "all";
  const roles = ["all", ...new Set(knowledgeArticles.map(a => a.role))];
  const article = knowledgeArticles.find(a => a.id === slug);
  const results = useMemo(() => knowledgeArticles.filter(a =>
    (role === "all" || a.role === role) &&
    (!playbooks || a.playbook) &&
    query.toLowerCase().trim().split(/\s+/).every(word => [a.title,a.summary,roleLabel(a.role),...a.steps].join(" ").toLowerCase().includes(word))
  ), [role, query, playbooks, knowledgeArticles, t]);
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== "all") next.set(key,value); else next.delete(key);
    setParams(next,{replace:true});
  };
  return <main className="min-h-screen bg-[#070707] text-white px-5 pt-24 pb-20">
    <SEO title={article ? t("knowledge.articleTitle", { title: article.title }) : t("knowledge.centre")} description={article?.summary || t("knowledge.description")}/>
    <div className="max-w-5xl mx-auto">
      <nav aria-label={t("knowledge.navigation")} className="flex flex-wrap gap-5 text-sm text-primary mb-8">
        <Link to="/help">{t("knowledge.faq")}</Link><Link to="/guides">{t("knowledge.allGuides")}</Link><Link to="/academy">{t("knowledge.academy")}</Link><Link to="/playbooks">{t("knowledge.playbooks")}</Link><Link to="/contact">{t("knowledge.support")}</Link>
      </nav>
      {slug ? article ? <article className="max-w-3xl">
        <p className="uppercase tracking-widest text-primary text-xs">{roleLabel(article.role)}</p>
        <h1 className="text-4xl sm:text-6xl font-bold mt-4">{article.title}</h1>
        <p className="text-lg text-white/70 mt-5">{article.summary}</p>
        <h2 className="text-2xl font-bold mt-10">{t("knowledge.getStarted")}</h2>
        <ol className="list-decimal pl-6 space-y-5 mt-5 text-white/80">{article.steps.map(step=><li key={step}>{step}</li>)}</ol>
        <Link className="inline-block rounded-full bg-primary text-black font-bold px-6 py-3 mt-8" to={article.href}>{article.action}</Link>
        <h2 className="text-xl font-bold mt-12">{t("knowledge.related")}</h2>
        <div className="grid gap-3 mt-4">{knowledgeArticles.filter(a=>a.role===article.role && a.id!==article.id).map(a=><Link key={a.id} className="text-primary underline" to={"/guides/"+a.id}>{a.title}</Link>)}</div>
      </article> : <><h1 className="text-3xl font-bold">{t("knowledge.notFound")}</h1><Link to="/guides" className="text-primary">{t("knowledge.browse")}</Link></> : <>
        <p className="text-primary uppercase tracking-widest text-xs">{t("knowledge.tagline")}</p>
        <h1 className="text-4xl sm:text-6xl font-bold mt-4">{academy ? t("knowledge.learnByRole") : playbooks ? t("knowledge.commercial") : t("knowledge.heading")}</h1>
        <p className="text-white/70 mt-4 max-w-2xl">{academy ? t("knowledge.academyDescription") : playbooks ? t("knowledge.playbookDescription") : t("knowledge.libraryDescription")}</p>
        <label className="block mt-8">{t("knowledge.search")}<input type="search" value={query} onChange={e=>change("q",e.target.value)} className="block w-full rounded-xl border border-white/20 bg-white/5 p-4 mt-2" placeholder={t("knowledge.placeholder")}/></label>
        <div className="flex flex-wrap gap-2 my-6">{roles.map(r=><button key={r} type="button" aria-pressed={role===r} onClick={()=>change("role",r)} className={"capitalize rounded-full border px-4 py-2 "+(role===r?"border-primary text-primary":"border-white/20")}>{roleLabel(r)}</button>)}</div>
        {academy && <p className="mb-4 text-white/70">{t("knowledge.intro")}</p>}
        <p aria-live="polite" className="text-sm text-white/60 mb-4">{t(results.length === 1 ? "knowledge.countOne" : "knowledge.countMany", { count: formatNumber(results.length) })}</p>
        <div className="grid sm:grid-cols-2 gap-4">{results.map(a=><Link key={a.id} to={"/guides/"+a.id} className="block rounded-2xl border border-white/15 p-6 hover:border-primary"><p className="text-xs uppercase tracking-widest text-primary">{roleLabel(a.role)}</p><h2 className="text-xl font-bold mt-3">{a.title}</h2><p className="text-white/65 mt-2">{a.summary}</p><p className="text-primary mt-4 text-sm">{t("knowledge.read")}</p></Link>)}</div>
        {!results.length && <p>{t("knowledge.noMatches")} <button className="underline" onClick={()=>setParams({})}>{t("knowledge.clear")}</button> {t("knowledge.or")} <Link className="text-primary" to="/contact">{t("knowledge.contact")}</Link>.</p>}
      </>}
    </div>
  </main>;
}
