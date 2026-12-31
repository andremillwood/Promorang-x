import { useEffect, useRef, type ComponentProps, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowRight, ChevronRight, type LucideIcon } from "lucide-react";
import { CommercialRoutes } from "@/components/business/CommercialRoutes";
import "./CommercialRoleLanding.css";

export type QuickTool = { href:string; label:string; icon:LucideIcon };
type FeatureProps = { title:string; description:string; actionLabel:string; actionHref:string; actionState?:{venueReviewName?:string}; image?:string; imageLabel:string; children?:ReactNode; };
export function BusinessFeature({title,description,actionLabel,actionHref,actionState,image,imageLabel,children}:FeatureProps){
  return <section className={`compact-business-feature${image ? "" : " compact-business-feature--no-image"}`}>
    <div className="compact-business-feature-body">
      <h2>{title}</h2>
      <p>{description}</p>
      {children}
      <Link className="compact-business-primary" to={actionHref} state={actionState}>{actionLabel}<ArrowRight size={17} aria-hidden="true"/></Link>
    </div>
    {image && <figure><img src={image} alt="" width="480" height="480" /><figcaption>{imageLabel}</figcaption></figure>}
  </section>;
}
export function BusinessQuickTools({heading,tools,moreLabel,moreHref}:{heading:string;tools:QuickTool[];moreLabel:string;moreHref:string}){
  return <section className="compact-business-quick">
    <h2>{heading}</h2>
    <ul>{tools.map(({href,label,icon:Icon})=><li key={href}><Link to={href}><Icon size={22} aria-hidden="true"/><span>{label}</span></Link></li>)}</ul>
    <Link className="compact-business-more" to={moreHref}>{moreLabel}<ChevronRight size={17} aria-hidden="true"/></Link>
  </section>;
}
export function BusinessToolsDisclosure({label,show,children}:{label:string;show?:ComponentProps<typeof CommercialRoutes>["show"];children?:ReactNode}){
  const details=useRef<HTMLDetailsElement>(null);
  const location=useLocation();
  // Existing deep links to the unchanged commercial tool section must remain usable.
  useEffect(()=>{
    if(location.hash==="#business-tools"&&details.current) {
      details.current.open=true;
      details.current.scrollIntoView?.({block:"start"});
    }
  },[location.hash]);
  return <details ref={details} className="compact-business-disclosure compact-business-fees">
    <summary>{label}</summary>
    <CommercialRoutes show={show}/>
    {children}
  </details>;
}
