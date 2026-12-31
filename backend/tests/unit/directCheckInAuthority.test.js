const express = require('express');
const request = require('supertest');

const momentId = '11111111-1111-4111-8111-111111111111';
const userId = '22222222-2222-4222-8222-222222222222';
const route = action => '/api/participation/moments/' + momentId + '/' + action;
const participant = (extra = {}) => ({
  id: '33333333-3333-4333-8333-333333333333', moment_id: momentId, user_id: userId,
  status: 'joined', checked_in_at: null, joined_at: '2026-12-31T10:00:00.000Z', ...extra,
});
const paid = { moment_id: momentId, money_source: 'entry', entry_fee_jmd: 2000, reward_pool_jmd: 0, funding_status: 'pending' };

function fixture(options = {}) {
  let row = Object.hasOwn(options, 'row') ? options.row : participant();
  const moment = { id: momentId, is_active: true, status: 'active', content_origin: 'stakeholder_created', title: 'Synthetic Moment', ...options.moment };
  const mut = [];
  const reads = [];
  const db = {
    rpc: jest.fn(async () => ({ data: Object.hasOwn(options, 'offers') ? options.offers : [], error: options.offerError || null })),
    from(table) {
      const filters = {};
      let op = 'read', values;
      const pass = value => Object.entries(filters).every(([key, expected]) => value?.[key] === expected);
      function result() {
        if (op === 'update') {
          mut.push({ table, op, values, filters: { ...filters } });
          if (table !== 'moment_participants') throw new Error('Unexpected update');
          if (options.race) {
            row = options.race === 'checked' ? participant({status:'checked_in',checked_in_at:'2026-12-31T11:00:00.000Z'})
              : participant({status:'cancelled'});
            return { data: null, error: null };
          }
          if (!pass(row)) return { data: null, error: null };
          row = { ...row, ...values };
          return { data: row, error: null };
        }
        if (op === 'insert') {
          mut.push({ table, op, values });
          if (table === 'moment_participants') throw new Error('Check-in must never insert an RSVP');
          return { data: { id: 'synthetic-insert' }, error: null };
        }
        reads.push(table);
        if (table === 'moments') return { data: moment, error: null };
        if (table === 'moment_participants') return { data: pass(row) ? row : null, error: null };
        if (table === 'proof_requirements') return { data: options.requirements || [], error: null };
        if (table === 'moment_economics') return { data: options.economy || null, error: options.economyError || null };
        return { data: null, error: null };
      }
      const builder = {
        select() { return builder; }, eq(k, v) { filters[k] = v; return builder; },
        is(k, v) { filters[k] = v; return builder; }, order() { return builder; },
        limit() { return builder; },
        update(value) { op = 'update'; values = value; return builder; },
        insert(value) { op = 'insert'; values = value; return builder; },
        maybeSingle: async () => result(), single: async () => result(),
        then: (resolve, reject) => Promise.resolve().then(result).then(resolve, reject),
      };
      return builder;
    }
  };
  const quote = { object_type:'moment',object_id:momentId,access_type:'join',allowed:true,raw_key_cost:0,final_key_cost:0,...options.quote };
  const calls = {
    pulse: { recalculateMomentPulse: jest.fn(async () => ({})), getParticipationEligibility: jest.fn(async () => ({ can_join: true })) },
    share: { recordVerifiedAction: jest.fn(async () => null) },
    attribution: { recordMissionVerification: jest.fn(async () => null) },
    creator: { recordCreatorLedgerEntry: jest.fn(async () => null) },
    key: { getAccessQuote: jest.fn(async () => Object.hasOwn(options, 'quoteNull') ? null : quote), consumeAccess: jest.fn() },
    economy: { getMomentEconomy: jest.fn(), recordEntryPayment: jest.fn() },
    pieces: { awardMomentCheckIn: jest.fn(async () => []) },
    push: { trackPromoPushEvent: jest.fn(async () => null) },
    memory: { issueMemoryForMoment: jest.fn(async () => null) },
    offers: { issueForEvent: jest.fn(async () => null) },
    growth: { recordEvent: jest.fn(async () => null) },
    master: { recordVerifiedFreeProof: jest.fn(async () => null) },
    demand: { recordEvent: jest.fn(async () => null) },
    experience: { recordVerifiedAction: jest.fn(async () => null) },
    world: { consequenceFromCheckIn: jest.fn(() => null) },
    promoCard: { recordEligibleReturn: jest.fn(async () => null) },
    crew: { getMyCrew: jest.fn(async () => null) },
    proof: { submitProofSubmission: jest.fn(async () => ({ id:'pending-proof' })) },
  };
  jest.resetModules();
  jest.doMock('../../lib/supabase', () => ({ supabase: db }));
  jest.doMock('../../middleware/auth', () => ({
    requireAuth(req,res,next) {
      if (req.headers.authorization !== 'Bearer synthetic') return res.status(401).json({error:'Authentication required'});
      req.user = { id: userId }; return next();
    }
  }));
  const mocks = {
    pulseService:'pulse', promoShareService:'share', missionAttributionService:'attribution',
    creatorEconomicsService:'creator', accessRulesService:'key', momentEconomyService:'economy',
    pieceEarningService:'pieces', promoPushTrackingService:'push', memoryService:'memory',
    offerService:'offers', growthOperatingService:'growth', masterKeyService:'master',
    demandEventService:'demand', peopleExperienceService:'experience', worldLayer:'world',
    promoCardReturnService:'promoCard', worldCrewService:'crew', proofService:'proof',
  };
  for (const [name, key] of Object.entries(mocks)) jest.doMock('../../services/' + name, () => calls[key]);
  jest.doMock('../../services/impactService', () => ({}));
  const app = express();
  app.use(express.json());
  // Actual public router and actual core handler, not mocked route.
  app.use('/api/participation', require('../../api/participation'));
  const post = (action='checkin', body={}) => request(app).post(route(action)).set('Authorization','Bearer synthetic').send(body);
  return { app, mut, reads, post, calls, db };
}

function noConsequences(f) {
  expect(f.calls.share.recordVerifiedAction).not.toHaveBeenCalled();
  expect(f.calls.pieces.awardMomentCheckIn).not.toHaveBeenCalled();
  expect(f.calls.push.trackPromoPushEvent).not.toHaveBeenCalled();
  expect(f.calls.memory.issueMemoryForMoment).not.toHaveBeenCalled();
  expect(f.calls.offers.issueForEvent).not.toHaveBeenCalled();
  expect(f.calls.demand.recordEvent).not.toHaveBeenCalled();
  expect(f.calls.master.recordVerifiedFreeProof).not.toHaveBeenCalled();
  expect(f.calls.promoCard.recordEligibleReturn).not.toHaveBeenCalled();
  expect(f.calls.experience.recordVerifiedAction).not.toHaveBeenCalled();
  expect(f.calls.key.consumeAccess).not.toHaveBeenCalled();
  expect(f.calls.economy.recordEntryPayment).not.toHaveBeenCalled();
}

test('authentication precedes all privileged queries', async () => {
  const f = fixture();
  expect((await request(f.app).post(route('checkin'))).status).toBe(401);
  expect(f.reads).toEqual([]); expect(f.mut).toEqual([]); noConsequences(f);
});

test('an RSVP-less direct check-in cannot implicitly join even when pulse capacity permits', async () => {
  const f = fixture({row:null});
  const res = await f.post('checkin',{metadata:{participant_status:'joined',reviewer_id:'spoof',proof_submission_id:'spoof'}});
  expect(res.status).toBe(409); expect(res.body.code).toBe('RSVP_REQUIRED');
  expect(f.mut).toEqual([]); expect(f.calls.pulse.getParticipationEligibility).not.toHaveBeenCalled();
  noConsequences(f);
});

test.each(['cancelled','refunded','declined','unknown'])('ineligible RSVP status %s does not mutate or issue', async status => {
  const f = fixture({row:participant({status})});
  const res = await f.post(); expect(res.status).toBe(409); expect(res.body.code).toBe('PARTICIPATION_NOT_ELIGIBLE');
  expect(f.mut).toEqual([]); noConsequences(f);
});

test.each([
  {economy:paid,row:participant({entry_paid_jmd:2000,entry_payment_reference:'caller-reference'})},
  {quote:{raw_key_cost:5,final_key_cost:0,already_unlocked:true}},
  {quote:{raw_key_cost:0,final_key_cost:3}},
  {offers:[{kind:'paid',price_jmd:2000,unavailable:true}]},
  {offers:[{kind:'gate',price_jmd:0,unavailable:false}]},
  {offers:[{kind:'ticket',price_jmd:2000}]},
  {moment:{paid_admission_jmd:2000}},
  {offers:[{kind:'unknown_admission',price_jmd:0}]},
  {economy:{...paid,money_source:'host',entry_fee_jmd:0,reward_pool_jmd:100,funding_status:'pending'}},
  {quote:{allowed:false,denial_reason:'tier_required'}},
  {quoteNull:true},
  {offers:null},
  {offerError:{message:'offer lookup failure'}},
  {economyError:{message:'economy lookup failure'}},
])('uncertain or gated admission fails closed even with a nominal RSVP %#', async options => {
  const f = fixture(options);
  const res = await f.post(); expect(res.status).toBe(409); expect(res.body.code).toBe('CHECKIN_ADMISSION_REVIEW_REQUIRED');
  expect(f.mut).toEqual([]); noConsequences(f);
});

test('valid free joined participation checks in once, and callers cannot attach trusted attribution or proof', async () => {
  const f = fixture({offers:[{kind:'purchase',price_jmd:500}], quote:{rule_id:'free-tier',already_unlocked:true}});
  const res = await f.post('checkin',{evidence_url:'https://spoof.invalid/proof',metadata:{reviewer_id:'spoof',source_content_id:'spoof',source_mission_id:'spoof',proof_submission_id:'spoof',referrer_id:'spoof',campaign_id:'spoof',proof_verified:false,moment_id:'spoof'}});
  expect(res.status).toBe(200); expect(res.body.verification_status).toBe('verified');
  expect(f.mut.filter(m => m.table === 'moment_participants')).toEqual([
    expect.objectContaining({op:'update',filters:{id:participant().id,moment_id:momentId,user_id:userId,status:'joined',checked_in_at:null}}),
  ]);
  expect(f.calls.memory.issueMemoryForMoment).toHaveBeenCalledWith(expect.objectContaining({reviewerId:null,proofSubmissionId:null,metadata:expect.not.objectContaining({reviewer_id:'spoof'})}));
  expect(f.calls.attribution.recordMissionVerification).not.toHaveBeenCalled();
  expect(f.calls.creator.recordCreatorLedgerEntry).not.toHaveBeenCalled();
  expect(f.calls.experience.recordVerifiedAction).toHaveBeenCalledWith(expect.objectContaining({referrerId:null,campaignId:null}));
  expect(f.calls.master.recordVerifiedFreeProof).toHaveBeenCalledWith(expect.objectContaining({sourceType:'participation_verification',sourceId:momentId+':'+userId+':verified'}));
  expect(f.calls.key.consumeAccess).not.toHaveBeenCalled();
  expect(f.calls.economy.recordEntryPayment).not.toHaveBeenCalled();
  const next = await f.post();
  expect(next.status).toBe(200); expect(next.body.already_checked_in).toBe(true);
  expect(next.body.reward).toBeNull(); expect(next.body.memory).toBeNull();
  expect(f.mut.filter(m => m.table === 'moment_participants')).toHaveLength(1);
  expect(f.calls.memory.issueMemoryForMoment).toHaveBeenCalledTimes(1);
});

test('existing operator-recorded attendance is returned without attempting another reward', async () => {
  const f = fixture({row:participant({status:'checked_in',checked_in_at:'2026-12-31T11:00:00.000Z'}),economy:paid,quote:{raw_key_cost:5,already_unlocked:true}});
  const res = await f.post(); expect(res.status).toBe(200); expect(res.body.already_checked_in).toBe(true);
  expect(f.mut).toEqual([]); expect(f.calls.key.getAccessQuote).not.toHaveBeenCalled(); noConsequences(f);
});

test.each(['checked','cancelled'])('concurrent %s transition must not resume rewards from stale row', async race => {
  const f = fixture({race});
  const res = await f.post();
  if (race === 'checked') { expect(res.status).toBe(200); expect(res.body.already_checked_in).toBe(true); }
  else { expect(res.status).toBe(409); expect(res.body.code).toBe('PARTICIPATION_CHANGED'); }
  expect(f.mut).toHaveLength(1); noConsequences(f);
});

test('external and required-proof boundaries still run before any check-in processing', async () => {
  let f = fixture({moment:{content_origin:'imported',ownership_status:'unclaimed',claim_status:'unclaimed'}});
  let res = await f.post(); expect(res.status).toBe(409); expect(res.body.code).toBe('EXTERNAL_MOMENT_NOT_AUTHORIZED');
  expect(f.mut).toEqual([]); noConsequences(f);
  f = fixture({requirements:[{id:'required',requirement_type:'venue_qr',is_required:true}]});
  res = await f.post(); expect(res.status).toBe(409); expect(res.body.code).toBe('PROOF_SUBMISSION_REQUIRED');
  expect(f.mut).toEqual([]); noConsequences(f);
});

test('existing proof submission remains pending and never issues check-in consequences', async () => {
  const f = fixture({requirements:[{id:'required',requirement_type:'venue_qr',is_required:true}]});
  const res = await f.post('complete',{proof_bundle:{proof_code:'synthetic-code'}});
  expect(res.status).toBe(201); expect(res.body.checkin.verification_status).toBe('pending');
  expect(f.calls.proof.submitProofSubmission).toHaveBeenCalledTimes(1);
  expect(f.mut.filter(m=>m.table==='moment_participants')).toEqual([]);
  expect(f.calls.memory.issueMemoryForMoment).not.toHaveBeenCalled();
  expect(f.calls.pieces.awardMomentCheckIn).not.toHaveBeenCalled();
});
