import { keepPreviousData, useInfiniteQuery, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/shared/services/api-client";

export function useVideosInfiniteQuery(query?: string | null, category?: string | null) {
  return useInfiniteQuery({
    queryKey: ["videos", query, category],
    queryFn: async ({ pageParam }) => {
      const url = query
        ? `/videos/search/${encodeURIComponent(query)}`
        : "/videos";

      const params: any = {
        cursor: pageParam,
        limit: 12,
      };

      if (category && category !== "All") {
        params.category = category;
      }

      const response = await apiClient.get(url, { params });
      return response.data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
    placeholderData: keepPreviousData,
  });
}

export function useSuggestionsQuery(videoId: string, category?: string) {
  return useQuery<any[]>({
    queryKey: ["suggestions", videoId, category],
    queryFn: async () => {
      if (category && category !== "All" && category !== "Related") {
        const response = await apiClient.get(`/videos`, {
          params: { category, limit: 12 },
        });
        return response.data.videos || [];
      }
      
      const response = await apiClient.get(`/videos/suggestions/${videoId}`);
      return response.data || [];
    },
  });
}

export function useVideoDetailsQuery(
  videoId: string,
  getToken: () => Promise<string | null>,
  isSignedIn: boolean,
  isLoaded: boolean
) {
  return useQuery({
    queryKey: ["video", videoId],
    queryFn: async () => {
      const token = isSignedIn ? await getToken() : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await apiClient.get(`/videos/${videoId}`, { headers });
      return response.data;
    },
    enabled: isLoaded,
  });
}

export function useLikeMutation(videoId: string, getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await getToken();
      const response = await apiClient.post(
        "/videos/like",
        { videoId },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
      queryClient.invalidateQueries({ queryKey: ["liked-videos"] });
    },
  });
}

export function useDislikeMutation(videoId: string, getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await getToken();
      const response = await apiClient.post(
        "/videos/dislike",
        { videoId },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
    },
  });
}

export function useWatchLaterToggleMutation(videoId: string, getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await getToken();
      const response = await apiClient.post(
        `/videos/watch-later/${videoId}/toggle`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
      queryClient.invalidateQueries({ queryKey: ["watch-later"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}

export function useRecordViewMutation(videoId: string, getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      const token = await getToken();
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Bearer ${token}`;
      }
      await apiClient.post(
        `/videos/view`,
        { videoId },
        { headers }
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["history"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      queryClient.invalidateQueries({ queryKey: ["suggestions", videoId] });
    },
  });
}
