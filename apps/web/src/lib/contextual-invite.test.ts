import {expect,it} from "vitest";
import {publicInviteUrl,composeInviteText} from "./contextual-invite";
const origin="https://www.promorang.co";
it("uses the public event route, without admin lens, referral, token or fragment",()=>expect(publicInviteUrl("/moments/music/record?ref=secret&tab=admin#ticket",origin,"moment")).toEqual(origin+"/moments/music"));
it("accepts public offer and scene and exact content ID",()=>{
 expect(publicInviteUrl("/offers/benefit?ref=secret",origin,"offer")).toEqual(origin+"/offers/benefit");
 expect(publicInviteUrl("/scenes/music",origin,"scene")).toEqual(origin+"/scenes/music");
 expect(publicInviteUrl("/discover/content?content=00000000-0000-4000-8000-000000000001&token=no",origin,"content")).toEqual(origin+"/discover/content?content=00000000-0000-4000-8000-000000000001");
});
it("rejects private routes, cross-origin, credentials and invalid content",()=>{
 for(const href of ["/moments/event/checkin","/moments/event/edit","https://other.example/moments/event","https://user:pw@www.promorang.co/moments/event","/host/moments/event/guests","/moments/aftrhrs/pass"])expect(publicInviteUrl(href,origin,"moment")).toBeNull();
 expect(publicInviteUrl("/shop/cart",origin,"offer")).toBeNull();
 expect(publicInviteUrl("/discover/content?content=invalid",origin,"content")).toBeNull();
});
it("keeps invitation reason and note as user-authorized message, not URL",()=>expect(composeInviteText("Music night","Come with me.","Let's go together.")).toEqual("Come with me.\nMusic night\nLet's go together."));
