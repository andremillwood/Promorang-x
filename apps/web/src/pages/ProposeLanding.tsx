import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import SEO from "@/components/SEO";
import { useI18n } from "@/i18n/I18nContext";
import { proposeEditorialCopy } from "@/i18n/propose-editorial-copy";
import { readSponsorBrief } from "@/lib/commercial-intent";
import hostPhoto from "@/assets/placeholders/community-07.webp";
import creatorPhoto from "@/assets/placeholders/creator-09.webp";
import diningPhoto from "@/assets/placeholders/dining-09.webp";
import "./ProposeEditorial.css";

export default function ProposeLanding(){
 const {locale}=useI18n();
 const c=proposeEditorialCopy[locale]||proposeEditorialCopy.en;
 const [params]=useSearchParams();
 const from=params.get("from");
 const isBrand=params.get("audience")==="brand"||from==="sponsor";
 const fromHostQuiz=from==="moment";
 const brief=isBrand?readSponsorBrief():null;
 const startHref=isBrand?"/create/campaign?from=sponsor":`/propose/new?from=${encodeURIComponent(from||"host")}&role=host`;
 const title=isBrand?c.brandTitle:fromHostQuiz?c.quizTitle:c.hostTitle;
 const intro=isBrand?c.brandIntro:fromHostQuiz?c.quizIntro:c.hostIntro;
 const action=isBrand?c.brandCta:c.hostCta;
 const anchor=isBrand?"activation-examples":"examples";
 const steps=isBrand?c.brandSteps:c.hostSteps;
 const examples=isBrand?c.brandExamples:c.examples;
 return <main className="propose-editorial">
  <SEO title={title} description={intro}/>
  <header className="propose-editorial-hero"><div><h1>{title}</h1><p>{intro}</p><Link className="propose-editorial-primary" to={startHref}>{action}<ArrowRight size={18} aria-hidden="true"/></Link><a className="propose-editorial-secondary" href={`#${anchor}`}>{c.exampleCta}<ArrowRight size={16} aria-hidden="true"/></a></div><figure><img src={isBrand?creatorPhoto:hostPhoto} alt="" width="900" height="650"/><figcaption>{c.photo}</figcaption></figure></header>
  {brief?.insight&&<section className="propose-editorial-note"><h2>{c.direction}</h2><p>{brief.insight}</p></section>}
  <section className="propose-editorial-steps"><h2>{c.stepsHeading}</h2><ol>{steps.map((step,i)=><li key={step}><span aria-hidden="true">0{i+1}</span>{step}</li>)}</ol></section>
  <section className="propose-editorial-examples" id={anchor}><figure><img src={diningPhoto} alt="" width="780" height="560" loading="lazy"/><figcaption>{c.photo}</figcaption></figure><div><h2>{c.sampleHeading}</h2><p>{c.sampleText}</p><ul>{examples.map(([name,description])=><li key={name}><h3>{name}</h3><p>{description}</p></li>)}</ul><Link className="propose-editorial-secondary" to={isBrand?"/discover/moments?audience=brand":"/discover/moments"}>{c.browse}<ArrowRight size={16} aria-hidden="true"/></Link></div></section>
  <section className="propose-editorial-close"><div><h2>{c.termsTitle}</h2><p>{isBrand?c.brandTerms:c.hostTerms}</p></div><Link className="propose-editorial-primary" to={startHref}>{action}<ArrowRight size={18} aria-hidden="true"/></Link></section>
 </main>;
}
