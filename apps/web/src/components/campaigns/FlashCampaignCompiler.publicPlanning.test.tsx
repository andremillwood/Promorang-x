import {afterEach,describe,expect,it,vi} from 'vitest';
import {cleanup,fireEvent,render,screen} from '@testing-library/react';
import {translations} from '@/i18n/translations';
import {FlashCampaignCompiler} from './FlashCampaignCompiler';
vi.mock('@/i18n/I18nContext',()=>({useI18n:()=>({locale:'en',t:(key:keyof typeof translations.en)=>translations.en[key]})}));
vi.mock('@/contexts/AuthContext',()=>({useAuth:()=>({session:null})}));
vi.mock('@/hooks/use-toast',()=>({useToast:()=>({toast:vi.fn()})}));
afterEach(()=>{cleanup();vi.unstubAllGlobals();});
describe('Public strategy preview truth boundary',()=>{
 it('marks public reward unfunded and does not turn static estimates into a forecast or call the server',()=>{
  const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
  render(<FlashCampaignCompiler publicPlanning initialInput={{goal:'CONTENT',businessName:'Synthetic only'}}/>);
  fireEvent.click(screen.getByRole('button',{name:/generate preview/i}));
  expect(screen.getByText('Proposed reward (not funded)')).toBeVisible();
  expect(screen.getByText(/Draft only. No reach, revenue, conversion or reward is assured/)).toBeVisible();
  expect(screen.queryByText('20–50 actions')).not.toBeInTheDocument();
  expect(screen.queryByText('1K–10K')).not.toBeInTheDocument();
  expect(screen.getByRole('button',{name:/save plan/i})).toBeVisible();
  expect(fetcher).not.toHaveBeenCalled();
 });
 it('does not alter the legacy non-public compiler preview branch',()=>{
  const fetcher=vi.fn();vi.stubGlobal('fetch',fetcher);
  render(<FlashCampaignCompiler adminMode initialInput={{goal:'CONTENT',businessName:'Synthetic only'}}/>);
  fireEvent.click(screen.getByRole('button',{name:/generate preview/i}));
  expect(screen.getByText('20–50 actions')).toBeVisible();
  expect(screen.getByText('1K–10K')).toBeVisible();
  expect(screen.queryByText('Proposed reward (not funded)')).not.toBeInTheDocument();
  expect(fetcher).not.toHaveBeenCalled();
 });
});
