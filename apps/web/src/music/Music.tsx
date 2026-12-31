import { useLocation } from "react-router-dom";
import { MoreHorizontal } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CultureLinks } from "@/components/discovery/CultureLinks";
import { DirectoryHeader, DirectoryAction } from "@/components/discovery/DirectoryHeader";
import { useReleaseOwnerScope } from "@/hooks/useContentDistribution";
import { MusicEmail } from "./MusicEmail";
import { useState, useEffect } from "react";
import { Link, useHref, useSearchParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/I18nContext";
import { musicCopy } from "../i18n/music-copy";
import { usePlayer } from "./Session";
import {
  chart,
  playerSource,
  secureLink,
  type Song,
} from "./model";
import "./music.css";

import { useMusicLibrary, recordMusicAction } from "./library";

function Cover({ song }: { song: Song }) {
  const [failed, setFailed] = useState(false);
  const url = secureLink(song.cover);
  return (
    <span
      className="mu-art"
      aria-hidden
      style={{
        backgroundColor: ["#814228", "#404583", "#156255", "#742a50"][
          song.id.charCodeAt(0) % 4
        ],
      }}
    >
      {url && !failed ? (
        <img
          alt=""
          src={url.href}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
        />
      ) : (
        <b>{song.title.slice(0, 2)}</b>
      )}
    </span>
  );
}

export default function Music() {
  const { session, roles } = useAuth();
  const publisherScope=useReleaseOwnerScope();
  const {actor:user,ready,query}=useMusicLibrary();
  const { locale, t: webT } = useI18n();
  const [actionId, setActionId] = useState<string | null>(null);
  const t = musicCopy(locale);
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "latest",
    genre = params.get("genre") || "";
  const search = params.get("q") || "",
    [selection, select] = useState<string[]>([]),
    [name, rename] = useState("");
  const { current, start } = usePlayer();
  const [message, notify] = useState(""),
    [busy, setBusy] = useState(false);
  const base = useHref("/music");
  useEffect(() => {
    select([]);
    rename("");
    notify("");
  }, [user]);
  function go(next: Record<string, string>) {
    notify("");
    const backTo = new URLSearchParams();
    if (params.has("tab")) backTo.set("tab", tab);
    if (search) backTo.set("q", search);
    if (genre) backTo.set("genre", genre);
    const detail = next.artist || next.list || next.song;
    if (detail) setParams(next, { state: { musicReturn: backTo.toString() } });
    else setParams({ ...next, ...(search ? { q: search } : {}) });
  }
  async function act(action: string, target?: string, proof?: string) {
    if(!ready||!user)return;
    setBusy(true);
    notify("");
    try {
      const result = await recordMusicAction(user, {
        action,
        target: target || null,
        name: action === "publish" ? name.trim() : (proof ?? null),
        tracks: action === "publish" ? selection : null,
      });
      if (action === "publish") {
        select([]);
        rename("");
        go({ list: result });
        notify(t.saved);
      }
      if (action === "remove") go({ tab: "playlists" });
      await query.refetch();
    } catch {
      notify(t.error);
    } finally {
      setBusy(false);
    }
  }
  async function share(key: string, id: string) {
    const url = new URL(base, window.location.origin);
    url.searchParams.set(key, id);
    try {
      await navigator.clipboard.writeText(url.href);
      notify(t.copied);
    } catch {
      notify(url.href);
    }
  }
  if (!query.data || query.error)
    return (
      <section className="mu">
        <DirectoryHeader kind="music" title={t.music} />
        <CultureLinks />
        {query.error ? (
          <div role="alert">
            {t.unavailable}{" "}
            <button disabled={query.isFetching} onClick={() => query.refetch()}>{t.retry}</button>
          </div>
        ) : (
          <p role="status">{t.loading}</p>
        )}
      </section>
    );
  const { week, lists } = query.data;
  const songs = query.data.songs.filter((s) => secureLink(s.url));
  const byId = new Map(songs.map((s) => [s.id, s]));
  const resolve = (ids: string[]) => ids.flatMap((id) => byId.get(id) ?? []);
  const list = lists.find((l) => l.id === params.get("list"));
  const artist = params.get("artist"),
    single = params.get("song");
  const detail = !!(artist || single || params.get("list"));
  const ranked = chart(songs, genre);
  // Editorial artist and platform account IDs are separate identity types.
  // Preserve existing named links, but do not identify an artist by credit alone.
  const artistKind = params.get("artistKind");
  const artistMatches = artist ? songs.filter(s => s.publisher === artist && (!params.has("name") || s.artist === params.get("name"))) : [];
  const editorial = artistMatches.filter(s => s.curated);
  const owned = artistMatches.filter(s => !s.curated);
  const artistSongs = artistKind === "owned" || (!editorial.length && artistKind !== "curated")
    ? owned
    : [...editorial, ...songs.filter(s => !s.curated && editorial.some(p => p.manager === s.publisher))];
  const source = single
    ? songs.filter((s) => s.id === single)
    : artist
      ? artistSongs
      : params.has("list")
        ? resolve(list?.tracks || [])
        : tab === "chart"
          ? ranked
          : tab === "following"
            ? songs.filter((s) => s.following)
            : songs;
  const matches = (value: string) =>
    value.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase());
  const visible = source.filter((s) =>
    matches([s.title, s.artist, s.genre].join(" ")),
  );

  const heading = artist
    ? source[0]?.artist
    : single
      ? source[0]?.title
      : list?.title;
  function listen(s: Song) {
    start(visible, s.id);
  }
  function toggle(id: string) {
    if (selection.includes(id)) select(selection.filter((x) => x !== id));
    else if (selection.length < 50) select([...selection, id]);
    else notify(t.limit);
  }
  const tabs = ["latest", "chart", "playlists", "following"] as const;
  const isChart = !detail && tab === "chart";
  const showLists = !detail && tab === "playlists";
  const filteredLists = lists.filter(
    (l) =>
      matches(l.title) ||
      resolve(l.tracks).some((s) => matches(s.title + " " + (s.artist || ""))),
  );
  return (
    <section className={"mu" + (current ? " mu-active" : "")}>
      <DirectoryHeader title={t.music} kind="music">
        {publisherScope.ready && !!session?.user?.email_confirmed_at && (roles||[]).some(role=>["creator","brand","merchant","agency","host","admin","administrator","master_admin"].includes(String(role))) && <DirectoryAction to="/content-drops?tab=create&kind=song">{t.create}</DirectoryAction>}
      </DirectoryHeader>
      <CultureLinks />
      <nav className={detail ? undefined : "mu-views"} aria-label={t.music}>
        {detail ? (
          <button onClick={() => setParams(location.state?.musicReturn || "")}>← {t.back}</button>
        ) : (
          tabs.map((x) => (
            <button
              key={x}
              aria-pressed={tab === x}
              onClick={() => go({ tab: x })}
            >
              {x === "latest" && songs.some((s) => s.curated) ? t.browse : t[x]}
            </button>
          ))
        )}
      </nav>
      {!detail && (
        <input
          type="search"
          aria-label={t.search}
          placeholder={t.search}
          value={search}
          onChange={(e) => {
            const next = new URLSearchParams(params);
            if (e.target.value) next.set("q", e.target.value);
            else next.delete("q");
            setParams(next, { replace: true, preventScrollReset: true });
          }}
        />
      )}
      {!user && (
        <Link
          className="mu-sign"
          to={"/auth?next=" + encodeURIComponent("/music?" + params.toString())}
        >
          {t.sign} ↗
        </Link>
      )}
      {user && selection.length > 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void act("publish");
          }}
        >
          <strong>
            {t.selection} · {selection.length}/50
          </strong>
          <div className="mu-chips">
            {selection.map((id) => (
              <button type="button" key={id} onClick={() => toggle(id)}>
                {byId.get(id)?.title || t.missing} ×
              </button>
            ))}
          </div>
          <input
            required
            maxLength={60}
            value={name}
            onChange={(e) => rename(e.target.value)}
            placeholder={t.title}
            aria-label={t.title}
          />
          <button
            className="mu-primary"
            disabled={
              busy ||
              !name.trim() ||
              resolve(selection).length !== selection.length
            }
          >
            {t.publish}
          </button>
          <button
            type="button"
            onClick={() => {
              select([]);
              rename("");
            }}
          >
            {t.cancel}
          </button>
        </form>
      )}
      <div role="status" className="mu-notice">
        {message}
      </div>
      {isChart && (
        <>
          <h2>{genre ? t.top : t.hot}</h2>
          <p>
            {t.week} {week} · {t.rule}
          </p>
          <select
            aria-label={t.genre}
            value={genre}
            onChange={(e) => go({ tab: "chart", genre: e.target.value })}
          >
            <option value="">{t.all}</option>
            {[
              ...new Set(
                songs.map((s) => s.genre).filter((g): g is string => !!g),
              ),
            ].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </>
      )}
      {detail && (!single || !visible.length) && (
        <header>
          <h2>{heading || t.missing}</h2>
          {list && (
            <>
              <button onClick={() => share("list", list.id)}>{t.copy}</button>
              {list.mine && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm(t.confirm)) void act("remove", list.id);
                  }}
                >
                  {t.delete}
                </button>
              )}
            </>
          )}
        </header>
      )}
      {artist && !single && source[0]?.curated && (
        <div key={artist}>
          <p>
            {t.curated}{source[0].manager||source[0].claimable ? " · " : ""}
            {source[0].manager ? (
              <Link to={"/profile/" + source[0].manager}>{t.managed} ↗</Link>
            ) : (
              source[0].claimable ? t.unclaimed : null
            )}
          </p>
          {source[0].claimable &&
            (!user ? (
              <Link
                to={
                  "/auth?next=" +
                  encodeURIComponent(base + "?" + params.toString())
                }
              >
                {t.loginClaim} ↗
              </Link>
            ) : source[0].request_status ? (
              <p role="status">
                {source[0].request_status === "declined"
                  ? t.declined
                  : t.pending}
              </p>
            ) : (
              <details>
                <summary>{t.request}</summary>
                <p>{t.proof}</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void act(
                      "artist_request",
                      artist,
                      String(
                        new FormData(e.currentTarget).get("evidence"),
                      ).trim(),
                    );
                  }}
                >
                  <input
                    name="evidence"
                    aria-label={t.evidence}
                    placeholder={t.evidence}
                    required
                    type="url"
                    pattern="https://.+"
                    maxLength={400}
                  />
                  <button disabled={busy} type="submit">
                    {t.submit}
                  </button>
                </form>
              </details>
            ))}
        </div>
      )}
      {artist && !single && source[0] && !source[0].curated && (
        <Link to={"/profile/" + artist}>{t.publisher} ↗</Link>
      )}
      {showLists ? (
        <div className="mu-shelf">
          {!filteredLists.length && <p>{search ? t.none : t.noLists}</p>}
          {filteredLists.map((l) => (
            <button key={l.id} onClick={() => go({ list: l.id })}>
              {resolve(l.tracks)[0] && <Cover song={resolve(l.tracks)[0]} />}
              <strong>{l.title}</strong>
              <small>{l.tracks.length} ♪</small>
            </button>
          ))}
        </div>
      ) : (
        <>
          {!detail && tab === "latest" && !search && visible.length >= 4 && (
            <>
              <h2>
                {visible.every((s) => s.curated)
                  ? t.picks
                  : visible.some((s) => s.curated)
                    ? t.browse
                    : t.latest}
              </h2>
              <div className="mu-shelf">
                {visible.slice(0, 10).map((s) => (
                  <button
                    key={s.id}
                    onClick={() => listen(s)}
                    aria-label={t.listen + " · " + s.title}
                  >
                    <Cover song={s} />
                    <strong>{s.title}</strong>
                    <small>
                      {s.artist || t.unknown}
                      {s.curated && " · " + t.curated}
                    </small>
                  </button>
                ))}
              </div>
            </>
          )}
          {!visible.length && (
            <p>
              {search
                ? t.none
                : isChart
                  ? t.noVotes
                  : detail
                    ? t.missing
                    : t.empty}
            </p>
          )}
          {visible.map((s) => (
            <article key={s.id} aria-current={current === s.id}>
              <div className="mu-row">
                {isChart && <b>{ranked.indexOf(s) + 1}</b>}
                <button
                  className="mu-play"
                  aria-label={t.listen + " · " + s.title}
                  onClick={() => listen(s)}
                >
                  <Cover song={s} />
                  <span>▶</span>
                </button>
                <div className="mu-info">
                  <strong>{s.title}</strong>
                  {s.artist ? (
                    <button
                      onClick={() => go({artist:s.publisher, artistKind:s.curated?"curated":"owned", name:s.artist!})}
                    >
                      {s.artist}
                    </button>
                  ) : (
                    <Link to={"/profile/" + s.publisher}>{t.publisher}</Link>
                  )}
                  {s.curated && <small>{t.curated}</small>}
                  <small>
                    {[
                      s.genre,
                      playerSource(s.url)?.name || secureLink(s.url)?.hostname,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </small>
                </div>
                <div className="mu-vote">
                  {user && (
                    <button
                      disabled={busy || s.voted}
                      onClick={() => act("vote", s.id)}
                    >
                      {s.voted ? "✓ " + t.voted : t.vote}
                    </button>
                  )}
                  {(isChart || s.votes > 0) && <small>{s.votes} {t.votes}</small>}
                </div>
                <Popover open={actionId === s.id} onOpenChange={open => setActionId(open ? s.id : null)}>
                  <PopoverTrigger asChild>
                    <button type="button" className="mu-more" aria-label={webT("media.actions") + " · " + s.title}>
                      <MoreHorizontal size={20} aria-hidden />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="end" collisionPadding={12} aria-label={s.title}
                    className="mu-actions w-64 max-w-[90vw] overflow-auto p-2"
                    onClick={event => { if ((event.target as Element).closest("button,a")) setActionId(null); }}>
                    {user && (
                      <button
                        aria-pressed={selection.includes(s.id)}
                        onClick={() => toggle(s.id)}
                      >
                        {selection.includes(s.id) ? "✓ " + t.remove : "＋ " + t.add}
                      </button>
                    )}
                    <button onClick={() => share("song", s.id)}>{t.copy}</button>
                    {s.moment && (
                      <Link to={"/moments/" + s.moment}>{t.moment} ↗</Link>
                    )}
                    {s.curated ? (
                      <>
                        <a href={s.url} target="_blank" rel="noopener noreferrer">
                          {t.official} ↗
                        </a>
                        {!artist && s.claimable && (
                          <button
                            onClick={() =>
                              go({
                                artist:s.publisher, artistKind:s.curated?"curated":"owned",
                                name: s.artist!,
                              })
                            }
                          >
                            {t.request}
                          </button>
                        )}
                      </>
                    ) : (
                      <Link to={"/content-drops/" + s.id}>{t.release} ↗</Link>
                    )}
                    {user && !s.curated && (
                      <button
                        disabled={busy}
                        onClick={() =>
                          act(s.following ? "unfollow" : "follow", s.publisher)
                        }
                      >
                        {s.following ? t.unfollow : t.follow}
                      </button>
                    )}
                  </PopoverContent>
                </Popover>
              </div>
            </article>
          ))}
        </>
      )}
      {user && !detail && <MusicEmail key={user} />}
    </section>
  );
}
