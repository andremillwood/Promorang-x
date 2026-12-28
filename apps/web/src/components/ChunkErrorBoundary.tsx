import { Component, type ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";
import { useI18n } from "@/i18n/I18nContext";
import { recoveryCopy } from "@/i18n/recovery-copy";
import { useNetworkConnectivity } from "@/hooks/useNetworkConnectivity";
import { isRecoverableChunkError } from "@/lib/chunk-recovery";

interface Props {
  children: ReactNode;
  routeKey: string;
  reloadPage: () => void;
  atHome: boolean;
}

interface State {
  hasError: boolean;
  isChunkError: boolean;
  routeKey: string;
}

export class ChunkErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, isChunkError: false, routeKey: this.props.routeKey };

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    // Reset a failed route on navigation without remounting healthy routes.
    return props.routeKey !== state.routeKey
      ? { routeKey: props.routeKey, hasError: false, isChunkError: false }
      : null;
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, isChunkError: error?.name === "ChunkLoadError" || isRecoverableChunkError(String(error?.message || "")) };
  }

  // Reloading while a user may have an unfinished transaction or draft is never
  // automatic. Vite's rejection reaches this boundary; the user chooses recovery.
  private retryView = () => this.setState({ hasError: false, isChunkError: false });

  render() {
    if (!this.state.hasError) return this.props.children;
    return <ChunkErrorContent isChunkError={this.state.isChunkError} onRetry={this.retryView} onReload={this.props.reloadPage} atHome={this.props.atHome} />;
  }
}

function ChunkErrorContent({ isChunkError, onRetry, onReload, atHome }: {
  isChunkError: boolean; onRetry: () => void; onReload: () => void; atHome: boolean;
}) {
  const { locale } = useI18n();
  const copy = recoveryCopy[locale];
  const online = useNetworkConnectivity();
  // A lazy import's rejection is cached by React.lazy, so retrying that exact
  // component without a fresh page cannot resolve it.
  return (
    <main className="min-h-[100dvh] flex flex-col items-center justify-center bg-background text-foreground px-5 py-10 text-center" aria-labelledby="route-error-title">
      <div role="alert" className="max-w-sm">
        <h1 id="route-error-title" className="text-xl font-bold mb-2">{isChunkError ? copy.chunkTitle : copy.genericTitle}</h1>
        <p className="text-sm text-muted-foreground mb-5">{online ? (isChunkError ? copy.chunkDetail : copy.genericDetail) : copy.offlineDetail}</p>
      </div>
      <div className="flex flex-col items-center gap-3 max-w-sm w-full">
        {isChunkError ? (
          <button type="button" disabled={!online} onClick={() => { if (navigator.onLine !== false) onReload(); }} className="min-h-11 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{copy.reload}</button>
        ) : (
          <>
            <button type="button" disabled={!online} onClick={onRetry} className="min-h-11 px-5 py-2.5 rounded-xl bg-primary text-primary-foreground font-semibold disabled:opacity-50">{copy.retry}</button>
            <button type="button" disabled={!online} onClick={() => { if (navigator.onLine !== false) onReload(); }} className="min-h-11 px-5 py-2.5 text-sm underline disabled:opacity-50">{copy.reload}</button>
          </>
        )}
        {!atHome && <Link to="/" className="min-h-11 inline-flex items-center px-5 text-sm underline">{copy.home}</Link>}
      </div>
    </main>
  );
}

export function RouteLoading() {
  const { locale } = useI18n();
  return <div role="status" className="min-h-[100dvh] flex flex-col gap-3 items-center justify-center text-muted-foreground">
    <div aria-hidden="true" className="w-7 h-7 border-2 border-primary border-t-transparent rounded-full motion-safe:animate-spin" />
    <span className="text-sm">{recoveryCopy[locale].loading}</span>
  </div>;
}

export default function RouteErrorBoundary({children, reloadPage = () => window.location.reload()}: {children: ReactNode; reloadPage?: () => void}) {
  const location = useLocation();
  return <ChunkErrorBoundary routeKey={location.key} atHome={location.pathname === "/"} reloadPage={reloadPage}>{children}</ChunkErrorBoundary>;
}
