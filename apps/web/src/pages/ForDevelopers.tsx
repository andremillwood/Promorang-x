import { useI18n } from "@/i18n/I18nContext";
import { Link } from "react-router-dom";
import { ArrowRight, Braces, KeyRound, Network, Terminal, ShieldCheck } from "lucide-react";
import SEO from "@/components/SEO";
import { developerLandingCopy } from "@/i18n/developer-landing-copy";
import "@/components/marketing/PublicProductIntro.css";
import "./PublicSpecialized.css";
import "./PublicServiceEditorial.css";

const workspaceCommands = ["npm run build --workspace packages/sdk", "npm run build --workspace packages/mcp-server"];

export default function ForDevelopers() {
  const { locale } = useI18n();
  const copy = developerLandingCopy[locale] || developerLandingCopy.en;
  const tools = [
    {icon:Braces,title:copy.sdk,status:copy.repo,path:"packages/sdk",description:copy.sdkCopy},
    {icon:Network,title:copy.mcp,status:copy.repo,path:"packages/mcp-server",description:copy.mcpCopy},
    {icon:KeyRound,title:copy.key,status:copy.account,path:"/developers/keys",description:copy.keyCopy},
  ];
  return <main className="public-product-v3 specialized-v3 developer-v3 editorial-developer">
    <SEO title={copy.seoTitle} description={copy.intro} />
    <div className="public-product-wrap">
      <header className="developer-intro">
        <div>
          <h1>{copy.title}</h1>
          <p>{copy.intro}</p>
          <div className="developer-actions">
            <Link to="/developers/keys" className="public-product-primary">{copy.console}<ArrowRight size={18} aria-hidden="true" /></Link>
            <Link to="/what-is-promorang" className="public-product-secondary">{copy.product}<ArrowRight size={16} aria-hidden="true" /></Link>
          </div>
        </div>
        <aside className="developer-terminal" aria-labelledby="developer-commands">
          <Terminal size={30} aria-hidden="true"/>
          <h2 id="developer-commands">{copy.commands}</h2>
          {workspaceCommands.map(command=><code key={command}>{command}</code>)}
          <p>{copy.availability}</p>
        </aside>
      </header>
      <section aria-labelledby="developer-tools">
        <h2 id="developer-tools">{copy.tools}</h2>
        <div className="developer-tools">
          {tools.map(({icon:Icon,title,status,path,description})=><article key={path}><Icon size={26} aria-hidden="true"/>
            <p className="developer-status">{status}</p><h3>{title}</h3><p>{description}</p><code>{path}</code>
            {path==="/developers/keys" && <Link className="public-product-secondary" to={path}>{copy.console}<ArrowRight size={16} aria-hidden="true"/></Link>}
          </article>)}
        </div>
      </section>
      <section aria-labelledby="developer-guards" className="developer-guards">
        <h2 id="developer-guards"><ShieldCheck size={24} aria-hidden="true"/>{copy.guarantees}</h2>
        <dl>{copy.rules.map(([name,description])=><div key={name}><dt>{name}</dt><dd>{description}</dd></div>)}</dl>
      </section>
    </div>
  </main>;
}
