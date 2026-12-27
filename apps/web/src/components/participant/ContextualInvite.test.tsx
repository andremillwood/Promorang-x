import {afterEach,expect,it,vi} from "vitest";
import {render,screen,fireEvent,cleanup,waitFor} from "@testing-library/react";
import {ContextualInvite} from "./ContextualInvite";
import {withI18n} from "@/test/withI18n";
afterEach(cleanup);
function mount(href="/moments/music?ref=private"){
 render(withI18n(<ContextualInvite title="Music night" href={href} kind="moment" trigger={<button>Open invite</button>}/>));fireEvent.click(screen.getByRole("button",{name:"Open invite"}));
}
it("shares selected reason and note only when the user requests it",async()=>{
 const share=vi.fn().mockResolvedValue(undefined);Object.defineProperty(navigator,"share",{value:share,configurable:true});
 mount();expect(share).not.toHaveBeenCalled();fireEvent.click(screen.getByRole("button",{name:"Let's make a plan."}));fireEvent.change(screen.getByRole("textbox",{name:"Add a personal note (optional)"}),{target:{value:"Friday?"}});fireEvent.click(screen.getByRole("button",{name:"Share invite"}));await waitFor(()=>expect(share).toHaveBeenCalledWith({title:"Music night",text:"Let's make a plan.\nMusic night\nFriday?",url:new URL("/moments/music",window.location.origin).href}));
 expect(screen.queryByText(/earn|commission|gems/i)).not.toBeInTheDocument();
});
it("copies complete reason and public deep link, never raw referral",async()=>{
 const writeText=vi.fn().mockResolvedValue(undefined);Object.defineProperty(navigator,"clipboard",{value:{writeText},configurable:true});mount();fireEvent.click(screen.getByRole("button",{name:"Copy invite"}));await waitFor(()=>expect(writeText).toHaveBeenCalledWith("Come with me.\nMusic night\n"+new URL("/moments/music",window.location.origin).href));expect(await screen.findByRole("status")).toHaveTextContent("Invite copied.");
});
it("disallows sharing a private management URL",()=>{mount("/moments/music/edit");expect(screen.getByRole("status")).toHaveTextContent("This item cannot be shared");expect(screen.queryByRole("button",{name:"Share invite"})).not.toBeInTheDocument()});
