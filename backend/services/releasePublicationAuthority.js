// The author attests the rights to share an external link. This is NOT
// identity verification, sponsorship, admission, funding or actual playback.
const { publicLink, projectAsset } = require('./publicReleaseDirectory');
const PUBLICATION_AUTHORITY = 'owner_attested_v1';
const ROLES = new Set(['creator','brand','merchant','agency','host','admin','administrator','master_admin']);
const KINDS = new Set(['song','news','episode','video']);
const PLATFORMS = new Set(['external','tiktok','youtube','instagram','audiomack','spotify','soundcloud']);
const isObject = value => !!value && typeof value==='object' && !Array.isArray(value);
const exactKeys = (value,keys) => isObject(value) && Object.keys(value).every(k=>keys.includes(k));
const bounded = (value,max) => typeof value==='string' && value.trim() && value.trim().length<=max ? value.trim() : null;
class ReleaseInputError extends Error {
    constructor(message,status=422){super(message);this.status=status;}
}
function canPublish(user) {
    return user?.is_verified===true && Array.isArray(user.roles) && user.roles.some(role=>ROLES.has(role));
}
function draftInput(payload) {
    if(!exactKeys(payload,['title','description','objective_type','status','metadata']))throw new ReleaseInputError('Only unfunded, unlinked release drafts are accepted');
    if(payload.status!==undefined&&payload.status!=='draft')throw new ReleaseInputError('Create a draft before publishing');
    if(payload.objective_type!==undefined&&payload.objective_type!=='content_launch')throw new ReleaseInputError('Only content releases are available');
    if(!exactKeys(payload.metadata,['release_kind','source_platform','creator','genre']))throw new ReleaseInputError('Invalid release details');
    const title=bounded(payload.title,200);
    const description=payload.description==null||payload.description===''?null:bounded(payload.description,1000);
    if(!title||(payload.description&&description===null)||!KINDS.has(payload.metadata.release_kind)||!PLATFORMS.has(payload.metadata.source_platform))throw new ReleaseInputError('Invalid release details');
    const metadata={release_kind:payload.metadata.release_kind,source_platform:payload.metadata.source_platform};
    for(const [key,max] of [['creator',100],['genre',40]])if(payload.metadata[key]!=null&&payload.metadata[key]!==''){
        const val=bounded(payload.metadata[key],max);if(!val)throw new ReleaseInputError('Invalid release details');metadata[key]=val;
    }
    return {title,description,objective_type:'content_launch',status:'draft',metadata,
        reward_config:{base_points:0,points_by_action:{}},promoshare_config:{enabled:false,actions:[],entries_per_action:0},
        attribution_config:{},budget_amount:0,budget_currency:'USD'};
}
function assetInput(payload){
    if(!exactKeys(payload,['title','description','asset_type','target_url','media_url','attribution_slug','metadata']))throw new ReleaseInputError('Only an external content link is accepted');
    const title=bounded(payload.title,200),target=publicLink(payload.target_url);
    const media=payload.media_url?publicLink(payload.media_url):null;
    const description=payload.description==null||payload.description===''?null:bounded(payload.description,500);
    if(!title||!target||(payload.media_url&&!media)||(payload.description&&!description)||payload.asset_type!=='link')throw new ReleaseInputError('Use a valid public HTTPS content link');
    if(payload.metadata!==undefined&&(!exactKeys(payload.metadata,['source_platform'])||!PLATFORMS.has(payload.metadata.source_platform)))throw new ReleaseInputError('Invalid source platform');
    if(payload.attribution_slug!==undefined&&!PLATFORMS.has(payload.attribution_slug))throw new ReleaseInputError('Invalid source platform');
    return {title,description,asset_type:'link',target_url:target,media_url:media,attribution_slug:payload.attribution_slug||null,metadata:payload.metadata||{},status:'active'};
}
function publicationMetadata(campaign,assets,rightsConfirmed) {
    // No activation from old budget, sponsor or link data. Preserve drafts
    // and status changes that take them offline; activation needs a clean draft.
    if(rightsConfirmed!==true)throw new ReleaseInputError('Confirm that you have permission to share the original content');
    if(campaign.objective_type!=='content_launch'||campaign.sponsor_id||campaign.linked_moment_id||Number(campaign.budget_amount)!==0||
       campaign.budget_currency!=='USD'||Number(campaign.gems_budget_spent||0)!==0||
       JSON.stringify(campaign.reward_config?.points_by_action||{})!=='{}'||
       Number(campaign.reward_config?.base_points)!==0||
       Object.keys(campaign.reward_config||{}).some(k=>!['base_points','points_by_action'].includes(k))||
       campaign.promoshare_config?.enabled!==false||
       (campaign.promoshare_config?.actions||[]).length!==0||
       Number(campaign.promoshare_config?.entries_per_action)!==0||
       Object.keys(campaign.promoshare_config||{}).some(k=>!['enabled','actions','entries_per_action'].includes(k))||
       Object.keys(campaign.attribution_config||{}).length!==0)
        throw new ReleaseInputError('This release requires funding or relationship review before publication',409);
    const {publication_authority,...metadata}=campaign.metadata||{};
    const clean=draftInput({title:campaign.title,description:campaign.description,metadata}).metadata;
    if(!Array.isArray(assets)||!assets.some(a=>projectAsset(a,campaign.id)))throw new ReleaseInputError('Attach a valid public link before publishing');
    return {...clean,publication_authority:PUBLICATION_AUTHORITY};
}
module.exports={ReleaseInputError,canPublish,draftInput,assetInput,publicationMetadata,PUBLICATION_AUTHORITY};
