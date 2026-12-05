import { useInfiniteQuery } from "@tanstack/react-query";
import apiClient from "@/shared/services/api-client";

export function useSearchQuery(query: string | null, sortBy: string) {
  return useInfiniteQuery({
    queryKey: ["search", query, sortBy],
    queryFn: async ({ pageParam }) => {
      if (!query) return { videos: [], nextCursor: undefined };
      const response = await apiClient.get(`/videos/search/${encodeURIComponent(query)}`, {
        params: {
          cursor: pageParam,
          limit: 12,
          sortBy,
        },
      });
      return response.data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
    enabled: !!query,
  });
}
