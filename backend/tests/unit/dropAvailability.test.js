const {offerAvailability,requestedAudience,boundedRemaining,dropAvailability,canonicalPerkKind}=require('../../services/dropAvailability');
const offer={id:'offer',title:'Issuer offer',owner_user_id:'issuer',owner_type:'merchant',reward_type:'voucher',status:'active',starts_at:'2020-01-01',ends_at:null,quantity_total:10,quantity_reserved:2,quantity_redeemed:1,per_user_limit:1};
const allocation={offer_id:'offer',channel:'direct',source_id:null,is_active:true,qualification_rules:{},allocation_limit:5,allocation_count:2};
test('effective stock and allocation are bounded without reserving anything',()=>{
 expect(offerAvailability(offer,allocation)).toEqual({available:true,remaining:3});
 expect(boundedRemaining(null,offerAvailability(offer,allocation))).toBe(3);
 expect(boundedRemaining(2,offerAvailability(offer,allocation))).toBe(2);
 expect(()=>boundedRemaining(4,offerAvailability(offer,allocation))).toThrow('Not enough');
 expect(dropAvailability({status:'active',remaining:1},offerAvailability(offer,allocation))).toEqual({available:true,remaining:1});
 expect(dropAvailability({status:'closed',remaining:1},offerAvailability(offer,allocation))).toEqual({available:false,remaining:0});
});
test.each([{status:'draft'},{starts_at:'2099-01-01'},{starts_at:'bad'},{ends_at:'2020-02-01'},{quantity_reserved:-1},{quantity_redeemed:10},{quantity_total:0},{quantity_total:2.5},{per_user_limit:0},{reward_type:'gems'}])('unavailable or malformed offer fails closed %j',change=>expect(offerAvailability({...offer,...change},allocation).available).toBe(false));
test.each([{channel:'mission'},{is_active:false},{source_id:'mission'},{qualification_rules:{proof_required:true}},{allocation_count:5},{allocation_count:-1},{allocation_limit:0},{allocation_limit:2.5},{offer_id:'other'}])('ineligible first direct allocation fails closed %j',change=>expect(offerAvailability(offer,{...allocation,...change}).available).toBe(false));
test('unlimited both sides remains unlimited and missing distribution not claimable',()=>{
 expect(offerAvailability({...offer,quantity_total:null},{...allocation,allocation_limit:null})).toEqual({available:true,remaining:null});
 expect(offerAvailability(offer,null).available).toBe(false);
 expect(canonicalPerkKind(offer)).toBe('complimentary');
});
test.each([{audience:'specific'},{audience:'most_active'},{audience:'complete_something'},{audience:'first_x'},{audience:'first_x',audienceLimit:0},{audience:'first_x',audienceLimit:1.2},{audience:'first_x',audienceLimit:2147483648},{audience:'first_x',audienceLimit:'2'},{audience:'everyone',quantity:3,audienceLimit:2}])('unsupported audience or limit never silently defaults %j',p=>expect(()=>requestedAudience(p)).toThrow());
test('supported audiences keep explicit bounds',()=>{
 expect(requestedAudience({audience:'first_x',audienceLimit:3})).toEqual({audience:'first_x',requested:3});
 expect(requestedAudience({audience:'everyone'})).toEqual({audience:'everyone',requested:null});
});
