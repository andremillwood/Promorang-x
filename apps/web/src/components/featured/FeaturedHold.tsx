import { Link } from "react-router-dom";
import { Megaphone, ArrowRight } from "lucide-react";
import { useI18n } from "@/i18n/I18nContext";
import { featuredHoldCopy } from "@/i18n/featured-hold-copy";
import { Button } from "@/components/ui/button";

export function FeaturedHold({admin=false}:{admin?:boolean}){
  const {locale}=useI18n();const copy=featuredHoldCopy(locale);
  return <main className="mx-auto w-full max-w-3xl px-4 py-10 pb-24">
    <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
      <Megaphone className="mb-4 h-7 w-7 text-primary" aria-hidden="true"/>
      <h1 className="text-3xl font-bold tracking-tight">{admin?copy.admin:copy.title}</h1>
      <p role="status" className="mt-3 text-muted-foreground">{admin?copy.adminDescription:copy.description}</p>
      <p className="mt-2 text-sm text-muted-foreground">{admin?copy.adminOutcome:copy.outcome}</p>
      <Button asChild className="mt-6 min-h-11"><Link to={admin?"/admin":"/business/start"}>{admin?copy.back:copy.business}<ArrowRight className="ml-2 h-4 w-4" aria-hidden="true"/></Link></Button>
    </div>
  </main>;
}
