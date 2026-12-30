// Display/publication preflight only. The locked claim_community_drop_atomic
// transaction remains authoritative for reservation, per-user limit and stock.
const MAX_COUNT=2147483647;
const nonnegative=n=>Number.isInteger(n)&&n>=0&&n<=MAX_COUNT;
const positive=n=>nonnegative(n)&&n>0;
const bound=(a,b)=>a==null?b:b==null?a:Math.min(a,b);
function unavailable(){return {available:false,remaining:0};}
function offerAvailability(offer,distribution,now=Date.now()){
 if(!offer||offer.status!=='active'||!offer.owner_user_id||!offer.title?.trim()||
    !Number.isFinite(Date.parse(offer.starts_at))||Date.parse(offer.starts_at)>now||
    (offer.ends_at!==null&&(!Number.isFinite(Date.parse(offer.ends_at))||Date.parse(offer.ends_at)<=now))||
    !nonnegative(offer.quantity_reserved)||!nonnegative(offer.quantity_redeemed)||
    !positive(offer.per_user_limit)||(offer.quantity_total!==null&&!nonnegative(offer.quantity_total))||
    offer.reward_type==='gems')return unavailable();
 if(!distribution||distribution.offer_id!==offer.id||distribution.channel!=='direct'||distribution.is_active!==true||
    distribution.source_id!==null||!distribution.qualification_rules||typeof distribution.qualification_rules!=='object'||
    Array.isArray(distribution.qualification_rules)||Object.keys(distribution.qualification_rules).length||
    !nonnegative(distribution.allocation_count)||(distribution.allocation_limit!==null&&!nonnegative(distribution.allocation_limit)))return unavailable();
 const stock=offer.quantity_total===null?null:Math.max(0,offer.quantity_total-offer.quantity_reserved-offer.quantity_redeemed);
 const allocated=distribution.allocation_limit===null?null:Math.max(0,distribution.allocation_limit-distribution.allocation_count);
 const remaining=bound(stock,allocated);return remaining===0?unavailable():{available:true,remaining};
}
function requestedAudience(payload){
 const audience=payload?.audience??'everyone';
 if(!['everyone','first_x'].includes(audience))throw new Error('Choose everyone or the first people who claim');
 const limit=payload?.audienceLimit??null,quantity=payload?.quantity??null;
 if(limit!==null&&!positive(limit)||quantity!==null&&!positive(quantity)||limit!==null&&quantity!==null&&limit!==quantity||
   audience==='first_x'&&limit===null)throw new Error('Enter a valid number of people');
 return {audience,requested:limit??quantity};
}
function boundedRemaining(requested,available){
 if(!available?.available)throw new Error('This offer is not available to share');
 if(requested!==null&&available.remaining!==null&&requested>available.remaining)throw new Error('Not enough available offers for that many people');
 return bound(requested,available.remaining);
}
function dropAvailability(drop,available){
 if(drop?.status!=='active'||drop.remaining!==null&&!positive(drop.remaining)||!available?.available)return unavailable();
 return {available:true,remaining:bound(drop.remaining,available.remaining)};
}
function canonicalPerkKind(offer){
 switch(offer?.reward_type){
 case 'keys':return 'promokey';
 case 'points':return 'points';
 case 'coupon':return 'discount';
 case 'voucher':return 'complimentary';
 case 'experience':return 'free_entry';
 default:return offer?.owner_type==='merchant'?'merchant':'custom';
 }
}
module.exports={offerAvailability,requestedAudience,boundedRemaining,dropAvailability,canonicalPerkKind,MAX_COUNT};
