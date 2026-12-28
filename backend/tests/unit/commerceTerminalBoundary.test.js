const { assertTerminalDispatchSafe } = require('../../services/commerceTerminalBoundary');
const types = [
  'payment_intent.payment_failed','payment_intent.canceled',
  'checkout.session.expired','checkout.session.async_payment_failed',
  'charge.refunded','charge.dispute.created','charge.dispute.closed'
];
function event(type, fields = {}, account) {
  return { id:'evt_fixture', type, account, data:{object:{
    id: type.startsWith('payment_intent.') ? 'pi_fixture' : type.startsWith('checkout.session.') ? 'cs_fixture' : 'ch_fixture',
    ...(type.startsWith('charge.') ? {payment_intent:'pi_fixture'}:{}),
    ...fields
  }}};
}
function fixture(matches={}, fail=false) {
  const read = jest.fn(async (field,value)=>fail? {error: new Error('unavailable')} :
    {data: matches[field]===value ? {id:'order_fixture'} : null, error:null});
  const db = {from:jest.fn(()=>({select:jest.fn(projection=>{
    expect(projection).toBe('id');
    return {eq:(field,value)=>({limit:n=>{expect(n).toBe(1);return {maybeSingle:()=>read(field,value)}}})};
  })}))};
  return {db,read};
}
test.each(types)('%s metadata alone is held without a database mutation', async type=>{
  const {db,read}=fixture();
  await expect(assertTerminalDispatchSafe(event(type,{metadata:{commerce_order_id:'forged'}}),db))
    .rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
  expect(read).not.toHaveBeenCalled();
});
test.each(types)('%s with matching stored provider reference is held even without metadata',async type=>{
  const {db}=fixture({'stripe_payment_intent_id':'pi_fixture','stripe_checkout_session_id':'cs_fixture'});
  await expect(assertTerminalDispatchSafe(event(type),db)).rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
});
test.each(types)('%s with no matching local commerce order passes to existing named handler',async type=>{
  const {db}=fixture();
  await expect(assertTerminalDispatchSafe(event(type),db)).resolves.toBeUndefined();
});
test('connected charge without persisted intent but matching account is held',async()=>{
  const {db}=fixture({'stripe_connected_account_id':'acct_fixture'});
  await expect(assertTerminalDispatchSafe(event('charge.refunded',{},'acct_fixture'),db)).rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
});
test('connected event with expanded payment intent and wrong account still holds by stored intent',async()=>{
  const {db}=fixture({'stripe_payment_intent_id':'pi_fixture'});
  await expect(assertTerminalDispatchSafe(event('charge.dispute.closed',{payment_intent:{id:'pi_fixture'}},'acct_wrong'),db)).rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
});
test('no session identity holds instead of honoring a terminal claim',async()=>{
  const {db}=fixture();
  await expect(assertTerminalDispatchSafe(event('checkout.session.expired',{id:null}),db)).rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
});
test('read error cannot be treated as no order',async()=>{
  const {db}=fixture({},true);
  await expect(assertTerminalDispatchSafe(event('payment_intent.canceled'),db)).rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
});
test('unavailable DB fails closed for terminal events',async()=>{
  await expect(assertTerminalDispatchSafe(event('payment_intent.canceled'),null)).rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
});
test('commerce flow without metadata order ID is held',async()=>{
  await expect(assertTerminalDispatchSafe(event('payment_intent.canceled',{metadata:{commerce_flow:'merchant_order'}}),null)).rejects.toMatchObject({code:'COMMERCE_TERMINAL_HELD'});
});
test('non-terminal success dispatch is unchanged',async()=>{
  await expect(assertTerminalDispatchSafe(event('payment_intent.succeeded',{metadata:{commerce_order_id:'order_fixture'}}),null)).resolves.toBeUndefined();
});
