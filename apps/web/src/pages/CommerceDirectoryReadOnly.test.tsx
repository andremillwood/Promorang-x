import {afterEach,beforeEach,describe,expect,it,vi} from 'vitest';
import {cleanup,render,screen} from '@testing-library/react';
import {MemoryRouter,Routes,Route} from 'react-router-dom';
const mocks=vi.hoisted(()=>({listing:{} as any,queries:[] as any[],from:vi.fn(),purchase:vi.fn(),add:vi.fn(),seo:vi.fn()}));
vi.mock('@tanstack/react-query',()=>({
 useQuery: (options:any)=>{mocks.queries.push(options);return options.queryKey[0]==='commerce-detail'?{data:mocks.listing,isLoading:false}:{data:{methods:[{id:'cash'}]}};},
 useQueryClient:()=>({invalidateQueries:vi.fn()})
}));
vi.mock('@/integrations/supabase/client',()=>({supabase:{from:mocks.from}}));
vi.mock('@/lib/api',()=>({API_BASE_URL:'/api'}));
vi.mock('@/hooks/useCommerceActions',()=>({useCommerceActions:()=>({purchase:mocks.purchase,toggleSave:vi.fn()})}));
vi.mock('@/lib/commerce-cart',()=>({addCartItem:mocks.add,rememberCommerceReferral:vi.fn()}));
vi.mock('@/components/commerce/StoreBenefits',()=>({StoreBenefits:()=>null}));
vi.mock('@/components/commerce/CommerceShareLink',()=>({CommerceShareLink:()=>null}));
vi.mock('@/components/SEO',()=>({default:(props:any)=>{mocks.seo(props);return null}}));
vi.mock('@/pages/Marketplace',()=>({KINGSTON_EXPERIENCE_LISTINGS:[]}));
vi.mock('@/i18n/I18nContext',()=>({useI18n:()=>({locale:'en-US',formatNumber:String,t:(x:string)=>x})}));
import CommerceDetail from './CommerceDetail';
const base={listing_id:'organization_product:one',source_id:'one',source_table:'products',name:'Public catalog entry',description:'Public catalog copy',merchant_user_id:'merchant',visibility:'public',is_active:true,price:100,currency:'USD',inventory_quantity:5,is_unlimited:false,booking_url:'https://example.invalid/book'};
function show(){return render(<MemoryRouter initialEntries={['/shop/one']}><Routes><Route path="/shop/:listingId" element={<CommerceDetail/>}/></Routes></MemoryRouter>)}
beforeEach(()=>{mocks.queries.length=0;mocks.listing={...base};mocks.purchase.mockClear();mocks.add.mockClear();mocks.seo.mockClear()});
afterEach(cleanup);
describe('commerce detail uses canonical stock before exposing actions',()=>{
 it('keeps a real legacy detail visible without checkout, reserve, booking or payment options',()=>{
  show();expect(screen.getByRole('heading',{name:'Public catalog entry'})).toBeInTheDocument();
  expect(screen.getByRole('status')).toHaveTextContent('commerce.unavailable');
  expect(screen.queryByRole('button',{name:'commerce.reserve'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'commerce.card'})).not.toBeInTheDocument();
  expect(screen.queryByRole('button',{name:'release.44'})).not.toBeInTheDocument();
  expect(screen.queryByRole('link',{name:'commerce.bookingPage'})).not.toBeInTheDocument();
  expect(mocks.queries.find(x=>x.queryKey[0]==='merchant-payment-options').enabled).toBe(false);
  expect(mocks.purchase).not.toHaveBeenCalled();expect(mocks.add).not.toHaveBeenCalled();
 });
 it('retains the existing noindex behavior for actual unowned legacy rows and preserves public detail',()=>{
  mocks.listing={...base,merchant_user_id:null};show();
  expect(screen.getByRole('heading',{name:'Public catalog entry'})).toBeInTheDocument();
  expect(mocks.seo).toHaveBeenCalledWith(expect.objectContaining({noindex:true}));
  expect(screen.queryByRole('button',{name:'commerce.card'})).not.toBeInTheDocument();
 });
 it('does not present zero-stock or unknown canonical supply as purchasable',()=>{
  for(const inventory_quantity of [0,null]) {
   cleanup();mocks.queries.length=0;mocks.listing={...base,source_table:'merchant_products',inventory_quantity,is_unlimited:false};
   show();expect(screen.getByRole('status')).toHaveTextContent('commerce.unavailable');
   expect(screen.queryByRole('button',{name:'commerce.card'})).not.toBeInTheDocument();
   expect(mocks.queries.find(x=>x.queryKey[0]==='merchant-payment-options').enabled).toBe(false);
  }
 });
 it('queries only public active rows before presenting public details',async()=>{
  const eq=vi.fn().mockReturnThis();
  const query={select:vi.fn().mockReturnThis(),eq,maybeSingle:vi.fn().mockResolvedValue({data:mocks.listing,error:null})};
  mocks.from.mockReturnValue(query);
  show();const read=mocks.queries.find(x=>x.queryKey[0]==='commerce-detail');
  await read.queryFn();
  expect(mocks.from).toHaveBeenCalledWith('view_public_commerce_directory');
  expect(eq).toHaveBeenCalledWith('visibility','public');
  expect(eq).toHaveBeenCalledWith('is_active',true);
 });
 it('retains existing controls for eligible canonical stock',()=>{
  mocks.listing={...base,source_table:'merchant_products'};show();
  expect(screen.getByRole('button',{name:'commerce.reserve'})).toBeInTheDocument();
  expect(screen.getByRole('button',{name:'commerce.card'})).toBeInTheDocument();
  expect(mocks.queries.find(x=>x.queryKey[0]==='merchant-payment-options').enabled).toBe(true);
  expect(mocks.seo).toHaveBeenCalledWith(expect.objectContaining({noindex:false}));
 });
});
