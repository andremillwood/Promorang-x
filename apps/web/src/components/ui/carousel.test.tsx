import { afterEach,expect,it,vi } from "vitest";
import { render,fireEvent,cleanup,screen } from "@testing-library/react";
import { Carousel,CarouselContent,CarouselItem } from "./carousel";
const api=vi.hoisted(()=>({scrollPrev:vi.fn(),scrollNext:vi.fn(),canScrollPrev:()=>true,canScrollNext:()=>true,on:vi.fn(),off:vi.fn()}));
vi.mock("embla-carousel-react",()=>({default:()=>[()=>undefined,api]}));
afterEach(()=>{cleanup();vi.clearAllMocks()});
it("honors reduced motion for arrow navigation and does not intercept text input",()=>{
 Object.defineProperty(window,"matchMedia",{configurable:true,value:()=>({matches:true})});
 const view=render(<Carousel aria-label="Test carousel"><CarouselContent><CarouselItem><input aria-label="Text field"/></CarouselItem></CarouselContent></Carousel>);
 fireEvent.keyDown(screen.getByRole("region",{name:"Test carousel"}),{key:"ArrowRight"});expect(api.scrollNext).toHaveBeenCalledWith(true);
 fireEvent.keyDown(screen.getByRole("textbox",{name:"Text field"}),{key:"ArrowLeft"});expect(api.scrollPrev).not.toHaveBeenCalled();
 view.unmount();expect(api.off).toHaveBeenCalledWith("select",expect.any(Function));expect(api.off).toHaveBeenCalledWith("reInit",expect.any(Function));
});
it("uses vertical arrows when the carousel is vertical",()=>{
 Object.defineProperty(window,"matchMedia",{configurable:true,value:()=>({matches:false})});
 render(<Carousel aria-label="Vertical carousel" orientation="vertical"><CarouselContent><CarouselItem>Item</CarouselItem></CarouselContent></Carousel>);
 const region=screen.getByRole("region",{name:"Vertical carousel"});fireEvent.keyDown(region,{key:"ArrowRight"});expect(api.scrollNext).not.toHaveBeenCalled();
 fireEvent.keyDown(region,{key:"ArrowDown"});expect(api.scrollNext).toHaveBeenCalledWith(false);
});
