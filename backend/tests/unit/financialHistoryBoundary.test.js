const express = require('express');
const request = require('supertest');
const actor = 'synthetic-member';
function app(db, authenticated = true, identity = actor) {
  jest.resetModules();
  jest.doMock('../../lib/supabase', () => ({ supabase: db }));
  jest.doMock('../../middleware/auth', () => ({ requireAuth: (req, res, next) => {
    if (!authenticated) return res.status(401).json({ error: 'Authentication required' });
    req.user = { id: identity }; return next();
  }}));
  const instance = express(); instance.use('/api/users', require('../../api/users')); return instance;
}
function database(response) {
  const result = () => response instanceof Error ? Promise.reject(response) : Promise.resolve(response);
  const query = { select: jest.fn(), eq: jest.fn(), order: jest.fn(), limit: jest.fn(), then: (resolve, reject) => result().then(resolve, reject) };
  query.select.mockReturnValue(query); query.eq.mockReturnValue(query); query.order.mockReturnValue(query); query.limit.mockImplementation(result);
  return { from: jest.fn(() => query), query };
}
const aliases = [['wallets','wallets'],['me/wallets','wallets'],['transactions','transaction_history'],['me/transactions','transaction_history']];
beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());
describe.each(aliases)('%s', (route, relation) => {
  const url = `/api/users/${route}`;
  test.each([null, {}, { data: null }, { data: {}, error: null }, { data: [], error: {code:'PGRST205'} }, new Error('network')])('unavailable result never becomes demo evidence', async result => {
    const response = await request(app(database(result))).get(url); expect(response.status).toBe(503); expect(response.body.success).toBe(false); expect(response.body).not.toHaveProperty('balance');
  });
  test('missing database fails closed', async () => { expect((await request(app(null)).get(url)).status).toBe(503); });
  test('genuine empty remains empty', async () => { const db = database({data:[],error:null});const r=await request(app(db)).get(url);expect(r.status).toBe(200);expect(r.body).toEqual([]);expect(db.from).toHaveBeenCalledWith(relation);expect(db.query.eq).toHaveBeenCalledWith('user_id',actor); });
  test('actual amount preserved, never invent settlement', async () => { const source={id:'fixture',user_id:actor,amount:0,balance:0,currency:'points'};const r=await request(app(database({data:[source],error:null}))).get(url);expect(r.status).toBe(200);expect(r.body[0]).toMatchObject(source);if(relation==='transaction_history')expect(r.body[0]).toMatchObject({status:'recorded',currency_type:'points'}); });
  test('unexpected cross-member results fail closed', async () => { const r=await request(app(database({data:[{id:'other',user_id:'unrelated'}],error:null}))).get(url);expect(r.status).toBe(503); });
  test('missing authentication does not query', async () => {const db=database({data:[],error:null});expect((await request(app(db,false)).get(url)).status).toBe(401);expect(db.from).not.toHaveBeenCalled();});
  test('missing identity does not query', async () => {const db=database({data:[],error:null});expect((await request(app(db,true,null)).get(url)).status).toBe(400);expect(db.from).not.toHaveBeenCalled();});
  test('demo configuration cannot return invented records', async () => {const key=relation==='wallets'?'USE_DEMO_WALLETS':'USE_DEMO_TRANSACTIONS';const prior=process.env[key];process.env[key]='true';try{const db=database({data:[],error:null});expect((await request(app(db)).get(url)).status).toBe(503);expect(db.from).not.toHaveBeenCalled();}finally{if(prior===undefined)delete process.env[key];else process.env[key]=prior;}});
});
