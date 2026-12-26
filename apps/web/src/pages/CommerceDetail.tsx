import SEO from "@/components/SEO";
import { seoText } from "@/i18n/seo-copy";
import { currentUiLocale } from "@/i18n/geo-locale";
import { StoreBenefits } from "@/components/commerce/StoreBenefits";
import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, CalendarClock, MapPin, Store, CreditCard } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { API_BASE_URL } from '@/lib/api';
import { useCommerceActions } from '@/hooks/useCommerceActions';
import { commerceCategorySlug, isSampleCommerceListing, hasActionableCommerceListing } from '@/lib/commerce-provenance';
import { KINGSTON_EXPERIENCE_LISTINGS } from '@/pages/Marketplace';
import { useI18n } from '@/i18n/I18nContext';
import { interfaceClarityCopy } from "@/i18n/interface-clarity-copy";

import { addCartItem, rememberCommerceReferral } from '@/lib/commerce-cart';
import { CommerceShareLink } from '@/components/commerce/CommerceShareLink';
import { CommercePhoto } from '@/components/commerce/CommercePhoto';
import './CommercePremium.css';
import { commerceDisplayPrice } from '@/lib/commerce-display-price';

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
  const price = (amount > 0 ? commerceDisplayPrice(amount, x.currency, locale) : null) || t("commerce.askMerchant");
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
    <main className="commerce-premium mx-auto min-h-screen max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
      <SEO title={[x.name, x.merchant_name].filter(Boolean).join(" — ")} description={x.description || seoText("listingDescription")} image={x.image_url || undefined} noindex={isSample || !x.is_active || !x.merchant_user_id || !x.description} />
      <nav className="flex flex-wrap items-center gap-4 pb-4">
        <Link to="/shop" className="commerce-link inline-flex items-center gap-2 text-sm">
          <ArrowLeft className="h-5 w-5" aria-hidden="true"/>{t("commerce.shop")}
        </Link>
        {x.category ? <Link to={`/shop/category/${commerceCategorySlug(x.category)}`} className="commerce-link inline-flex items-center text-sm">{x.category}</Link> : null}
      </nav>
      <div className="commerce-detail-layout">
        <div className="commerce-photo-frame">
          <CommercePhoto src={x.image_url} name={x.name} eager />
          <button type="button" aria-label={t("commerce.save")}
            onClick={() => actions.toggleSave({ type: x.discount_value ? 'offer' : 'product', id: sourceId, title: x.name || webT("receipt.product"), subtitle: x.merchant_name || undefined, image: x.image_url || undefined })}
            className="commerce-photo-control">
            <Bookmark aria-hidden="true" />
          </button>
        </div>
        <div className="commerce-detail-info">
          <header className="space-y-2">
            {x.merchant_user_id ? <Link to={`/storefront/${x.merchant_user_id}`} className="commerce-link inline-flex items-center gap-2 text-sm font-semibold"><Store className="h-5 w-5" aria-hidden="true"/>{x.merchant_name || t("market.localMerchant")}</Link> : null}
            <h1 className="commerce-title">{x.name}</h1>
            <p className="commerce-price">{price}</p>
            <p className="commerce-detail-status" role={!actionable ? "status" : undefined}>{!actionable ? t("commerce.unavailable") : x.booking_url ? t("commerce.bookable") : t("commerce.fulfillment")}</p>
            {x.fulfillment_mode ? <p className="commerce-detail-status capitalize">{String(x.fulfillment_mode).replace(/_/g, " ")}</p> : null}
            {actionable && x.discount_type === "percentage" && typeof x.discount_value === "number" && Number.isFinite(x.discount_value) && x.discount_value > 0 && x.discount_value <= 100 ? <p className="commerce-detail-status">{t("storefront.off", { value: `${formatNumber(x.discount_value)}%` })}</p> : null}
            {x.venue_name ? <p className="commerce-detail-status flex items-center gap-2"><MapPin className="h-5 w-5 shrink-0" aria-hidden="true"/>{x.venue_name}{x.location ? ` · ${x.location}` : ''}</p> : null}
            {x.service_duration_minutes ? <p className="commerce-detail-status flex items-center gap-2"><CalendarClock className="h-5 w-5 shrink-0" aria-hidden="true"/>{x.service_duration_minutes} min</p> : null}
          </header>
          <p className="commerce-description border-t border-white/15 pt-4">{x.description || t("commerce.fallback")}</p>
          {actionable ? <div className="commerce-detail-actions">
              <Button size="lg" className={canCheckout ? "commerce-primary" : "commerce-secondary"} disabled={!canCheckout || isSample || !x.merchant_user_id} onClick={() => {
                try { addCartItem({ product_id: sourceId, listing_id: String(x.listing_id), merchant_id: String(x.merchant_user_id), name: x.name || 'Product', price: amount, currency: currency.toUpperCase(), quantity: 1 }); setReservationMessage(t("release.45")); }
                catch (error) { setReservationMessage(error instanceof Error && error.message === "Finish or clear your current cart before shopping with another merchant." ? t("cart.error.merchant") : error instanceof Error && error.message === "The maximum quantity is 99." ? t("cart.error.quantity") : error instanceof Error && error.message === "Your cart is full." ? t("cart.error.full") : t("release.46")); }
              }}>{t("release.44")}</Button>
              <Button size="lg" className={canCheckout ? "commerce-secondary" : "commerce-primary"} disabled={isSample || !!actions.busy} onClick={() => actionable && actions.purchase(sourceId, amount, 'reservation')}>
                {isSample ? t("commerce.sampleOnly") : actions.busy ? t("commerce.working") : x.discount_value ? t("commerce.reserveOffer") : t("commerce.reserve")}
              </Button>
            <div className="commerce-alternative-actions">
              <Button asChild variant="outline" className="commerce-secondary"><Link to="/card"><CreditCard className="h-5 w-5" aria-hidden="true"/>{webT("cardDrop.useCard")}</Link></Button>
              <Button asChild variant="outline" className="commerce-secondary"><Link to="/shop/cart">{t("release.47")}</Link></Button>
              <Button size="lg" variant="outline" disabled={!canCheckout || isSample || checkoutBusy} onClick={beginMerchantCheckout} className="commerce-secondary">
                {checkoutBusy ? t("commerce.cardOpening") : t("commerce.card")}
              </Button>
              <Button size="lg" variant="secondary" disabled={isSample || !merchantMethods.data?.methods.length} onClick={() => setMerchantPayOpen(true)} className="commerce-secondary">
                {t("commerce.direct")}
              </Button>
              <Button size="lg" variant="secondary" disabled={!canCheckout || isSample || gemCheckoutBusy} onClick={payWithGems} className="commerce-secondary">
                {gemCheckoutBusy ? t("commerce.gemsBusy") : t("commerce.gems", { count: formatNumber(amount) })}
              </Button>
            </div>
            {reservationMessage ? <p role="status" className="commerce-detail-status py-2">{reservationMessage}</p> : null}
            {x.booking_url && !isSample ? <Button asChild variant="ghost" className="commerce-secondary"><a href={x.booking_url} target="_blank" rel="noreferrer">{t("commerce.bookingPage")}</a></Button> : null}
          </div> : null}
        </div>
      </div>
      <div className="py-4"><CommerceShareLink path={`/shop/${encodeURIComponent(String(x.listing_id))}`} /></div>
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
