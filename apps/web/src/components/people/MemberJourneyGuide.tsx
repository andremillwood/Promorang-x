import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useMyPromoCard } from "@/hooks/usePeopleExperience";
import { useI18n, useLocalizedText } from "@/i18n/I18nContext";
import { askPostCopy } from "@/i18n/ask-post-copy";
import { loadActivation, type ActivationReceipt } from "@/lib/stakeholder-activation";
import { summarizeCardAccess, type CardAccess } from "@/lib/promocard-presence";

type GuideProps = {
  moment: { title: string; href: string } | null;
  preview?: boolean;
};

// Show only participant activation intent and receipt dates. Setup is based on
// preference existence, not consent or verified participation; never show it
// as progress. A missing/invalid result is not a completed step.
export function participantReceipt(rows: ActivationReceipt[], now = Date.now()) {
  const row = rows.find(r => r?.role === "participant");
  if (!row) return null;
  if (!["discover", "access"].includes(row.objective)) throw new TypeError("Invalid participant objective");
  const started = Date.parse(row.started_at);
  const date = (value: string | null) => value === null ? null : Date.parse(value);
  const first = date(row.first_at), repeat = date(row.repeat_at);
  if (!Number.isFinite(started) || started > now + 60_000
    || (first !== null && (!Number.isFinite(first) || first < started || first > now + 60_000))
    || (repeat !== null && (!Number.isFinite(repeat) || first === null || repeat < first || repeat > now + 60_000))) {
    throw new TypeError("Invalid participant receipt dates");
  }
  return row;
}

function cardSummary(data: unknown) {
  if (!data || typeof data !== "object") return null;
  const card = data as { useThis?: CardAccess | null; perks?: CardAccess[]; benefits?: CardAccess[]; used?: CardAccess[] };
  if (!Array.isArray(card.perks) || !Array.isArray(card.benefits) || !Array.isArray(card.used)) return null;
  const rows = [...(card.useThis ? [card.useThis] : []), ...card.perks, ...card.benefits, ...card.used];
  if (rows.some(r => !r || typeof r.id !== "string" || !r.id || typeof r.title !== "string" || !r.title.trim())) return null;
  return summarizeCardAccess(rows);
}

export function MemberJourneyGuide(props: GuideProps) {
  const { user } = useAuth();
  return props.preview || !user?.id
    ? <GuideView {...props} preview />
    : <MemberJourneyData {...props} />;
}

function MemberJourneyData(props: GuideProps) {
  const { user } = useAuth();
  const { t } = useI18n();
  const card = useMyPromoCard();
  const progress = useQuery({
    queryKey: ["participant-activation-receipt", user?.id],
    queryFn: async () => participantReceipt(await loadActivation()),
    enabled: Boolean(user?.id),
    retry: 1,
    staleTime: 0,
  });
  // Never show an old cached access record as ready after a failed refresh.
  const summary = card.isError || card.isLoading ? null : cardSummary(card.data);
  const access = summary?.ready[0] || summary?.saved[0];
  const cardUnavailable = !card.isLoading && (card.isError || !summary);
  const receipt = progress.isError || progress.isLoading ? null : progress.data || null;
  return <GuideView
    {...props}
    receipt={receipt}
    access={access ? { title: access.title, ready: summary!.ready.length > 0 } : null}
    cardNotice={card.isLoading ? <p role="status">{t("activation.memberCardLoading")}</p> : cardUnavailable ? (
      <p role="status">{t("activation.memberCardError")} <button type="button" disabled={card.isFetching} onClick={() => void card.refetch()}>{t("common.tryAgain")}</button></p>
    ) : null}
    progressNotice={progress.isLoading ? <p role="status">{t("activation.memberProgressLoading")}</p> : progress.isError ? (
      <p role="status">{t("activation.memberProgressError")} <button type="button" disabled={progress.isFetching} onClick={() => void progress.refetch()}>{t("common.tryAgain")}</button></p>
    ) : null}
  />;
}

function GuideView({ moment, preview, receipt, access, cardNotice, progressNotice }: GuideProps & {
  receipt?: ActivationReceipt | null;
  access?: { title: string; ready: boolean } | null;
  cardNotice?: ReactNode;
  progressNotice?: ReactNode;
}) {
  const { t, locale } = useI18n();
  const askPost = askPostCopy[locale] || askPostCopy.en;
  const localizedText = useLocalizedText();
  const next = access
    ? { title: access.title, label: t("activation.memberCardReview"), href: "/card#use-this", detail: t(access.ready ? "activation.memberCardReady" : "activation.memberCardPending") }
    : receipt?.objective === "access"
      ? { title: t("activation.memberFindPerks"), label: t("customer.offer.browseCurrent"), href: "/discover?tab=perks", detail: null }
      : moment
        ? { title: moment.title, label: localizedText("reliability.see-moment.c55ad4d"), href: moment.href, detail: null }
        : { title: t("activation.memberAskTitle"), label: askPost.title, href: "/demand?ask=1", detail: null };
  // A Moment that is already displayed above is not another next-step card.
  // A genuine access entitlement or a recorded access objective remains useful.
  const actionable = Boolean(access || receipt?.objective === "access" || !moment);
  const showProgress = Boolean(preview || progressNotice || receipt);
  if (!actionable && !cardNotice && !showProgress) return null;

  return (
    <section className="member-journey participation-surface" aria-label={t("activation.memberNext")}>
      <div className="member-journey-layout">
        {actionable ? <section className="member-journey-next" aria-labelledby="member-next-title">
          <div className="member-journey-next-copy">
            <p className="member-journey-label">{t("activation.memberNext")}</p>
            <h2 id="member-next-title">{next.title}</h2>
            {next.detail ? <p className="member-journey-detail">{next.detail}</p> : null}
          </div>
          <Link className="member-journey-action" to={next.href} aria-describedby="member-next-title">{next.label}<ArrowRight size={18} aria-hidden="true" /></Link>
        </section> : null}
        {cardNotice ? <div className="member-journey-notice">{cardNotice}</div> : null}
        {showProgress ? <section className="member-journey-progress" aria-label={t("activation.progress")}>
          {preview ? <p>{t("activation.memberProgressPreview")}</p> : progressNotice || (receipt ? <details>
            <summary>{t("activation.progress")}</summary>
            <p className="member-journey-goal">{t(receipt.objective === "access" ? "activation.access" : "activation.discover")}</p>
            <ol className="member-journey-receipts">
              {([["activation.first", receipt.first_at], ["activation.repeat", receipt.repeat_at]] as const).map(([label, at]) => <li key={label}>
                <span className={at ? "member-receipt-mark is-recorded" : "member-receipt-mark"} aria-hidden="true">{at ? <Check size={15} /> : null}</span>
                <div><strong>{t(label)}</strong>{at ? <time dateTime={at}>{new Date(at).toLocaleDateString(locale)}</time> : <span>{t("activation.pending")}</span>}</div>
              </li>)}
            </ol>
          </details> : null)}
        </section> : null}
      </div>
    </section>
  );
}
