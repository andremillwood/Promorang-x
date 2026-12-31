import { DirectoryTools } from "@/components/discovery/DirectoryTools";
import { DirectoryHeader, DirectoryAction } from "@/components/discovery/DirectoryHeader";
import { useAuth } from "@/contexts/AuthContext";
import { profileWorkspaceCopy } from "@/i18n/profile-workspace-copy";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Search, Users } from "lucide-react";
import { sceneLocation } from "@promorang/shared";
import SEO from "@/components/SEO";
import { MobileBottomNav } from "@/components/culture/CultureCards";
import { useScenes } from "@/hooks/useScenes";
import { getSiteUrl } from "@/lib/discovery";
import { generateLocationCollectionSchema } from "@/lib/seo-schemas";
import { useI18n } from "@/i18n/I18nContext";
import { ParticipationLinkRow } from "@/components/participation/ParticipationPresentation";
import { discoveryWorkspaceCopy } from "@/i18n/discovery-workspace-copy";
import "@/components/discovery/DiscoveryWorkspace.css";

export default function Communities() {
  const { t, locale } = useI18n();
  const copy = discoveryWorkspaceCopy[locale] || discoveryWorkspaceCopy.en;
  const { user } = useAuth();
  const scenes = useScenes();
  const [params, setParams] = useSearchParams();
  const search = params.get("q") || "";
  const setSearch = (value:string) => { const next = new URLSearchParams(params); if(value.trim()) next.set("q",value);else next.delete("q");setParams(next,{replace:true}); };
  const visible = scenes.isError || scenes.isLoading ? [] : (scenes.data || []).filter(scene => [scene.title,scene.metadata?.tagline,scene.description,scene.city,scene.country].filter(Boolean).join(" ").toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  return (
    <main className="participation-surface discovery-workspace">
      <SEO title={t("scenes.seoTitle")} description={t("scenes.seoDescription")} url={getSiteUrl("/scenes")} schema={generateLocationCollectionSchema("Promorang Scenes",getSiteUrl("/scenes"),(scenes.data || []).map(scene=>({title:scene.title,url:getSiteUrl(`/scenes/${scene.slug}`)})))} />
      <div className="discovery-workspace-inner">
        <DirectoryHeader title={copy.scenes} kind="scenes">
          <DirectoryAction to="/crews">{t("guilds.crews")}</DirectoryAction>
          {user && <DirectoryAction to="/profile">{profileWorkspaceCopy[locale].myProfile}</DirectoryAction>}
          <DirectoryAction to="/start">{copy.startScene}</DirectoryAction>
        </DirectoryHeader>
        <DirectoryTools label={copy.exploreMore} search={
          <label className="discovery-workspace-search"><Search size={18} aria-hidden /><input type="search" value={search} onChange={event=>setSearch(event.target.value)} aria-label={copy.searchScenes} placeholder={copy.searchScenes}/></label>
        }>
          <nav aria-label={copy.exploreMore} className="grid [&_a]:flex [&_a]:min-h-12 [&_a]:items-center [&_a]:rounded-lg [&_a]:px-3 [&_a:hover]:bg-muted">
            <Link to="/discover">{copy.discover}</Link><Link to="/discover/moments">{copy.moments}</Link><Link to="/discover/venues">{copy.places}</Link><Link to="/creators">{copy.creators}</Link>
          </nav>
        </DirectoryTools>
        {scenes.isError ? <div role="alert" className="discovery-workspace-section"><p>{t("launch.loadError")}</p><button type="button" className="discovery-workspace-link" onClick={()=>void scenes.refetch()}>{t("common.tryAgain")}</button></div> : scenes.isLoading ? <p role="status" className="discovery-workspace-note">{t("common.loading")}</p> : visible.length ? <div className="discovery-workspace-grid">{visible.map(scene=><ParticipationLinkRow key={scene.id} to={`/scenes/${encodeURIComponent(scene.slug)}`} title={scene.title} media={<div className="discovery-workspace-media">{scene.image_url ? <img src={scene.image_url} alt="" loading="lazy"/> : <Users size={26} aria-hidden/>}</div>} metadata={sceneLocation(scene)} context={scene.metadata?.tagline || undefined} dataKind="scene" />)}</div> : <div className="discovery-workspace-section"><p className="discovery-workspace-note">{search ? copy.noScenesSearch : copy.noScenes}</p>{search ? <button type="button" className="discovery-workspace-link" onClick={()=>setSearch("")}>{t("publicDiscover.clearSearch")}<ArrowRight size={16} aria-hidden/></button> : null}</div>}
      </div>
      <MobileBottomNav />
    </main>
  );
}
