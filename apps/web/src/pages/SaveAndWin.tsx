import { useI18n } from "@/i18n/I18nContext";
import { saveAndWinHoldCopy } from "@/i18n/save-and-win-hold-copy";
import SEO from "@/components/SEO";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import "./SaveAndWinHold.css";

/**
 * Public disclosure only. A legacy active-pool row, seeded amount, date or
 * configured tier does not establish publication authority, funding, lawful
 * eligibility, retained principal or settlement. No pool read is made until
 * source/ACL, publication and applicable terms have been verified separately.
 */
export default function SaveAndWin(){
  const {locale,t}=useI18n();
  const c=saveAndWinHoldCopy[locale];
  const title=t("economy.navSaveWin");
  return <main className="savewin-public-hold" data-canonical-family="retained-value">
    <SEO title={title} description={c.description} noindex />
    <div className="savewin-public-hold-wrap">
      <header>
        <h1>{title}</h1>
        <p role="status" className="savewin-public-hold-state">{c.status}</p>
        <p className="savewin-public-hold-intro">{c.description}</p>
      </header>
      <section aria-labelledby="savewin-boundary-title">
        <h2 id="savewin-boundary-title">{c.boundaryTitle}</h2>
        <p>{c.boundary}</p>
      </section>
      <section aria-labelledby="savewin-records-title">
        <h2 id="savewin-records-title">{c.recordsTitle}</h2>
        <p>{c.records}</p>
        <div className="savewin-public-hold-links">
          <Link to="/wallet">{c.wallet}<ArrowRight size={16} aria-hidden="true"/></Link>
          <Link to="/promoshare">{c.promoshare}<ArrowRight size={16} aria-hidden="true"/></Link>
        </div>
      </section>
    </div>
  </main>;
}
