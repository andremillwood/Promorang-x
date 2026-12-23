import { useLocalizedText } from "@/i18n/I18nContext";
import { BrandImage } from "@/components/media/BrandImage";
import { API_BASE_URL } from "@/lib/api";
import { currentUiLocale } from "@/i18n/geo-locale";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Gift, ShieldCheck } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useRetainedMomentArtwork } from "@/hooks/useRetainedMomentArtwork";
import { memoryArtwork, memoryProvenance, type RetainedMemory } from "@/lib/participant-memory";
import SEO from "@/components/SEO";

type MemoryDetailRecord = RetainedMemory & {
 perk?: {benefit_value?: string | {label?: string; percent_off?: number; amount_off?: number}; benefit_type?: string; source_type?: string; expires_at?: string; redemption_rules?: unknown} | null;
};
function dateLabel(value: string) {
 return new Date(value).toLocaleDateString(currentUiLocale(), {month:"short",day:"numeric",year:"numeric"});
}
function benefitLabel(perk: NonNullable<MemoryDetailRecord["perk"]>) {
 const value = perk.benefit_value;
 return typeof value === "string" ? value : value?.label || (value?.percent_off ? `${value.percent_off}% off` : value?.amount_off ? `${value.amount_off} off` : "Attached benefit");
}
export default function MemoryDetail() {
  const localizedText = useLocalizedText();
 const {id} = useParams<{id:string}>();
 const {user,session} = useAuth();
 const memoryQuery = useQuery<MemoryDetailRecord | null>({
  queryKey:["memory",id,user?.id], enabled:Boolean(id && user && session?.access_token),
  queryFn:async () => {
   const response = await fetch(`${API_BASE_URL}/memories/${encodeURIComponent(id!)}`, {headers:{Authorization:`Bearer ${session!.access_token}`}});
   const payload = await response.json();
   if (!response.ok) throw new Error(localizedText("reliability.your-piece-couldn-t-load.cc65100"));
   return payload?.memory || null;
  },
 });
 const memory = memoryQuery.data;
 const artwork = useRetainedMomentArtwork(memory ? [memory] : []);
 const image = memory ? memoryArtwork(memory,artwork) : null;
 const meta = memory?.metadata || {};
 const events = memory ? memoryProvenance(memory) : [];
 const verified = Boolean(memory?.mission_attribution?.verified_at || meta.proof_state === "verified");
 const expired = Boolean(memory?.perk?.expires_at && Date.parse(memory.perk.expires_at) <= Date.now());
 return <div className="participant-world"><main className="participant-memory">
  <SEO title={localizedText("reliability.value0-promorang-vault.a68018d", { value0: String(memory?.title || localizedText("reliability.your-piece.3acf209")) })} description={localizedText("reliability.revisit-the-source-participation-history.094cf00")} />
  <Link to="/vault" className="pr-world-link inline-flex min-h-11 items-center gap-2"><ArrowLeft size={17} />{localizedText("reliability.my-vault.0576b8c")}</Link>
  {!user ? <section className="participant-memory-section"><h1>{localizedText("reliability.open-your-piece.05f52cc")}</h1><p>{localizedText("reliability.sign-in-to-see-your.5e2c4b8")}</p><Link to={`/auth?next=${encodeURIComponent(`/memories/${id}`)}`} className="pr-world-primary mt-5">{localizedText("wallet.signIn")}</Link></section>
  : memoryQuery.isLoading || !session ? <div role="status" className="participant-memory-section">{localizedText("reliability.loading-your-piece.7f05fa2")}</div>
  : memoryQuery.isError ? <div role="alert" className="participant-memory-section"><h1>{localizedText("reliability.your-piece-couldn-t-load.cc65100")}</h1><button type="button" disabled={memoryQuery.isFetching} onClick={() => void memoryQuery.refetch()} className="pr-world-primary mt-5">{localizedText("release.18")}</button></div>
  : !memory ? <section className="participant-memory-section"><h1>{localizedText("reliability.piece-not-found.1c93ba8")}</h1><p>{localizedText("reliability.it-may-be-unavailable-or.bbbc22f")}</p><Link to="/vault" className="pr-world-link inline-flex min-h-11">{localizedText("reliability.return-to-your-vault.b712209")}</Link></section>
  : <div className="participant-memory-layout">
   <div>
    <section className="participant-memory-art">
     <BrandImage selectionKey={memory.moment_id || memory.id} src={image} category={String(meta.category || artwork.find(moment=>moment.id===memory.moment_id)?.category || memory.collection_key || "")} title={`${memory.title || ""} ${meta.moment_title || ""}`} description={String(meta.scene_title || "")} kind="piece" loading="eager" />
     <div><p className="mb-3 text-sm text-orange-200">{memory.rarity || localizedText("reliability.your-piece.3acf209")}</p><h1>{memory.title || String(meta.moment_title || "A Piece of your story")}</h1>{meta.scene_title ? <p className="mt-3 text-sm">{String(meta.scene_title)}</p> : null}</div>
    </section>
    <dl className="participant-provenance">
     {memory.issued_at && Number.isFinite(Date.parse(memory.issued_at)) ? <><dt>{localizedText("web.kept")}</dt><dd>{dateLabel(memory.issued_at)}</dd></> : null}
     {meta.venue_name || meta.location ? <><dt>{localizedText("reliability.origin.d17f0ed")}</dt><dd>{String(meta.venue_name || meta.location)}</dd></> : null}
     {memory.collection_key ? <><dt>{localizedText("portfolio.collection")}</dt><dd>{memory.collection_key.replace(/[-_]/g," ")}</dd></> : null}
     <dt>{localizedText("reliability.acquired.7986a4b")}</dt><dd>{verified ? localizedText("forBrands.statMarksStat") : localizedText("reliability.issued-to-your-vault.4972b83")}</dd>
     <dt>{localizedText("reliability.your-piece.3acf209")}</dt><dd className="font-mono text-xs">{memory.id}</dd>
    </dl>
    {memory.moment_id ? <Link to={`/moments/${memory.moment_id}`} className="pr-world-link mt-5 inline-flex min-h-11 items-center gap-3">{localizedText("reliability.revisit-the-moment.501181a")}{" "}<ArrowRight size={16} /></Link> : null}
   </div>
   <div>
    <section className="participant-memory-section"><h2 className="flex items-center gap-2"><ShieldCheck size={21} className="text-orange-400" />{localizedText("reliability.your-participation-trail.1fc17de")}</h2>{memory.description ? <p>{memory.description}</p> : null}
     {events.length ? <ol className="participant-timeline">{events.map((event) => <li key={event.label}><strong>{event.label}</strong><time dateTime={event.at}>{dateLabel(event.at)}</time></li>)}</ol> : <p>{localizedText("reliability.this-piece-is-retained-a.d0fa840")}</p>}
    </section>
    <section className="participant-memory-section"><h2 className="flex items-center gap-2"><Gift size={21} className="text-orange-400" />{localizedText("reliability.attached-access.2a671a8")}</h2>
     {memory.perk ? <><p className="font-bold text-white">{benefitLabel(memory.perk)}</p>{memory.perk.expires_at ? <p>{expired ? localizedText("web.faceExpired") : localizedText("card.expires")} · {Number.isFinite(Date.parse(memory.perk.expires_at)) ? dateLabel(memory.perk.expires_at) : localizedText("reliability.check-with-the-issuer.cca5d46")}</p> : null}<p>{localizedText("reliability.check-your-card-for-current.379714c")}</p><Link to="/card" className="pr-world-primary mt-5">{localizedText("reliability.open-my-card.58234c8")}{" "}<ArrowRight size={16} /></Link>{memory.perk.redemption_rules ? <details className="mt-5"><summary className="flex min-h-11 cursor-pointer items-center text-sm">{localizedText("reliability.issuer-s-redemption-rules.4495ccb")}</summary><pre className="whitespace-pre-wrap break-words text-xs leading-6 text-stone-400">{typeof memory.perk.redemption_rules === "string" ? memory.perk.redemption_rules : JSON.stringify(memory.perk.redemption_rules,null,2)}</pre></details> : null}</> : <p>{localizedText("reliability.no-access-has-been-attached.0120060")}</p>}
    </section>
    <section className="participant-memory-section"><h2>{localizedText("reliability.keep-your-story-moving.03d3877")}</h2><p>{localizedText("reliability.find-the-next-experience-join.40686c5")}</p><Link to="/discover" className="pr-world-link mt-4 inline-flex min-h-11 items-center gap-3">{localizedText("reliability.explore-what-s-next.9f38a65")}{" "}<ArrowRight size={16} /></Link></section>
   </div>
  </div>}
 </main></div>;
}
