import { releaseReadCopy } from "../../i18n/release-read-copy";
import { useI18n } from "@/i18n/I18nContext";
import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { RadioTower, Plus, Sparkles, Link2, Film } from "lucide-react";
import { useCreateContentDrop, useAddContentDropAsset, useUpdateContentDropStatus,useReleaseOwnerScope } from "@/hooks/useContentDistribution";
import { RELEASE_KINDS, RELEASE_KIND_META, type ReleaseKind } from "@promorang/shared";

interface LaunchContentDropModalProps {
  trigger?: React.ReactNode;
  onSuccess?: () => void;
}

export function LaunchContentDropModal(props:LaunchContentDropModalProps){
  const scope=useReleaseOwnerScope();
  return scope.ready?<LaunchPersonalRelease key={scope.key} {...props}/>:null;
}
function LaunchPersonalRelease({ trigger, onSuccess }: LaunchContentDropModalProps) {
  const { user } = useAuth();
  const scope=useReleaseOwnerScope();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [releaseKind, setReleaseKind] = useState<ReleaseKind>("video");
  const [platform, setPlatform] = useState("tiktok");
  const [externalUrl, setExternalUrl] = useState("");
  const [description, setDescription] = useState("");
  const [rightsConfirmed,setRightsConfirmed]=useState(false);
  const copy=releaseReadCopy(useI18n().locale);

  const createDrop = useCreateContentDrop();
  const addAsset = useAddContentDropAsset();
  const updateStatus=useUpdateContentDropStatus();

  const handleLaunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scope.ready||!rightsConfirmed) return;
    const attempt=scope.key;
    if (!title.trim() || !externalUrl.trim()) {
      toast.error("Please enter a drop title and content URL.");
      return;
    }

    setLoading(true);
    try {
      const response = await createDrop.mutateAsync({
        title,
        description,
        objective_type: "content_launch",
        status: "draft",
        metadata: {
          source_platform: platform,
          release_kind: releaseKind,
        },
      });

      if(!scope.isCurrent(attempt))return;
      if (response?.data?.id) {
        await addAsset.mutateAsync({
          campaignId: response.data.id,
          body: {
            title,
            asset_type: "link",
            target_url: externalUrl,
            attribution_slug: platform,
            metadata: { source_platform: platform },
          },
        });
        if(!scope.isCurrent(attempt))return;
        await updateStatus.mutateAsync({campaignId:response.data.id,status:"active",rightsConfirmed});
        if(!scope.isCurrent(attempt))return;
      } else { throw new Error("Release unavailable"); }

      toast.success(copy.publish);
      setTitle("");
      setExternalUrl("");
      setDescription("");
      setRightsConfirmed(false);
      setOpen(false);
      if (onSuccess) onSuccess();
    } catch (err: any) {
      if(scope.isCurrent(attempt))toast.error(err?.message || "Could not publish this Release.");
    } finally {
      setLoading(false);
    }
  };

  if(!scope.ready)return null;
  return (
    <Dialog key={scope.key} open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="default" className="gap-2 bg-primary font-bold hover:bg-orange-500 text-white">
            <RadioTower className="h-4 w-4" />
            Launch Creator Drop
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md rounded-2xl border border-white/10 bg-[#111] text-white backdrop-blur-xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-bold">
            <Sparkles className="h-5 w-5 text-primary" />
            Publish a Release
          </DialogTitle>
          <DialogDescription className="text-white/60">
            {copy.publication}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleLaunch} className="space-y-4 pt-2">
          <div className="space-y-1.5">
            <Label htmlFor="drop-title" className="text-xs font-bold text-white/80">
              Content Title / Headline *
            </Label>
            <Input
              id="drop-title"
              placeholder="e.g. Sunset Vibes Live DJ Set, Secret Foodie Spot Reel"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="border-white/10 bg-white/[0.06] text-white placeholder:text-white/30"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-white/80">Kind</Label>
              <Select value={releaseKind} onValueChange={(value) => setReleaseKind(value as ReleaseKind)}>
                <SelectTrigger className="border-white/10 bg-white/[0.06] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RELEASE_KINDS.map((kind) => (
                    <SelectItem key={kind} value={kind}>{RELEASE_KIND_META[kind].label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-bold text-white/80">Platform</Label>
              <Select value={platform} onValueChange={setPlatform}>
                <SelectTrigger className="border-white/10 bg-white/[0.06] text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tiktok">TikTok</SelectItem>
                  <SelectItem value="instagram">Instagram</SelectItem>
                  <SelectItem value="youtube">YouTube</SelectItem>
                  <SelectItem value="spotify">Spotify</SelectItem>
                  <SelectItem value="soundcloud">SoundCloud</SelectItem>
                  <SelectItem value="external">External Link</SelectItem>
                </SelectContent>
              </Select>
            </div>

          </div>

          <div className="space-y-1.5">
            <Label htmlFor="external-url" className="text-xs font-bold text-white/80">
              Original Content URL *
            </Label>
            <div className="relative">
              <Link2 className="absolute left-3 top-3 h-4 w-4 text-white/40" />
              <Input
                id="external-url"
                type="url"
                placeholder="https://www.tiktok.com/@username/video/..."
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                className="border-white/10 bg-white/[0.06] pl-9 text-white placeholder:text-white/30"
                required
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="drop-description" className="text-xs font-bold text-white/80">
              What action should fans take?
            </Label>
            <Textarea
              id="drop-description"
              placeholder=""
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border-white/10 bg-white/[0.06] text-white placeholder:text-white/30"
              rows={3}
            />
          </div>

          <label className="flex min-h-11 items-center gap-3"><input type="checkbox" checked={rightsConfirmed} required onChange={e=>setRightsConfirmed(e.target.checked)}/><span>{copy.rights}</span></label>
          <div className="pt-2">
            <Button
              type="submit"
              disabled={loading || !rightsConfirmed}
              className="w-full font-bold bg-primary hover:bg-orange-500 text-white"
            >
              {loading ? "Publishing Drop..." : copy.publish}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
