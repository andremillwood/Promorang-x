import { Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronDown } from "lucide-react";
import logo from "@/assets/promorang-logo-full.png";
import { seoText } from "@/i18n/seo-copy";
import { useI18n } from "@/i18n/I18nContext";
import "./CompactAcquisitionFooter.css";

const footerLinks = {
  discover: [
    { label: "Moments", href: "/discover/moments" },
    { label: "Scenes", href: "/scenes" },
    { label: "Discover", href: "/discover" },
    { label: "Content", href: "/discover/content" },
    { label: "Rewards", href: "/explore/rewards" },
    { label: "Venues", href: "/discover/venues" },
    { label: seoText("exploreJamaica"), href: "/locations/jamaica" },
    { label: seoText("exploreKingston"), href: "/locations/jamaica/kingston" },
    { label: "Genesis Season", href: "/pioneers" },
  ],
  how: [
    { label: "What is Promorang?", href: "/what-is-promorang" },
    { label: "How It Works", href: "/how-it-works" },
    { label: "Overview", href: "/economy" },
    { label: "Moments", href: "/economy/moments" },
    { label: "Points", href: "/economy/points" },
    { label: "PromoKeys", href: "/economy/keys" },
    { label: "Master Key", href: "/economy/master-key" },
    { label: "Pieces", href: "/economy/pieces" },
    { label: "Gems", href: "/economy/gems" },
    { label: "PromoShare", href: "/economy/promoshare" },
    { label: "Save & Win", href: "/economy/save-and-win" },
    { label: "Content", href: "/economy/content" },
    { label: "Network value", href: "/economy/network" },
  ],
  partners: [
    { label: "For Brands", href: "/for-brands" },
    { label: "For Creators", href: "/for-creators" },
    { label: "For Merchants", href: "/for-merchants" },
    { label: seoText("organizers"), href: "/hosting" },
    { label: seoText("communities"), href: "/for-communities" },
    { label: "For Agencies", href: "/for-agencies" },
    { label: "For Enterprise", href: "/for-enterprise" },
    { label: "For Causes & Non-Profits", href: "/for-causes" },
  ],
  support: [
    { label: "Knowledge Base & FAQs", href: "/help" },
    { label: "Support Tickets", href: "/support/tickets" },
    { label: "Contact Us", href: "/contact" },
    { label: "Terms", href: "/terms" },
    { label: "Privacy", href: "/privacy" },
  ],
  tools: [
    { label: "Find Your Scene", href: "/free/scene" },
    { label: "Score Your Moment", href: "/free/moment" },
    { label: "Reveal Nearby Demand", href: "/free/demand" },
    { label: "Audit Your Influence", href: "/free/creator" },
    { label: "Build an Activation Brief", href: "/free/sponsor" },
  ],
};

const COMPACT_ACQUISITION_PATHS=new Set([
  "/what-is-promorang","/how-it-works","/join","/solutions","/business/start","/about","/pricing","/contact","/help","/learn","/faq","/guides","/academy","/playbooks","/hosting","/for-creators","/for-merchants","/for-brands","/for-agencies","/for-communities","/for-enterprise","/for-causes","/developers","/for-developers","/promopush/info","/careers",
  // Public explanatory/planning routes only. Account and entitlement workflows stay unchanged.
  "/economy","/activate","/propose","/nodes","/save-and-win","/sprint","/seasons/showdown",
  "/value-studio","/simulator","/sandbox","/strategies",
]);
export function usesCompactAcquisitionFooter(path:string){
  return COMPACT_ACQUISITION_PATHS.has(path)||/^\/(solutions|guides|careers)\/[^/]+$/.test(path)
    || /^\/economy\/(overview|promocard|moments|points|keys|master-key|pieces|content|network|gems|promoshare-gems|promoshare|save-and-win|sustainability)$/.test(path)
    || /^\/free\/(scene|moment|demand|creator|sponsor)$/.test(path)
    || /^\/strategies\/[^/]+$/.test(path);
}
function CompactAcquisitionFooter(){
  const {t}=useI18n();
  const groups=[
    [t("footer.explore"),[{label:t("publicNav.shop"),href:"/shop"},{label:t("shopEntry.products"),href:"/shop/category/products"},{label:t("shopEntry.services"),href:"/shop/category/services"},...footerLinks.discover]],
    [t("footer.how"),footerLinks.how],
    [t("footer.partners"),footerLinks.partners],
    [t("footer.tools"),footerLinks.tools],
  ] as const;
  return <footer className="compact-acquisition-footer">
    <div className="compact-acquisition-footer-wrap">
      <Link to="/" className="compact-acquisition-footer-brand"><img src={logo} alt="Promorang" width="140" height="32"/></Link>
      <div className="compact-acquisition-footer-groups">{groups.map(([title,links])=><details key={title}><summary>{title}<ChevronDown size={16} aria-hidden="true"/></summary><ul>{links.map(link=><li key={link.href}><Link to={link.href}>{link.label}</Link></li>)}</ul></details>)}</div>
      <nav className="compact-acquisition-footer-support" aria-label={t("footer.support")}>{footerLinks.support.map(link=><Link key={link.href} to={link.href}>{link.label}</Link>)}</nav>
      <div className="compact-acquisition-footer-end"><p>{t("footer.rights")}</p><div>{[{name:"Twitter",url:"https://twitter.com"},{name:"Instagram",url:"https://instagram.com"},{name:"LinkedIn",url:"https://linkedin.com"}].map(social=><a key={social.name} href={social.url} target="_blank" rel="noopener noreferrer">{social.name}</a>)}</div></div>
    </div>
  </footer>;
}

const Footer = ({ showCta = true }: { showCta?: boolean }) => {
  const { t } = useI18n();
  const {pathname} = useLocation();
  if(usesCompactAcquisitionFooter(pathname))return <CompactAcquisitionFooter/>;
  return (
    <footer className="bg-background border-t border-border">
      {/* CTA Section */}
      {showCta ? <div className="w-full px-4 py-14 sm:px-6 md:py-24">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-serif text-3xl md:text-4xl font-bold text-foreground mb-4">
            {t("footer.ctaTitle")}
          </h2>
          <p className="mb-8 text-base text-muted-foreground sm:text-lg">
            {t("footer.ctaCopy")}
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button variant="hero" size="xl" asChild>
              <Link to="/free/scene">
                {t("footer.ctaButton")}
                <ArrowRight className="w-5 h-5" />
              </Link>
            </Button>
          </div>
        </div>
      </div> : null}

      {/* Footer Links */}
      <div className="border-t border-border">
        <div className="w-full px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 gap-8 lg:grid-cols-6">
            {/* Brand Column */}
            <div className="col-span-2 md:col-span-1">
              <Link to="/">
                <img src={logo} alt="Promorang" className="h-8 w-auto mb-4" />
              </Link>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {t("footer.tagline")}
              </p>
            </div>

            {/* Discover Links */}
            <div>
              <h4 className="font-semibold text-foreground mb-4">{t("footer.explore")}</h4>
              <ul className="space-y-3">
                <li><Link to="/shop" className="text-sm text-muted-foreground hover:text-foreground">{t("publicNav.shop")}</Link></li>
                <li><Link to="/shop/category/products" className="text-sm text-muted-foreground hover:text-foreground">{t("shopEntry.products")}</Link></li>
                <li><Link to="/shop/category/services" className="text-sm text-muted-foreground hover:text-foreground">{t("shopEntry.services")}</Link></li>
                {footerLinks.discover.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* How It Works Links */}
            <div>
              <h4 className="font-semibold text-foreground mb-4">{t("footer.how")}</h4>
              <ul className="space-y-3">
                {footerLinks.how.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Partner Links */}
            <div>
              <h4 className="font-semibold text-foreground mb-4">{t("footer.partners")}</h4>
              <ul className="space-y-3">
                {footerLinks.partners.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-foreground mb-4">{t("footer.tools")}</h4>
              <ul className="space-y-3">{footerLinks.tools.map(link=><li key={link.label}><Link to={link.href} className="text-sm text-muted-foreground hover:text-foreground transition-colors">{link.label}</Link></li>)}</ul>
            </div>

            {/* Support Links */}
            <div>
              <h4 className="font-semibold text-foreground mb-4">{t("footer.support")}</h4>
              <ul className="space-y-3">
                {footerLinks.support.map((link) => (
                  <li key={link.label}>
                    <Link
                      to={link.href}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-border">
        <div className="container px-4 py-6 sm:px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              {t("footer.rights")}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6">
              {[
                { name: "Twitter", url: "https://twitter.com" },
                { name: "Instagram", url: "https://instagram.com" },
                { name: "LinkedIn", url: "https://linkedin.com" },
              ].map((social) => (
                <a
                  key={social.name}
                  href={social.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  {social.name}
                </a>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
