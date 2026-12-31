import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowRight, BadgeDollarSign, ChevronDown, Clock, Megaphone, Send, Share2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSubmitPromoPushApplication } from "@/hooks/usePromoPush";
import { useI18n } from "@/i18n/I18nContext";
import { serviceCopy } from "@/i18n/public-service-copy";
import { publicProductCopy } from "@/i18n/public-product-copy";
import promoterPhoto from "@/assets/placeholders/shopping-09.webp";
import creatorPhoto from "@/assets/placeholders/creator-02.webp";
import marketingPhoto from "@/assets/placeholders/creator-06.webp";
import "./PublicParticipation.css";
import "./PublicService.css";
import "./PublicServiceEditorial.css";

export default function PromoPushCareers() {
  const { role = "promoters" } = useParams<{ role: string }>();
  const selected = role === "creators" || role === "marketing" ? role : "promoters";
  return <CareerApplication key={selected} role={selected}/>;
}

function CareerApplication({ role }: { role: "promoters" | "creators" | "marketing" }) {
  const { t, locale } = useI18n();
  const copy = serviceCopy[locale] || serviceCopy.en;
  const application = useSubmitPromoPushApplication();

  const roleCopy = {
    promoters: {
      applicant_role: "promoter" as const,
      title: t("promoPushCareersPage.promoterTitle"),
      description: copy.promoter,
      earnings: copy.promoterPay,
      icon: Megaphone,
      photo: promoterPhoto,
    },
    creators: {
      applicant_role: "creator" as const,
      title: t("promoPushCareersPage.creatorTitle"),
      description: copy.creator,
      earnings: copy.creatorPay,
      icon: Share2,
      photo: creatorPhoto,
    },
    marketing: {
      applicant_role: "marketing" as const,
      title: t("promoPushCareersPage.marketingTitle"),
      description: copy.marketing,
      earnings: copy.marketingPay,
      icon: BadgeDollarSign,
      photo: marketingPhoto,
    },
  };

  const roleNav = useRef<HTMLElement>(null);
  useEffect(() => {
    let active = true;
    const revealSelected = () => {
      if (!active) return;
      const nav = roleNav.current;
      const selected = nav?.querySelector<HTMLAnchorElement>('[aria-current="page"]');
      if (!nav || !selected || nav.scrollWidth <= nav.clientWidth) return;
      const viewport = nav.getBoundingClientRect();
      const selectedRect = selected.getBoundingClientRect();
      if (selectedRect.right > viewport.right) nav.scrollLeft += selectedRect.right - viewport.right + 3;
      else if (selectedRect.left < viewport.left) nav.scrollLeft += selectedRect.left - viewport.left - 3;
    };
    revealSelected();
    void document.fonts?.ready.then(revealSelected);
    window.addEventListener("resize", revealSelected);
    return () => { active = false; window.removeEventListener("resize", revealSelected); };
  }, [role, locale]);
  const roleLinkLabel = (key: keyof typeof roleCopy) => key === "marketing" ? copy.marketingRole : t(key === "promoters" ? "knowledge.role.promoters" : "knowledge.role.creators");
  const current = roleCopy[role] || roleCopy.promoters;
  const Icon = current.icon;
  const [form, setForm] = useState({
    name: "",
    location: "",
    phone: "",
    email: "",
    availability: "",
    area_coverage: "",
  });

  const [failed, setFailed] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const update = (key: keyof typeof form, value: string) => {
    setForm((currentForm) => ({ ...currentForm, [key]: value }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (application.isPending || submitted) return;
    setFailed(false);
    try {
      await application.mutateAsync({ applicant_role: current.applicant_role, ...form });
      setSubmitted(true);
      setForm({ name: "", location: "", phone: "", email: "", availability: "", area_coverage: "" });
    } catch {
      setFailed(true);
    }
  };

  return (
    <main className="public-participation service-v3 career-v3 editorial-career">
      <div className="public-participation-wrap service-wrap">
        <nav ref={roleNav} className="service-links service-role-links" aria-label={copy.role}>
          <Link to="/promopush/info">{t("promoPushLandingPage.badge")} <ArrowRight size={16} aria-hidden="true"/></Link>
          {(Object.keys(roleCopy) as Array<keyof typeof roleCopy>).map(key => <Link key={key} to={"/careers/"+key} aria-current={role === key ? "page" : undefined} aria-label={roleLinkLabel(key) + ": " + roleCopy[key].title}>{roleLinkLabel(key)}</Link>)}
        </nav>
        <div className="service-career-grid">
          <section className="service-role">
            <p className="pp-kicker"><Icon size={18} aria-hidden="true"/>{t("promoPushCareersPage.badge")}</p>
            <h1>{current.title}</h1>
            <p>{current.description}</p>
            <details className="service-detail service-role-note">
              <summary><span><strong><BadgeDollarSign size={20} aria-hidden="true"/>{copy.pay}</strong></span><ChevronDown size={20} aria-hidden="true"/></summary>
              <p className="service-detail-body">{current.earnings}</p>
            </details>
            <figure className="service-role-photo">
              <img src={current.photo} alt="" width={1024} height={683} loading="lazy"/>
              <figcaption>{(publicProductCopy[locale] || publicProductCopy.en).sample}</figcaption>
            </figure>
          </section>
          <form onSubmit={submit} className="service-form" aria-label={copy.formTitle}>
            <h2 className="sr-only">{copy.formTitle}</h2>
            <p>{copy.required}</p>
          <div className="service-form-fields">
            <div>
              <Label htmlFor="name">{t("promoPushCareersPage.labelName")}</Label>
              <Input id="name" autoComplete="name" required value={form.name} onChange={(e) => update("name", e.target.value)} className="mt-2" />
            </div>
            <div>
              <Label htmlFor="location">{t("promoPushCareersPage.labelLocation")}</Label>
              <Input id="location" autoComplete="address-level2" required value={form.location} onChange={(e) => update("location", e.target.value)} className="mt-2" />
            </div>
            <div>
              <Label htmlFor="phone">{t("promoPushCareersPage.labelPhone")}</Label>
              <Input id="phone" type="tel" autoComplete="tel" required value={form.phone} onChange={(e) => update("phone", e.target.value)} className="mt-2" />
            </div>
            <div>
              <Label htmlFor="email">{t("promoPushCareersPage.labelEmail")}</Label>
              <Input id="email" type="email" autoComplete="email" value={form.email} onChange={(e) => update("email", e.target.value)} className="mt-2" />
            </div>
            <div className="full">
              <Label htmlFor="availability">{t("promoPushCareersPage.labelAvailability")}</Label>
              <Textarea id="availability" value={form.availability} onChange={(e) => update("availability", e.target.value)} className="mt-2" placeholder={t("promoPushCareersPage.availabilityPlaceholder")} />
            </div>
            <div className="full">
              <Label htmlFor="coverage">{t("promoPushCareersPage.labelCoverage")}</Label>
              <Textarea id="coverage" value={form.area_coverage} onChange={(e) => update("area_coverage", e.target.value)} className="mt-2" placeholder={t("promoPushCareersPage.coveragePlaceholder")} />
            </div>
          </div>
          <p className="service-assignment-disclosure">{copy.assignment}</p>
          <button type="submit" disabled={application.isPending || submitted} className="pp-primary">
            {application.isPending ? <><Clock size={18} aria-hidden="true"/>{t("promoPushCareersPage.submitting")}</> : <><Send size={18} aria-hidden="true"/>{t("promoPushCareersPage.submitApplication")}</>}
          </button>
          {failed && <p role="alert" className="service-feedback">{copy.failure}</p>}
          {submitted && <p role="status" className="service-feedback">{copy.received}</p>}
        </form>
        </div>
      </div>
    </main>
  );
}
