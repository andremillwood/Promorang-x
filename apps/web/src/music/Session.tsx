import {
  createContext,
  useState,
  useContext,
  useEffect,
  lazy,
  Suspense,
  type ReactNode,
} from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import type { Song } from "./model";
const Player = lazy(() => import("./Player"));
const Context = createContext<{
  current: string;
  start: (songs: Song[], id: string) => void;
}>({ current: "", start: () => {} });
export const usePlayer = () => useContext(Context);

// Keep the same provider frame mounted across discovery and cultural routes.
// End the session on identity changes and before entering private workflows.
export function MusicSession({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const { pathname } = useLocation();
  const [songs, queue] = useState<Song[]>([]);
  const [current, move] = useState("");
  const index = songs.findIndex((s) => s.id === current);
  const browse =
    /^\/(music|content-drops|moments|discover|scenes|venues|profile|today|home|creators|search)(\/|$)/.test(
      pathname,
    );
  useEffect(() => {
    move("");
    queue([]);
  }, [session?.user.id, browse]);
  useEffect(() => {
    if (!songs.length) return;
    const expiry = Math.min(
      ...songs.map((song) =>
        song.ends_at ? Date.parse(song.ends_at) : Infinity,
      ),
    );
    if (!Number.isFinite(expiry)) return;
    const timer = setTimeout(
      () => {
        const live = songs.filter(
          (song) => !song.ends_at || Date.parse(song.ends_at) > Date.now(),
        );
        if (!live.some((song) => song.id === current)) {
          move("");
          queue([]);
        } else queue(live);
      },
      Math.min(2147483647, Math.max(0, expiry - Date.now())),
    );
    return () => clearTimeout(timer);
  }, [current, songs]);
  return (
    <Context.Provider
      value={{
        current,
        start: (items, id) => {
          queue(items);
          move(id);
        },
      }}
    >
      {children}
      {browse && index >= 0 && (
        <Suspense fallback={null}>
          <div className="mu-dock">
            <Player
              songs={songs}
              index={index}
              move={move}
              close={() => {
                move("");
                queue([]);
              }}
            />
          </div>
        </Suspense>
      )}
    </Context.Provider>
  );
}
