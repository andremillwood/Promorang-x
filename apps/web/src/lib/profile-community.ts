import { supabase } from "@/integrations/supabase/client";
type CrewSeat = { crew_id: string };
type SceneSeat = { scene_id: string };
type CrewSummary = { id: string; name: string };
export type ProfileScene = { id: string; slug: string; title: string; image_url: string | null };
export type ProfileCommunity = {
  crew: { id: string; name: string | null } | null;
  crewUnavailable: boolean;
  scenes: ProfileScene[];
  sceneCount: number;
  scenesUnavailable: boolean;
};
const idOk = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const slugOk = (v: unknown): v is string => typeof v === "string" && /^[a-z0-9][a-z0-9-]{0,159}$/i.test(v);

/** Owner's actual active associations only. No invite codes, member lists, attribution or rewards. */
export async function readOwnProfileCommunity(userId: string): Promise<ProfileCommunity> {
  if (!idOk(userId)) throw new TypeError();
  const db = supabase as any;
  const {data:session,error:sessionError}=await supabase.auth.getSession();
  if (sessionError || session?.session?.user?.id!==userId) throw new Error();
  const [crewSeats, sceneSeats] = await Promise.all([
    db.from("world_crew_members").select("crew_id").eq("user_id",userId).limit(2),
    db.from("scene_memberships").select("scene_id").eq("user_id",userId).eq("membership_state","active").limit(30),
  ]);
  const state: ProfileCommunity={crew:null,crewUnavailable:Boolean(crewSeats.error),scenes:[],sceneCount:0,scenesUnavailable:Boolean(sceneSeats.error)};
  const crewIds = [...new Set<string>((crewSeats.data || []).map((seat:CrewSeat)=>seat.crew_id).filter(idOk))];
  if (!state.crewUnavailable && crewIds.length===1) {
    // Current RLS permits the creator to read the crew record, not every seat holder.
    // A missing name does not erase a verified seat.
    const {data,error}=await db.from("world_crews").select("id,name").eq("id",crewIds[0]).limit(1);
    const row = (data || []).find((x:CrewSummary)=>x.id===crewIds[0] && typeof x.name==="string" && x.name.trim());
    state.crew={id:crewIds[0],name:!error && row ? row.name.trim() : null};
  } else if (crewIds.length>1) state.crewUnavailable=true;
  const sceneIds=[...new Set<string>((sceneSeats.data||[]).map((seat:SceneSeat)=>seat.scene_id).filter(idOk))];
  if (!state.scenesUnavailable) {
    state.sceneCount=sceneIds.length;
    if (sceneIds.length) {
      // Only public active scenes; no private-scene names inferred for another person.
      const {data,error}=await db.from("scenes").select("id,slug,title,image_url").in("id",sceneIds).eq("visibility","public").eq("status","active").limit(30);
      state.scenesUnavailable=Boolean(error);
      if (!error) state.scenes=(data||[]).filter((x:ProfileScene)=>sceneIds.includes(x.id)&&slugOk(x.slug)&&typeof x.title==="string"&&x.title.trim());
    }
  }
  return state;
}
