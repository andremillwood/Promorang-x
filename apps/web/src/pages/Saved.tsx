import { useQuery } from "@tanstack/react-query";
import { SavedCollections } from "@/components/SavedCollections";
import { useToast } from "@/hooks/use-toast";
import { Loader2, AlertTriangle } from "lucide-react";
import {
  DirectoryAction,
  DirectoryHeader,
} from "@/components/discovery/DirectoryHeader";
import type { Tables } from "@/integrations/supabase/types";
import { useI18n } from "@/i18n/I18nContext";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

type SavedCollection = {
  id: string;
  name: string;
  isDefault?: boolean;
  moments: Tables<"moments">[];
};

type SavedMomentRow = {
  moment_id: string;
  collection_name: string | null;
  created_at: string;
};

const emptyCollections: SavedCollection[] = [
  { id: "default", name: "All Saved", isDefault: true, moments: [] },
];

const Saved = () => {
  const { t } = useI18n();
  const { toast } = useToast();
  const { user } = useAuth();

  const savedQuery = useQuery({
    queryKey: ["saved-moments", user?.id],
    enabled: Boolean(user),
    queryFn: async (): Promise<SavedCollection[]> => {
      if (!user) return emptyCollections;

      const { data: savedRows, error: savedError } = await (supabase as any)
        .from("saved_moments")
        .select("moment_id,collection_name,created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (savedError) throw savedError;

      const rows = (savedRows || []) as SavedMomentRow[];
      const momentIds = [
        ...new Set(rows.map((row) => row.moment_id).filter(Boolean)),
      ];
      if (!momentIds.length) return emptyCollections;

      const { data: moments, error: momentsError } = await supabase
        .from("moments")
        .select("*")
        .in("id", momentIds);

      if (momentsError) throw momentsError;

      const momentById = new Map(
        (moments || []).map((moment) => [moment.id, moment]),
      );
      const allMoments = momentIds
        .map((id) => momentById.get(id))
        .filter((moment): moment is Tables<"moments"> => Boolean(moment));

      const groups = new Map<string, Tables<"moments">[]>();
      for (const row of rows) {
        const collectionName =
          String(row.collection_name || "Saved").trim() || "Saved";
        if (collectionName === "Saved" || collectionName === "All Saved")
          continue;
        const moment = momentById.get(row.moment_id);
        if (!moment) continue;
        const list = groups.get(collectionName) || [];
        if (!list.includes(moment)) list.push(moment);
        groups.set(collectionName, list);
      }

      return [
        {
          id: "default",
          name: "All Saved",
          isDefault: true,
          moments: allMoments,
        },
        ...[...groups.entries()].map(([name, groupedMoments]) => ({
          id: `collection:${encodeURIComponent(name)}`,
          name,
          moments: groupedMoments,
        })),
      ];
    },
  });

  const collections = savedQuery.data || emptyCollections;

  const handleDeleteCollection = async (id: string) => {
    if (!user) return;
    const collection = collections.find((item) => item.id === id);
    if (!collection || collection.isDefault) return;

    const { error } = await (supabase as any)
      .from("saved_moments")
      .update({ collection_name: "Saved" })
      .eq("user_id", user.id)
      .eq("collection_name", collection.name);

    if (error) {
      toast({
        title: t("saved.failed"),
        variant: "destructive",
      });
      return;
    }
    await savedQuery.refetch();
    toast({ title: t("saved.removed") });
  };

  return (
    <main className="mx-auto min-h-screen max-w-[1440px] bg-background px-4 pb-24 pt-4 text-foreground sm:px-8">
      <DirectoryHeader
        kind="vault"
        title={t("saved.heading")}
        area={t("saved.eyebrow")}
      >
        <DirectoryAction to="/discover">{t("saved.discover")}</DirectoryAction>
        <DirectoryAction to="/pulse">{t("saved.live")}</DirectoryAction>
      </DirectoryHeader>
      {savedQuery.isLoading ? (
        <p role="status" className="flex items-center gap-3 py-8">
          <Loader2 aria-hidden className="size-5 animate-spin" />
          {t("saved.loading")}
        </p>
      ) : savedQuery.isError ? (
        <div role="alert" className="flex flex-wrap items-center gap-3 py-8">
          <AlertTriangle aria-hidden className="size-5" />
          {t("saved.unavailable")}
          <button
            type="button"
            onClick={() => void savedQuery.refetch()}
            className="min-h-11 font-bold underline"
          >
            {t("saved.retry")}
          </button>
        </div>
      ) : (
        <SavedCollections
          collections={collections}
          onDeleteCollection={handleDeleteCollection}
        />
      )}
    </main>
  );
};

export default Saved;
