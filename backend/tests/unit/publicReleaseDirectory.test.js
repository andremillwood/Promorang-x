const {projectRelease,publicLink,readPublicReleases}=require('../../services/publicReleaseDirectory');
const id='11111111-1111-4111-8111-111111111111',owner='22222222-2222-4222-8222-222222222222',aid='33333333-3333-4333-8333-333333333333';
const now=Date.parse('2030-01-01T00:00:00Z');
const row={id,owner_id:owner,title:'Synthetic release',description:'Fixture description',status:'active',objective_type:'content_launch',starts_at:'2029-12-01T00:00:00Z',ends_at:'2030-01-02T00:00:00Z',metadata:{publication_authority:'owner_attested_v1',release_kind:'song',creator:'Synthetic artist',genre:'fixture',private:'secret',original_url:'https://private.invalid/draft'},reward_config:{base_points:99},budget_amount:500,attribution_config:{private:1},linked_moment_id:'private',sponsor_id:'private'};
const asset={id:aid,campaign_id:id,title:'Synthetic link',target_url:'https://example.invalid/release',media_url:'https://example.invalid/cover',status:'active',asset_type:'link',metadata:{secret:1},creator_id:'private',attribution_slug:'private'};
describe('public Release projection',()=>{
 test('only an active bounded public parent and child, safe fields and selected metadata',()=>{
  const out=projectRelease(row,[asset],{now});
  expect(out.metadata).toEqual({release_kind:'song',creator:'Synthetic artist',genre:'fixture'});
  expect(out.content_distribution_assets[0]).toEqual({id:aid,campaign_id:id,title:'Synthetic link',description:null,asset_type:'link',status:'active',target_url:'https://example.invalid/release',media_url:'https://example.invalid/cover'});
  for(const key of ['budget_amount','reward_config','attribution_config','linked_moment_id','sponsor_id'])expect(out).not.toHaveProperty(key);
 });
 test.each([{metadata:{release_kind:'song'}},{status:'draft'},{status:'paused'},{starts_at:'2030-01-02T00:00:00Z'},{ends_at:'2030-01-01T00:00:00Z'},{ends_at:'nonsense'},{owner_id:null}])('rejects invalid parent %j',(override)=>expect(projectRelease({...row,...override},[asset],{now})).toBeNull());
 test('active child does not publish draft/foreign/unusable assets',()=>{
  expect(projectRelease(row,[{...asset,status:'draft'},{...asset,campaign_id:aid},{...asset,target_url:'javascript:alert(1)'}],{now})).toBeNull();
 });
 test('explicit owner block',()=>expect(projectRelease(row,[asset],{now,blockedOwners:new Set([owner])})).toBeNull());
 test('only explicit HTTPS links, remove arbitrary query and fragments',()=>{
  expect(publicLink('https://example.invalid/file?secret=abc')).toBeNull();
  expect(publicLink('https://x:y@example.invalid/file')).toBeNull();
  expect(publicLink('https://example.invalid/a#frag')).toBe('https://example.invalid/a');
  expect(publicLink('https://www.youtube.com/watch?v=abcdefghijk&feature=foo')).toBe('https://www.youtube.com/watch?v=abcdefghijk');
  expect(publicLink('https://open.spotify.com/track/ABCDEFGHIJKLMNOPQRSTUV?si=fixture')).toBe('https://open.spotify.com/track/ABCDEFGHIJKLMNOPQRSTUV');
 });
});

describe('bounded canonical read',()=>{
 function db(campaigns,blocks=[],overrideCount){
  const calls=[];
  const from=jest.fn(name=>{
   const answer=name==='user_blocks'?{data:blocks,error:null,count:overrideCount??(Array.isArray(blocks)?blocks.length:null)}:{data:campaigns,error:null};
   const builder={then:resolve=>Promise.resolve(answer).then(resolve)};
   for(const method of ['select','eq','or','order','limit'])builder[method]=(...args)=>{calls.push([name,method,...args]);return builder};
   return builder;
  });
  return {from,calls};
 }
 test('bounded exact query plus defense in depth; excludes inactive and blocked rows',async()=>{
  const d=db([{...row,content_distribution_assets:[asset]}],[{blocker_id:aid,blocked_id:owner}]);
  expect(await readPublicReleases(d,{actorId:aid,limit:999,now})).toEqual([]);
  expect(d.calls).toContainEqual(['content_distribution_campaigns','eq','status','active']);
  expect(d.calls).toContainEqual(['content_distribution_campaigns','eq','content_distribution_assets.status','active']);
  expect(d.calls).toContainEqual(['content_distribution_campaigns','limit',50]);
  expect(d.calls).toContainEqual(['user_blocks','or','blocker_id.eq.'+aid+',blocked_id.eq.'+aid]);
  expect(d.calls.find(c=>c[1]==='select'&&c[0]==='content_distribution_campaigns')[2]).not.toContain('*');
 });
 test('incoming block suppresses publisher too',async()=>{
  const d=db([{...row,content_distribution_assets:[asset]}],[{blocker_id:owner,blocked_id:aid}]);
  expect(await readPublicReleases(d,{actorId:aid,now})).toEqual([]);
 });
 test('guest detail rejects unknown or mismatched ID and does not read blocks',async()=>{
  const d=db([{...row,content_distribution_assets:[asset]}]);
  expect(await readPublicReleases(d,{id:aid,now})).toEqual([]);
  expect(d.from).not.toHaveBeenCalledWith('user_blocks');
  expect(d.calls).toContainEqual(['content_distribution_campaigns','eq','id',aid]);
 });
 test('truncated or failed block read fails closed without campaign lookup',async()=>{
  const d=db([{...row,content_distribution_assets:[asset]}],null);
  await expect(readPublicReleases(d,{actorId:aid,now})).rejects.toThrow('block list');
  expect(d.from).not.toHaveBeenCalledWith('content_distribution_campaigns');
  const truncated=db([{...row,content_distribution_assets:[asset]}],[],1001);
  await expect(readPublicReleases(truncated,{actorId:aid,now})).rejects.toThrow('block list');
  expect(truncated.from).not.toHaveBeenCalledWith('content_distribution_campaigns');
 });
});
