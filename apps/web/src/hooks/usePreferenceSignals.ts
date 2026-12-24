import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { Database, Json } from "@/integrations/supabase/types";
import { useI18n } from "@/i18n/I18nContext";

export type PreferenceSignalType = "more_like_this" | "not_for_me" | "motivation";

type PreferenceSignalRow = Database["public"]["Tables"]["participant_preference_signals"]["Row"];
export type PreferenceSignal = Omit<PreferenceSignalRow, "signal_type"> & { signal_type: PreferenceSignalType };

function hasKnownSignal(row: PreferenceSignalRow): row is PreferenceSignal {
  return ["more_like_this", "not_for_me", "motivation"].includes(row.signal_type);
}


export function usePreferenceSignals() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["preference-signals", user?.id],
    enabled: Boolean(user),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("participant_preference_signals")
        .select("*")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return (data || []).filter(hasKnownSignal);
    },
  });
}

export function useRecordPreferenceSignal() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { t } = useI18n();

  return useMutation({
    mutationFn: async (input: {
      objectType: string;
      objectKey: string;
      label?: string;
      signalType: PreferenceSignalType;
      sourceSurface: string;
      metadata?: Json;
    }) => {
      if (!user) return null;
      const { data, error } = await supabase
        .from("participant_preference_signals")
        .upsert({
          user_id: user.id,
          object_type: input.objectType,
          object_key: input.objectKey,
          label: input.label || null,
          signal_type: input.signalType,
          source_surface: input.sourceSurface,
          metadata: input.metadata || {},
          updated_at: new Date().toISOString(),
        }, { onConflict: "user_id,object_type,object_key" })
        .select()
        .single();
      if (error) throw error;
      if (!data || !hasKnownSignal(data)) throw new Error(t("progress.saveFailed"));
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["preference-signals"] }),
    // Local taste choices stay recoverable; expose the durable write failure
    // without logging private labels or signal content.
    onError: (error) => console.warn("[preference-signals] Save failed",
      error && typeof error === "object" && "code" in error && typeof error.code === "string" ? error.code : "unknown"),
  });
}
