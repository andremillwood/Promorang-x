import { useMemo } from "react";
import { Link, useParams, useSearchParams, useLocation } from "react-router-dom";
import SEO from "@/components/SEO";
import { knowledgeArticles } from "./knowledgeArticles";

export default function Knowledge() {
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
    (!playbooks || /calculate|plan|design|evaluate|report|weekly|increase|launch/i.test(a.title)) &&
    query.toLowerCase().trim().split(/\s+/).every(word => [a.title,a.summary,a.role,...a.steps].join(" ").toLowerCase().includes(word))
  ), [role, query, playbooks]);
  const change = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value && value !== "all") next.set(key,value); else next.delete(key);
    setParams(next,{replace:true});
  };
  return <main className="min-h-screen bg-[#070707] text-white px-5 pt-24 pb-20">
    <SEO title={article ? article.title + " | PROMORANG Guides" : "PROMORANG Knowledge Centre"} description={article?.summary || "Practical guides for customers, creators, merchants, organizers, brands and communities."}/>
    <div className="max-w-5xl mx-auto">
      <nav aria-label="Knowledge navigation" className="flex flex-wrap gap-5 text-sm text-primary mb-8">
        <Link to="/help">Help & FAQ</Link><Link to="/guides">All guides</Link><Link to="/academy">Academy</Link><Link to="/playbooks">Playbooks</Link><Link to="/contact">Contact support</Link>
      </nav>
      {slug ? article ? <article className="max-w-3xl">
        <p className="uppercase tracking-widest text-primary text-xs">{article.role}</p>
        <h1 className="text-4xl sm:text-6xl font-bold mt-4">{article.title}</h1>
        <p className="text-lg text-white/70 mt-5">{article.summary}</p>
        <h2 className="text-2xl font-bold mt-10">How to get started</h2>
        <ol className="list-decimal pl-6 space-y-5 mt-5 text-white/80">{article.steps.map(step=><li key={step}>{step}</li>)}</ol>
        <Link className="inline-block rounded-full bg-primary text-black font-bold px-6 py-3 mt-8" to={article.href}>{article.action}</Link>
        <h2 className="text-xl font-bold mt-12">Related guides</h2>
        <div className="grid gap-3 mt-4">{knowledgeArticles.filter(a=>a.role===article.role && a.id!==article.id).map(a=><Link key={a.id} className="text-primary underline" to={"/guides/"+a.id}>{a.title}</Link>)}</div>
      </article> : <><h1 className="text-3xl font-bold">Guide not found</h1><Link to="/guides" className="text-primary">Browse all guides</Link></> : <>
        <p className="text-primary uppercase tracking-widest text-xs">Learn · Participate · Grow</p>
        <h1 className="text-4xl sm:text-6xl font-bold mt-4">{academy ? "Learn by role" : playbooks ? "Commercial playbooks" : "Make PROMORANG work for you."}</h1>
        <p className="text-white/70 mt-4 max-w-2xl">{academy ? "Choose your role and work through the guides to build your understanding." : playbooks ? "Apply repeatable strategies to measurable business objectives." : "Find practical answers based on what you want to accomplish."}</p>
        <label className="block mt-8">Search guides<input type="search" value={query} onChange={e=>change("q",e.target.value)} className="block w-full rounded-xl border border-white/20 bg-white/5 p-4 mt-2" placeholder="Try tickets, leads, sampling or referrals"/></label>
        <div className="flex flex-wrap gap-2 my-6">{roles.map(r=><button key={r} type="button" aria-pressed={role===r} onClick={()=>change("role",r)} className={"capitalize rounded-full border px-4 py-2 "+(role===r?"border-primary text-primary":"border-white/20")}>{r}</button>)}</div>
        {academy && <p className="mb-4 text-white/70">Start with your stakeholder category, read each guide and follow its action link. These are introductory learning paths, not certifications.</p>}
        <p aria-live="polite" className="text-sm text-white/60 mb-4">{results.length} guides</p>
        <div className="grid sm:grid-cols-2 gap-4">{results.map(a=><Link key={a.id} to={"/guides/"+a.id} className="block rounded-2xl border border-white/15 p-6 hover:border-primary"><p className="text-xs uppercase tracking-widest text-primary">{a.role}</p><h2 className="text-xl font-bold mt-3">{a.title}</h2><p className="text-white/65 mt-2">{a.summary}</p><p className="text-primary mt-4 text-sm">Read guide →</p></Link>)}</div>
        {!results.length && <p>No matching guides. <button className="underline" onClick={()=>setParams({})}>Clear filters</button> or <Link className="text-primary" to="/contact">contact support</Link>.</p>}
      </>}
    </div>
  </main>;
}
