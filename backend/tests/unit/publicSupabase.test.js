const mockCreate = jest.fn(() => ({ marker:'public' }));
jest.mock('@supabase/supabase-js', () => ({ createClient: (...args) => mockCreate(...args) }));
const keys=['SUPABASE_URL','NEXT_PUBLIC_SUPABASE_URL','SUPABASE_PUBLISHABLE_KEY','SUPABASE_ANON_KEY','NEXT_PUBLIC_SUPABASE_ANON_KEY','SUPABASE_SERVICE_KEY','SUPABASE_SERVICE_ROLE_KEY'];
let original;
function jwt(role){return ['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({role})).toString('base64url'),'dummy-signature'].join('.');}
beforeEach(()=>{original=Object.fromEntries(keys.map(k=>[k,process.env[k]]));keys.forEach(k=>delete process.env[k]);process.env.SUPABASE_URL='https://synthetic.example.invalid';mockCreate.mockClear();});
afterEach(()=>keys.forEach(k=>{if(original[k]===undefined)delete process.env[k];else process.env[k]=original[k];}));
const {getPublicSupabaseClient}=require('../../lib/publicSupabase');
test('never uses service-only configuration or secret key mislabeled as public',()=>{process.env.SUPABASE_SERVICE_ROLE_KEY=jwt('service_role');expect(getPublicSupabaseClient()).toBe(null);process.env.SUPABASE_ANON_KEY=process.env.SUPABASE_SERVICE_ROLE_KEY;expect(getPublicSupabaseClient()).toBe(null);process.env.SUPABASE_PUBLISHABLE_KEY='sb_secret_synthetic';expect(getPublicSupabaseClient()).toBe(null);expect(mockCreate).not.toHaveBeenCalled();});
test.each([['SUPABASE_ANON_KEY',jwt('anon')],['SUPABASE_PUBLISHABLE_KEY','sb_publishable_synthetic']])('uses only configured public client and no persisted user session', (name,key)=>{process.env[name]=key;expect(getPublicSupabaseClient()).toEqual({marker:'public'});expect(mockCreate).toHaveBeenCalledWith('https://synthetic.example.invalid',key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false}});});
