import { useEffect, useMemo, useRef } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { Link, NavLink, useParams, useSearchParams, useLocation } from "react-router-dom";
import SEO from "@/components/SEO";
import { getKnowledgeArticles } from "./knowledgeArticles";
import { useI18n } from "@/i18n/I18nContext";
import type { TranslationKey } from "@/i18n/translations";
import { publicParticipationCopy } from "@/i18n/public-participation-copy";
import "./PublicParticipation.css";
import "./PublicSpecialized.css";

export default function Knowledge() {
  const { t, locale, formatNumber } = useI18n();
  const copy = publicParticipationCopy[locale] || publicParticipationCopy.en;
  const knowledgeArticles = useMemo(() => getKnowledgeArticles(locale), [locale]);
  const roleLabel = (role: string) => t(`knowledge.role.${role}` as TranslationKey);
  const { slug } = useParams();
  const { pathname } = useLocation();
  const navigation = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = navigation.current;
    const current = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !current || nav.scrollWidth <= nav.clientWidth) return;
    const rail = nav.getBoundingClientRect();
    const item = current.getBoundingClientRect();
    if (item.left < rail.left) nav.scrollLeft += item.left - rail.left;
    else if (item.right > rail.right) nav.scrollLeft += item.right - rail.right;
  }, [pathname, locale]);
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
  const heading = academy ? t("knowledge.learnByRole") : playbooks ? t("knowledge.commercial") : t("knowledge.heading");
  const description = academy ? t("knowledge.academyDescription") : playbooks ? t("knowledge.playbookDescription") : t("knowledge.libraryDescription");
  return (
    <main className="public-participation knowledge-refresh specialized-v3">
      <SEO title={article ? t("knowledge.articleTitle", { title: article.title }) : (academy || playbooks) ? t("knowledge.articleTitle", { title: heading }) : t("knowledge.centre")}
        description={article?.summary || ((academy || playbooks) ? description : t("knowledge.description"))} noindex={Boolean(slug && !article)} />
      <div className="public-participation-wrap">
        <nav ref={navigation} aria-label={t("knowledge.navigation")} className="pp-knowledge-nav">
          <NavLink to="/guides" end>{t("knowledge.allGuides")}</NavLink>
          <NavLink to="/academy" end>{t("knowledge.academy")}</NavLink><NavLink to="/playbooks" end>{t("knowledge.playbooks")}</NavLink>
          <Link to="/help">{t("knowledge.faq")}</Link><Link to="/contact">{t("knowledge.support")}</Link>
        </nav>
        {slug ? article ? (
          <article className="pp-guide-article">
            <p className="pp-kicker">{roleLabel(article.role)}</p>
            <h1>{article.title}</h1><p className="pp-intro">{article.summary}</p>
            <h2>{t("knowledge.getStarted")}</h2>
            <ol className="pp-guide-steps">{article.steps.map(step=><li key={step}>{step}</li>)}</ol>
            <Link className="pp-primary" to={article.href}>{article.action}<ArrowRight size={20} aria-hidden="true"/></Link>
            <p className="pp-planning-note">{copy.guidePublic}</p>
            <section className="pp-guide-related"><h2>{t("knowledge.related")}</h2>
              {knowledgeArticles.filter(a=>a.role===article.role && a.id!==article.id).map(a=><Link key={a.id} to={"/guides/"+a.id}>{a.title}<ArrowRight size={16} aria-hidden="true"/></Link>)}
            </section>
          </article>
        ) : <><h1>{t("knowledge.notFound")}</h1><Link to="/guides" className="pp-primary">{t("knowledge.browse")}</Link></> : (
          <>
            <header className="pp-guide-header">
              <p className="pp-kicker"><BookOpen size={18} aria-hidden="true"/>{t("knowledge.tagline")}</p>
              <h1>{heading}</h1><p className="pp-intro">{description}</p>
              <p className="pp-planning-note">{copy.guidePublic}</p>
            </header>
            <label className="pp-guide-search">{t("knowledge.search")}
              <input type="search" value={query} onChange={e=>change("q",e.target.value)} placeholder={t("knowledge.placeholder")}/>
            </label>
            <div className="pp-guide-filters" role="group" aria-label={t("knowledge.filterRole")}>{roles.map(r=><button key={r} type="button" aria-pressed={role===r} onClick={()=>change("role",r)}>{roleLabel(r)}</button>)}</div>
            {!academy && !playbooks && role === "all" && !query && <section className="pp-guide-intro">
              <h2>{copy.guideSuggested}</h2>
              <div className="pp-guide-suggested">
                {copy.guideLinks.map(id=>knowledgeArticles.find(a=>a.id===id)).filter(Boolean).map(a=>a && <Link key={a.id} to={"/guides/"+a.id}>{a.title}<ArrowRight size={16} aria-hidden="true"/></Link>)}
              </div>
            </section>}
            {academy && <p className="pp-planning-note">{t("knowledge.intro")}</p>}
            <p aria-live="polite" className="pp-result-count">{t(results.length===1 ? "knowledge.countOne" : "knowledge.countMany",{count:formatNumber(results.length)})}</p>
            <div className="pp-guide-list">{results.map(a=><Link key={a.id} to={"/guides/"+a.id}><div>
              <p className="pp-guide-role">{roleLabel(a.role)}</p><h2>{a.title}</h2><p>{a.summary}</p></div><ArrowRight size={20} aria-hidden="true"/></Link>)}</div>
            {!results.length && <p className="pp-empty">{t("knowledge.noMatches")} <button type="button" onClick={()=>setParams({})}>{t("knowledge.clear")}</button> {t("knowledge.or")} <Link to="/contact">{t("knowledge.contact")}</Link>.</p>}
            {!academy && !playbooks && role === "all" && !query && <section className="pp-guide-bottom"><h2>{copy.guideIntroTitle}</h2><p>{copy.guideIntro}</p></section>}
          </>
        )}
      </div>
    </main>
  );
}
