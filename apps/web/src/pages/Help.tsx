import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { InstalledWelcome, isWelcomeReplayRoute } from "@/components/welcome/InstalledWelcome";
import { ArrowRight, BookOpen, Building2, Compass, CreditCard, FileCheck2, Search, ShieldCheck, Sparkles, Users, ChevronDown } from "lucide-react";
import SEO from "@/components/SEO";
import { publicHelpContent } from "@/i18n/public-help-content";
import { serviceCopy } from "@/i18n/public-service-copy";
import "./PublicParticipation.css";
import "./PublicService.css";
import "./PublicServiceEditorial.css";

type HelpCategory = "all" | "people" | "operators" | "proof" | "safety";

type Guide = {
  id: string;
  category: Exclude<HelpCategory, "all">;
  eyebrow: string;
  title: string;
  summary: string;
  steps: string[];
  href?: string;
  action?: string;
};

type Faq = {
  category: Exclude<HelpCategory, "all">;
  q: string;
  a: string;
};

const guides: Guide[] = [
  {
    id: "discover-want",
    category: "people",
    eyebrow: "Discover → Want",
    title: "Start with what catches your attention",
    summary: "Browse what is around you, follow what feels relevant, and tell PROMORANG when you are looking for something you cannot find.",
    steps: [
      "Open Discover and look around.",
      "If something matters to you, open it, share it, or keep it on your PromoCard.",
      "If what you want is missing, tell PROMORANG what you are looking for.",
      "If other people want something similar, that shared interest becomes easier to see.",
    ],
    href: "/discover",
    action: "Explore Discoveries",
  },
  {
    id: "demand",
    category: "people",
    eyebrow: "Want → Signal",
    title: "What Demand means",
    summary: "Demand is a way to show what people want. It can help businesses, hosts and creators decide what to respond to—but it is not a reservation, purchase or promise.",
    steps: [
      "Tell PROMORANG what you want, or vote on something already being asked for.",
      "Your answer joins the visible interest around that question.",
      "A strong signal can attract attention from people who may be able to respond.",
      "Something becomes available only when a business, creator, host or community actually puts it up.",
    ],
    href: "/discover/rewards#wanted",
    action: "See what people want",
  },
  {
    id: "promocard",
    category: "people",
    eyebrow: "Keep",
    title: "What PromoCard is for",
    summary: "PromoCard keeps your PROMORANG life in one place: what you are watching, access you have, and the things you have been part of.",
    steps: [
      "Watch a Discovery, something people want, or a Moment you care about.",
      "Come back to your PromoCard instead of losing the thread.",
      "When you receive access or claim an offer, it can live there too.",
      "Your completed and confirmed activity stays separate from things you are only watching.",
    ],
    href: "/card",
    action: "Open PromoCard",
  },
  {
    id: "respond",
    category: "operators",
    eyebrow: "Signal → Response",
    title: "How to respond when people want something",
    summary: "Brands, merchants, hosts, creators and communities can see where interest is forming and decide whether it is worth answering.",
    steps: [
      "Read what people are asking for and where the interest is coming from.",
      "Decide whether it fits your audience, location, capacity or goals.",
      "If it does, put up something useful: an offer, Moment, product, access or content.",
      "Then measure what people actually do instead of assuming interest will convert.",
    ],
    href: "/demand",
    action: "Open Opportunity Inbox",
  },
  {
    id: "moment",
    category: "people",
    eyebrow: "Response → Action",
    title: "What a Moment means",
    summary: "A Moment is something you can actually join: a gathering, experience or other time-bound opportunity.",
    steps: [
      "Open the Moment and see what it is, where it happens and what you need to join.",
      "If you need to sign in, PROMORANG brings you back so you can continue.",
      "RSVP or join when you are ready.",
      "If attendance matters, the Moment will tell you how it is confirmed.",
    ],
    href: "/discover/moments",
    action: "Browse Moments",
  },
  {
    id: "proof",
    category: "proof",
    eyebrow: "Act → Prove",
    title: "Why PROMORANG uses proof",
    summary: "Some actions matter more when they can be confirmed. Proof helps distinguish “I meant to” from “I did.”",
    steps: [
      "Do the action first: attend, redeem, buy, submit or complete the required move.",
      "Provide proof only when the experience asks for it.",
      "While proof is being checked, it stays pending.",
      "Once confirmed, the action can become part of your history, rewards or reputation where applicable.",
    ],
  },
  {
    id: "truth",
    category: "safety",
    eyebrow: "Trust",
    title: "Why PROMORANG sometimes shows less",
    summary: "If nothing is available, we say so. We would rather show an honest empty state than make the market look busier than it is.",
    steps: [
      "A Discovery appears publicly only when it is ready to be shown.",
      "A request only counts when it is successfully saved.",
      "A click on your device is not treated as completed history by itself.",
      "Offers, rewards and outcomes appear when they actually exist.",
    ],
  },
];

const faqs: Faq[] = [
  { category: "people", q: "What is a Discovery?", a: "A Discovery is something worth knowing about: a place, product, person, pattern, idea or opportunity. It helps you notice what is out there; it is not automatically an offer or event." },
  { category: "people", q: "What is Demand?", a: "Demand is visible interest: people asking for, choosing or voting for something. It can help someone decide what to put into market, but it does not guarantee that anything will be created." },
  { category: "people", q: "What is a Scene?", a: "A Scene is an ongoing world around shared culture, places, people and Moments. Joining a Scene keeps you close to it; it does not mean you attended every Moment inside it." },
  { category: "people", q: "What is a Moment?", a: "A Moment is something happening that you can actually join, such as a gathering, experience or activation." },
  { category: "people", q: "What does Watch on PromoCard do?", a: "It keeps something close so you can find it again and see relevant changes. Watching does not reserve a spot or give you access by itself." },
  { category: "people", q: "Does signing in complete the action I started?", a: "No. Signing in brings you back to continue. You still choose whether to RSVP, claim, buy, save or submit proof." },
  { category: "operators", q: "Does PROMORANG guarantee foot traffic or sales?", a: "No. PROMORANG can show where interest is forming and what happened after a response, but a signal is not a promise of customers or revenue." },
  { category: "operators", q: "What should a merchant or brand do with a strong signal?", a: "Look at the size, timing, location and context. If it fits, put up something you can genuinely honor and then see what people do next." },
  { category: "proof", q: "Is an RSVP attendance?", a: "No. RSVP means someone intends to participate. Attendance is confirmed separately when the Moment uses check-in or another proof method." },
  { category: "proof", q: "Is a claim the same as using an offer?", a: "No. Claiming puts the offer in your hands. You still need to follow the terms and redeem it with the merchant or host." },
  { category: "proof", q: "What is kept in Vault?", a: "Vault is where lasting PROMORANG history and value can live after an action: memories, confirmed activity, access or rewards that were actually earned or issued." },
  { category: "safety", q: "Why does PROMORANG sometimes show an empty state?", a: "Because sometimes nothing is there yet. PROMORANG would rather tell you that clearly and give you a next move than fill the screen with made-up activity." },
];

const categories: Array<{ id: HelpCategory; icon: typeof Users }> = [
  { id: "all", icon: BookOpen },
  { id: "people", icon: Users },
  { id: "operators", icon: Building2 },
  { id: "proof", icon: FileCheck2 },
  { id: "safety", icon: ShieldCheck },
];

export default function HelpCenter() {
  const { t: webT, locale } = useWebI18n();
  const copy = serviceCopy[locale] || serviceCopy.en;
  const location = useLocation();
  const navigate = useNavigate();
  const [category, setCategory] = useState<HelpCategory>("all");
  const [search, setSearch] = useState("");
  const [openFaq, setOpenFaq] = useState<string | null>(null);

  const editorial = publicHelpContent[locale];
  const localizedGuides = useMemo(() => guides.map(guide => {
    const translated = editorial?.guides[guide.id];
    return translated ? {...guide, title: translated[0], summary: translated[1], steps: translated[2], action: translated[3]} : guide;
  }), [editorial]);
  const localizedFaqs = useMemo(() => faqs.map((faq, index) => {
    const translated = editorial?.faqs[index];
    return translated ? {...faq, q: translated[0], a: translated[1]} : faq;
  }), [editorial]);
  const normalize = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const normalized = normalize(search.trim());
  const visibleGuides = useMemo(() => localizedGuides.filter((guide) => {
    if (category !== "all" && guide.category !== category) return false;
    if (!normalized) return true;
    return normalize([guide.eyebrow, guide.title, guide.summary, ...guide.steps].join(" ")).includes(normalized);
  }), [category, normalized, localizedGuides]);
  const visibleFaqs = useMemo(() => localizedFaqs.filter((faq) => {
    if (category !== "all" && faq.category !== category) return false;
    if (!normalized) return true;
    return normalize(`${faq.q} ${faq.a}`).includes(normalized);
  }), [category, normalized, localizedFaqs]);

  if (isWelcomeReplayRoute(location.pathname, location.search, location.hash)) {
    return <><SEO title={webT("installedWelcome.review")} description={webT("installedWelcome.authVisualCopy")} noindex /><InstalledWelcome onClose={() => navigate("/help", {replace:true})}/></>;
  }

  const labels: Record<HelpCategory, string> = { all: webT("knowledge.role.all"), people: copy.people, operators: copy.businesses, proof: copy.proof, safety: copy.trust };
  return (
    <main className="public-participation service-v3 help-v3 editorial-help">
      <SEO title="PROMORANG Help" description="Plain-English guidance for Discoveries, what people want, PromoCard, Moments, offers and how businesses can respond." />
      <div className="public-participation-wrap service-wrap">
        <header className="service-heading">
          <h1>{copy.helpTitle}</h1>
          <label className="service-search">
            <Search size={20} aria-hidden="true" />
            <input type="search" value={search} onChange={event => setSearch(event.target.value)} aria-label={webT("knowledge.searchHelp")} placeholder={webT("knowledge.searchHelp")} />
          </label>
          <div className="service-filters" role="group" aria-label={copy.category}>
            {categories.map(({ id, icon: Icon }) => <button key={id} type="button" aria-pressed={category === id} onClick={() => setCategory(id)}><Icon size={18} aria-hidden="true"/>{labels[id]}</button>)}
          </div>
        </header>
        {!visibleGuides.length && !visibleFaqs.length ? (
          <p className="service-empty" role="status">{copy.noMatches} <button type="button" onClick={() => {setSearch("");setCategory("all");}}>{webT("knowledge.clear")}</button> <Link to="/contact">{copy.support}</Link></p>
        ) : <div className="service-help-grid">
          {visibleGuides.length > 0 && <section aria-labelledby="help-guides-title">
            <h2 id="help-guides-title">{copy.guides}</h2>
            <div className="service-list">{visibleGuides.map(guide => (
              <details key={guide.id} className="service-detail">
                <summary><span><small>{labels[guide.category]}</small><strong>{guide.title}</strong><span>{guide.summary}</span></span><ChevronDown size={20} aria-hidden="true"/></summary>
                <div className="service-detail-body">
                  <ol>{guide.steps.map(step => <li key={step}>{step}</li>)}</ol>
                  {guide.href && <Link className="pp-text-link" to={guide.href}>{guide.action || webT("auth.open")} <ArrowRight size={18} aria-hidden="true"/></Link>}
                </div>
              </details>
            ))}</div>
          </section>}
          {visibleFaqs.length > 0 && <section aria-labelledby="help-faq-title">
            <h2 id="help-faq-title">{copy.faq}</h2>
            <div className="service-list">{visibleFaqs.map(faq => {
              const open = openFaq === faq.q;
              return <article key={faq.q} className="service-detail"><button type="button" className="service-faq-toggle" aria-expanded={open} onClick={() => setOpenFaq(open ? null : faq.q)}><span>{faq.q}</span><ChevronDown size={20} aria-hidden="true"/></button>{open && <p className="service-detail-body">{faq.a}</p>}</article>;
            })}</div>
          </section>}
        </div>}
        <nav className="service-links" aria-label={webT("knowledge.navigation")}>
          <Link to="/guides"><BookOpen size={18} aria-hidden="true"/>{webT("knowledge.practical")}</Link>
          <Link to="/help?intro=1">{webT("installedWelcome.review")}</Link>
          <Link to="/what-is-promorang">{webT("web.whatIs")}</Link>
          <Link to="/how-it-works">{copy.journey}</Link>
          <Link to="/contact">{copy.support}<ArrowRight size={16} aria-hidden="true"/></Link>
        </nav>
        <nav className="service-links service-bottom" aria-label={webT("knowledge.getStarted")}>
          <Link to="/discover"><Compass size={18} aria-hidden="true"/>{webT("publicNav.discover")}</Link>
          <Link to="/card"><CreditCard size={18} aria-hidden="true"/>{webT("card.eyebrow")}</Link>
          <Link to="/for-brands"><Sparkles size={18} aria-hidden="true"/>{webT("commercial.respond.122")}</Link>
        </nav>
      </div>
    </main>
  );
}
