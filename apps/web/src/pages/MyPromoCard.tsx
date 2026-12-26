import { useLocalizedText } from "@/i18n/I18nContext";
import { PromoCardActivity } from "@/components/promocard/PromoCardPresence";
import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Check, Copy, RefreshCw, Radio } from "lucide-react";
import {
  discoverHrefForAim,
  firstGivenName,
  ownedCardCopy,
  getStakeholderLens,
  issuanceFromPromoCardPerk,
  isPresentablePass,
  PROMOCARD_AIMS,
  resolvePromoCardAim,
  resolvePromoCardFace,
  selectOwnedUseThis,
  sortBenefitsByAim,
  type PromoCardPerk,
} from "@promorang/shared";
import { useAuth } from "@/contexts/AuthContext";
import { useApplyPromoCardAim } from "@/hooks/usePromoCardAim";
import { useExperienceHome, useMyPromoCard } from "@/hooks/usePeopleExperience";
import { resolveStoredPromoCardAim } from "@/lib/promocard-aim";
import { useExperiencePath } from "@/hooks/useExperiencePath";
import { ExperienceShell, ExperienceLoading, QuietEmpty } from "@/components/people/ExperienceShell";
import { PromoCardFace, PromoCardWorldContext } from "@/components/promorang/SignatureObjects";
import { FillCardMoves } from "@/components/promocard/FillCardMoves";
import { PromoCardWatchShelf } from "@/components/promocard/PromoCardWatchShelf";
import { ParticipationEconomy } from "@/components/promorang/ParticipationEconomy";
import { StakeholderPutInPass } from "@/components/people/StakeholderLoop";
import { CommunityCardLink } from "@/components/community/CommunityCardLink";
import { OfferIssuancePass } from "@/components/offers/OfferIssuancePass";
import type { OfferIssuance } from "@/hooks/useOffers";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { useI18n } from "@/i18n/I18nContext";
import { isOwnerExperienceSessionError } from "@/lib/owner-experience-error";
import { authPathForReturn } from "@/lib/post-auth-next";
import type { TranslationKey } from "@/i18n/translations";
import { localizeLens } from "@/i18n/localize";

type CardPerk = {
  id: string;
  title: string;
  detail?: string;
  redemptionCode?: string | null;
  expiresAt?: string | null;
  fulfillmentState?: string;
  fulfillmentType?: string | null;
  issuer?: { name?: string };
  eligibility?: { who?: string };
  availableQuantity?: number | null;
  redemption?: { recorded?: boolean; code?: string | null };
  sharedBy?: { name?: string };
  dropSlug?: string;
  href?: string;
  issuance?: PromoCardPerk["issuance"];
};

const actionClass = "experience-interactive inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-[#080808] disabled:opacity-50";

function perkCode(perk: CardPerk | null | undefined) {
  return perk?.redemptionCode || perk?.redemption?.code || null;
}

function isExpired(perk: CardPerk) {
  if (!perk.expiresAt) return false;
  const expiry = Date.parse(perk.expiresAt);
  return !Number.isFinite(expiry) || expiry <= Date.now();
}

function canShowCode(perk: CardPerk | null | undefined) {
  if (!perk || isExpired(perk) || perk.redemption?.recorded) return false;
  const type = perk.fulfillmentType || perk.issuance?.offers?.fulfillment_type || "merchant_validation";
  if (["qr", "shipping", "manual", "automatic"].includes(type)) return false;
  return perk.fulfillmentState === "claimed" && Boolean(perkCode(perk));
}

function issuanceForPerk(perk: CardPerk) {
  return issuanceFromPromoCardPerk(perk as PromoCardPerk);
}

export default function MyPromoCard() {
  const localizedText = useLocalizedText();
  const { t: webT } = useI18n();
  const { t, locale, formatNumber } = useI18n();
  const { user, profile, activeRole } = useAuth();
  const [searchParams] = useSearchParams();
  const stake = localizeLens(getStakeholderLens(searchParams.get("role") || activeRole), t);
  const previewAim = resolveStoredPromoCardAim(searchParams);
  const card = useMyPromoCard(previewAim?.id);
  const sessionUnavailable = isOwnerExperienceSessionError(card.error);
  const data = sessionUnavailable ? undefined : card.data;
  const applied = useApplyPromoCardAim(data?.aim);
  const aim = resolvePromoCardAim(applied.aim?.id) || applied.aim;
  const home = useExperienceHome();
  const to = useExperiencePath();
  const world = home.data?.world;
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const [selected, setSelected] = useState<CardPerk | null>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const [flipped, setFlipped] = useState(false);
  const holder = firstGivenName({
    displayName: data?.givenName || data?.name,
    fullName: profile?.full_name || profile?.display_name || user?.user_metadata?.full_name,
    username: profile?.username,
    email: user?.email,
    fallback: "there",
  });
  const perks: CardPerk[] = data?.perks || [];
  const livePerks = perks.filter((perk) => !isExpired(perk));
  const expiredPerks = perks.filter(isExpired);
  const useThis = selectOwnedUseThis({
    aim,
    useThis: data?.useThis || null,
    benefits: (data?.benefits || perks || []) as PromoCardPerk[],
  }) || [...(data?.benefits || []), ...perks].find((item: CardPerk) => canShowCode(item)) || null;
  const primaryIssuance = useThis ? issuanceForPerk(useThis) : null;
  const nearby = sortBenefitsByAim(data?.nearby || [], aim);
  const nextBenefit = data?.nextBenefit || nearby[0] || null;
  const qrPass = livePerks.filter((perk) => !perk.redemption?.recorded).map(issuanceForPerk).find((issuance) => issuance && isPresentablePass(issuance.offers.fulfillment_type, issuance.status) && issuance.offers.fulfillment_type === "qr") || null;
  const selectedOwner = useRef<string | undefined>(undefined);
  const privateSelectionVisible = !sessionUnavailable && !!user && selectedOwner.current === user.id;
  const selectedExpired = selected ? isExpired(selected) : false;
  const selectedCode = privateSelectionVisible ? perkCode(selected) : null;
  const face = resolvePromoCardFace({
    holder: holder === "there" ? t("people.yourCard") : holder,
    useThis,
    nearbyCount: nearby.length,
    nextBenefitTitle: nextBenefit?.title,
    latestReturn: world?.latestReturn?.heading,
    latestReturnAt: world?.latestMemory?.issuedAt ? new Date(world.latestMemory.issuedAt).toLocaleDateString(locale) : undefined,
    sceneMark: world?.promoCard?.sceneMark,
    crewMark: world?.promoCard?.crewMark,
    recordedUse: Boolean(useThis?.redemption?.recorded),
    expiredOnly: !useThis && livePerks.length === 0 && expiredPerks.length > 0,
  });

  const copy = ownedCardCopy({ aim, owned: Boolean(useThis), holder });
  const knownAim = (id?: string) => PROMOCARD_AIMS.some((item) => item.id === id);
  const aimLabel = (item: { id: string; label: string }) =>
    knownAim(item.id) ? t(`customer.card.aim.${item.id}` as TranslationKey) : item.label;
  const aimTitle = aim && knownAim(aim.id)
    ? useThis
      ? holder === "there" || holder === "Your"
        ? t("customer.card.ownedAim", { aim: aimLabel(aim) })
        : t("customer.card.ownedAimNamed", { aim: aimLabel(aim), holder })
      : t(`customer.card.aimLine.${aim.id}` as TranslationKey)
    : copy.title;

  useEffect(() => {
    if (sessionUnavailable) {
      setSelected(null);
      setCopyState("idle");
      try { sessionStorage.removeItem("promorang.promocard.lastCredential"); } catch { /* blocked storage */ }
    } else if (face.credential) {
      try { sessionStorage.setItem("promorang.promocard.lastCredential", face.credential); } catch { /* optional cache */ }
    }
  }, [face.credential, sessionUnavailable]);

  async function copyCode() {
    if (!selectedCode) return;
    try {
      await navigator.clipboard.writeText(selectedCode);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  function openPerk(perk: CardPerk, trigger: HTMLButtonElement) {
    triggerRef.current = trigger;
    selectedOwner.current = user?.id;
    setSelected(perk);
    setCopyState("idle");
  }

  return (
    <ExperienceShell
      className="promocard-page [&_.pr-world-header]:pb-5 [&_.pr-world-header]:pt-5 sm:[&_.pr-world-header]:pb-8 sm:[&_.pr-world-header]:pt-8 [&_.pr-world-display]:text-[clamp(2.35rem,12vw,4.5rem)] [&_.pr-world-display]:leading-[.92]"
      eyebrow={t("customer.card.eyebrow")}
      title={localizedText("web.yourPromoCard")}
      description={localizedText("reliability.your-access-ready-for-your.c11ee0e")}
      backTo="/dashboard"
      actions={data ? (
        <button type="button" aria-label={t("card.refreshAria")} disabled={card.isFetching} onClick={() => void card.refetch()} className="inline-flex min-h-10 items-center gap-2 self-start text-xs font-bold uppercase tracking-[0.14em] text-white/40 disabled:opacity-50">
          <RefreshCw className={`h-3.5 w-3.5 ${card.isFetching ? "motion-safe:animate-spin" : ""}`} /> {webT("common.refresh")}
        </button>
      ) : undefined}
    >
      <a href="/my-requests" className="block rounded-xl border border-orange-400/40 p-4 font-bold text-orange-300">{t("growth.tickets-and-requests")}</a>
      {card.isLoading ? <ExperienceLoading label={t("card.loading")} /> : !data && card.isError ? (
        <QuietEmpty title={t("card.errorTitle")} copy={t("card.errorCopy")} action={<div className="flex flex-wrap justify-center gap-3"><button type="button" className={actionClass} disabled={card.isFetching} onClick={() => void card.refetch()}>{webT("release.18")}</button>{sessionUnavailable ? <Link className={actionClass} to={authPathForReturn("/card",{mode:"login",reauth:"1"})}>{webT("wallet.signIn")}</Link> : null}</div>} />
      ) : (
        <>
          {card.isError ? <p role="status" className="border-y border-amber-200/20 py-3 text-sm text-amber-100">{t("customer.card.refreshStale")}</p> : null}


          <PromoCardActivity history />
          <section className="grid min-w-0 gap-6 sm:gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(320px,.75fr)] lg:items-center">
            <div className="min-w-0">
              <section data-pm="hero" className="participant-identity" aria-label={localizedText("reliability.your-participant-identity.c5c0429")}>
                <div className="participant-identity-top"><span>PROMORANG</span><Radio size={22} aria-hidden="true" /></div>
                <div><h2>{holder === "there" ? localizedText("web.yourPromoCard") : holder}</h2>{aim ? <p>{aimTitle}</p> : null}<p>{world?.identity?.line || data?.memberships?.[0]?.title || localizedText("reliability.your-participation-your-access.c16d165")}</p></div>
                {profile?.avatar_url || user?.user_metadata?.avatar_url || data?.memberships?.[0]?.imageUrl ? <img src={profile?.avatar_url || user?.user_metadata?.avatar_url || data?.memberships?.[0]?.imageUrl} alt="" /> : null}
              </section>
              <details className="participant-credential"><summary>{localizedText("reliability.present-your-access-card.70ad07f")}</summary>
            <PromoCardFace
              className="min-w-0 max-w-none"
              model={face}
              flipped={flipped}
              onFlip={() => setFlipped((value) => !value)}
              onCopy={() => {
                if (!face.credential) return;
                void navigator.clipboard.writeText(face.credential).then(() => setCopyState("copied"), () => setCopyState("failed"));
              }}
              copyState={copyState}
              lastLoaded={Boolean(card.isError && face.credential)}
            />
              </details>
            </div>
            <div id="use-this" className="scroll-mt-24">
              <p className="text-[10px] font-black uppercase tracking-[0.24em] text-primary">{t("customer.card.openForYou")}</p>
              {useThis ? (
                <>
                  <h2 className="mt-3 break-words font-serif text-3xl font-bold leading-[0.94] tracking-[-0.045em] text-white sm:text-4xl">{useThis.title}</h2>
                  <p className="mt-4 text-sm leading-6 text-white/50">{useThis.detail || t("customer.card.validateAccess")}</p>
                  {primaryIssuance && isPresentablePass(primaryIssuance.offers.fulfillment_type, primaryIssuance.status) && primaryIssuance.offers.fulfillment_type === "qr" ? <OfferIssuancePass issuance={primaryIssuance as OfferIssuance} /> : canShowCode(useThis) ? <button type="button" aria-label={t("customer.card.showCodeFor", { title: useThis.title })} onClick={(event) => openPerk(useThis, event.currentTarget)} className={`${actionClass} mt-6`}>{webT("discover.pathReceiptCode")} <ArrowRight className="h-4 w-4" /></button> : null}
                </>
              ) : qrPass ? (
                <OfferIssuancePass issuance={qrPass as OfferIssuance} />
              ) : (
                <>
                  <h2 className="mt-3 font-serif text-3xl font-bold leading-[0.94] tracking-[-0.045em] text-white sm:text-4xl">{nextBenefit ? t("customer.card.nextUnlock") : t("customer.card.firstUnlock")}</h2>
                  <p className="mt-4 text-sm leading-6 text-white/50">{nextBenefit ? t("customer.card.nextBenefit", { title: nextBenefit.title }) : t("customer.card.exploreOffers")}</p>
                  <Link to={nextBenefit ? (nextBenefit.dropSlug ? `/drop/${nextBenefit.dropSlug}` : nextBenefit.href || discoverHrefForAim(aim)) : discoverHrefForAim(aim)} className={`${actionClass} mt-6`}>{nextBenefit ? t("customer.card.howUnlock") : aim ? t("customer.card.browseAim", { aim: aimLabel(aim) }) : t("customer.card.findFirst")}<ArrowRight className="h-4 w-4" /></Link>
                </>
              )}
            </div>
          </section>

          <section className="participant-owned-access">
                {livePerks.filter((perk) => perk.id !== useThis?.id).length ? <div className="mb-6 space-y-3"><h2 className="font-serif text-2xl text-white">{t("customer.card.alsoOpen")}</h2>{livePerks.filter((perk) => perk.id !== useThis?.id).map((perk) => {
                  const issuance = issuanceForPerk(perk);
                  return <article key={perk.id} className="border-b border-white/10 py-3"><h3 className="font-bold text-white">{perk.title}</h3>{issuance ? <OfferIssuancePass issuance={issuance as OfferIssuance} /> : canShowCode(perk) ? <button type="button" aria-label={t("customer.card.showCodeFor", { title: perk.title })} onClick={(event) => openPerk(perk, event.currentTarget)} className="min-h-11 text-primary">{t("customer.card.showCode")}</button> : <p className="mt-2 text-xs">{perk.redemption?.recorded ? webT("perk.alreadyUsed") : t("customer.card.noCode")}</p>}</article>;
                })}</div> : null}
          </section>
          <details className="participant-economy-details"><summary>{localizedText("reliability.points-keys-participation.6836319")}</summary>
          <ParticipationEconomy
            variant="card"
            points={Number(data?.points || 0)}
            promoKeys={Number(data?.keys || 0)}
            className="border-y border-white/10 py-6 sm:py-8"
          />

          </details>

          <details className="participant-card-context"><summary>{localizedText("reliability.watching-your-scene.d9bda05")}</summary>
          <PromoCardWatchShelf />

          <section className="border-t border-white/10 pt-9">
            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[10px] font-black uppercase tracking-[0.22em] text-primary">{webT("auth.open")}</p>
                <h2 className="mt-2 font-serif text-4xl font-bold tracking-[-0.04em] text-white">{webT("publicHome.cardTitle")}</h2>
              </div>
              <Link to={discoverHrefForAim(aim)} className="text-sm font-bold text-primary">{t("customer.card.discoverMore")}</Link>
            </div>
            <p className="mt-3 max-w-xl text-sm leading-6 text-white/50">{t("customer.card.chooseBenefit")}</p>
            {nearby.length ? (
              <div className="mt-6 divide-y divide-white/10 border-y border-white/10">
                {nearby.slice(0, 4).map((perk: CardPerk) => (
                  <Link key={perk.id} to={perk.dropSlug ? `/drop/${perk.dropSlug}` : perk.href || "/discover"} className="group grid gap-2 py-5 sm:grid-cols-[1fr_auto] sm:items-end">
                    <div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-white/35">{perk.issuer?.name || t("customer.card.liveAccess")}</p><p className="mt-1 font-serif text-2xl font-bold text-white group-hover:text-primary">{perk.title}</p></div>
                    <p className="text-xs text-white/35">{perk.availableQuantity == null ? t("customer.card.openQuantity") : t("customer.card.quantityLeft", { count: formatNumber(perk.availableQuantity) })}</p>
                  </Link>
                ))}
              </div>
            ) : <p className="mt-6 border-y border-white/10 py-6 text-sm text-white/45">{t("customer.card.noneNearby")}</p>}
          </section>

          <section className="grid gap-5 border-t border-white/10 pt-8 lg:grid-cols-2">
            <CommunityCardLink />
            <PromoCardWorldContext
              scene={data?.memberships?.[0]?.title || null}
              season={data?.memberships?.length ? world?.slice?.seasonTitle : null}
              crew={world?.crew?.name}
              run={world?.crew?.runTitle ? `${world.crew.runTitle} · ${world.crew.runCompleted || 0}/${world.crew.runTotal || 0}` : null}
              pathCue={world?.path?.cue}
              identityLine={world?.identity?.line}
              formingLine={world?.invitation?.formingLine || world?.worldSystem?.invitation?.formingLine}
              latestReturn={world?.latestReturn?.heading}
              nearestUnlock={world?.promoCard?.nearestUnlock}
              latestPiece={world?.latestMemory?.title}
            />
          </section>

          </details>

          {stake.role !== "participant" ? <StakeholderPutInPass role={stake.role} /> : null}

          <Link to={to("/vault")} className="participant-open-vault"><span><strong>{localizedText("reliability.my-vault.0576b8c")}</strong><span>{localizedText("reliability.your-pieces-participation-and-access.b93da3a")}</span></span><ArrowRight size={20} aria-hidden="true" /></Link>

          <details className="border-t border-white/10 pt-6 text-white/55">
            <summary className="cursor-pointer py-3 text-xs font-black uppercase tracking-[0.18em] text-white/40">{t("customer.card.controlsHistory")}</summary>
            <div className="grid gap-6 py-5 lg:grid-cols-2">
              <div>
                <p className="text-sm font-bold text-white">{t("customer.card.aimDiscover")}</p>
                <p className="mt-1 text-xs leading-5 text-white/40">{t("customer.card.aimOptional")}</p>
                <div className="mt-3 flex flex-wrap gap-2">{PROMOCARD_AIMS.map((item) => <button key={item.id} type="button" aria-pressed={aim?.id === item.id} onClick={() => applied.chooseAim(item)} className={`min-h-9 rounded-full border px-3 text-xs font-bold ${aim?.id === item.id ? "border-[#f6d48a] bg-[#f6d48a] text-[#080808]" : "border-white/15 text-white/60"}`}>{aimLabel(item)}</button>)}</div>
                {!useThis ? <div className="mt-5"><FillCardMoves aim={aim} authenticated={Boolean(user)} /></div> : null}
              </div>
              <div className="space-y-4 text-sm">
                <p><span className="text-white/35">{webT("give.kind.points")}</span><br/><strong className="font-serif text-2xl text-white">{Number(data?.points || 0).toLocaleString(locale)}</strong></p>
                <p><span className="text-white/35">{webT("wallet.keysLabel")}</span><br/><strong className="text-white">{Number(data?.keys || 0).toLocaleString(locale)}</strong></p>
                <p><span className="text-white/35">{t("customer.card.memberships")}</span><br/><strong className="text-white">{data?.memberships?.length || 0}</strong></p>
                {expiredPerks.length ? <p className="text-white/35">{t(expiredPerks.length === 1 ? "customer.card.expiredOne" : "customer.card.expiredOther", { count: formatNumber(expiredPerks.length) })}</p> : null}
              </div>
            </div>
          </details>
        </>
      )}

      <Dialog open={Boolean(selected) && privateSelectionVisible} onOpenChange={(open) => { if (!open) { setSelected(null); setCopyState("idle"); } }}>
        <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); triggerRef.current?.focus(); }} className="max-h-[90dvh] overflow-y-auto rounded-3xl border-white/15 bg-[#141313] text-white sm:max-w-md">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{t("customer.card.openOnCard")}</p>
          <DialogTitle className="break-words pr-5 font-serif text-3xl">{selected?.title}</DialogTitle>
          <DialogDescription className="text-sm leading-6 text-white/70">{selected?.detail || t("customer.card.showMerchant")}</DialogDescription>
          {selectedCode && !selectedExpired && canShowCode(selected) ? (
            <div className="mt-2 rounded-2xl border border-primary/30 bg-primary/10 p-5 text-center">
              <p className="text-sm text-white/80">{t("customer.card.redeemCode")}</p>
              <code className="my-5 block select-all break-all font-mono text-3xl font-bold tracking-wider">{selectedCode}</code>
              <button type="button" onClick={() => void copyCode()} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 px-4 text-sm font-semibold">{copyState === "copied" ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}{copyState === "copied" ? webT("card.copied") : webT("card.copyCode")}</button>
              <p role="status" data-pm={copyState === "copied" ? "feedback" : undefined} className="mt-2 text-xs text-white/65">{copyState === "failed" ? t("customer.card.copyFailed") : copyState === "copied" ? t("customer.card.codeCopied") : t("customer.card.codePrivacy")}</p>
            </div>
          ) : <p className="rounded-2xl bg-white/5 p-4 text-sm leading-6 text-white/70">{selectedExpired ? t("customer.card.perkExpired") : t("customer.card.perkNoUsableCode")}</p>}
        </DialogContent>
      </Dialog>
    </ExperienceShell>
  );
}
