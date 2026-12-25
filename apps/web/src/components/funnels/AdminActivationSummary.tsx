import {useQuery} from "@tanstack/react-query";
import {useAuth} from "@/contexts/AuthContext";
import {useI18n} from "@/i18n/I18nContext";
import type {TranslationKey} from "@/i18n/translations";
import {funnelRequest} from "@/lib/platform-funnels";
type Row={role:string;objective:string;source:string;started:number;setup:number;converted:number;inactive:number;repeated:number;median_hours:number|null};
export function AdminActivationSummary(){
  const {user}=useAuth(),{t,formatNumber}=useI18n();
  const query=useQuery({queryKey:["admin-activation-summary",user?.id],queryFn:()=>funnelRequest<Row[]>("/funnels/activation-summary"),enabled:!!user,staleTime:30000});
  const rows=query.data||[];
  return <section className="rounded-xl border border-border bg-card p-5 space-y-4"><h3 className="font-semibold">{t("activation.adminTitle")}</h3><p className="text-sm text-muted-foreground">{t("activation.adminCopy")}</p>
  {query.isLoading?<p role="status">{t("funnel.loading")}</p>:query.isError?<p role="alert">{t("funnel.unavailable")} <button className="min-h-11 underline" onClick={()=>void query.refetch()}>{t("funnel.retry")}</button></p>:!rows.length?<p>{t("activation.empty")}</p>:<div className="overflow-x-auto"><table className="w-full text-sm text-left"><thead><tr className="border-b">{(["role","goal","source","started","ready","converted","rate","inactive","repeated","median"] as const).map(k=><th scope="col" className="p-2 whitespace-nowrap" key={k}>{t(`activation.${k}`)}</th>)}</tr></thead>
  <tbody>{rows.map(r=><tr className="border-b" key={`${r.role}:${r.objective}:${r.source}`}><th scope="row" className="p-2 font-medium">{t((["promoter","marketing"].includes(r.role)?`activation.${r.role}`:`auth.${r.role}`) as TranslationKey)}</th><td className="p-2">{t(`activation.${r.objective}` as TranslationKey)}</td><td className="p-2">{t(`activation.${r.source}` as TranslationKey)}</td>{[r.started,r.setup,r.converted,r.started?r.converted/r.started:0,r.inactive,r.repeated,r.median_hours].map((v,i)=><td key={i} className="p-2 text-right tabular-nums">{v==null?"—":formatNumber(v,i===3?{style:"percent",maximumFractionDigits:1}:{maximumFractionDigits:1})}</td>)}</tr>)}</tbody></table></div>}</section>;
}
