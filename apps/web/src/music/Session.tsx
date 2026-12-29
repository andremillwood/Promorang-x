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
import { useMusicLibrary } from "./library";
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
  const { session, user, loading } = useAuth();
  const actor=session?.user?.id??null;
  const ready=!loading&&(user?.id??null)===actor;
  const { pathname } = useLocation();
  const [songs, queue] = useState<Song[]>([]);
  const [queueOwner,setQueueOwner]=useState<string|null>(null);
  const [current, move] = useState("");
  const browse =
    pathname === "/" || /^\/(music|content-drops|moments|discover|scenes|venues|profile|today|home|creators|search|for-you)(\/|$)/.test(
      pathname,
    );
  const {query}=useMusicLibrary(browse&&ready&&queueOwner===actor&&songs.length>0);
  const active=ready&&browse&&queueOwner===actor&&query.data
    ? songs.flatMap(song=>query.data!.songs.find(s=>s.id===song.id&&(!s.ends_at||Date.parse(s.ends_at)>Date.now()))??[])
    : [];
  const index=active.findIndex(s=>s.id===current);
  useEffect(() => {
    move("");
    queue([]);
    setQueueOwner(actor);
  }, [actor, browse,ready]);
  useEffect(()=>{
    if(songs.length&&query.data&&index<0){move("");queue([]);}
  },[query.data,index,songs.length]);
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
          if(!ready||!browse||!items.some(song=>song.id===id&&(!song.ends_at||Date.parse(song.ends_at)>Date.now())))return;
          setQueueOwner(actor);
          queue(items);
          move(id);
        },
      }}
    >
      {children}
      {index >= 0 && (
        <Suspense fallback={null}>
          <div className="mu-dock">
            <Player
              songs={active}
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
