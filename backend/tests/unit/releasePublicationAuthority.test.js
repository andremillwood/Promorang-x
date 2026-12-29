const {canPublish,draftInput,assetInput,publicationMetadata}=require('../../services/releasePublicationAuthority');
const id='11111111-1111-4111-8111-111111111111', assetId='22222222-2222-4222-8222-222222222222';
const draft={title:'Synthetic release',objective_type:'content_launch',status:'draft',metadata:{release_kind:'song',source_platform:'external',creator:'Synthetic artist'}};
const asset={id:assetId,campaign_id:id,title:'Synthetic original',status:'active',asset_type:'link',target_url:'https://example.invalid/song'};
const record={id,...draftInput(draft)};
test('verified creator may attest own external link; category alone, revoked or unverified cannot publish',()=>{
 expect(canPublish({roles:['creator'],is_verified:true})).toBe(true);
 expect(canPublish({role:'brand',roles:[],is_verified:true})).toBe(false);
 expect(canPublish({roles:['creator'],is_verified:false})).toBe(false);
 expect(canPublish({roles:['regular'],is_verified:true})).toBe(false);
});
test.each([
 {status:'active'},{owner_id:id},{linked_moment_id:id},{sponsor_id:id},{budget_amount:1},{reward_config:{base_points:1}},{promoshare_config:{enabled:true}},
 {metadata:{...draft.metadata,publication_authority:'owner_attested_v1'}},{metadata:{...draft.metadata,linked_offer_id:id}},{metadata:{...draft.metadata,original_url:'https://example.invalid/private?secret=1'}},
])('rejects caller-owned authority and budget fields %j',patch=>expect(()=>draftInput({...draft,...patch})).toThrow());
test('draft creates clean unfunded content record, no public authority from caller',()=>{
 expect(record).toMatchObject({status:'draft',budget_amount:0,budget_currency:'USD',reward_config:{base_points:0,points_by_action:{}},promoshare_config:{enabled:false,actions:[],entries_per_action:0}});
 expect(record.metadata).not.toHaveProperty('publication_authority');
});
test.each([{campaign_id:id},{creator_id:id},{content_item_id:id},{status:'active'},{target_url:'javascript:bad'},{target_url:'https://example.invalid/secret?token=1'},{media_url:'http://example.invalid'}])('rejects unsafe or foreign asset %j',patch=>expect(()=>assetInput({title:asset.title,asset_type:'link',target_url:asset.target_url,...patch})).toThrow());
test('asset valid draft link projected and no caller relation',()=>expect(assetInput({title:asset.title,asset_type:'link',target_url:asset.target_url})).toMatchObject({target_url:asset.target_url,asset_type:'link',status:'active'}));
test('publish requires explicit user confirmation and a valid associated asset',()=>{
 expect(()=>publicationMetadata(record,[asset],false)).toThrow('Confirm');
 expect(()=>publicationMetadata(record,[],true)).toThrow('Attach');
 expect(()=>publicationMetadata(record,[{...asset,campaign_id:assetId}],true)).toThrow('Attach');
 expect(publicationMetadata(record,[asset],true)).toEqual({...record.metadata,publication_authority:'owner_attested_v1'});
});
test.each([{sponsor_id:id},{linked_moment_id:id},{budget_amount:1},{budget_currency:'GEMS'},{gems_budget_spent:1},{reward_config:{base_points:2}},{reward_config:{base_points:0,gems_by_action:{click:2}}},{promoshare_config:{enabled:true,actions:[],entries_per_action:0}}])('pre-existing unverified consequence cannot be published %j',patch=>expect(()=>publicationMetadata({...record,...patch},[asset],true)).toThrow());
