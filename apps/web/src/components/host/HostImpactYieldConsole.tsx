import { useLocalizedText } from "@/i18n/I18nContext";
import { currentUiLocale } from "@/i18n/geo-locale";
import { useHostedMoments } from "@/hooks/useMoments";
import { useRoleSuccessProgress } from "@/hooks/useRoleSuccessProgress";
import { Button } from "@/components/ui/button";

export function HostImpactYieldConsole() {
  const localizedText = useLocalizedText();
  const moments = useHostedMoments();
  const progress = useRoleSuccessProgress("host");
  const unavailable = moments.isError || progress.isError;
  const count = (value: number | undefined, pending: boolean) => pending ? "—" : Number(value || 0).toLocaleString(currentUiLocale());

  return (
    <section className="min-w-0 space-y-5">
      <header>
        <h2 className="font-sans text-2xl font-semibold tracking-tight">{localizedText("reliability.event-results.ac2648a")}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">{localizedText("reliability.recorded-events-and-verified-participation.0e2a73e")}</p>
      </header>
      {unavailable ? <div role="alert" className="rounded-sm border border-destructive/30 p-4 text-sm"><p>{localizedText("reliability.some-event-results-could-not.1050fd0")}</p><Button variant="outline" className="mt-3" disabled={moments.isFetching || progress.isFetching} onClick={() => void Promise.allSettled([moments.refetch(), progress.refetch()])}>{localizedText("release.18")}</Button></div> : null}
      <dl className="grid gap-3 sm:grid-cols-3" aria-busy={moments.isLoading || progress.isLoading}>
        {[
          ["Recorded events", count(moments.data?.length, moments.isLoading || moments.isError)],
          ["Verified participants", count(progress.data?.current, progress.isLoading || progress.isError)],
          ["Participation target", progress.isLoading || progress.isError || !progress.data?.target ? "—" : progress.data.target.toLocaleString(currentUiLocale())],
        ].map(([label, value]) => <div key={label} className="min-w-0 rounded-sm  bg-card p-5"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-3 break-words text-3xl font-semibold tabular-nums">{value}</dd></div>)}
      </dl>
      <p className="text-sm leading-6 text-muted-foreground">{progress.data?.sourceLabel || localizedText("reliability.participation-reflects-verified-records-repeat.7e22bb3")}</p>
    </section>
  );
}

export default HostImpactYieldConsole;
