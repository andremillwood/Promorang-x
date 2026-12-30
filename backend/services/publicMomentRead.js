// The verified publication view is the public authority. Raw Moment rows are
// never a fallback. Only allowlisted presentation details may supplement
// already-public IDs; no arbitrary metadata, governance or payment fields.
const PUBLIC_FIELDS = [
  'id','slug','title','description','seo_title','seo_description','category','category_slug',
  'city','city_slug','country','country_code','country_slug','location','venue_id','venue_name','venue_slug',
  'image_url','starts_at','ends_at','reward','host_id','is_active','participant_count',
  'associated_brand_ids','associated_brand_names','associated_brand_slugs','latitude','longitude',
  'state','market_key','timezone','content_origin','ownership_status','claim_status',
  'claimed_by','organizer_id','external_source_url','recurrence_timezone','status','visibility','ticket_status',
];
const SUPPLEMENT_FIELDS = [
  'id','type','banner_image_url','schedule_precision','moment_mode','max_participants','created_at',
  'recurrence_enabled','recurrence_frequency','recurrence_interval','recurrence_by_weekday',
  'recurrence_day_of_month','recurrence_until','recurrence_count','recurrence_timezone',
  'status','visibility','is_active','content_origin',
];
// Exact current canonical directory status/visibility rules, independently
// checked against the supplemental read to fail closed on a stale change.
const PUBLIC_STATUSES = new Set(['approved_unfunded','funded','joinable','active','processing','scheduled']);
function eligible(row) {
  return row?.is_active === true && row.visibility === 'open'
    && PUBLIC_STATUSES.has(row.status) && ['stakeholder_created','imported'].includes(row.content_origin);
}
function project(row,fields) {
  return Object.fromEntries(fields.filter(key => Object.hasOwn(row,key)).map(key => [key,row[key]]));
}
function directory(db) {
  return db.from('view_public_moment_directory').select(PUBLIC_FIELDS.join(','));
}
async function supplement(db,rows) {
  const publicRows = rows.filter(row => row?.id && eligible(row));
  const byId = new Map();
  const ids = [...new Set(publicRows.map(row=>row.id))];
  for (let start=0;start<ids.length;start+=100) {
    const {data,error}=await db.from('moments').select(SUPPLEMENT_FIELDS.join(','))
      .in('id',ids.slice(start,start+100)).eq('is_active',true).eq('visibility','open');
    if(error)throw error;
    if(!Array.isArray(data))throw new Error('Public Moment details unavailable');
    for(const row of data)if(eligible(row))byId.set(row.id,row);
  }
  return publicRows.flatMap(row => {
    const extra=byId.get(row.id);
    // Avoid exposing a record whose publication attributes changed between reads.
    if(!extra || extra.status!==row.status || extra.content_origin!==row.content_origin)return [];
    return [{...project(extra,SUPPLEMENT_FIELDS),...project(row,PUBLIC_FIELDS)}];
  });
}
async function listPublicMoments(db) {
  const {data,error}=await directory(db).order('starts_at',{ascending:true}).limit(500);
  if(error)throw error;
  if(!Array.isArray(data))throw new Error('Public Moment directory unavailable');
  return supplement(db,data);
}
// Postgres UUID permits legacy imported identifiers without RFC version/variant bits.
const UUID_PATTERN=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
async function readPublicMoment(db, identifier) {
  if (typeof identifier!=='string'||!identifier.trim()||identifier.length>300)return null;
  const field=UUID_PATTERN.test(identifier)?'id':'slug';
  let result=await directory(db).eq(field,identifier).limit(2);
  if(result.error)throw result.error;
  if(!Array.isArray(result.data))throw new Error('Public Moment directory unavailable');
  if(field==='slug' && !result.data.length){
    // Preserve ordinary legacy title lookup, but reject ambiguous results.
    const title=identifier.replace(/-/g,' ').replace(/[%_\\]/g,'').trim();
    if(!title)return null;
    result=await directory(db).ilike('title',`%${title}%`).limit(2);
    if(result.error)throw result.error;
    if(!Array.isArray(result.data))throw new Error('Public Moment directory unavailable');
  }
  if(result.data.length!==1)return null;
  const rows=await supplement(db,result.data);
  return rows[0]||null;
}
async function listPublicMomentsByIds(db, identifiers) {
  const ids = [...new Set(identifiers.filter(id => typeof id === 'string' && UUID_PATTERN.test(id)))].slice(0, 100);
  if (!ids.length) return [];
  const {data,error} = await directory(db).in('id', ids).limit(ids.length);
  if (error) throw error;
  if (!Array.isArray(data)) throw new Error('Public Moment directory unavailable');
  const byId = new Map((await supplement(db, data)).map(row => [row.id, row]));
  return ids.flatMap(id => byId.has(id) ? [byId.get(id)] : []);
}
module.exports={listPublicMoments,readPublicMoment,listPublicMomentsByIds,eligible};
