// Public presentation boundary for Content Releases. Never serialize a raw
// campaign or asset row. An active child does not publish an inactive parent.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CAMPAIGN_FIELDS = 'id,owner_id,title,description,objective_type,status,starts_at,ends_at,created_at,metadata';
const ASSET_FIELDS = 'id,campaign_id,title,description,asset_type,target_url,media_url,status';
const RELEASE_KINDS = new Set(['song','news','episode','video']);
const OBJECTIVES = new Set(['awareness','engagement','share','signup','sale','content_launch','custom']);
const ASSET_TYPES = new Set(['content','link','image','video','text','audio','other']);
const PLATFORMS = new Set(['external','tiktok','youtube','instagram','audiomack','spotify','soundcloud']);
const text = (value,max) => typeof value==='string' && value.trim() ? value.trim().slice(0,max) : null;
const timestamp = value => value===null || value===undefined ? null : typeof value==='string' && Number.isFinite(Date.parse(value)) ? Date.parse(value) : NaN;
const uuid = value => typeof value==='string' && UUID.test(value);
function publicLink(raw) {
    try {
        const u = new URL(raw);
        if (u.protocol!=='https:' || u.username || u.password || u.port) return null;
        // The original host/location is public presentation only. Avoid leaking
        // arbitrary signed or sensitive query values. Retain only known video IDs.
        const video = ['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname) && u.pathname==='/watch' ?
            u.searchParams.get('v') : null;
        const spotifyTrack=u.hostname==='open.spotify.com' && /^\/(?:intl-[a-z]{2}\/)?track\/[a-zA-Z0-9]{22}\/?$/.test(u.pathname);
        if (u.search && !spotifyTrack && (!video || !/^[\w-]{11}$/.test(video))) return null;
        u.search = video && /^[\w-]{11}$/.test(video) ? '?v='+video : '';
        u.hash='';
        return u.href;
    } catch { return null; }
}
function currentlyPublic(row, now=Date.now()) {
    if (!row || !uuid(row.id) || !uuid(row.owner_id) || row.status!=='active' || row.metadata?.publication_authority!=='owner_attested_v1' || !text(row.title,200)) return false;
    const start=timestamp(row.starts_at),end=timestamp(row.ends_at);
    return !Number.isNaN(start) && !Number.isNaN(end) &&
        (start===null||start<=now) && (end===null||end>now) &&
        (start===null||end===null||start<end);
}
function projectAsset(asset,campaignId) {
    if(!asset||asset.status!=='active'||asset.campaign_id!==campaignId||!uuid(asset.id))return null;
    const target=publicLink(asset.target_url),media=publicLink(asset.media_url);
    if(!target)return null;
    return {id:asset.id,campaign_id:campaignId,title:text(asset.title,200)||null,
        description:text(asset.description,500),asset_type:ASSET_TYPES.has(asset.asset_type)?asset.asset_type:'link',
        status:'active',target_url:target,media_url:media};
}
function projectRelease(row,assets,{now=Date.now(),blockedOwners=new Set()}={}) {
    if(!currentlyPublic(row,now)||blockedOwners.has(row.owner_id))return null;
    const children=(Array.isArray(assets)?assets:[]).map(a=>projectAsset(a,row.id)).filter(Boolean).slice(0,12);
    if(!children.length)return null;
    const metadata={};
    const raw=row.metadata && typeof row.metadata==='object' ? row.metadata : {};
    if(RELEASE_KINDS.has(raw.release_kind))metadata.release_kind=raw.release_kind;
    if(PLATFORMS.has(raw.source_platform))metadata.source_platform=raw.source_platform;
    const artist=text(raw.creator,100),genre=text(raw.genre,40);
    if(artist)metadata.creator=artist;
    if(genre)metadata.genre=genre;
    // No generic metadata, reward/budget config, sponsor, linked private IDs,
    // user activity, attribution payloads, or financial claims.
    return {id:row.id,owner_id:row.owner_id,title:text(row.title,200),description:text(row.description,1000),
        objective_type:OBJECTIVES.has(row.objective_type)?row.objective_type:'custom',
        status:'active',starts_at:row.starts_at||null,ends_at:row.ends_at||null,
        content_distribution_assets:children,metadata};
}
// This is a service-side read only. actorId is supplied ONLY by authenticated
// middleware, never from query/body. On block-list failure no personalized rows
// are returned. Public projections are bounded before response.
async function readPublicReleases(db,{actorId=null,id=null,limit=25,now=Date.now()}={}) {
    if(!db)throw new Error('Release directory unavailable');
    if(id!==null&&!uuid(id))return [];
    if(actorId!==null&&!uuid(actorId))throw new Error('Release directory unavailable');
    let blockedOwners=new Set();
    if(actorId!==null){
        const {data,error,count}=await db.from('user_blocks').select('blocker_id,blocked_id',{count:'exact'}).or('blocker_id.eq.'+actorId+',blocked_id.eq.'+actorId).limit(1000);
        if(error||!Array.isArray(data)||!Number.isSafeInteger(count)||count!==data.length||data.some(row=>!uuid(row?.blocker_id)||!uuid(row?.blocked_id)||(row.blocker_id!==actorId&&row.blocked_id!==actorId)))throw new Error('Release block list unavailable');
        blockedOwners=new Set(data.map(row=>row.blocker_id===actorId?row.blocked_id:row.blocker_id));
    }
    const size=Math.min(50,Math.max(1,Number.isFinite(Number(limit))?Math.floor(Number(limit)):25));
    let query=db.from('content_distribution_campaigns')
        .select(CAMPAIGN_FIELDS+',content_distribution_assets!inner('+ASSET_FIELDS+')')
        .eq('status','active')
        .eq('metadata->>publication_authority','owner_attested_v1')
        .eq('content_distribution_assets.status','active')
        .or('starts_at.is.null,starts_at.lte.'+new Date(now).toISOString())
        .or('ends_at.is.null,ends_at.gt.'+new Date(now).toISOString())
        .order('created_at',{ascending:false})
        .order('id',{ascending:true,referencedTable:'content_distribution_assets'})
        .limit(12,{referencedTable:'content_distribution_assets'})
        .limit(id===null?size:1);
    if(id!==null)query=query.eq('id',id);
    const {data,error}=await query;
    if(error||!Array.isArray(data))throw new Error('Release directory unavailable');
    return data.filter(row=>id===null||row.id===id).map(row=>projectRelease(row,row.content_distribution_assets,{now,blockedOwners})).filter(Boolean).slice(0,id===null?size:1);
}
module.exports={CAMPAIGN_FIELDS,ASSET_FIELDS,publicLink,currentlyPublic,projectAsset,projectRelease,readPublicReleases};
