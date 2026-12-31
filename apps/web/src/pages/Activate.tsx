import { useAuth } from '@/contexts/AuthContext';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { 
  ArrowRight, 
  CheckCircle, 
  Sparkles, 
  Activity, 
  Users, 
  Target, Ticket, MapPin, ClipboardCheck
} from 'lucide-react';
import SEO from '@/components/SEO';
import { useI18n } from '@/i18n/I18nContext';
import { activationTruthCopy } from '@/i18n/activation-truth-copy';
import photo from '@/assets/moment-coffee-meetup.jpg';
import './ActivateEditorial.css';

export default function ActivatePage() {
  const { t, locale } = useI18n();
  const copy = activationTruthCopy(locale);
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const handleCtaClick = () => {
    const origin = new URLSearchParams();
    const discoveryId = searchParams.get("origin_discovery");
    const originAction = searchParams.get("origin_action");
    if (discoveryId) origin.set("origin_discovery", discoveryId);
    if (originAction) origin.set("origin_action", originAction);
    const suffix = origin.toString() ? `?${origin.toString()}` : "";
    if (user) {
      navigate(`/create/campaign${suffix}`);
    } else {
      navigate(`/auth?role=brand&next=${encodeURIComponent(`/create/campaign${suffix}`)}`);
    }
  };

  if (loading) {
    return (
      <main className="flex items-center justify-center min-h-screen bg-background" aria-busy="true">
        <div className="text-center">
          <div className="animate-spin w-12 h-12 border-3 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground font-medium">{t("common.loading")}</p>
        </div>
      </main>
    );
  }

  const packages=[
    { title:t("activatePage.heroBundleTitle"),price:t("activatePage.heroBundlePrice"),description:copy.heroDescription,features:[copy.heroActions,copy.ugc,t("activatePage.heroBundleFeat3")] },
    { title:t("activatePage.custActivationTitle"),price:t("activatePage.custActivationPrice"),description:t("activatePage.custActivationDesc"),features:[copy.coreActions,t("activatePage.custActivationFeat2"),t("activatePage.custActivationFeat3")] },
    { title:t("activatePage.alwaysOnTitle"),price:t("activatePage.alwaysOnPrice"),description:t("activatePage.alwaysOnDesc"),features:[t("activatePage.alwaysOnFeat1"),t("activatePage.alwaysOnFeat2"),t("activatePage.alwaysOnFeat3")] },
  ];
  return (
    <main className="activate-editorial">
      <SEO title={copy.seoTitle} description={copy.seoDesc}/>
      <div className="activate-wrap">
        <header className="activate-hero">
          <div>
            <p className="activate-kicker">{copy.heroBadge}</p>
            <h1>{copy.heroTitle} <span>{copy.heroAccent}</span></h1>
            <p>{copy.subtitle}</p>
            <Button onClick={handleCtaClick} className="activate-cta">{copy.cta}<ArrowRight size={20} aria-hidden="true"/></Button>
            <nav className="activate-anchors" aria-label={copy.heroBadge}>
              <a href="#packages">{t("activatePage.navPackages")}</a>
              <a href="#outcomes">{t("activatePage.navOutcomes")}</a>
            </nav>
          </div>
          <figure className="activate-example">
            <div className="activate-example-photo"><img src={photo} alt="" width={800} height={1024}/><figcaption><span>{copy.exampleLabel}</span><strong>{copy.exampleTitle}</strong></figcaption></div>
            <ol>{[[Ticket,copy.exampleInvite],[MapPin,copy.exampleAction],[ClipboardCheck,copy.exampleProof]].map(([Icon,label])=>{const ExampleIcon=Icon as typeof Ticket;return <li key={String(label)}><ExampleIcon size={22} aria-hidden="true"/><span>{String(label)}</span></li>})}</ol>
            <p>{copy.exampleBoundary}</p>
          </figure>
        </header>
        <section id="packages" className="activate-packages">
          <h2>{t("activatePage.packagesTitle")}</h2><p>{copy.packagesSubtitle}</p>
          <div>{packages.map(item=><article key={item.title}><div><h3>{item.title}</h3><p className="activate-price">{item.price}</p><p>{item.description}</p></div><ul>{item.features.map(feature=><li key={feature}><CheckCircle size={18} aria-hidden="true"/>{feature}</li>)}</ul></article>)}</div><Button className="activate-cta" onClick={handleCtaClick}>{copy.cta}<ArrowRight size={18} aria-hidden="true"/></Button>
        </section>
        <section id="outcomes" className="activate-outcomes">
          <div><p className="activate-kicker">{copy.proofBadge}</p><h2>{copy.proofCount}</h2><p>{copy.proofDescription}</p><p>{copy.proofDetail}</p><ul className="activate-guard">{[t("activatePage.featVerifiedActions"),copy.rights,copy.timeline].map(text=><li key={text}><CheckCircle size={18} aria-hidden="true"/>{text}</li>)}</ul></div>
          <div><h3>{copy.proofTitle}</h3><ul className="activate-outcome-list">{[[Users,t("activatePage.outcomeFootTraffic")],[Activity,t("activatePage.outcomeUgc")],[Target,t("activatePage.outcomeProductTrials")],[Sparkles,t("activatePage.outcomeSocialBlitz")]].map(([Icon,text])=>{const OutcomeIcon=Icon as typeof Users;return <li key={String(text)}><OutcomeIcon size={22} aria-hidden="true"/>{String(text)}</li>})}</ul><Button onClick={handleCtaClick} className="activate-cta">{copy.cta}<ArrowRight size={18} aria-hidden="true"/></Button></div>
        </section>
      </div>
    </main>
  );
}
