import { useLocalizedText } from "@/i18n/I18nContext";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Check, Copy, ExternalLink, Flame, Package, Store, TrendingUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import ProductCatalogManager from "@/components/merchant/ProductCatalogManager";

export function MerchantStorefrontConsole({
  onOpenProducts,
  onOpenScanner,
}: {
  onOpenProducts?: () => void;
  onOpenScanner?: () => void;
}) {
  const localizedText = useLocalizedText();
  const { t: webT } = useWebI18n();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);
  const [offerTitle, setOfferTitle] = useState("");
  const [discount, setDiscount] = useState("");

  const storefrontUrl = user?.id && typeof window !== "undefined"
    ? `${window.location.origin}/storefront/${user.id}`
    : user?.id
      ? `https://www.promorang.co/storefront/${user.id}`
      : null;

  const copyStorefrontLink = async () => {
    if (!storefrontUrl) {
      toast({
        title: "Storefront link unavailable",
        description: "PROMORANG needs an authenticated merchant identity before it can create a storefront link.",
        variant: "destructive",
      });
      return;
    }

    await navigator.clipboard.writeText(storefrontUrl);
    setCopied(true);
    toast({
      title: "Storefront link copied",
      description: "Share the recorded merchant storefront. Inventory shown there still comes from published product and offer records.",
    });
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleContinueOffer = () => {
    const title = offerTitle.trim() || (discount ? `${discount}% off` : "");
    const query = title ? `?title=${encodeURIComponent(title)}` : "";
    navigate(`/stock${query}`);
  };

  return (
    <div className="space-y-6">
      <section className="rounded-sm border border-emerald-500/25 bg-[linear-gradient(135deg,rgba(16,185,129,.10),rgba(0,0,0,.86))] p-5 sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[.2em] text-emerald-300">
              <Store className="h-4 w-4" />
              Merchant · Supply
            </div>
            <h2 className="mt-3 font-sans text-2xl font-semibold tracking-tight text-white sm:text-3xl">{localizedText("reliability.products-and-offers.ef0fdb9")}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/55">
              {localizedText("reliability.manage-your-published-inventory-prepare.5b76e9b")}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {storefrontUrl ? (
              <Button asChild variant="outline" className="rounded-sm border-white/10 bg-white/[.03] text-white">
                <Link to={`/storefront/${user?.id}`} target="_blank">
                  <ExternalLink className="mr-2 h-4 w-4" />
                  {webT("merchantDash.viewStorefront")}
                </Link>
              </Button>
            ) : null}
            <Button
              type="button"
              variant="outline"
              onClick={copyStorefrontLink}
              disabled={!storefrontUrl}
              className="rounded-sm border-white/10 bg-white/[.03] text-white"
            >
              {copied ? <Check className="mr-2 h-4 w-4 text-emerald-300" /> : <Copy className="mr-2 h-4 w-4" />}
              {copied ? webT("card.copied") : "Copy storefront link"}
            </Button>
          </div>
        </div>
      </section>

      <section className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,.75fr)_minmax(0,1.25fr)]">
        <div className="min-w-0 space-y-5 rounded-sm  bg-[#0e1015] p-5 sm:p-6">
          <div>
            <p className="text-[9px] font-black uppercase tracking-[.18em] text-amber-300">Draft an offer</p>
            <h3 className="mt-2 text-xl font-black text-white">Describe the customer reason to act.</h3>
            <p className="mt-2 text-sm leading-6 text-white/45">
              {localizedText("reliability.continue-to-inventory-to-review.f33e00e")}
            </p>
          </div>

          <label className="block space-y-2">
            <span className="text-[10px] font-black uppercase tracking-[.14em] text-white/35">Offer title</span>
            <Input
              value={offerTitle}
              onChange={(event) => setOfferTitle(event.target.value)}
              placeholder="e.g. 20% off brunch before 4 PM"
              className="h-11 rounded-sm border-white/10 bg-white/[.04] text-white placeholder:text-white/25"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-[10px] font-black uppercase tracking-[.14em] text-white/35">{localizedText("reliability.discount-if-applicable.027b113")}</span>
            <div className="flex items-center gap-2">
              <Input
                type="number"
                min="0"
                max="100"
                value={discount}
                onChange={(event) => setDiscount(event.target.value)}
                placeholder="0"
                className="h-11 rounded-sm border-white/10 bg-white/[.04] text-white placeholder:text-white/25"
              />
              <span className="text-sm font-black text-white/45">%</span>
            </div>
          </label>

          <Button onClick={handleContinueOffer} className="w-full rounded-sm bg-[#ff6500] font-black text-black hover:bg-[#ff7a20]">
            <Flame className="mr-2 h-4 w-4" />
            Continue to inventory
          </Button>

          <div className="rounded-sm  bg-white/[.025] p-4 text-xs leading-5 text-white/40">
            <TrendingUp className="mb-2 h-4 w-4 text-emerald-300" />
            {localizedText("reliability.sales-redemptions-and-fulfillment-are.acbcf81")}
          </div>

          {onOpenScanner ? (
            <Button type="button" variant="outline" onClick={onOpenScanner} className="w-full rounded-sm border-white/10 bg-white/[.03] text-white">
              Open validation station
            </Button>
          ) : null}
        </div>

        <div className="min-w-0 rounded-sm  bg-[#0e1015] p-5 sm:p-6">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[9px] font-black uppercase tracking-[.18em] text-emerald-300">Recorded catalog</p>
              <h3 className="mt-2 text-xl font-black text-white">Products and fulfillment settings.</h3>
              <p className="mt-2 text-sm leading-6 text-white/45">
                This catalog is the real source for merchant products. Empty inventory stays empty until you add it.
              </p>
            </div>
            {onOpenProducts ? (
              <Button type="button" variant="outline" onClick={onOpenProducts} className="rounded-sm border-white/10 bg-white/[.03] text-white">
                <Package className="mr-2 h-4 w-4" />
                Product tools
              </Button>
            ) : null}
          </div>
          <ProductCatalogManager />
        </div>
      </section>
    </div>
  );
}

export default MerchantStorefrontConsole;
