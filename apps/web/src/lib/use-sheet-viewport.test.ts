import {expect,it} from "vitest";
import {calculateSheetViewport} from "./use-sheet-viewport";
it("keeps bottom sheet above the keyboard using the visual viewport",()=>{
 expect(calculateSheetViewport(844,0,500)).toEqual({height:500,bottom:344});
 expect(calculateSheetViewport(844,64,500)).toEqual({height:500,bottom:280});
 expect(calculateSheetViewport(844,0,844)).toEqual({height:844,bottom:0});
 expect(calculateSheetViewport(700,0,850)).toEqual({height:850,bottom:0});
});
