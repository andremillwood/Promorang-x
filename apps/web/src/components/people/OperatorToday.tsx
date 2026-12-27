import { ArrowRight, CalendarDays, ChevronRight, Clapperboard, Megaphone, Network, ShieldCheck, Store, Target, Share2, Compass } from "lucide-react";
import { Link } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { useExperiencePath } from "@/hooks/useExperiencePath";
import type { StakeholderNavRole } from "@promorang/shared";
import { operatorWorkspaceCopy, operatorWorkspaceActions } from "@/i18n/operator-workspace-copy";
import "./OperatorToday.css";

type Props = { role: StakeholderNavRole; greeting: string; workspace: string; preview?: boolean; status: "loading" | "error" | "ready"; retry: () => void; retrying?: boolean };
export function OperatorToday({role, greeting, workspace, preview, status, retry, retrying}: Props) {
  const { locale, t } = useI18n();
  const to = useExperiencePath();
  const copy = operatorWorkspaceCopy[locale] || operatorWorkspaceCopy.en;
  const actions = operatorWorkspaceActions[role] || operatorWorkspaceActions.admin;
  const roleCopy = copy.roles[role] || copy.roles.admin;
  const RoleIcon = ({creator:Clapperboard,host:CalendarDays,merchant:Store,brand:Target,agency:Network,promoter:Share2,marketing:Megaphone,admin:ShieldCheck,participant:Compass})[role] || ShieldCheck;
  return (
    <section className="operator-today" aria-label={workspace} data-operator-role={role}>
      <header className="operator-today-header">
        <p>{greeting}</p>
        <h1>{workspace}</h1>
        <p className="operator-today-purpose">{roleCopy.purpose}</p>
      </header>
      <section className="operator-today-next" aria-label={copy.next}>
        <div className="operator-today-next-text"><span className="operator-today-role-icon"><RoleIcon aria-hidden="true" size={24} strokeWidth={1.8}/></span><h2>{roleCopy.first}</h2><p>{roleCopy.detail}</p></div>
        <Link className="operator-today-primary" to={to(actions.primary)}>{roleCopy.action}<ArrowRight aria-hidden="true" size={20}/></Link>
      </section>
      <section className="operator-today-tools" aria-label={copy.tools}>
        <h2>{copy.tools}</h2>
        {actions.tools.map((path,index) => <Link key={path} className="operator-today-row" to={to(path)}><span>{roleCopy.tools[index]}</span><ChevronRight size={18} aria-hidden="true"/></Link>)}
      </section>
      {!preview && status !== "ready" ? <p role="status" className="operator-today-notice">{status === "loading" ? copy.loading : <>{copy.unavailable} <button type="button" disabled={retrying} onClick={retry}>{t(retrying ? "common.tryingAgain" : "common.tryAgain")}</button></>}</p> : null}
      <Link className="operator-today-help" to="/help">{copy.help}<ChevronRight aria-hidden="true" size={18}/></Link>
    </section>
  );
}
