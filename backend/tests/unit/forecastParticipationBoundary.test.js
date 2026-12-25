const express = require('express');
const request = require('supertest');

function makeApp(db, authenticated = true, withIdentity = true) {
  jest.resetModules();
  jest.doMock('../../lib/supabase', () => ({ supabase: db }));
  jest.doMock('../../middleware/auth', () => ({
    requireAuth: (req, res, next) => {
      if (!authenticated) return res.status(401).json({ error: 'Authentication required' });
      req.user = withIdentity ? { id: 'synthetic-member' } : {};
      return next();
    }
  }));
  const app = express();
  app.use('/api/users', require('../../api/users'));
  return app;
}

function database(response) {
  const chain = { select: jest.fn(), eq: jest.fn(), order: jest.fn(), limit: jest.fn() };
  chain.select.mockReturnValue(chain);
  chain.eq.mockReturnValue(chain);
  chain.order.mockReturnValue(chain);
  chain.limit.mockImplementation(() => response instanceof Error ? Promise.reject(response) : Promise.resolve(response));
  return { from: jest.fn(() => chain), chain };
}

beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

test.each([
  ['missing table', { data: null, error: { code: 'PGRST205' } }],
  ['missing schema cache', { data: null, error: { code: '42P01' } }],
  ['empty response', { data: null, error: null }],
  ['unexpected response', { data: {}, error: null }],
  ['rejected connection', new Error('network failure')],
])('returns unavailable instead of fabricated entries: %s', async (_case, result) => {
  const res = await request(makeApp(database(result))).get('/api/users/forecasts');
  expect(res.status).toBe(503);
  expect(res.body).toEqual({
    success: false,
    code: 'FORECAST_PARTICIPATION_UNAVAILABLE',
    error: 'Forecast participation records are temporarily unavailable'
  });
});

test('missing database client does not supply fake records', async () => {
  const res = await request(makeApp(null)).get('/api/users/forecasts');
  expect(res.status).toBe(503);
  expect(res.body.code).toBe('FORECAST_PARTICIPATION_UNAVAILABLE');
});

test.each([[[]], [[{ id: 'synthetic-record' }]]])('returns only the actual verified query response (%j)', async (rows) => {
  const db = database({ data: rows, error: null });
  const res = await request(makeApp(db)).get('/api/users/forecasts');
  expect(res.status).toBe(200);
  expect(res.body).toEqual(rows);
  expect(db.from).toHaveBeenCalledWith('user_forecasts');
  expect(db.chain.eq).toHaveBeenCalledWith('user_id', 'synthetic-member');
  expect(db.chain.limit).toHaveBeenCalledWith(50);
});

test('unauthenticated requests do not access forecast data', async () => {
  const db = database({ data: [], error: null });
  const res = await request(makeApp(db, false)).get('/api/users/forecasts');
  expect(res.status).toBe(401);
  expect(db.from).not.toHaveBeenCalled();
});

test('missing identity does not access forecast data', async () => {
  const db = database({ data: [], error: null });
  const res = await request(makeApp(db, true, false)).get('/api/users/forecasts');
  expect(res.status).toBe(400);
  expect(db.from).not.toHaveBeenCalled();
});


test.each([
  ['missing table', { data: null, error: { code: 'PGRST205' } }],
  ['empty response', { data: null, error: null }],
  ['unexpected response', { data: {}, error: null }],
  ['rejected connection', new Error('network failure')],
])('created history reports unavailable instead of fabricated records: %s', async (_case, result) => {
  const res = await request(makeApp(database(result))).get('/api/users/created-forecasts');
  expect(res.status).toBe(503);
  expect(res.body).toEqual({ success: false, code: 'CREATED_FORECASTS_UNAVAILABLE', error: 'Created forecast records are temporarily unavailable' });
});

test('created history without a database client reports unavailable', async () => {
  const res = await request(makeApp(null)).get('/api/users/created-forecasts');
  expect(res.status).toBe(503);
  expect(res.body.code).toBe('CREATED_FORECASTS_UNAVAILABLE');
});

test.each([[[]], [[{ id: 'synthetic-created-record' }]]])('created history returns only the actual query response (%j)', async (rows) => {
  const db = database({ data: rows, error: null });
  const res = await request(makeApp(db)).get('/api/users/created-forecasts');
  expect(res.status).toBe(200);
  expect(res.body).toEqual(rows);
  expect(db.from).toHaveBeenCalledWith('social_forecasts');
  expect(db.chain.eq).toHaveBeenCalledWith('creator_id', 'synthetic-member');
  expect(db.chain.limit).toHaveBeenCalledWith(50);
});

test.each([[false, true, 401], [true, false, 400]])('created history denies missing identity or authentication before query', async (authenticated, withIdentity, status) => {
  const db = database({ data: [], error: null });
  const res = await request(makeApp(db, authenticated, withIdentity)).get('/api/users/created-forecasts');
  expect(res.status).toBe(status);
  expect(db.from).not.toHaveBeenCalled();
});
