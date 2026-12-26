import { useLocalizedText as useGrowthText, useI18n } from "@/i18n/I18nContext";
import { seoText } from "@/i18n/seo-copy";
import { Link } from "react-router-dom";
import { CommercialRoleLanding } from "@/components/marketing/CommercialRoleLanding";

export default function ForBrands() {
  const growthT = useGrowthText();
  const {t} = useI18n();
  return <CommercialRoleLanding role="brand"
    seoTitle={seoText("brandsTitle")}
    seoDescription={t("commercial.choose.the.customer.action.your.brand.needs.get.51")}
    secondary={[{href:"/sponsor-opportunities",label:growthT("growth.sponsor-an-opportunity")}]}
    cardLinks={<Link to="/what-is-promorang">{t("commercial.understand.promorang.92")}</Link>}
  />;
}
