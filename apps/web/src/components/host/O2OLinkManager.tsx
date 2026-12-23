import { useLocalizedText } from "@/i18n/I18nContext";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Link2, Sparkles, ArrowRight, ShieldCheck, Gift, PlayCircle, Share2, MessageCircle, MapPin } from "lucide-react";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";
const actionOptions = [
  { id: "watch", label: "Watch", icon: PlayCircle },
  { id: "share", label: "Share", icon: Share2 },
  { id: "comment", label: "Comment", icon: MessageCircle },
  { id: "join", label: "Join", icon: Sparkles },
  { id: "check_in", label: "Check in", icon: MapPin },
];

type O2OManageOption = {
  id: string;
  title: string;
};

type O2OLinkRow = {
  id: string;
  o2o_conversion_rate?: number | null;
  content?: {
    title?: string | null;
  } | null;
  moment?: {
    title?: string | null;
  } | null;
};

type O2OLinkManagerProps = {
  initialContentId?: string;
  onLinkCreated?: () => void;
};

export function O2OLinkManager({ initialContentId, onLinkCreated }: O2OLinkManagerProps) {
  const localizedText = useLocalizedText();
  const { t: webT } = useWebI18n();
  const { session } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [contentId, setContentId] = useState("");
  const [momentId, setMomentId] = useState("");
  const [entryActions, setEntryActions] = useState("watch,share");
  const [unlockSummary, setUnlockSummary] = useState("");

  useEffect(() => {
    if (initialContentId) {
      setContentId(initialContentId);
    }
  }, [initialContentId]);

  const optionsQuery = useQuery({
    queryKey: ["o2o-manage-options"],
    enabled: !!session,
    queryFn: async () => {
      const response = await fetch(`${API_URL}/api/o2o/manage/options`, {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || "Failed to load O2O options");
      return payload?.options;
    },
  });

  const linksQuery = useQuery({
    queryKey: ["o2o-my-links"],
    enabled: !!session,
    queryFn: async () => {
      const response = await fetch(`${API_URL}/api/o2o/links/mine`, {
        headers: { Authorization: `Bearer ${session?.access_token}` },
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || "Failed to load O2O links");
      return payload?.links || [];
    },
  });

  const createLink = useMutation({
    mutationFn: async () => {
      const response = await fetch(`${API_URL}/api/o2o/links`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          content_item_id: contentId,
          moment_id: momentId,
          entry_action_types: entryActions.split(",").map((item) => item.trim()).filter(Boolean),
          physical_unlock_rules: unlockSummary ? { summary: unlockSummary } : null,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error || "Failed to create O2O link");
      return payload;
    },
    onSuccess: () => {
      toast({ title: "Mission link created", description: "Your story is now connected to a live moment for verified action." });
      setUnlockSummary("");
      queryClient.invalidateQueries({ queryKey: ["o2o-my-links"] });
      queryClient.invalidateQueries({ queryKey: ["creator-o2o-summary"] });
      onLinkCreated?.();
    },
    onError: (error: Error) => {
      toast({ title: "Link creation failed", description: error.message, variant: "destructive" });
    },
  });

  const contentOptions = useMemo<O2OManageOption[]>(() => optionsQuery.data?.content_items || [], [optionsQuery.data]);
  const momentOptions = useMemo<O2OManageOption[]>(() => optionsQuery.data?.moments || [], [optionsQuery.data]);
  const linkedItems = (linksQuery.data || []) as O2OLinkRow[];
  const selectedActions = entryActions.split(",").map((item) => item.trim()).filter(Boolean);
  const toggleAction = (action: string) => {
    const next = selectedActions.includes(action)
      ? selectedActions.filter((item) => item !== action)
      : [...selectedActions, action];
    setEntryActions(next.join(","));
  };
  const selectedContent = contentOptions.find((item) => item.id === contentId);
  const selectedMoment = momentOptions.find((item) => item.id === momentId);

  return (
    <section className="space-y-8">
      <div className="max-w-3xl">
        <p className="text-[10px] font-black uppercase tracking-[0.24em] text-primary">Choose where the story leads</p>
        <h3 className="mt-2 font-sans text-2xl font-semibold tracking-tight text-foreground">{localizedText("reliability.link-a-story-to-an.4e80a38")}</h3>
        <p className="mt-4 text-sm leading-7 text-muted-foreground">
          {localizedText("reliability.choose-a-published-story-its.ee4206f")}
        </p>
      </div>

      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
        <div className="min-w-0 rounded-sm  bg-card p-4 sm:p-6">
          {optionsQuery.isError ? <div role="alert" className="text-sm"><p>{localizedText("reliability.stories-and-events-could-not.ad673b2")}</p><Button variant="outline" className="mt-3" disabled={optionsQuery.isFetching} onClick={() => void optionsQuery.refetch()}>{localizedText("release.18")}</Button></div> : optionsQuery.isLoading ? (
            <div className="space-y-6">
              <Skeleton className="h-10 w-full rounded-sm" />
              <Skeleton className="h-10 w-full rounded-sm" />
              <Skeleton className="h-10 w-full rounded-sm" />
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="o2o-story">{localizedText("reliability.published-story.47d2151")}</Label>
                <Select value={contentId} onValueChange={setContentId}>
                  <SelectTrigger id="o2o-story" className="h-12 rounded-sm">
                    <SelectValue placeholder="Choose a published story" />
                  </SelectTrigger>
                  <SelectContent>
                    {contentOptions.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="o2o-moment">{localizedText("publicHome.moment")}</Label>
                <Select value={momentId} onValueChange={setMomentId}>
                  <SelectTrigger id="o2o-moment" className="h-12 rounded-sm">
                    <SelectValue placeholder="Choose a Moment" />
                  </SelectTrigger>
                  <SelectContent>
                    {momentOptions.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>What should people do?</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {actionOptions.map((action) => {
                    const active = selectedActions.includes(action.id);
                    return (
                      <button key={action.id} type="button" aria-pressed={active} onClick={() => toggleAction(action.id)} className={`flex items-center gap-2 rounded-sm border px-3 py-3 text-sm font-semibold transition ${active ? "border-primary bg-primary/10 text-primary" : "border-border text-muted-foreground hover:bg-muted/50"}`}>
                        <action.icon className="h-4 w-4" /> {action.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="o2o-unlock">{localizedText("reliability.benefit-after-verification.0629c15")}</Label>
                <Input id="o2o-unlock" className="h-12 rounded-sm" value={unlockSummary} onChange={(e) => setUnlockSummary(e.target.value)} placeholder="Founder access, a return invitation, status, or a saved memory..." />
              </div>

              <Button
                className="h-12 w-full rounded-full font-black"
                onClick={() => createLink.mutate()}
                disabled={!contentId || !momentId || !selectedActions.length || createLink.isPending || optionsQuery.isError}
              >
                <Link2 className="mr-2 h-4 w-4" />
                {createLink.isPending ? localizedText("reliability.connecting.069d988") : localizedText("reliability.connect-story.4d48f3b")} <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-5">
          <div className="overflow-hidden rounded-sm  bg-[#0b0b0b] p-6 text-white sm:p-7">
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-orange-400">The path people will experience</p>
            <div className="mt-5 space-y-3">
              {[
                { label: webT("createProposal.step4Short"), value: selectedContent?.title || "Choose a published story", icon: PlayCircle },
                { label: webT("forBrands.reason1Step3Badge"), value: selectedActions.length ? selectedActions.map((item) => item.replaceAll("_", " ")).join(" · ") : "Choose what people do", icon: ArrowRight },
                { label: webT("promoShare.typeMoment"), value: selectedMoment?.title || "Choose where the story leads", icon: MapPin },
                { label: webT("promoPushLandingPage.step3Title"), value: selectedActions.includes("check_in") ? "Verified check-in" : "Tracked completion", icon: ShieldCheck },
                { label: webT("wallet.step3Title"), value: unlockSummary || "Define what completion opens", icon: Gift },
              ].map((item) => (
                <div key={item.label} className="flex items-center gap-4 border-b border-white/10 py-3 last:border-b-0">
                  <item.icon className="h-4 w-4 shrink-0 text-orange-400" />
                  <div className="min-w-0"><p className="text-[9px] font-bold uppercase tracking-wider text-white/35">{item.label}</p><p className="truncate text-sm font-semibold text-white/90">{item.value}</p></div>
                </div>
              ))}
            </div>
          </div>
        <div className="rounded-sm  bg-card/55 p-5 sm:p-7">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-primary" />
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-primary">Stories already in motion</p>
          </div>
          <div className="mt-5 space-y-3">
            {linksQuery.isError ? <div role="alert" className="text-sm"><p>{localizedText("reliability.linked-stories-could-not-be.a36b487")}</p><Button variant="outline" className="mt-3" disabled={linksQuery.isFetching} onClick={() => void linksQuery.refetch()}>{localizedText("release.18")}</Button></div> : linksQuery.isLoading ? (
              Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-20 rounded-sm" />)
            ) : (linkedItems.length ? (
              linkedItems.map((item) => (
                <div key={item.id} className="border-b border-border/60 py-4 last:border-b-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold text-foreground">{item.content?.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">Linked to {item.moment?.title}</p>
                    </div>
                    <Badge className="bg-primary/10 text-primary border border-primary/20">
                      {Number(item.o2o_conversion_rate || 0).toFixed(1)}%
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-sm  p-4 text-sm text-muted-foreground">
                {localizedText("reliability.no-linked-stories-yet-choose.5d7bac0")}
              </div>
            ))}
          </div>
        </div>
        </div>
      </div>
    </section>
  );
}
