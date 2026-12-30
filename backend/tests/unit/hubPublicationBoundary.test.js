jest.mock('../../lib/supabase',()=>({supabase:null}));
jest.mock('../../services/worldSceneBoardService',()=>({getSceneBoard:jest.fn(async()=>({territories:[],contest:null,polarity:null}))}));
const {createPeopleExperienceService}=require('../../services/peopleExperienceService');
const pub='00000000-0000-0000-0002-000000000001';
const draft='00000000-0000-4000-8000-000000000002';
const changed='00000000-0000-4000-8000-000000000003';
const scene={id:'scene-1',slug:'fixture',title:'Public scene',owner_user_id:'owner',visibility:'public',status:'active'};
const publicRow=id=>({id,title:'Canonical public',status:'joinable',visibility:'open',is_active:true,content_origin:'stakeholder_created'});
function fixture({sceneRow=scene,directoryError=false}={}){
 const queries=[];
 const rows={
  scenes:[sceneRow],scene_memberships:[],verified_actions:[],community_drops:[],offers:[],campaigns:[],
  content_missions:[
   {id:'mission-public',moment_id:pub,status:'live',title:'Public mission',metadata:{},action_text:'Public action'},
   {id:'mission-draft',moment_id:draft,status:'live',title:'Hidden mission',metadata:{}},
   {id:'mission-controlled',moment_id:pub,status:'live',title:'Controlled mission',metadata:{controlled:true}},
   {id:'mission-expired',moment_id:pub,status:'live',title:'Expired mission',due_at:'2000-01-01'},
  ],
  moment_scene_links:[{scene_id:scene.id,moment_id:pub},{scene_id:scene.id,moment_id:draft},{scene_id:scene.id,moment_id:changed}],
  view_public_moment_directory:[publicRow(pub),publicRow(changed)],
  moments:[{...publicRow(pub),internal_secret:'must not serialize'},{...publicRow(draft),status:'draft',internal_secret:'secret draft'},{...publicRow(changed),status:'draft',internal_secret:'stale'}],
 };
 return {queries,from(table){
  let result=rows[table]||[];let projection;
  const q={select(v){projection=v;queries.push({table,projection:v});return q},eq(k,v){result=result.filter(row=>row[k]===v);return q},in(k,v){result=result.filter(row=>v.includes(row[k]));return q},gte(){return q},order(){return q},limit(){return q},maybeSingle(){return Promise.resolve({data:result[0]||null,error:null})},then(resolve){return resolve({data:result,error:table==='view_public_moment_directory'&&directoryError?new Error('Unavailable'):null})}};
  return q;
 }};
}
test('hub uses canonical published Moment projection and filters draft-linked/controlled/expired missions', async()=>{
 const db=fixture();const hub=await createPeopleExperienceService(db).getHub('fixture',null);
 expect(hub.moments.map(m=>m.id)).toEqual([pub]);
 expect(hub.moments[0]).not.toHaveProperty('internal_secret');
 expect(hub.opportunities.map(o=>o.id)).toEqual(['mission:mission-public']);
 expect(hub.opportunities[0].description).toBe('Public action');
 expect(db.queries.find(q=>q.table==='moment_scene_links').projection).toBe('moment_id');
 expect(db.queries.filter(q=>q.table==='moments').every(q=>!q.projection.includes('*'))).toBe(true);
});
test.each([{visibility:'private'},{visibility:'invite'},{status:'draft'},{status:'archived'}])('nonpublic scene cannot be inspected by guest or another user',async(change)=>{
 const db=fixture({sceneRow:{...scene,...change}});const service=createPeopleExperienceService(db);
 expect(await service.getHub('fixture',null)).toBe(null);
 expect(await service.getHub('fixture','outsider')).toBe(null);
 expect(db.queries.every(q=>q.table==='scenes')).toBe(true);
});
test('owner can inspect their private scene but not private Moment projection',async()=>{
 const db=fixture({sceneRow:{...scene,visibility:'private'}});
 const hub=await createPeopleExperienceService(db).getHub('fixture','owner');
 expect(hub.moments.map(m=>m.id)).toEqual([pub]);
});
test('canonical publication lookup failure never falls back to raw Moment data',async()=>{
 const db=fixture({directoryError:true});
 await expect(createPeopleExperienceService(db).getHub('fixture',null)).rejects.toThrow('Unavailable');
 expect(db.queries.some(q=>q.table==='moments')).toBe(false);
});
