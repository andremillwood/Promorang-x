import { useLocalizedText } from "@/i18n/I18nContext";
import { MarketingNote as TicketPass } from "@/components/marketing/MarketingNote";
import "@/components/marketing/MarketingStory.css";
import marketingPhoto from "@/assets/moments/coffee-code.jpg";
import { useI18n as useWebI18n } from "@/i18n/I18nContext";
import { Link } from "react-router-dom";
import { ArrowRight, Braces, Code2, KeyRound, Network, ShieldCheck, Terminal } from "lucide-react";
import SEO from "@/components/SEO";
import { PaperReceipt } from "@/components/promorang/SignatureObjects";

const surfaces = [
  {
    icon: Braces,
    title: "TypeScript SDK",
    status: "Repository package",
    path: "packages/sdk",
    copy: "The codebase contains @promorang/sdk with a build and test contract. This page does not imply the package is published to a public registry unless that distribution is separately confirmed.",
  },
  {
    icon: Network,
    title: "MCP server",
    status: "Repository package",
    path: "packages/mcp-server",
    copy: "The codebase contains an MCP server wired to the local SDK. External installation or hosted availability depends on the artifact and environment actually deployed.",
  },
  {
    icon: KeyRound,
    title: "Developer console",
    status: "Product surface",
    path: "/developers/keys",
    copy: "Use the authenticated developer console to inspect key-management capability available to your account. Your account’s permissions determine the available key-management actions.",
  },
];

export default function ForDevelopers() {
  const localizedText = useLocalizedText();
  const { t: webT } = useWebI18n();
  return (
    <main className="marketing-story min-h-screen bg-[#070707] text-white">
      <SEO title="PROMORANG for Developers" description={localizedText("reliability.explore-the-promorang-workspace-sdk.a6ea23c")} />

      <section className="marketing-legacy-hero marketing-legacy-hero--statement border-b border-white/10 px-5 pb-16 pt-24 sm:px-6 md:pb-24 md:pt-32">
        <img className="marketing-legacy-photo" src={marketingPhoto} alt="" loading="eager" />
        <div className="mx-auto grid max-w-[1320px] gap-12 lg:grid-cols-[1fr_420px] lg:items-center">
          <div>
            <p className="font-mono text-[10px] font-black uppercase tracking-[0.22em] text-primary">{localizedText("reliability.for-developers.ec1cfda")}</p>
            <h1 className="mt-5 max-w-5xl font-serif text-5xl font-bold leading-[.92] tracking-[-.055em] sm:text-7xl">{webT("marketing.developerTitle")}</h1>
            <p className="mt-6 max-w-3xl text-base leading-8 text-white/60">{webT("marketing.developerIntro")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/developers/keys" className="inline-flex min-h-12 items-center gap-2 rounded-full bg-primary px-6 text-sm font-black text-black">Open Developer Console <ArrowRight className="h-4 w-4" /></Link>
              <Link to="/what-is-promorang" className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/15 px-6 text-sm font-black">Understand the object system</Link>
            </div>
          </div>
          <PaperReceipt heading="Integration law" lines={[
            { label: "Read", value: "source-backed" },
            { label: "Mutation", value: "authoritative write", strong: true },
            { label: "Failed write", value: "≠ success" },
            { label: webT("lens.demand"), value: "≠ supply" },
            { label: webT("web.receiptType.claim"), value: "≠ verification" },
          ]} footer="An API should not be less truthful than the UI." />
        </div>
      </section>

      <section className="marketing-content-section marketing-content-section--paper border-b border-white/10 px-5 py-16 sm:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="mt-3 max-w-4xl font-serif text-4xl font-bold tracking-[-.045em] sm:text-5xl">{localizedText("reliability.start-with-the-tools-available.b85fd4a")}</h2>
          <div className="mt-9 divide-y divide-white/10 border-y border-white/10">
            {surfaces.map(({ icon: Icon, title, status, path, copy }) => (
              <article key={title} className="grid gap-5 py-6 sm:grid-cols-[auto_1fr_auto] sm:items-center">
                <div className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/[0.03]"><Icon className="h-5 w-5 text-primary" /></div>
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.16em] text-primary">{status}</p>
                  <h3 className="mt-1 font-serif text-2xl font-bold">{title}</h3>
                  <p className="mt-2 max-w-3xl text-sm leading-6 text-white/45">{copy}</p>
                </div>
                <code className="max-w-[230px] overflow-hidden text-ellipsis rounded-full border border-white/10 px-3 py-1.5 font-mono text-[10px] text-white/40">{path}</code>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="marketing-content-section marketing-content-section--ink border-b border-white/10 bg-[#0b0b0b] px-5 py-16 sm:px-6 md:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="mt-3 font-serif text-4xl font-bold tracking-[-.04em]">{localizedText("reliability.keep-each-step-of-participation.8291947")}</h2>
          <div className="marketing-note-list">
            <TicketPass kicker="Discovery" title="Approved knowledge" detail="A proposal or candidate does not become public Discovery until the review boundary is crossed." stub="READ" stubLabel="Truth" />
            <TicketPass kicker="Demand" title="Recorded signal" detail="Questions, votes and asks can inform a response. Threshold is not automatic inventory." stub="SIGNAL" stubLabel="Want" />
            <TicketPass kicker="Response" title="Distinct supply" detail="Moment, offer or inventory creation is a separate authoritative mutation, not a derived demand state." stub="WRITE" stubLabel="Respond" />
            <TicketPass kicker="Proof" title="Claim before verification" detail="Evidence submission remains pending until the review path advances the state." stub="PROVE" stubLabel="Verify" />
            <TicketPass kicker="PromoCard" title="Relationship + issued access" detail="Watching, issued access and used/kept history remain different classes of state." stub="KEEP" stubLabel="Return" />
            <TicketPass kicker="Failure" title="Fail closed" detail="A failed write or missing production object must not be reinterpreted as success by the SDK, agent or UI." stub="NO" stubLabel="Guard" />
          </div>
        </div>
      </section>

      <section className="marketing-content-section marketing-content-section--paper px-5 py-16 sm:px-6 md:py-24">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_360px] lg:items-start">
          <div>
            <h2 className="mt-3 font-serif text-4xl font-bold tracking-[-.04em]">{localizedText("reliability.build-from-the-workspace-packages.8190cb4")}</h2>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-white/50">The SDK and MCP packages are workspace code. Their package manifests define local build/test commands. Public registry installation, hosted MCP availability, rate limits and production scopes should be documented only after those deployment facts are verified.</p>
            <div className="mt-6 grid gap-3 font-mono text-xs text-white/60">
              <div className="rounded-[1.2rem] border border-white/10 bg-black/30 p-4"><Terminal className="mb-3 h-4 w-4 text-primary" />npm run build --workspace packages/sdk</div>
              <div className="rounded-[1.2rem] border border-white/10 bg-black/30 p-4"><Terminal className="mb-3 h-4 w-4 text-primary" />npm run build --workspace packages/mcp-server</div>
            </div>
          </div>
          <div className="rounded-[1.6rem] border border-white/10 bg-white/[0.03] p-6">
            <ShieldCheck className="h-6 w-6 text-primary" />
            <p className="mt-4 font-serif text-2xl font-bold">{localizedText("reliability.test-with-your-account-s.a3aaf00")}</p>
            <p className="mt-3 text-sm leading-6 text-white/45">{localizedText("reliability.use-the-authenticated-console-for.5496cf1")}</p>
            <Link to="/developers/keys" className="mt-5 inline-flex items-center gap-2 text-sm font-black text-primary"><Code2 className="h-4 w-4" />{webT("merchantDash.openConsole")} <ArrowRight className="h-4 w-4" /></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
