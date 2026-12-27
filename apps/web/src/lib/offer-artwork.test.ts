import { describe,it,expect } from "vitest";
import {offerArtwork} from "./offer-artwork";
describe("source artwork",()=>{
it.each([null,undefined,"","javascript:alert(1)","data:image/svg+xml,x","//untrusted.invalid/p","http://insecure.invalid/x","https://user:pass@example.invalid/p","/\\host/x"] as const)("rejects absent/unsafe artwork %s",value=>expect(offerArtwork(value)).toBeNull());
it.each(["/merchant/offer.png","https://cdn.example.invalid/image.png"])("preserves approved-format source %s",value=>expect(offerArtwork(value)).toBe(value));
});
