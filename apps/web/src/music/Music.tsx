import { MusicEmail } from "./MusicEmail";
import { useState, useEffect } from "react";
import { Link, useHref, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useI18n } from "@/i18n/I18nContext";
import { supabase } from "@/integrations/supabase/client";
import { musicCopy } from "../i18n/music-copy";
import { usePlayer } from "./Session";
import {
  chart,
  playerSource,
  secureLink,
  type Library,
  type Song,
} from "./model";
import "./music.css";

// Narrow RPC boundary until generated Supabase declarations include the migration.
type Reply<T> = PromiseLike<{ data: T | null; error: unknown }>;
const musicDb = supabase as unknown as {
  rpc(fn: "music_library"): Reply<Library>;
  rpc(
    fn: "music_action",
    args: {
      action: string;
      target: string | null;
      name: string | null;
      tracks: string[] | null;
    },
  ): Reply<string>;
};
async function readLibrary() {
  const { data, error } = await musicDb.rpc("music_library");
  if (error || !data) throw error || new Error();
  return data;
}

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
  const { session, activeRole } = useAuth();
  const user = session?.user.id;
  const { locale } = useI18n();
  const t = musicCopy(locale);
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") || "latest",
    genre = params.get("genre") || "";
  const [search, find] = useState(""),
    [selection, select] = useState<string[]>([]),
    [name, rename] = useState("");
  const { current, start } = usePlayer();
  const [message, notify] = useState(""),
    [busy, setBusy] = useState(false);
  const base = useHref("/music");
  const query = useQuery({
    queryKey: ["music-library", user || null],
    queryFn: readLibrary,
    refetchInterval: 60000,
    retry: 1,
  });
  useEffect(() => {
    select([]);
    rename("");
    notify("");
  }, [user]);
  function go(next: Record<string, string>) {
    find("");
    notify("");
    setParams(next);
  }
  async function act(action: string, target?: string, proof?: string) {
    setBusy(true);
    notify("");
    try {
      const { data: result, error } = await musicDb.rpc("music_action", {
        action,
        target: target || null,
        name: action === "publish" ? name.trim() : (proof ?? null),
        tracks: action === "publish" ? selection : null,
      });
      if (error || !result) throw error || new Error();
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
        <h1>{t.music}</h1>
        {query.error ? (
          <div role="alert">
            {t.unavailable}{" "}
            <button onClick={() => query.refetch()}>{t.retry}</button>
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
  // Keep the editorial URL stable. A matching credit alone cannot attach a publisher.
  const credited = artist
    ? songs.filter((s) => s.artist === params.get("name"))
    : [];
  const own = credited.filter((s) => s.publisher === artist);
  const manager = own[0]?.curated ? own[0].manager : null;
  const artistSongs = manager
    ? [...own, ...credited.filter((s) => !s.curated && s.publisher === manager)]
    : own;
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
      <header>
        <h1>{t.music}</h1>
        {["brand", "merchant", "agency", "host", "admin"].includes(
          String(activeRole),
        ) && <Link to="/content-drops?tab=create&kind=song">{t.create} ↗</Link>}
      </header>
      <nav aria-label={t.music}>
        {detail ? (
          <button onClick={() => go({})}>← {t.back}</button>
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
          onChange={(e) => find(e.target.value)}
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
      {user && <MusicEmail key={user} />}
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
      {detail && (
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
            {t.curated} ·{" "}
            {source[0].manager ? (
              <Link to={"/profile/" + source[0].manager}>{t.managed} ↗</Link>
            ) : (
              t.unclaimed
            )}
          </p>
          {!source[0].manager &&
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
          {!detail && tab === "latest" && visible.length > 0 && (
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
                      onClick={() =>
                        go({
                          artist:
                            (s.curated
                              ? undefined
                              : songs.find(
                                  (p) =>
                                    p.curated &&
                                    p.manager === s.publisher &&
                                    p.artist === s.artist,
                                )?.publisher) ?? s.publisher,
                          name: s.artist!,
                        })
                      }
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
                  <small>
                    {s.votes} {t.votes}
                  </small>
                </div>
              </div>
              <div className="mu-chips">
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
                    {!artist && !s.manager && (
                      <button
                        onClick={() =>
                          go({
                            artist:
                              (s.curated
                                ? undefined
                                : songs.find(
                                    (p) =>
                                      p.curated &&
                                      p.manager === s.publisher &&
                                      p.artist === s.artist,
                                  )?.publisher) ?? s.publisher,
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
              </div>
            </article>
          ))}
        </>
      )}
    </section>
  );
}
