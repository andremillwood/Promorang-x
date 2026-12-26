import { useState } from "react";
import { ShoppingBag } from "lucide-react";

/** A failed or absent merchant photo stays a neutral placeholder, never stock imagery. */
export function CommercePhoto({ src, name, eager = false }: { src?: string | null; name?: string | null; eager?: boolean }) {
  const [failed, setFailed] = useState<string | null>(null);
  return src && failed !== src
    ? <img src={src} alt={name || ""} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(src)} className="commerce-photo-image" />
    : <div className="commerce-photo-placeholder" aria-hidden="true"><ShoppingBag size={48} strokeWidth={1.5} /></div>;
}
