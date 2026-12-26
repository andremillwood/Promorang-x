import SEO from "@/components/SEO";
import { seoText } from "@/i18n/seo-copy";
import { currentUiLocale } from "@/i18n/geo-locale";
import { StoreBenefits } from "@/components/commerce/StoreBenefits";
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, CalendarClock, MapPin, ShieldCheck, ShoppingBag, Store, CreditCard, Sparkles } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { API_BASE_URL } from '@/lib/api';
import { useCommerceActions } from '@/hooks/useCommerceActions';
import { commerceCategorySlug, isSampleCommerceListing, hasActionableCommerceListing } from '@/lib/commerce-provenance';
import { KINGSTON_EXPERIENCE_LISTINGS } from '@/pages/Marketplace';
import { useI18n } from '@/i18n/I18nContext';
import { interfaceClarityCopy } from "@/i18n/interface-clarity-copy";

import { addCartItem, rememberCommerceReferral } from '@/lib/commerce-cart';
import { CommerceShareLink } from '@/components/commerce/CommerceShareLink';

export default function CommerceDetail() {
  const { t: webT } = useI18n();
  const { t, locale, formatNumber } = useI18n();
  const { listingId } = useParams();
  const location = useLocation();
  useEffect(() => rememberCommerceReferral(location.search), [location.search]);
  const actions = useCommerceActions();
  const queryClient = useQueryClient();
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [merchantPayOpen, setMerchantPayOpen] = useState(false);
  const [selectedMerchantMethod, setSelectedMerchantMethod] = useState('');
  const [reservationMessage, setReservationMessage] = useState('');
  const [gemCheckoutBusy, setGemCheckoutBusy] = useState(false);

  const q = useQuery({
    queryKey: ['commerce-detail', listingId],
    queryFn: async () => {
      const decodedId = decodeURIComponent(listingId || '');
      const { data, error } = await supabase
        .from('view_public_commerce_directory')
        .select('*')
        .eq('listing_id', decodedId)
        .eq('visibility', 'public')
        .eq('is_active', true)
        .maybeSingle();

      if (data) return data;

      if (error) throw error;

      // Explicit preview-only fallback; never used to replace a failed database read.
      const curatedMatch = KINGSTON_EXPERIENCE_LISTINGS.find(
        item => item.listing_id === decodedId || item.source_id === decodedId
      );
      if (curatedMatch) return curatedMatch;

      return null;
    },
  });

  const sampleListing = Boolean(q.data && isSampleCommerceListing(q.data));
  const sourceId = String(q.data?.source_id || '');
  const actionable = hasActionableCommerceListing(q.data);
  const merchantMethods = useQuery({
    queryKey: ['merchant-payment-options', sourceId],
    enabled: actionable,
    queryFn: async () => {
      const session = await supabase.auth.getSession();
      const response = await fetch(`${API_BASE_URL}/commerce/merchant-payment-options/${encodeURIComponent(sourceId)}`, {
        headers: { Authorization: `Bearer ${session.data.session?.access_token || ''}` },
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Could not load merchant payment options');
      return payload as { methods: Array<{ id: string; display_name: string; instructions?: string; payment_link?: string }>; disclaimer: string };
    },
  });

  if (q.isLoading) return <div className="mx-auto max-w-6xl p-8">{t("commerce.loading")}</div>;
  const x = q.data;
  if (!x) {
    return (
      <div className="mx-auto max-w-3xl p-10 text-center">
        <SEO title={seoText("listingUnavailable")} description={seoText("browseShop")} noindex />
        <h1 className="text-3xl font-black">{t("commerce.unavailable")}</h1>
        <Button asChild className="mt-5"><Link to="/shop">{t("commerce.back")}</Link></Button>
      </div>
    );
  }

  const amount = Number(x.price || 0);
  const currency = x.currency || 'USD';
  const price = amount > 0
    ? new Intl.NumberFormat(locale, { style: 'currency', currency }).format(amount)
    : t("commerce.askMerchant");
  const canCheckout = actionable && amount > 0 && currency.toUpperCase() === 'USD';
  const isSample = sampleListing;
  if (isSample) {
    // No transaction, claim, save, merchant lookup or external booking controls
    // should be rendered for an illustrative listing even on a direct URL.
    return (
      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
        <SEO title={t("commerce.sampleTitle")} description={t("commerce.sampleCopy")} noindex />
        <Link to="/shop" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />{t("commerce.back")}
        </Link>
        <p role="status" className="mt-4 border-y border-amber-400/35 py-3">
          <strong>{t("commerce.sampleTitle")}</strong> {t("commerce.sampleCopy")}
        </p>
        <h1 className="mt-6 text-3xl font-bold">{x.name}</h1>
        <p className="mt-3 text-sm">{x.description || t("commerce.fallback")}</p>
        <p className="mt-4 text-sm"><span>{interfaceClarityCopy(locale).samplePrice}</span>: {price}</p>
      </main>
    );
  }
  const reserveForMerchantPayment = async () => {
    if (!actionable || !selectedMerchantMethod) return;
    setCheckoutBusy(true);
    try {
      const session = await supabase.auth.getSession();
      const response = await fetch(`${API_BASE_URL}/commerce/merchant-payment-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.data.session?.access_token || ''}` },
        body: JSON.stringify({ product_id: sourceId, quantity: 1, payment_method_id: selectedMerchantMethod }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Could not reserve this item');
      setReservationMessage(`Reserved until ${new Date(payload.order.reservation_expires_at).toLocaleTimeString(currentUiLocale())}. Follow the merchant’s instructions below.`);
      void queryClient.invalidateQueries({ queryKey: ['commerce-detail', listingId] });
    } catch (error) {
      setReservationMessage(error instanceof Error ? error.message : 'Could not create reservation');
    } finally { setCheckoutBusy(false); }
  };

  const beginMerchantCheckout = async () => {
    if (!canCheckout) return;
    setCheckoutBusy(true);
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw new Error('Please sign in again to continue');
      const response = await fetch(`${API_BASE_URL}/stripe/commerce/checkout`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          product_id: sourceId,
          quantity: 1,
          success_url: `${window.location.origin}/shop/${encodeURIComponent(sourceId)}?checkout=success`,
          cancel_url: `${window.location.origin}/shop/${encodeURIComponent(sourceId)}?checkout=cancelled`,
        }),
      });
      const payload = await response.json();
      if (!response.ok || !payload.checkoutUrl) throw new Error(payload.error || 'Checkout could not start');
      window.location.assign(payload.checkoutUrl);
    } catch (error) {
      console.error(error);
      setCheckoutOpen(true);
    } finally {
      setCheckoutBusy(false);
    }
  };

  const payWithGems = async () => {
    if (!canCheckout) return;
    setGemCheckoutBusy(true);
    try {
      const session = await supabase.auth.getSession();
      const token = session.data.session?.access_token;
      if (!token) throw new Error('Please sign in again to continue');
      const response = await fetch(`${API_BASE_URL}/commerce/gem-orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ product_id: sourceId, quantity: 1 }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Gem payment could not be completed');
      window.location.assign(`/receipts/${payload.receipt_id}`);
    } catch (error) {
      setReservationMessage(error instanceof Error ? error.message : 'Gem payment could not be completed');
    } finally {
      setGemCheckoutBusy(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <SEO title={[x.name, x.merchant_name].filter(Boolean).join(" — ")} description={x.description || seoText("listingDescription")} image={x.image_url || undefined} noindex={isSample || !x.is_active || !x.merchant_user_id || !x.description} />
      <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <ArrowLeft className="h-4 w-4" />{t("commerce.shop")}
      </Link>
      {x.category ? <Link to={`/shop/category/${commerceCategorySlug(x.category)}`} className="ml-3 text-sm text-primary">{x.category}</Link> : null}
      {isSample ? <div className="mt-5 rounded-2xl border border-amber-400/25 bg-amber-400/[0.07] px-5 py-4 text-sm text-amber-100"><strong>{t("commerce.sampleTitle")}</strong> {t("commerce.sampleCopy")}</div> : null}
      <div className="mt-5 overflow-hidden rounded-[2rem] border border-white/10 bg-[#0c0c0c] text-white lg:grid lg:grid-cols-2">
        <div className="relative min-h-[240px] bg-white/5 sm:min-h-[420px]">
          {x.image_url ? <img src={x.image_url} alt={x.name || ''} className="absolute inset-0 h-full w-full object-cover" /> : <ShoppingBag className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 text-white/20" />}
          <button
            aria-label={t("commerce.save")}
            onClick={() => actions.toggleSave({ type: x.discount_value ? 'offer' : 'product', id: sourceId, title: x.name || webT("receipt.product"), subtitle: x.merchant_name || undefined, image: x.image_url || undefined })}
            className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-black/65"
          >
            <Bookmark className="h-5 w-5" />
          </button>
        </div>
        <div className="flex flex-col justify-between p-7 sm:p-10">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {x.merchant_user_id ? (
                <Link to={`/storefront/${x.merchant_user_id}`} className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.22em] text-primary">
                  <Store className="h-4 w-4" />{x.merchant_name || 'Promorang merchant'}
                </Link>
              ) : null}
              <Badge variant="secondary" className="capitalize">{x.fulfillment_mode || 'merchant fulfillment'}</Badge>
              {x.service_duration_minutes ? <Badge variant="outline" className="border-white/15 text-white"><CalendarClock className="mr-1 h-3 w-3" />{x.service_duration_minutes} min</Badge> : null}
            </div>
            <h1 className="mt-5 text-balance font-sans text-3xl font-black leading-tight tracking-[-0.03em] sm:text-5xl sm:tracking-[-.055em]">{x.name}</h1>
            <p className="mt-5 text-pretty text-base leading-7 text-white/60">{x.description || t("commerce.fallback")}</p>
            {x.venue_name ? <p className="mt-5 flex items-center gap-2 text-sm text-white/50"><MapPin className="h-4 w-4 text-primary" />{x.venue_name}{x.location ? ` · ${x.location}` : ''}</p> : null}
          </div>
          <div className="mt-10">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-4xl font-black">{price}</p>
                <p className="mt-1 text-xs text-white/40">{!actionable ? t("commerce.unavailable") : x.booking_url ? t("commerce.bookable") : t("commerce.fulfillment")}</p>
              </div>
              {actionable && x.discount_value ? <span className="rounded-full bg-primary px-4 py-2 text-xs font-black text-black">{x.discount_value}{x.discount_type === 'percentage' ? '%' : ''} OFFER</span> : null}
            </div>
            {actionable ? <>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <Button
                size="lg"
                asChild
                className="sm:col-span-2 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold h-12 rounded-xl text-sm shadow-lg shadow-amber-500/20 gap-2"
              >
                <Link to="/card">
                  <CreditCard className="h-5 w-5 fill-black" />
                  <span>{webT("cardDrop.useCard")}</span>
                </Link>
              </Button>
              <Button size="lg" disabled={isSample || !!actions.busy} onClick={() => actionable && actions.purchase(sourceId, amount, 'reservation')}>
                {isSample ? t("commerce.sampleOnly") : actions.busy ? t("commerce.working") : x.discount_value ? t("commerce.reserveOffer") : t("commerce.reserve")}
              </Button>
              <Button size="lg" disabled={!canCheckout || isSample || !x.merchant_user_id} onClick={() => {
                try { addCartItem({ product_id: sourceId, listing_id: String(x.listing_id), merchant_id: String(x.merchant_user_id), name: x.name || 'Product', price: amount, currency: currency.toUpperCase(), quantity: 1 }); setReservationMessage(t("release.45")); }
                catch (error) { setReservationMessage(error instanceof Error && error.message === "Finish or clear your current cart before shopping with another merchant." ? t("cart.error.merchant") : error instanceof Error && error.message === "The maximum quantity is 99." ? t("cart.error.quantity") : error instanceof Error && error.message === "Your cart is full." ? t("cart.error.full") : t("release.46")); }
              }}>{t("release.44")}</Button>
              <Button asChild variant="outline"><Link to="/shop/cart">{t("release.47")}</Link></Button>
              <Button size="lg" variant="outline" disabled={!canCheckout || isSample || checkoutBusy} onClick={beginMerchantCheckout} className="border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white">
                {checkoutBusy ? t("commerce.cardOpening") : t("commerce.card")}
              </Button>
              <Button size="lg" variant="secondary" disabled={isSample || !merchantMethods.data?.methods.length} onClick={() => setMerchantPayOpen(true)} className="sm:col-span-2">
                {t("commerce.direct")}
              </Button>
              <Button size="lg" variant="secondary" disabled={!canCheckout || isSample || gemCheckoutBusy} onClick={payWithGems} className="sm:col-span-2">
                {gemCheckoutBusy ? t("commerce.gemsBusy") : t("commerce.gems", { count: formatNumber(amount) })}
              </Button>
            </div>
            {reservationMessage ? <p className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3 text-sm text-white/70">{reservationMessage}</p> : null}
            {x.booking_url && !isSample ? <Button asChild variant="ghost" className="mt-2 w-full text-white/70 hover:text-white"><a href={x.booking_url} target="_blank" rel="noreferrer">{t("commerce.bookingPage")}</a></Button> : null}
            <p className="mt-4 flex items-center justify-center gap-2 text-xs text-white/40"><ShieldCheck className="h-4 w-4" />Sold and fulfilled by {x.merchant_name || 'the merchant'}. Tax and delivery are shown by Stripe before payment.</p>
            </> : <p role="status" className="mt-5 text-sm text-white/60">{t("commerce.unavailable")}</p>}
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 pb-8"><CommerceShareLink path={`/shop/${encodeURIComponent(String(x.listing_id))}`} /></div>
      {actionable && x.merchant_user_id && !isSample ? <StoreBenefits merchantId={String(x.merchant_user_id)} /> : null}
      {actionable && <><Dialog open={checkoutOpen} onOpenChange={setCheckoutOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Pay for {x.name}</DialogTitle>
            <DialogDescription>Stripe confirms the payment before Promorang creates the purchase receipt.</DialogDescription>
          </DialogHeader>
          <p className="rounded-xl border border-destructive/20 bg-destructive/5 p-4 text-sm">
            Checkout could not open. The merchant may still need to finish Stripe onboarding or configure shipping.
          </p>
        </DialogContent>
      </Dialog>
      <Dialog open={merchantPayOpen} onOpenChange={setMerchantPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reserve and pay {x.merchant_name || 'the merchant'}</DialogTitle>
            <DialogDescription>Payment is collected directly by the merchant. Promorang does not receive or guarantee this payment.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {(merchantMethods.data?.methods || []).map((method) => (
              <label key={method.id} className="flex cursor-pointer gap-3 rounded-xl border p-4">
                <input type="radio" name="merchant-method" value={method.id} checked={selectedMerchantMethod === method.id} onChange={() => setSelectedMerchantMethod(method.id)} />
                <span><strong>{method.display_name}</strong>{method.instructions ? <span className="mt-1 block text-sm text-muted-foreground">{method.instructions}</span> : null}</span>
              </label>
            ))}
            {reservationMessage ? <p className="rounded-xl bg-muted p-3 text-sm">{reservationMessage}</p> : null}
            <Button className="w-full" disabled={!selectedMerchantMethod || checkoutBusy} onClick={reserveForMerchantPayment}>
              {checkoutBusy ? webT("rsvp.reserving") : 'Reserve for 30 minutes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog></>}
    </main>
  );
}
