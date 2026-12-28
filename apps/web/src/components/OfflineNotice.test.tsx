import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {act,cleanup,render,screen} from "@testing-library/react";
import {withI18n} from "@/test/withI18n";
import {OfflineNotice} from "./OfflineNotice";
let online=true;
beforeEach(()=>{online=true;vi.spyOn(window.navigator,"onLine","get").mockImplementation(()=>online)});
afterEach(()=>{cleanup();vi.restoreAllMocks()});
it("shows factual offline exception only, then clears on reconnect without a success claim",()=>{
 render(withI18n(<OfflineNotice/>));expect(screen.queryByRole("status")).toBeNull();act(()=>{online=false;window.dispatchEvent(new Event("offline"))});expect(screen.getByRole("status")).toHaveTextContent("You're offline.");expect(screen.getByRole("status")).toHaveTextContent("Reconnect to get the latest information.");act(()=>{online=true;window.dispatchEvent(new Event("online"))});expect(screen.queryByRole("status")).toBeNull();
});
it("renders initial disconnected state and removes listeners after unmount",()=>{
 online=false;const remove=vi.spyOn(window,"removeEventListener");const v=render(withI18n(<OfflineNotice/>));expect(screen.getByRole("status")).toBeVisible();v.unmount();expect(remove).toHaveBeenCalledWith("online",expect.any(Function));expect(remove).toHaveBeenCalledWith("offline",expect.any(Function));
});
