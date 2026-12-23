import { useI18n } from "@/i18n/I18nContext";
import type { TranslationKey } from "@/i18n/translations";
import { Link, useLocation } from "react-router-dom";
const contexts = [
  ["/organizer/tickets","organizers","knowledge.topic.ticketing"],
  ["/organizer","organizers","knowledge.topic.events"],
  ["/create/campaign","brands","knowledge.topic.campaign"],
  ["/dashboard/brand","brands","knowledge.topic.brand"],
  ["/dashboard/merchant","merchants","knowledge.topic.merchant"],
  ["/offers","merchants","knowledge.topic.offers"],
  ["/promopush","promoters","knowledge.topic.referrals"],
  ["/community","communities","knowledge.topic.community"],
  ["/wallet","trust","knowledge.topic.payments"],
  ["/dashboard/analytics","agencies","knowledge.topic.outcomes"],
  ["/shop","consumers","knowledge.topic.shop"]
];
export default function KnowledgeContext() {
  const {pathname} = useLocation();
  const { t } = useI18n();
  const match = contexts.find(([prefix])=>pathname===prefix || pathname.startsWith(prefix+"/"));
  if (!match) return null;
  return <aside className="mx-auto my-3 max-w-5xl px-4 text-sm"><Link className="inline-flex rounded-lg border border-current px-3 py-2 text-primary" to={"/guides?role="+match[1]}>{t("knowledge.context", { topic: t(match[2] as TranslationKey) })}</Link></aside>;
}
