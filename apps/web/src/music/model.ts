export type Song = {
  curated?: boolean;
  manager?: string | null;
  claimable?: boolean;
  request_status?: "pending" | "approved" | "declined" | null;
  id: string;
  title: string;
  artist: string | null;
  genre: string | null;
  publisher: string;
  url: string;
  cover: string | null;
  moment: string | null;
  ends_at?: string | null;
  votes: number;
  voted: boolean;
  following: boolean;
};
export type Playlist = {
  id: string;
  title: string;
  mine: boolean;
  tracks: string[];
};
export type Library = { week: string; songs: Song[]; lists: Playlist[] };

export function secureLink(raw?: string | null) {
  try {
    const u = new URL(raw || "");
    return u.protocol === "https:" && !u.username && !u.password && !u.port
      ? u
      : null;
  } catch {
    return null;
  }
}

// Construct only documented player paths. Never embed arbitrary user input.
export function playerSource(raw: string) {
  const u = secureLink(raw);
  if (!u) return null;
  const host = u.hostname.replace(/^www\./, "");
  const path = u.pathname.replace(/\/$/, "");
  if (host === "open.spotify.com") {
    const match = path.match(
      /^\/(?:intl-[a-z]{2}\/)?track\/([a-zA-Z0-9]{22})$/,
    );
    if (match)
      return {
        name: "Spotify",
        src: "https://open.spotify.com/embed/track/" + match[1],
        height: 152,
      };
  }
  if (
    [
      "youtube.com",
      "m.youtube.com",
      "youtu.be",
      "youtube-nocookie.com",
    ].includes(host)
  ) {
    const id =
      host === "youtu.be"
        ? path.slice(1)
        : path === "/watch"
          ? u.searchParams.get("v")
          : path.match(/^\/(?:shorts|embed|live)\/([^/]+)$/)?.[1];
    if (id && /^[\w-]{11}$/.test(id))
      return {
        name: "YouTube",
        src: "https://www.youtube-nocookie.com/embed/" + id,
        height: 216,
      };
  }
  if (host === "audiomack.com") {
    const match = path.match(/^\/([\w-]+)\/song\/([\w-]+)$/);
    if (match)
      return {
        name: "Audiomack",
        src: "https://audiomack.com/embed/song/" + match[1] + "/" + match[2],
        height: 252,
      };
  }
  return null;
}
export function chart(songs: Song[], genre: string) {
  return songs
    .filter((s) => s.votes > 0 && (!genre || s.genre === genre))
    .sort((a, b) => b.votes - a.votes || a.id.localeCompare(b.id))
    .slice(0, genre ? 20 : 50);
}
