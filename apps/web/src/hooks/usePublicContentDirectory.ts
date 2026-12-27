import { useQuery } from "@tanstack/react-query";
import { readPublicContentDirectory } from "@/lib/public-content-directory";

export function usePublicContentDirectory({contentId, limit = 48, enabled = true}: {contentId?:string;limit?:number;enabled?:boolean} = {}) {
  return useQuery({
    queryKey:["public-content-directory",contentId || null,limit],
    queryFn:() => readPublicContentDirectory(contentId,limit),
    enabled,
    retry:1,
    staleTime:30_000,
  });
}
