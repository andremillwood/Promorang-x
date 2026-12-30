import { type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import "./DirectoryHeader.css";

export function DirectoryHeader({ title, area, kind, children }: {
  title: string;
  area?: string;
  kind: "moments" | "content" | "places" | "music" | "scenes" | "vault" | "drops" | "pulse";
  children?: ReactNode;
}) {
  return <header className="directory-cover" data-directory={kind}>
    <div>
      {area && <p>{area}</p>}
      <h1>{title}</h1>
      {children && <div className="directory-actions">{children}</div>}
    </div>
  </header>;
}

export function DirectoryAction({ to, children }: { to: string; children: ReactNode }) {
  return <Link to={to}>{children}<ArrowRight size={16} aria-hidden /></Link>;
}
