import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Compass, FileText } from 'lucide-react';
import SEO from '@/components/SEO';
import { useI18n } from '@/i18n/I18nContext';
import { campaignPublicTruthCopy } from '@/i18n/campaign-public-truth-copy';
import './PublicCampaignTruth.css';
const roleRoutes = {
  guest:'/discover/moments', merchant:'/free/demand', creator:'/free/creator', host:'/free/moment', brand:'/free/sponsor',
} as const;
type Role = keyof typeof roleRoutes;
export function PublicCampaignTruth({kind}:{kind:'sprint'|'season'|'studio'}){
  const {locale}=useI18n();
  const [params]=useSearchParams();
  const c=campaignPublicTruthCopy[locale];
  const d=c[kind];
  const hint=params.get('role');
  const role:Role=hint && Object.prototype.hasOwnProperty.call(roleRoutes,hint)?hint as Role:'guest';
  const planning=kind==='studio';
  return <main className="public-campaign-truth">
    <SEO title={d.title} description={d.summary} noindex={!planning}/>
    <header className="public-campaign-truth-header">
      <div className="public-campaign-truth-icon" aria-hidden="true">{planning?<Compass size={64} strokeWidth={1.4}/>:<FileText size={64} strokeWidth={1.4}/>}</div>
      <div>
        <p className="public-campaign-truth-kicker">{planning?c.planning:c.archived}</p>
        <h1>{d.title}</h1>
        <p>{d.summary}</p>
        <Link className="public-campaign-truth-action" to={planning?'/economy':kind==='sprint'?'/referrals/activated':'/content-drops'}>{d.action}<ArrowRight aria-hidden="true" size={18}/></Link>
      </div>
    </header>
    {planning&&<section aria-labelledby="public-campaign-role-title">
      <h2 id="public-campaign-role-title">{c.all}</h2>
      <ul>{([role,...(Object.keys(roleRoutes) as Role[]).filter(item=>role!==item)]).map(item=><li key={item}><Link to={roleRoutes[item]}><div><h3>{c.roles[item].title}</h3><p>{c.roles[item].summary}</p><span>{c.roles[item].action}</span></div><ArrowRight size={20} aria-hidden="true"/></Link></li>)}</ul>
    </section>}
  </main>;
}
