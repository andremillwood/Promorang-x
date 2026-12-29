import { useQuery } from "@tanstack/react-query";
import { FeedIntent, getForYouFeed } from "@/services/feed";
import { useAuth } from "@/contexts/AuthContext";

export const useForYouFeed = (intent: FeedIntent | null) => {
  const { user, loading } = useAuth();

  const query = useQuery({
    queryKey: ["for-you-feed", user?.id, intent],
    queryFn: ({signal}) => getForYouFeed({ actorId: user!.id, intent, signal }),
    enabled: !!user && !loading,
    staleTime: 0,
    gcTime: 0,
  });
  return {...query, isLoading: loading || query.isLoading, data: loading || !user ? undefined : query.data};
};
