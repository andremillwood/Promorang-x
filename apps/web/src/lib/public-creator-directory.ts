import { supabase } from "@/integrations/supabase/client";
import { PUBLIC_CONTENT_FIELDS, isPublicContentId, isPublicDatedContent, uniquePublicContent, type PublicDirectoryContent } from "@/lib/public-content-directory";

export type PublicCreator = {
  handle: string;
  display_name: string;
  avatar_url: string | null;
  headline: string | null;
  bio: string | null;
  content_ids: string[];
};

export const PUBLIC_CREATOR_FIELDS = "handle,display_name,avatar_url,headline,bio,content_ids" as const;

export const validCreatorHandle = (value: unknown): value is string => typeof value === "string" && /^[a-z0-9][a-z0-9_.-]{0,63}$/.test(value);
export const creatorHref = (handle: string) => `/creators/${encodeURIComponent(handle)}`;

// A valid HTTPS path on a public hostname; no credentials, query secrets, fragments or local addresses.
export function publicCreatorAvatar(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const host = url.hostname.toLowerCase();
    if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash ||
        (url.port && url.port !== "443") || !host.includes(".") || /^\d+(?:\.\d+){3}$/.test(host) ||
        host.startsWith("[") || /\.(?:local|localhost|internal)$/.test(host)) return null;
    return url.href;
  } catch { return null; }
}
function normalizedCreator(value: any): PublicCreator | null {
  if (!validCreatorHandle(value?.handle) || typeof value.display_name !== "string" || !value.display_name.trim()) return null;
  return {handle:value.handle,display_name:value.display_name.includes("@") ? value.handle : value.display_name.trim(),
    avatar_url:publicCreatorAvatar(typeof value.avatar_url === "string" ? value.avatar_url : null),
    headline:typeof value.headline === "string" ? value.headline : null,bio:typeof value.bio === "string" ? value.bio : null,
    content_ids:[...new Set<string>((Array.isArray(value.content_ids) ? value.content_ids : []).filter(isPublicContentId))].slice(0,12)};
}

/** Never read user_roles, base profiles, private relationship or balance data in the browser. */
export async function readPublicCreators(handle?: string): Promise<PublicCreator[]> {
  if (handle !== undefined && !validCreatorHandle(handle)) throw new TypeError();
  let query = (supabase as any).from("view_public_creator_directory").select(PUBLIC_CREATOR_FIELDS);
  if (handle !== undefined) query = query.eq("handle",handle);
  const { data,error } = await query.order("handle",{ascending:true}).limit(handle ? 2 : 96);
  if (error) throw error;
  const rows = ((data || []) as any[]).map(normalizedCreator).filter((row):row is PublicCreator => row !== null && (handle === undefined || row.handle===handle));
  return rows.filter(row=>rows.filter(candidate=>candidate.handle===row.handle).length===1);
}

/** Only existing public directory records explicitly linked to the opted-in profile. */
export async function readCreatorPublicContent(ids: string[]): Promise<PublicDirectoryContent[]> {
  const allowed = [...new Set(ids.filter(isPublicContentId))].slice(0,12);
  if (!allowed.length) return [];
  const now=Date.now();
  const {data,error}=await supabase.from("view_public_content_directory").select(PUBLIC_CONTENT_FIELDS)
    .in("id",allowed).lte("posted_at",new Date(now).toISOString()).order("posted_at",{ascending:false}).limit(48);
  if(error) throw error;
  return uniquePublicContent((data||[]).filter(row=>allowed.includes(row.id) && isPublicDatedContent(row,now)) as PublicDirectoryContent[]);
}
