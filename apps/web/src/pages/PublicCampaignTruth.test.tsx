import {afterEach, describe, expect, it, vi} from 'vitest';
import {cleanup, render, screen, fireEvent} from '@testing-library/react';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import {translations,type Locale} from '@/i18n/translations';
import {campaignPublicTruthCopy} from '@/i18n/campaign-public-truth-copy';
import ReferralSprintPage from './ReferralSprintPage';
import SeasonShowdownPage from './SeasonShowdownPage';
import ValueStudioPage from './ValueStudioPage';
import MechanicDetail from './MechanicDetail';
import AMI_Index from './AMI_Index';
const state=vi.hoisted(()=>({locale:'en' as Locale,read:vi.fn(),compile:vi.fn()}));
vi.mock('@/i18n/I18nContext',()=>({useI18n:()=>({locale:state.locale,t:(key:keyof typeof translations.en)=>translations[state.locale][key]})}));
vi.mock('@/components/SEO',()=>({default:({noindex}:{noindex:boolean})=><div data-noindex={String(Boolean(noindex))}/>}));
vi.mock('../services/ami',()=>({amiService:{getMechanicById:state.read}}));
vi.mock('../components/campaigns/PromoPilotCompiler',()=>({PromoPilotCompiler:(props:unknown)=>{state.compile(props);return <div data-testid="plan-compiler"/>;}}));
afterEach(()=>{cleanup();state.locale='en';vi.clearAllMocks();});
describe('Public campaign truth',()=>{
 it.each(['en','es-419','pt-BR'] as Locale[])('shows truthful noindex archives and does not render fictitious metrics: %s',locale=>{
  state.locale=locale;const c=campaignPublicTruthCopy[locale];
  for(const [Page,copy,href] of [[ReferralSprintPage,c.sprint,'/referrals/activated'],[SeasonShowdownPage,c.season,'/content-drops']] as const){
   const v=render(<MemoryRouter><Page/></MemoryRouter>);
   expect(screen.getByText(c.archived)).toBeVisible();
   expect(screen.getByRole('link',{name:copy.action})).toHaveAttribute('href',href);
   expect(v.container.querySelector('[data-noindex=true]')).toBeTruthy();
   expect(v.container.querySelectorAll('button,form,input')).toHaveLength(0);
   expect(v.container.textContent).not.toMatch(/VIP-GOLDEN|32\/50|\$145|\$12,500|Alex Tech/);
   v.unmount();
  }
 });
 it.each(['/value-studio','/simulator','/sandbox'])('provides actual planning links instead of fabricated economic forecast %s',path=>{
  const v=render(<MemoryRouter initialEntries={[path+'?role=creator']}><ValueStudioPage/></MemoryRouter>);
  const c=campaignPublicTruthCopy.en;
  expect(screen.getByRole('heading',{level:1})).toHaveTextContent(c.studio.title);
  expect(screen.getByRole('link',{name:new RegExp(c.roles.creator.action)})).toHaveAttribute('href','/free/creator');
  expect(v.container.querySelector('li:first-child a')).toHaveAttribute('href','/free/creator');
  expect(v.container.querySelectorAll('button,form,input')).toHaveLength(0);
 });
 it('keeps public strategy compiler explicitly planning-only and retains actual goal',()=>{
  const v=render(<MemoryRouter><AMI_Index/></MemoryRouter>);
  expect(screen.getByText(/Results are not guaranteed/)).toBeVisible();
  expect(v.container.textContent).not.toMatch(/proven patterns|massive social visibility|Proven Templates/);
  fireEvent.click(screen.getAllByRole('button',{name:/use this playbook/i})[0]);
  expect(screen.getByTestId('plan-compiler')).toBeVisible();
  expect(state.compile.mock.calls[0][0]).toMatchObject({publicPlanning:true,initialInput:{goal:'CONTENT',context:'First bite reaction'}});
 });
 it('does not mistake composite scoring and omitted cost fields for commercial evidence',async()=>{
  state.read.mockResolvedValue({id:'synthetic',status:'active',name:'Synthetic mechanic',description:'Planning fixture',category:'IRL',proof_type:'QR',difficulty:'Low',primary_outcome:'foot_traffic',reliability_score:99,confidence_level:'High',total_participants:1000,avg_cost_per_action:3,min_audience_size:4});
  const v=render(<MemoryRouter initialEntries={['/strategies/synthetic']}><Routes><Route path="/strategies/:id" element={<MechanicDetail/>}/></Routes></MemoryRouter>);
  expect(await screen.findByRole('heading',{name:'Synthetic mechanic'})).toBeVisible();
  expect(screen.getByText(/not a measured success rate/)).toBeVisible();
  expect(screen.getByText(/Recorded minimum audience: 4/)).toBeVisible();
  expect(v.container.textContent).not.toMatch(/99%|success rate\s*$|\$3\.00|Total Activations|Total Participants/);
  expect(screen.getByRole('link',{name:'Start a Moment draft'})).toHaveAttribute('href','/create/moment');
 });
});
