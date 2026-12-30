import { FormEvent, useEffect, useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, KeyRound, ScanLine } from "lucide-react";
import { decodeOfferRedeemPayload } from "@promorang/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OfferFulfillmentQueue } from "@/components/offers/OfferFulfillmentQueue";
import { OfferQrScanner } from "@/components/offers/OfferQrScanner";
import { useRedeemOffer, type OfferIssuance } from "@/hooks/useOffers";
import { useI18n } from "@/i18n/I18nContext";
import { merchantCounterCopy } from "@/i18n/merchant-counter-copy";
import "./MerchantScannerStation.css";

type Receipt = OfferIssuance;
export function isConfirmedRedemption(value: unknown): value is Receipt & { redeemed_at: string } {
  const r = value as Partial<Receipt> | null;
  return !!r && typeof r.id === "string" && !!r.id.trim() && r.status === "redeemed"
    && typeof r.redeemed_at === "string" && Number.isFinite(Date.parse(r.redeemed_at));
}

export function MerchantScannerStation({ venueName }: { venueName?: string }) {
  const { locale, formatDate, formatTime } = useI18n();
  const copy = merchantCounterCopy[locale];
  const redeem = useRedeemOffer();
  const [code, setCode] = useState("");
  const [lastRedemption, setLastRedemption] = useState<(Receipt & { redeemed_at: string }) | null>(null);
  const [lastError, setLastError] = useState("");
  const [online, setOnline] = useState(() => typeof navigator === "undefined" || navigator.onLine);
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const mounted = useRef(true);
  const receiptRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    mounted.current = true;
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => { mounted.current = false; window.removeEventListener("online", onOnline); window.removeEventListener("offline", onOffline); };
  }, []);
  useEffect(() => {
    if (lastRedemption) receiptRef.current?.focus();
  }, [lastRedemption]);
  const redeemCode = async (raw: string) => {
    if (inFlight.current || redeem.isPending) return;
    if (!online || (typeof navigator !== "undefined" && !navigator.onLine)) { setLastError(copy.offline); return; }
    const normalized = decodeOfferRedeemPayload(raw);
    if (!normalized) { setLastError(copy.invalid); return; }
    inFlight.current = true;
    setBusy(true);
    setLastError("");
    try {
      const result = await redeem.mutateAsync({ code: normalized, notes: "merchant_scan" });
      if (!mounted.current) return;
      if (!isConfirmedRedemption(result)) { setLastError(copy.unavailableReceipt); return; }
      setLastRedemption(result);
      setCode("");
    } catch { if (mounted.current) setLastError(copy.failed); }
    finally { inFlight.current = false; if (mounted.current) setBusy(false); }
  };
  const submit = (event: FormEvent) => { event.preventDefault(); void redeemCode(code); };
  const pending = busy || redeem.isPending;
  return (
    <div className="min-w-0 space-y-6 text-foreground" data-proof-family="merchant-validation-slip" data-merchant-counter="">
      <section className="space-y-4 rounded-2xl border border-border bg-card p-4 text-card-foreground sm:p-6">
        <div className="counter-heading">
          <ScanLine size={32} aria-hidden />
          <div className="min-w-0 space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">{copy.title}</h1>
          {venueName ? <p className="text-sm text-muted-foreground">{venueName}</p> : null}
          <p className="text-sm text-muted-foreground">{copy.subtitle}</p>
          </div>
        </div>
        {!online ? <p role="status" className="rounded-lg bg-muted p-3 text-sm text-foreground">{copy.offline}</p> : null}
        <OfferQrScanner disabled={pending || !online} onCode={(value) => void redeemCode(value)} />
        <form aria-busy={pending} onSubmit={submit} className="space-y-2">
          <label htmlFor="merchant-redemption-code" className="block text-sm font-medium">{copy.manual}</label>
          <Input id="merchant-redemption-code" value={code} onChange={event => setCode(event.target.value.toUpperCase())}
            placeholder="PR-XXXXXXXX" autoCapitalize="characters" autoComplete="off" disabled={!online || pending} className="min-h-12 text-base" />
          <Button data-counter-submit="" type="submit" disabled={!code.trim() || pending || !online} className="min-h-12 w-full gap-2">
            <KeyRound className="h-4 w-4" aria-hidden />{pending ? copy.checking : copy.validate}
          </Button>
        </form>
        {lastError ? <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 p-3 text-sm"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" aria-hidden /><div><strong>{copy.unconfirmed}</strong><p>{lastError}</p></div></div> : null}
      </section>
      {lastRedemption ? <section ref={receiptRef} tabIndex={-1} role="status" className="space-y-3 rounded-2xl border border-border bg-card p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-6" data-pm="confirmed">
        <div className="flex items-center gap-2"><CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden /><h2 className="text-lg font-semibold">{copy.lastReceipt}</h2></div>
        <p className="text-xl font-semibold">{lastRedemption.offers?.title || copy.benefit}</p>
        <dl className="grid gap-2 text-sm">
          <div className="flex gap-2"><dt className="shrink-0 text-muted-foreground">{copy.reference}</dt><dd className="min-w-0 break-all">{lastRedemption.id}</dd></div>
          <div className="flex gap-2"><dt className="shrink-0 text-muted-foreground">{copy.date}</dt><dd>{formatDate(lastRedemption.redeemed_at)} {formatTime(lastRedemption.redeemed_at)}</dd></div>
        </dl>
        <p className="text-sm text-muted-foreground">{copy.purchase}</p>
        {/* A redemption receipt is not an authoritative contributor wallet credit. */}
      </section> : null}
      <section className="counter-queue" aria-label={copy.fulfillment}><OfferFulfillmentQueue /></section>
    </div>
  );
}
export default MerchantScannerStation;
