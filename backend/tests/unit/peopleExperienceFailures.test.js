jest.mock('../../services/offerService', () => ({ createOffer: jest.fn(), directClaim: jest.fn() }));
const offers = require('../../services/offerService');
const { createPeopleExperienceService } = require('../../services/peopleExperienceService');

function database(drop) {
  const writes = [];
  return {
    writes,
    rpc() { return Promise.resolve({ data: null, error: new Error('Out of stock') }); },
    from(table) {
      const result = { data: table === 'community_drops' ? drop : null, error: null };
      for (const method of ['select', 'eq', 'maybeSingle', 'single']) result[method] = () => result;
      for (const method of ['insert', 'update', 'upsert']) result[method] = (value) => {
        writes.push({ table, method, value });
        return result;
      };
      return result;
    },
  };
}

beforeEach(() => jest.resetAllMocks());

test('failed issuance does not claim, decrement inventory or record activity', async () => {
  const db = database({ id: 'drop-1', creator_id: 'owner-1', offer_id: 'offer-1', status: 'active', remaining: 1 });
  await expect(createPeopleExperienceService(db).claimDrop('member-1', 'perk')).rejects.toThrow('Out of stock');
  expect(db.writes).toEqual([]);
});

test('failed offer creation cannot publish a drop without its fulfillment record', async () => {
  const db = database(null);
  offers.createOffer.mockRejectedValue(new Error('Distribution unavailable'));
  await expect(createPeopleExperienceService(db).createDrop('owner-1', { title: 'Entry', kind: 'free_entry' })).rejects.toThrow('Distribution unavailable');
  expect(db.writes).toEqual([]);
});

test('failed inventory creation cannot bypass offer distribution creation', async () => {
  const db = database(null);
  offers.createOffer.mockRejectedValue(new Error('Distribution unavailable'));
  await expect(createPeopleExperienceService(db).provideInventory('owner-1', { title: 'Entry', quantity: 2 })).rejects.toThrow('Distribution unavailable');
  expect(db.writes).toEqual([]);
});

test('nearby includes merchant inventory even before a drop exists', async () => {
  const offer = {
    id: 'offer-9',
    title: 'First drink',
    status: 'active',
    fulfillment_type: 'merchant_validation',
    owner_user_id: 'merchant-1',
    quantity_total: 10,
    quantity_reserved: 0,
    quantity_redeemed: 0,
  };
  const db = {
    from(table) {
      const result = {
        data: table === 'offers' ? [offer] : table === 'community_drops' ? [] : null,
        error: null,
      };
      for (const method of ['select', 'eq', 'in', 'not', 'order', 'limit', 'maybeSingle']) {
        result[method] = () => result;
      }
      return result;
    },
  };
  const nearby = await createPeopleExperienceService(db).getNearbyBenefits();
  expect(nearby).toHaveLength(1);
  expect(nearby[0].offerId).toBe('offer-9');
  expect(nearby[0].title).toBe('First drink');
  expect(nearby[0].dropSlug).toBe(null);
});

test('nearby keeps Kingston locals and anywhere drops, not another city venue', async () => {
  const offers = [
    {
      id: 'offer-kgn',
      title: 'First drink',
      status: 'active',
      fulfillment_type: 'merchant_validation',
      owner_user_id: 'merchant-1',
      metadata: { city: 'Kingston', city_slug: 'kingston' },
      quantity_total: 10,
      quantity_reserved: 0,
      quantity_redeemed: 0,
    },
    {
      id: 'offer-mia',
      title: 'Wynwood pour',
      status: 'active',
      fulfillment_type: 'merchant_validation',
      owner_user_id: 'merchant-2',
      metadata: { city: 'Miami', city_slug: 'miami' },
      quantity_total: 10,
      quantity_reserved: 0,
      quantity_redeemed: 0,
    },
    {
      id: 'offer-dsp',
      title: 'Pre-save on Spotify',
      status: 'active',
      fulfillment_type: 'automatic',
      owner_user_id: 'brand-1',
      metadata: { availability: 'anywhere', surface: 'release' },
      quantity_total: 50,
      quantity_reserved: 0,
      quantity_redeemed: 0,
    },
  ];
  const db = {
    from(table) {
      const result = {
        data: table === 'offers' ? offers : table === 'community_drops' ? [] : null,
        error: null,
      };
      for (const method of ['select', 'eq', 'in', 'not', 'order', 'limit', 'maybeSingle']) {
        result[method] = () => result;
      }
      return result;
    },
  };
  const nearby = await createPeopleExperienceService(db).getNearbyBenefits({
    city: 'Kingston',
    citySlug: 'kingston',
    countryCode: 'JM',
  });
  expect(nearby.map((row) => row.offerId)).toEqual(['offer-kgn', 'offer-dsp']);
  expect(nearby.find((row) => row.offerId === 'offer-dsp').availability).toBe('anywhere');
});

test('createDrop stores the host moment on drop attribution with a canonical active offer', async () => {
  const id='00000000-0000-0000-0002-000000000024';
  const offer={id,title:'Canonical door perk',owner_user_id:'host-1',owner_type:'merchant',status:'active',starts_at:'2020-01-01',ends_at:null,quantity_total:5,quantity_reserved:0,quantity_redeemed:0,per_user_limit:1,reward_type:'experience'};
  const distribution={id:'direct',offer_id:id,channel:'direct',is_active:true,source_id:null,qualification_rules:{},allocation_limit:3,allocation_count:0};
  const db = database({ id: 'drop-1', slug: 'door-perk', creator_id: 'host-1', title: 'Door perk' });
  const originalFrom=db.from.bind(db);
  db.from=(table)=>{
   if(table==='offers'||table==='offer_distributions'){
    const q={data:table==='offers'?offer:[distribution],error:null};
    for(const m of ['select','eq','in','order','maybeSingle'])q[m]=()=>q;
    return q;
   }
   return originalFrom(table);
  };
  await createPeopleExperienceService(db).createDrop('host-1', {
    title: 'Untrusted title',
    offerId: id,
    momentId: 'moment-4',
  });
  const inserted = db.writes.find((row) => row.table === 'community_drops' && row.method === 'insert');
  expect(inserted.value.attribution.moment_id).toBe('moment-4');
  expect(inserted.value.offer_id).toBe(id);
  expect(inserted.value.title).toBe('Canonical door perk');
  expect(inserted.value.remaining).toBe(3);
});

test('Scene creation keeps the Promise and audience in metadata and never assumes a country', async () => {
  const writes = [];
  const db = {
    from(table) {
      const result = { data: null, error: null };
      for (const method of ['select', 'eq', 'in', 'order', 'limit', 'maybeSingle', 'single']) result[method] = () => result;
      result.insert = (value) => {
        writes.push({ table, value });
        result.data = table === 'scenes' ? { id: 'scene-1', ...value } : null;
        return result;
      };
      result.upsert = () => result;
      return result;
    },
  };
  const result = await createPeopleExperienceService(db).startCommunity('person-1', {
    name: '  Night walks  ', description: 'Walk together', city: 'Lisboa', promise: 'Find a walk worth taking', audience: 'Night walkers',
  });
  expect(result.scene).toMatchObject({ title: 'Night walks', country: null, city: 'Lisboa', metadata: { tagline: 'Find a walk worth taking', audience: 'Night walkers' } });
  expect(writes.filter((row) => row.table === 'scenes')).toHaveLength(1);
});

test('Scene creation rejects whitespace-only names before writing', async () => {
  const db = database(null);
  await expect(createPeopleExperienceService(db).startCommunity('person-1', { name: '   ' })).rejects.toThrow();
  expect(db.writes).toEqual([]);
});

test('Scene wants use the existing demand semantics with zero support', async () => {
  const db = database(null);
  await createPeopleExperienceService(db).createAsk('person-1', { question: 'A night walk?', sceneId: 'scene-1', kind: 'demand' });
  const write = db.writes.find((row) => row.table === 'discovery_questions');
  expect(write.value).toMatchObject({ scene_id: 'scene-1', semantic_kind: 'demand', origin_user_id: 'person-1', total_votes: 0, status: 'active' });
});
