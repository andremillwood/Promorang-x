const { spawnSync } = require('node:child_process');
const path = require('node:path');

test('public-only preview boots without privileged configuration and fails integrations closed', () => {
  const backend = path.resolve(__dirname, '../..');
  const script = `
    const assert = require('node:assert/strict');
    const express = require('express');
    const request = require('supertest');
    const calls = [];
    global.fetch = async (input, options) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      calls.push(url);
      assert.ok(url.startsWith('https://preview.invalid/rest/v1/offers?'), 'unexpected external request');
      assert.equal((options?.method || 'GET').toUpperCase(), 'GET');
      return new Response('[]', {status: 200, headers: {'content-type':'application/json'}});
    };
    (async () => {
      const app = require('./api/index');
      assert.equal((await request(app).get('/api/health')).status, 200);
      assert.equal((await request(app).get('/api/commerce/store-benefits/not-a-uuid')).status, 400);
      const empty = await request(app).get('/api/commerce/store-benefits/00000000-0000-4000-8000-000000000001');
      assert.equal(empty.status, 200);
      assert.ok(Array.isArray(empty.body.benefits));
      assert.deepEqual(empty.body.benefits, []);
      assert.equal(calls.length, 1);
      const integrations = express(); integrations.use('/api/integrations', require('./api/integrations'));
      assert.equal((await request(integrations).get('/api/integrations/shopify/callback?code=fake&shop=example.invalid&state=fake')).status, 503);
      assert.equal(calls.length, 1);
      process.exit(0);
    })().catch(err => { console.error(err.message); process.exit(1); });
  `;
  const env = { PATH: process.env.PATH, NODE_ENV:'test', VERCEL:'1', SUPABASE_URL:'https://preview.invalid', SUPABASE_PUBLISHABLE_KEY:'test.'+Buffer.from(JSON.stringify({role:'anon'})).toString('base64url')+'.test' };
  const result = spawnSync(process.execPath, ['-e',script], { cwd:backend, env, encoding:'utf8',timeout:20000 });
  if(result.status !== 0) throw new Error('Credential-free preview boot failed: '+result.stderr+' '+result.stdout);
});
