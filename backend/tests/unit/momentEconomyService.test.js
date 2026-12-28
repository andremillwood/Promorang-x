function createSupabaseMock(inserts) {
  return {
    from(table) {
      return {
        insert(payload) {
          inserts.push({ table, payload });
          return {
            select() {
              return {
                single: async () => {
                  if (table === 'moments') {
                    return { data: { id: 'moment-1', ...payload }, error: null };
                  }
                  if (table === 'moment_economics') {
                    return { data: { id: 'economy-1', ...payload }, error: null };
                  }
                  return { data: payload, error: null };
                },
              };
            },
          };
        },
      };
    },
  };
}

function basePayload(overrides = {}) {
  return {
    title: 'Launch test moment',
    description: 'A test moment used to verify proof type normalization.',
    category: 'community',
    location: '22 Barbican Road',
    starts_at: '2026-09-07T21:00:00.000Z',
    money_source: 'host',
    reward_pool_jmd: 0,
    total_funded_jmd: 0,
    moves: [
      {
        title: 'Check in and prove attendance',
        proof_type: 'code',
        reward_amount_jmd: 0,
        max_completions: 10,
      },
    ],
    payout_rules: [
      {
        rule_type: 'per_action',
        amount_jmd: 0,
        cap_jmd: 0,
      },
    ],
    ...overrides,
  };
}

describe('momentEconomyService', () => {
  beforeEach(() => {
    jest.resetModules();
    delete global.supabase;
  });

  afterEach(() => {
    delete global.supabase;
  });

  it('stores AMI enum proof types on moments while keeping move proof types lowercase', async () => {
    const inserts = [];
    global.supabase = createSupabaseMock(inserts);
    const { createMomentWithEconomy } = require('../../services/momentEconomyService');

    await createMomentWithEconomy('user-1', basePayload({ proof_type: 'QR' }));

    const momentInsert = inserts.find((insert) => insert.table === 'moments');
    const moveInsert = inserts.find((insert) => insert.table === 'moment_moves');

    expect(momentInsert.payload.proof_type).toBe('QR');
    expect(moveInsert.payload[0].proof_type).toBe('code');
  });

  it('maps legacy lowercase moment proof values to the AMI enum', async () => {
    const inserts = [];
    global.supabase = createSupabaseMock(inserts);
    const { createMomentWithEconomy } = require('../../services/momentEconomyService');

    await createMomentWithEconomy('user-1', basePayload({ proof_type: 'code' }));

    const momentInsert = inserts.find((insert) => insert.table === 'moments');

    expect(momentInsert.payload.proof_type).toBe('Code');
  });

  it('stores live Screenshot/Share/Link on moments and lowercase photo/link on moves', async () => {
    const inserts = [];
    global.supabase = createSupabaseMock(inserts);
    const { createMomentWithEconomy } = require('../../services/momentEconomyService');

    await createMomentWithEconomy('user-1', basePayload({
      proof_type: 'screenshot',
      moves: [
        {
          title: 'Share a screenshot of the drop',
          proof_type: 'Screenshot',
          reward_amount_jmd: 0,
          max_completions: 10,
        },
      ],
    }));

    const momentInsert = inserts.find((insert) => insert.table === 'moments');
    const moveInsert = inserts.find((insert) => insert.table === 'moment_moves');

    expect(momentInsert.payload.proof_type).toBe('Screenshot');
    expect(moveInsert.payload[0].proof_type).toBe('photo');
  });

  it('maps Share and Link product types to the live mechanic enum without collapsing them', async () => {
    const inserts = [];
    global.supabase = createSupabaseMock(inserts);
    const { createMomentWithEconomy } = require('../../services/momentEconomyService');

    await createMomentWithEconomy('user-1', basePayload({
      proof_type: 'share',
      moves: [
        {
          title: 'Share the drop',
          proof_type: 'Share',
          reward_amount_jmd: 0,
          max_completions: 10,
        },
      ],
    }));

    let momentInsert = inserts.find((insert) => insert.table === 'moments');
    let moveInsert = inserts.find((insert) => insert.table === 'moment_moves');
    expect(momentInsert.payload.proof_type).toBe('Share');
    expect(moveInsert.payload[0].proof_type).toBe('photo');

    inserts.length = 0;
    await createMomentWithEconomy('user-1', basePayload({
      proof_type: 'Link',
      moves: [
        {
          title: 'Paste the completed-action URL',
          proof_type: 'link',
          reward_amount_jmd: 0,
          max_completions: 10,
        },
      ],
    }));

    momentInsert = inserts.find((insert) => insert.table === 'moments');
    moveInsert = inserts.find((insert) => insert.table === 'moment_moves');
    expect(momentInsert.payload.proof_type).toBe('Link');
    expect(moveInsert.payload[0].proof_type).toBe('link');
  });

  it('keeps Promorang-backed reward pools pending until allocation is funded', async () => {
    const inserts = [];
    global.supabase = createSupabaseMock(inserts);
    const { createMomentWithEconomy } = require('../../services/momentEconomyService');

    await createMomentWithEconomy('user-1', basePayload({
      money_source: 'platform',
      reward_pool_jmd: 1000,
      total_funded_jmd: 0,
      moves: [
        {
          title: 'Check in and prove attendance',
          proof_type: 'code',
          reward_amount_jmd: 100,
          max_completions: 10,
        },
      ],
      payout_rules: [
        {
          rule_type: 'per_action',
          amount_jmd: 100,
          cap_jmd: 1000,
        },
      ],
    }));

    const momentInsert = inserts.find((insert) => insert.table === 'moments');
    const economyInsert = inserts.find((insert) => insert.table === 'moment_economics');

    expect(momentInsert.payload.status).toBe('funding');
    expect(economyInsert.payload.money_source).toBe('platform');
    expect(economyInsert.payload.funding_status).toBe('pending');
    expect(economyInsert.payload.total_funded_jmd).toBe(0);
  });
});

describe('Moment money provenance hold', () => {
  beforeEach(() => { jest.resetModules(); global.supabase = {from: jest.fn(() => {throw new Error('DB access forbidden in hold fixture')})}; });
  afterEach(() => { delete global.supabase; });
  test.each(['addFunding','confirmMomentPayment','createMomentPaymentIntent'])('%s holds before database access', async method => {
    const svc = require('../../services/momentEconomyService');
    await expect(svc[method]({momentId:'fixture',userId:'fixture',amountJmd:100,paymentReference:'made-up'}))
      .rejects.toMatchObject({code:'NAMED_PAYMENT_RECONCILIATION_REQUIRED',statusCode:503});
    expect(global.supabase.from).not.toHaveBeenCalled();
  });
  test('named webhook holds even with missing identity; unrelated payment ignored', async () => {
    const svc = require('../../services/momentEconomyService');
    await expect(svc.confirmStripeMomentPaymentIntent({metadata:{economy_flow:'moment_economy_v1'}})).rejects.toMatchObject({statusCode:503});
    await expect(svc.confirmStripeMomentPaymentIntent({metadata:{type:'ticket_payment'}})).resolves.toEqual({handled:false,reason:'not_moment_economy_payment'});
    expect(global.supabase.from).not.toHaveBeenCalled();
  });
  test.each([
    {total_funded_jmd:10,funding_reference:'unverified'},
    {total_funded_gems:10},
    {initial_funding_jmd:10,total_funded_jmd:undefined},
    {moves:[{title:'Unfunded reward',proof_type:'code',reward_amount_jmd:10,max_completions:2}]},
  ])('blocks fabricated funding or zero-pool positive liability before creating records: %j', async override => {
    const svc = require('../../services/momentEconomyService');
    await expect(svc.createMomentWithEconomy('synthetic-user',basePayload(override))).rejects.toMatchObject({statusCode:503});
    expect(global.supabase.from).not.toHaveBeenCalled();
  });
});

describe('Paid-entry containment preserves free entry', () => {
  beforeEach(() => jest.resetModules());
  afterEach(() => delete global.supabase);
  test.each([['entry',100,true],['hybrid',100,true],['hybrid',0,false],['host',0,false]])('money source %s fee %s held=%s',async(source,fee,held)=>{
    const write=jest.fn(()=>{throw new Error('unexpected write')});
    global.supabase={from:jest.fn(table=>({
      select:()=>({eq:()=>({
        maybeSingle:async()=>({data:{money_source:source,entry_fee_jmd:fee},error:null}),
        order:async()=>({data:[],error:null})
      })}),insert:write,update:write
    }))};
    const svc=require('../../services/momentEconomyService');
    const result=svc.recordEntryPayment({momentId:'00000000-0000-4000-8000-000000000004',userId:'fixture',amountJmd:100,reference:'unverified'});
    if(held)await expect(result).rejects.toMatchObject({statusCode:503,code:'NAMED_PAYMENT_RECONCILIATION_REQUIRED'});
    else await expect(result).resolves.toBeNull();
    expect(write).not.toHaveBeenCalled();
    expect(global.supabase.from).toHaveBeenCalledTimes(4);
  });
});
