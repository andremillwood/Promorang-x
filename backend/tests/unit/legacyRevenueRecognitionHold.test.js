const mockFrom=jest.fn(),mockRpc=jest.fn();
jest.mock('../../lib/supabase',()=>({supabase:{from:(...a)=>mockFrom(...a),rpc:(...a)=>mockRpc(...a)}}));
const revenue=require('../../services/revenueService');
beforeEach(()=>{jest.clearAllMocks()});
test.each([
 [100,'pi_fixture','stripe_payment'],
 [1200,'sale-fixture','purchase'],
 [500,'featured_unpaid','featured_placement'],
 [10,'fixture','redemption_settlement'],
])('unreconciled gross source %s %s %s does not accrue jackpot or ledger',async(...args)=>{
 expect(await revenue.trackRevenue(...args)).toBeNull();
 expect(mockFrom).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();
});
test('legacy non-atomic jackpot and estimated fee paths cannot mutate',async()=>{
 expect(await revenue.addToJackpot("fixture",5)).toBe(false);
 expect(await revenue.recordRevenueFromRedemption(100,"fixture","fixture")).toBeNull();
 expect(await revenue.trackMomentRevenue("fixture","fixture",100,20)).toMatchObject({success:false});
 expect(await revenue.getRevenueBySKU("2030-01-01","2030-02-01")).toMatchObject({success:false});
 expect(mockFrom).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();
});
test('fee calculator remains informational and does not write',()=>{
 expect(revenue.calculateSettlementFee(100)).toBe(2.5);
 expect(mockFrom).not.toHaveBeenCalled();expect(mockRpc).not.toHaveBeenCalled();
});
test('specialized subscription allocation remains isolated; no secondary generic allocation',async()=>{
 mockRpc.mockResolvedValueOnce({data:{fixture:true},error:null});
 const result=await revenue.trackParticipantSubscriptionRevenue({userId:'synthetic-actor',tierKey:'professional',amount:10,currency:'USD',provider:'stripe',providerPaymentId:'fixture-payment'});
 expect(result).toEqual({fixture:true});
 expect(mockRpc).toHaveBeenCalledWith('apply_participant_subscription_payment',expect.objectContaining({p_user_id:'synthetic-actor',p_tier_key:'professional',p_amount:10,p_currency:'USD',p_provider_payment_id:'fixture-payment'}));
 expect(await revenue.trackRevenue(10,'fixture-payment','subscription')).toBeNull();expect(mockRpc).toHaveBeenCalledTimes(1);expect(mockFrom).not.toHaveBeenCalled();
});
