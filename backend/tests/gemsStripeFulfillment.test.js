const mockRpc = jest.fn();
jest.mock('../lib/supabase', () => ({ supabase: { rpc: mockRpc } }));
const service = require('../services/gemsService');
const { HOLD_CODE } = require('../services/namedPaymentHold');
describe('Gem Stripe fulfillment reconciliation hold', () => {
  beforeEach(() => mockRpc.mockReset());
  const event = { type: 'payment_intent.succeeded', data: { object: {
    id: 'pi_fixture', status: 'succeeded', amount_received: 2500, currency: 'usd', livemode: true,
    metadata: { type: 'gems_purchase', user_id: 'synthetic-user', gems_amount: '25' }
  }}};
  test.each([{}, { currency: 'jmd' }, { livemode: false }, { amount_received: 2400 }, { status: 'requires_action' }])(
    'holds named events regardless of caller metadata or amount: %j', async (override) => {
      await expect(service.handleStripeWebhook({ ...event, data: { object: { ...event.data.object, ...override } } }))
        .rejects.toMatchObject({code:HOLD_CODE,statusCode:503});
      expect(mockRpc).not.toHaveBeenCalled();
    }
  );
  test('purchase intent does not claim demo or real provider success', async () => {
    await expect(service.createPurchaseIntent('synthetic-user', 25)).rejects.toMatchObject({code:HOLD_CODE});
    expect(mockRpc).not.toHaveBeenCalled();
  });
  test('unrelated successful PaymentIntent is not held', async () => {
    const unrelated = structuredClone(event); unrelated.data.object.metadata.type='merchant_purchase';
    await expect(service.handleStripeWebhook(unrelated)).resolves.toEqual({handled:false,reason:'not_gems_purchase'});
    expect(mockRpc).not.toHaveBeenCalled();
  });
});
