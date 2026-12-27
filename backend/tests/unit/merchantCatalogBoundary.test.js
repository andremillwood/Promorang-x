const express = require('express');
const request = require('supertest');
const mockFrom = jest.fn();
let mockUser = 'owner-a';
jest.mock('../../lib/supabase', () => ({ supabase: { from: mockFrom } }));
jest.mock('../../services/merchantSalesService', () => ({}));
jest.mock('../../middleware/auth', () => ({ requireAuth: (req, res, next) => {
    if (!mockUser) return res.sendStatus(401);
    req.user = { id: mockUser }; next();
} }));
const app = express();
app.use(express.json());
app.use('/merchant', require('../../api/merchant'));
const fixture = { id: 'product-a', merchant_id: 'owner-a', name: 'Fixture', cost_price: 5 };
let calls;
beforeEach(() => {
    mockUser = 'owner-a'; calls = [];
    jest.spyOn(console, 'error').mockImplementation(() => {});
    mockFrom.mockImplementation(table => {
        const entry = { table, filters: [], update: null }; calls.push(entry);
        const chain = {
            select: () => chain,
            eq: (...args) => { entry.filters.push(args); return chain; },
            update: value => { entry.update = value; return chain; },
            order: () => chain,
            limit: value => { entry.limit = value; return chain; },
            maybeSingle: async () => ({ data: entry.filters.every(([k,v]) => fixture[k] === v) ? fixture : null, error: null }),
            single: async () => ({ data: { ...fixture, ...entry.update }, error: null }),
            then: (resolve, reject) => Promise.resolve({ data: [{ product_id: 'product-a', change_type: 'restock' }], error: null }).then(resolve,reject),
        };
        return chain;
    });
});
afterEach(() => { jest.restoreAllMocks(); mockFrom.mockReset(); });

test('owner detail lookup is scoped to authenticated owner', async () => {
    const r = await request(app).get('/merchant/products/product-a');
    expect(r.status).toBe(200); expect(r.body.id).toBe('product-a');
    expect(calls[0].filters).toEqual([['id','product-a'],['merchant_id','owner-a']]);
});
test('cross-owner detail is indistinguishable from missing product', async () => {
    mockUser = 'owner-b';
    const r = await request(app).get('/merchant/products/product-a');
    expect(r.status).toBe(404); expect(r.body).toEqual({error:'Product not found'});
});
test('cross-owner inventory log request never queries logs', async () => {
    mockUser = 'owner-b';
    const r = await request(app).get('/merchant/products/product-a/inventory-logs');
    expect(r.status).toBe(404); expect(calls.map(c=>c.table)).toEqual(['merchant_products']);
});
test('owner inventory log request verifies owner and bounds query', async () => {
    const r = await request(app).get('/merchant/products/product-a/inventory-logs?limit=10');
    expect(r.status).toBe(200); expect(calls[0].filters).toContainEqual(['merchant_id','owner-a']);
    expect(calls[1]).toMatchObject({table:'merchant_inventory_logs',filters:[['product_id','product-a']],limit:10});
});
test.each(['0','101','abc','1.5'] )('invalid inventory limit %s performs no queries', async (limit) => {
    expect((await request(app).get('/merchant/products/product-a/inventory-logs?limit='+limit)).status).toBe(422);
    expect(mockFrom).not.toHaveBeenCalled();
});
test.each(['merchant_id','id','organization_id','venue_id','linked_moment_id','total_sales','revenue_generated','total_redemptions','metadata','auto_redeem_on_participation','is_active','currency'])('rejects client-supplied protected field %s before service-role write', async (field) => {
    const r = await request(app).patch('/merchant/products/product-a').send({name:'New name',[field]:'tamper'});
    expect(r.status).toBe(422); expect(mockFrom).not.toHaveBeenCalled();
});
test('existing editor fields preserve legacy price and stock normalization', async () => {
    const r = await request(app).patch('/merchant/products/product-a').send({name:'New name',price_usd:12,inventory_count:3});
    expect(r.status).toBe(200);
    expect(calls[0].update).toEqual({name:'New name',price_usd:12,price:12,inventory_count:3,inventory_quantity:3});
    expect(calls[0].filters).toEqual([['id','product-a'],['merchant_id','owner-a']]);
});
test('unauthenticated requests reach no elevated queries', async () => {
    mockUser = null;
    expect((await request(app).get('/merchant/products/product-a')).status).toBe(401);
    expect((await request(app).get('/merchant/products/product-a/inventory-logs')).status).toBe(401);
    expect((await request(app).patch('/merchant/products/product-a').send({name:'changed'})).status).toBe(401);
    expect(mockFrom).not.toHaveBeenCalled();
});
