import { ParticipantShare } from "@/components/participant/ParticipantShare";
import { useLocalizedText } from "@/i18n/I18nContext";
import { trackGrowthEvent } from "@/lib/marketing-attribution";
import {ReturnCard} from "@/components/offers/ReturnCard";
import {toast} from "sonner";
import {useQueryClient} from "@tanstack/react-query";
import { useMyPromoCard } from "@/hooks/usePeopleExperience";
import { cardAccessState, findOwnedOffer } from "@/lib/promocard-presence";
import { PromoCardBenefitSignal } from "@/components/promocard/PromoCardPresence";
import { BrandImage } from "@/components/media/BrandImage";
import { useI18n } from "@/i18n/I18nContext";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, CalendarDays, Gift, ShieldCheck, Store, WalletCards } from "lucide-react";
import { API_BASE_URL } from "@/lib/api";
import { useCommerceActions } from "@/hooks/useCommerceActions";

import { supabase } from "@/integrations/supabase/client";
import SEO from "@/components/SEO";

export default function OfferDetail() {
  const localizedText = useLocalizedText();
  const { t: webT } = useI18n();
  const { t, locale } = useI18n();
  const { id } = useParams();
  const client = useQueryClient();
  const actions = useCommerceActions();
  const card = useMyPromoCard();
  const q = useQuery({
    queryKey: ["offer", id],
    queryFn: async () => {
      const unifiedResponse = await fetch(`${API_BASE_URL}/offers/public/${id}`);
      const unifiedPayload = await unifiedResponse.json().catch(() => null);
      if (unifiedResponse.ok && unifiedPayload?.data) return { ...unifiedPayload.data, system: "unified" };
      const couponResponse = await fetch(`${API_BASE_URL}/coupons/public/${id}`);
      const couponPayload = await couponResponse.json();
      if (!couponResponse.ok) throw new Error(couponPayload.message || t("customer.offer.unavailable"));
      return { ...(couponPayload.data?.coupon || couponPayload.coupon || couponPayload.data), system: "coupon" };
    },
    enabled: Boolean(id),
  });

  const relationshipQuery = useQuery({
    queryKey: ["offer-public-relationships", id],
    queryFn: async () => {
      const { data, error } = await (supabase as any)
        .from("view_public_reward_directory")
        .select("venue_slug,venue_name,city,country,brand_slug,brand_name")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as {
        venue_slug: string | null;
        venue_name: string | null;
        city: string | null;
        country: string | null;
        brand_slug: string | null;
        brand_name: string | null;
      } | null;
    },
    enabled: Boolean(id),
    retry: 1,
  });

  const x = q.data;
  if (q.isLoading) return <main className="grid min-h-screen place-items-center bg-[#050505] text-white">{t("customer.offer.opening")}</main>;
  if (q.isError || !x) return <main className="grid min-h-screen place-items-center bg-[#050505] px-6 text-center text-white"><div><Gift className="mx-auto h-8 w-8 text-orange-400"/><h1 className="mt-4 text-4xl font-black">{t("reliability.offer-unavailable.50c0751")}</h1><p className="mt-3 text-sm text-white/45">{t("customer.offer.loadFailed")}</p><Link to="/discover/rewards" className="mt-6 inline-flex items-center gap-2 text-orange-300"><ArrowLeft className="h-4 w-4"/>{webT("lens.participant.putIn")}</Link></div></main>;

  const owned = findOwnedOffer([...(card.data?.useThis ? [card.data.useThis] : []),...(card.data?.perks || []), ...(card.data?.benefits || []), ...(card.data?.used || [])], String(id));
  const ready = owned && cardAccessState(owned) === "ready";
  const value = x.discount_value || x.value || x.value_amount;
  const design = x.metadata?.promocard_design;
  const valueLabel = design ? design.merchant : x.metadata?.checkout_discount ? x.metadata.checkout_discount.kind === "percentage" ? t("customer.offer.percentOff", { value }) : t("customer.offer.amountOff", { value, currency: x.value_currency || "" }) : `${value || ""}${x.discount_type === "percentage" || x.value_unit === "percentage" ? "%" : ""}`;
  const merchantId = x.merchant_stores?.user_id || x.merchant_user_id || x.merchant_id || x.owner_user_id || x.owner_id;
  const merchantName = x.merchant_stores?.store_name || x.merchant_name || null;
  const image = x.image_url || x.cover_image || null;
  const relationships = relationshipQuery.data;
  const expiresAt = x.end_date || x.ends_at || x.expires_at;
  const isExpired = Boolean(expiresAt && new Date(expiresAt).getTime() < Date.now());
  const unifiedRemaining = typeof x.quantity_total === "number" ? x.quantity_total - Number(x.quantity_reserved || 0) - Number(x.quantity_redeemed || 0) : null;
  const isExhausted = typeof x.quantity_remaining === "number" ? x.quantity_remaining <= 0 : unifiedRemaining !== null && unifiedRemaining <= 0;
  const canClaim = !isExpired && !isExhausted;
  const availabilityLabel = isExpired ? t("customer.offer.ended") : isExhausted ? t("customer.offer.fullyClaimed") : t("customer.offer.availableOffer");
  const authClaim = !owned && !actions.busy && canClaim ? async () => {
    try {
      void trackGrowthEvent({ eventName:"cta_clicked", journey:"participant", stage:"captured", entityType:"offer", entityId:id, properties:{action:"claim_requested"} });
      if(await actions.claim(String(id), x.system === "unified" ? "unified" : "coupon")) {
        void client.invalidateQueries({queryKey:["offers"]});
        void card.refetch();
        void q.refetch();
      }
    } catch (e) { toast.error(e instanceof Error ? e.message : webT("web.claimFailed")); }
  } : undefined;

  return <main className="marketing-cinematic public-object-page min-h-screen bg-[#050505] text-white">
    <SEO title={x.title || x.name || webT("coupon.offer")} description={x.description || t("customer.offer.description")} />
    <section className="public-object-hero relative border-b border-white/10 px-5 pb-10 pt-14 sm:px-6 md:pt-20">

      <div className="relative mx-auto max-w-[1280px]">
        <div className="flex items-center justify-between"><Link to="/discover/rewards" className="inline-flex items-center gap-2 text-xs font-bold text-white/48 hover:text-white"><ArrowLeft className="h-4 w-4"/>{webT("web.perksAccess")}</Link>{canClaim && id ? <ParticipantShare title={x.title || x.name || webT("coupon.offer")} href={`/offers/${encodeURIComponent(id)}`} inviteKind="offer"/> : null}</div>
        <div className="mt-5 grid overflow-hidden border border-white/10 bg-[#090909] lg:grid-cols-[.9fr_1.1fr_320px]">
          <div key={id} data-pm="hero" className="public-object-hero__media">{design ? <div className="p-4 w-full"><ReturnCard merchant={design.merchant} title={x.title} terms={x.terms} finish={design.finish} label={availabilityLabel}/></div> : <BrandImage selectionKey={String(x.id || id)} src={image} category={typeof x.category === "string" ? x.category : null} title={x.title || x.name || localizedText("coupon.offer")} description={x.description || x.detail} kind="offer" loading="eager" />}{!design && <span className="public-object-hero__state">{availabilityLabel}</span>}</div>
          <div className="flex flex-col justify-center p-7 sm:p-10"><p className="text-[9px] font-black uppercase tracking-[.16em] text-orange-300">{t("customer.offer.perkOffer")}</p><h1 className="mt-4 text-4xl font-black leading-[.92] tracking-[-.05em] sm:text-6xl">{x.title || x.name}</h1>{x.description ? <p className="mt-5 text-sm leading-7 text-white/58">{x.description}</p> : null}<div className="mt-7 border-t border-white/10 pt-5"><p className="text-4xl font-black text-orange-300">{valueLabel}</p><p className="mt-2 text-xs text-white/38">{expiresAt ? t(isExpired ? "customer.offer.endedOn" : "customer.offer.availableUntil", { date: new Date(expiresAt).toLocaleDateString(locale) }) : t("customer.offer.whileAvailable")}</p></div></div>
          <aside className="border-t border-white/10 bg-black/35 p-6 lg:border-l lg:border-t-0"><p className="text-[9px] font-black uppercase tracking-[.16em] text-orange-300">{owned ? localizedText("reliability.your-access.4899c4f") : canClaim ? t("customer.offer.getIt") : webT("promoPushCareersPage.labelAvailability")}</p><h2 className="mt-3 text-2xl font-black">{owned ? localizedText("reliability.already-part-of-your-world.1d6bd29") : canClaim ? t("customer.offer.addAccess") : isExpired ? t("customer.offer.endedMessage") : t("customer.offer.exhaustedMessage")}</h2>{owned ? <div data-pm={ready ? "confirmed" : undefined} className="mt-5"><PromoCardBenefitSignal perk={owned}/><Link to="/card#use-this" className={`mt-3 inline-flex min-h-12 w-full items-center justify-between px-5 text-xs font-bold text-black ${ready ? "bg-amber-300" : "bg-white"}`}>{localizedText("reliability.open-my-access.bbb25b9")}<ArrowRight size={16}/></Link></div> : <button type="button" disabled={!!actions.busy || !canClaim} onClick={authClaim} className="mt-5 inline-flex min-h-12 w-full items-center justify-between bg-orange-500 px-5 text-xs font-black uppercase tracking-[.08em] text-black disabled:opacity-50">{actions.busy ? t("customer.offer.claiming") : canClaim ? t("customer.offer.claimToCard") : availabilityLabel}<ArrowRight className="h-4 w-4"/></button>}<p className="mt-3 flex gap-2 text-[10px] leading-5 text-white/35"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0"/>{owned ? localizedText("reliability.open-your-promocard-to-check.5996149") : canClaim ? t("customer.offer.claimTerms") : t("customer.offer.browseMessage")}</p>{!canClaim ? <Link to="/discover/rewards" className="mt-5 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.08em] text-orange-300">{t("customer.offer.browseCurrent")} <ArrowRight className="h-4 w-4"/></Link> : null}</aside>
        </div>
      </div>
    </section>

    <section className="px-5 py-14 sm:px-6 md:py-20"><div className="mx-auto grid max-w-[1080px] gap-8 md:grid-cols-3">
      <div><p className="text-[9px] font-black uppercase tracking-[.15em] text-orange-300">{t("customer.offer.youGet")}</p><h2 className="mt-3 text-2xl font-black">{value ? valueLabel : t("customer.offer.included")}</h2></div>
      <div><p className="text-[9px] font-black uppercase tracking-[.15em] text-orange-300">{t("customer.offer.useBy")}</p><h2 className="mt-3 text-2xl font-black">{x.end_date ? new Date(x.end_date).toLocaleDateString(locale) : t("customer.offer.whileAvailable")}</h2></div>
      <div><p className="text-[9px] font-black uppercase tracking-[.15em] text-orange-300">{webT("onboarding.state")}</p><h2 className="mt-3 text-2xl font-black">{owned ? localizedText("discover.pathOnCard") : localizedText("reliability.available-claim-use.5fb5f55")}</h2></div>
    </div></section>

    <section className="border-y border-white/10 bg-[#090909] px-5 py-14 sm:px-6"><div className="mx-auto max-w-[1080px]"><p className="marketing-kicker">{t("customer.offer.howToUse")}</p><div className="mt-7 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-3">{[["01",owned ? t("customer.offer.onCard") : t("customer.offer.claim"),owned ? t("customer.offer.alreadyOnCard") : t("customer.offer.claimAndAdd")],["02",t("customer.offer.goUse"),t("customer.offer.followTerms")],["03",t("customer.offer.redeem"),t("customer.offer.redeemMerchant")]].map(([n,t,b])=><article key={n} className="bg-[#090909] p-6"><p className="text-xs font-black text-orange-300">{n}</p><h3 className="mt-8 text-xl font-black">{t}</h3><p className="mt-2 text-xs leading-5 text-white/42">{b}</p></article>)}</div></div></section>

    {merchantId ? <section className="px-5 py-14 sm:px-6"><div className="mx-auto max-w-[1080px] border border-white/10 p-6 sm:flex sm:items-center sm:justify-between"><div><p className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[.15em] text-orange-300"><Store className="h-3.5 w-3.5"/>{t("customer.offer.fromMerchant")}</p><h2 className="mt-2 text-2xl font-black">{merchantName || t("customer.offer.openStore")}</h2></div><Link to={`/storefront/${merchantId}`} className="mt-5 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.08em] text-orange-300 sm:mt-0">{t("customer.offer.visitStore")} <ArrowRight className="h-4 w-4"/></Link></div></section> : null}

    {relationships?.venue_slug || relationships?.brand_slug ? <section className="border-t border-white/10 px-5 py-14 sm:px-6"><div className="mx-auto max-w-[1080px]"><p className="marketing-kicker">{t("customer.offer.connected")}</p><h2 className="mt-3 text-3xl font-black">{t("customer.offer.exploreAround")}</h2><div className="mt-7 grid gap-px border border-white/10 bg-white/10 sm:grid-cols-2">{relationships.venue_slug ? <Link to={`/venues/${relationships.venue_slug}`} className="group bg-[#090909] p-6 transition hover:bg-white/[.04]"><p className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[.15em] text-orange-300"><CalendarDays className="h-3.5 w-3.5"/>{t("customer.offer.availableHere")}</p><h3 className="mt-3 text-2xl font-black">{relationships.venue_name || webT("web.openPlace")}</h3><p className="mt-2 text-xs text-white/42">{[relationships.city, relationships.country].filter(Boolean).join(", ") || t("customer.offer.seePlace")}</p><span className="mt-6 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.08em] text-orange-300">{webT("web.openPlace")} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1"/></span></Link> : null}{relationships.brand_slug ? <Link to={`/brands/${relationships.brand_slug}`} className="group bg-[#090909] p-6 transition hover:bg-white/[.04]"><p className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[.15em] text-orange-300"><Store className="h-3.5 w-3.5"/>{webT("web.madePossible")}</p><h3 className="mt-3 text-2xl font-black">{relationships.brand_name || t("customer.offer.openBrand")}</h3><p className="mt-2 text-xs text-white/42">{t("customer.offer.seeProfile")}</p><span className="mt-6 inline-flex items-center gap-2 text-xs font-black uppercase tracking-[.08em] text-orange-300">{t("customer.offer.openProfile")} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1"/></span></Link> : null}</div></div></section> : null}

    {x.metadata?.checkout_discount && merchantId ? <section className="border-t border-orange-300/25 px-5 py-8"><div className="mx-auto max-w-[1080px]"><h2 className="text-2xl font-bold">{t("release.63")}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-white/60">{t("release.64")} {x.metadata.checkout_discount.category ? t("offer.category", { category: x.metadata.checkout_discount.category }) : ''}{Number(x.metadata.checkout_discount.minimum_spend)>0 ? t("offer.minimum", { amount: new Intl.NumberFormat(locale, { style: "currency", currency: "USD" }).format(Number(x.metadata.checkout_discount.minimum_spend)) }) : ''}</p><div className="mt-4 flex gap-6"><Link className="inline-flex min-h-11 items-center text-orange-300" to={`/storefront/${merchantId}`}>{t("release.65")}</Link><Link className="inline-flex min-h-11 items-center text-orange-300" to="/shop/cart">{t("release.62")}</Link></div></div></section> : null}
    {!owned ? <section className="border-t border-white/10 bg-white/[.02] px-5 py-10 sm:px-6"><div className="mx-auto flex max-w-[1080px] flex-col gap-5 sm:flex-row sm:items-center sm:justify-between"><div><p className="flex items-center gap-2 text-[9px] font-black uppercase tracking-[.15em] text-orange-300"><WalletCards className="h-3.5 w-3.5"/>{webT("card.eyebrow")}</p><h2 className="mt-2 text-2xl font-black">{canClaim ? t("customer.offer.claimKeep") : t("customer.offer.findAvailable")}</h2></div>{canClaim ? <button type="button" disabled={!!actions.busy} onClick={authClaim} className="inline-flex min-h-11 items-center gap-2 border border-orange-400/40 px-5 text-xs font-black uppercase tracking-[.08em] text-orange-300 disabled:opacity-50">{t("customer.offer.claimOffer")} <ArrowRight className="h-4 w-4"/></button> : <Link to="/discover/rewards" className="inline-flex min-h-11 items-center gap-2 border border-orange-400/40 px-5 text-xs font-black uppercase tracking-[.08em] text-orange-300">{t("customer.offer.browseCurrent")} <ArrowRight className="h-4 w-4"/></Link>}</div></section> : null}
  </main>;
}
