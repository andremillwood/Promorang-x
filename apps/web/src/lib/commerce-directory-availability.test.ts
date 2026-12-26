import {describe,expect,it} from 'vitest';
import {hasActionableCommerceListing} from './commerce-provenance';
const canonical={source_table:'merchant_products',source_id:'canonical',merchant_user_id:'merchant',visibility:'public',is_active:true,inventory_quantity:2,is_unlimited:false};
describe('canonical checkout availability',()=>{
 it('never promotes legacy listings to checkout even when stock is positive or unlimited',()=>{
  for(const stock of [{inventory_quantity:9,is_unlimited:false},{inventory_quantity:null,is_unlimited:true}])
    expect(hasActionableCommerceListing({...canonical,...stock,source_table:'products'})).toBe(false);
 });
 it('separates unknown stock and explicit unlimited; finite zero overrides continue',()=>{
  expect(hasActionableCommerceListing({...canonical,inventory_quantity:null,is_unlimited:false})).toBe(false);
  expect(hasActionableCommerceListing({...canonical,inventory_quantity:0,is_unlimited:true})).toBe(false);
  expect(hasActionableCommerceListing({...canonical,inventory_quantity:-1,is_unlimited:true})).toBe(false);
  expect(hasActionableCommerceListing({...canonical,inventory_quantity:null,is_unlimited:true})).toBe(true);
 });
 it('requires active, public, merchant-owned, canonical non-sample supply',()=>{
   expect(hasActionableCommerceListing(canonical)).toBe(true);
   for(const field of [{is_active:false},{visibility:'private'},{visibility:'moment_participants'},{merchant_user_id:null},{source_id:null},{preview_only:true}])
    expect(hasActionableCommerceListing({...canonical,...field})).toBe(false);
 });
});
