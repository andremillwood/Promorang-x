import { useState } from "react";
import { useI18n } from "@/i18n/I18nContext";
import { musicCopy } from "../i18n/music-copy";
import { playerSource, type Song } from "./model";
import "./music.css";
export default function Player({
  songs,
  index,
  move,
  close,
}: {
  songs: Song[];
  index: number;
  move: (id: string) => void;
  close: () => void;
}) {
  const { locale } = useI18n(),
    t = musicCopy(locale);
  const song = songs[index],
    source = playerSource(song.url);
  const [compact, setCompact] = useState(false);
  const canShrink = source?.name === "Spotify";
  return (
    <aside className="mu mu-player" aria-label={t.listen}>
      <div className="mu-controls">
        <button
          disabled={!index}
          aria-label={t.prev}
          onClick={() => move(songs[index - 1].id)}
        >
          ◀
        </button>
        <div>
          <strong>{song.title}</strong>
          <small>
            {song.artist || source?.name || t.unknown}
            {song.curated && " · " + t.curated}
          </small>
        </div>
        <button
          disabled={index === songs.length - 1}
          aria-label={t.next}
          onClick={() => move(songs[index + 1].id)}
        >
          ▶
        </button>
        {canShrink && (
          <button
            aria-label={compact ? t.expand : t.mini}
            onClick={() => setCompact(!compact)}
          >
            {compact ? "＋" : "−"}
          </button>
        )}
        <button aria-label={t.close} onClick={close}>
          ×
        </button>
      </div>
      {source && (
        <iframe
          key={source.src}
          title={source.name + " · " + song.title}
          src={source.src}
          height={canShrink && compact ? 80 : source.height}
          width="100%"
          allow="encrypted-media; fullscreen; picture-in-picture"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      )}
      <div className="mu-foot">
        <a href={song.url} target="_blank" rel="noopener noreferrer">
          {source ? t.original : t.external} ↗
        </a>
        {songs[index + 1] && (
          <small>
            {t.queue} · {songs[index + 1].title}
          </small>
        )}
      </div>
    </aside>
  );
}
