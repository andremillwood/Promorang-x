import { importedListingCopy } from "@/i18n/imported-listing-copy";
import { ContentProvenanceBadge } from "@/components/content/ContentProvenance";
import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Bookmark, Grid, List, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { buildMomentPath } from "@/lib/discovery";
import type { Tables } from "@/integrations/supabase/types";
import { useI18n } from "@/i18n/I18nContext";

interface Collection {
  id: string;
  name: string;
  moments: (Tables<"moments"> & {
    recurrence_timezone?: string | null;
    timezone?: string | null;
    isExample?: boolean;
    content_origin?: string | null;
  })[];
  isDefault?: boolean;
}

export function SavedCollections({
  collections,
  onDeleteCollection,
}: {
  collections: Collection[];
  onDeleteCollection: (id: string) => Promise<void>;
}) {
  const { t, locale, formatNumber, formatDate } = useI18n();
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const all = collections.find((c) => c.isDefault);
  const active =
    collections.find((c) => c.id === state?.savedCollection) ?? all;
  const list = state?.savedList === true;
  // Keep private collection labels out of shared URLs and restore the view on Back.
  function select(id: string, savedList: boolean) {
    navigate(
      { pathname, search, hash },
      {
        replace: true,
        preventScrollReset: true,
        state: { ...state, savedCollection: id, savedList },
      },
    );
  }
  if (!all?.moments.length || !active) {
    return (
      <section className="py-12 text-center">
        <Bookmark aria-hidden className="mx-auto mb-4 size-9" />
        <h2 className="mb-5 text-xl font-bold">{t("saved.empty")}</h2>
        <Button asChild>
          <Link to="/discover">{t("saved.explore")}</Link>
        </Button>
      </section>
    );
  }

  return (
    <section data-saved-view={list ? "list" : "grid"}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">{t("saved.collections")}</h2>
        <Button
          variant="outline"
          className="size-11 p-0"
          aria-label={list ? t("saved.grid") : t("saved.list")}
          onClick={() => select(active.id, !list)}
        >
          {list ? <Grid aria-hidden /> : <List aria-hidden />}
        </Button>
      </div>
      <div className="mb-5 flex flex-wrap gap-2">
        {collections.map((c) => (
          <button
            type="button"
            key={c.id}
            aria-pressed={active === c}
            onClick={() => select(c.id, list)}
            className="min-h-11 max-w-full rounded-full border px-4 py-2 text-sm font-semibold [overflow-wrap:anywhere] aria-pressed:border-orange-500 aria-pressed:bg-orange-500 aria-pressed:text-black"
          >
            {c.isDefault ? t("saved.all") : c.name} ·{" "}
            {formatNumber(c.moments.length)}
          </button>
        ))}
      </div>
      <ul
        className={
          list
            ? "divide-y"
            : "grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        }
      >
        {active.moments.map((moment) => (
          <li key={moment.id} className="min-w-0">
            <Link
              to={buildMomentPath(moment)}
              className={
                list
                  ? "flex items-center gap-4 rounded-lg py-3 hover:bg-muted"
                  : "block h-full overflow-hidden rounded-2xl border bg-card text-card-foreground hover:border-orange-500"
              }
            >
              <div
                className={
                  list
                    ? "size-20 shrink-0 overflow-hidden rounded-xl bg-muted"
                    : "aspect-[2/1] bg-muted"
                }
              >
                {moment.image_url ? (
                  <img
                    src={moment.image_url}
                    loading="lazy"
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <Bookmark aria-hidden className="mx-auto h-full w-7" />
                )}
              </div>
              <div className={list ? "min-w-0" : "p-4"}>
                {(moment.isExample ||
                  moment.content_origin === "demo" ||
                  moment.content_origin === "platform_seed") && (
                  <ContentProvenanceBadge compact />
                )}
                <h3 className="font-bold [overflow-wrap:anywhere]">
                  {moment.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground [overflow-wrap:anywhere]">
                  {[
                    moment.venue_name || moment.city,
                    moment.starts_at &&
                      formatDate(moment.starts_at, {
                        dateStyle: "medium",
                        timeZone:
                          moment.recurrence_timezone ||
                          moment.timezone ||
                          undefined,
                      }),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {(moment.content_origin === "scraped" ||
                  moment.content_origin === "imported") && (
                  <p className="mt-2 text-xs text-muted-foreground">
                    {importedListingCopy[locale].eventSourceCopy}
                  </p>
                )}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {!active.isDefault && (
        <Button
          variant="ghost"
          disabled={busy}
          className="mt-5 min-h-11 gap-2"
          onClick={async () => {
            if (!window.confirm(t("saved.confirm"))) return;
            setBusy(true);
            try {
              await onDeleteCollection(active.id);
            } finally {
              setBusy(false);
            }
          }}
        >
          <Trash2 aria-hidden className="size-4" />
          {t("saved.remove")}
        </Button>
      )}
    </section>
  );
}
