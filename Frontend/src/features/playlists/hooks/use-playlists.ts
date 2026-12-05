import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/shared/services/api-client";

export interface Playlist {
  id: string;
  title: string;
  description: string | null;
  isPublic: boolean;
  canEdit?: boolean;
  videos: any[];
  _count?: { videos: number };
}

export function usePlaylistsQuery(getToken: () => Promise<string | null>, enabled: boolean) {
  return useQuery<Playlist[]>({
    queryKey: ["playlists"],
    queryFn: async () => {
      const token = await getToken();
      const response = await apiClient.get("/playlists", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data || [];
    },
    enabled,
  });
}

export function usePlaylistQuery(id: string, getToken: () => Promise<string | null>) {
  return useQuery<Playlist>({
    queryKey: ["playlist", id],
    queryFn: async () => {
      const token = await getToken();
      const response = await apiClient.get(`/playlists/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    enabled: !!id,
  });
}

export function useCreatePlaylistMutation(getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (data: { name: string; description?: string; isPublic?: boolean }) => {
      const token = await getToken();
      const response = await apiClient.post("/playlists", data, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data as Playlist;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["playlists"] }),
  });
}

export function useUpdatePlaylistMutation(getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; title?: string; description?: string; isPublic?: boolean }) => {
      const token = await getToken();
      const response = await apiClient.put(`/playlists/${id}`, data, {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data as Playlist;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
      queryClient.invalidateQueries({ queryKey: ["playlist", variables.id] });
    },
  });
}

export function useDeletePlaylistMutation(getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const token = await getToken();
      await apiClient.delete(`/playlists/${id}`, { headers: { Authorization: `Bearer ${token}` } });
    },
    onSuccess: (_, id) => {
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
      queryClient.removeQueries({ queryKey: ["playlist", id] });
    },
  });
}

export function usePlaylistVideoMutation(getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ playlistId, videoId, remove = false }: { playlistId: string; videoId: string; remove?: boolean }) => {
      const token = await getToken();
      const response = await apiClient.request({
        method: remove ? "delete" : "post",
        url: `/playlists/${playlistId}/video`,
        data: { playlistId, videoId },
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["playlist", variables.playlistId] });
      queryClient.invalidateQueries({ queryKey: ["playlists"] });
    },
  });
}

export function useHistoryQuery(getToken: () => Promise<string | null>) {
  return useInfiniteQuery({
    queryKey: ["history"],
    queryFn: async ({ pageParam }) => {
      const token = await getToken();
      const response = await apiClient.get("/videos/history", {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          cursor: pageParam,
          limit: 12,
        },
      });
      return response.data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
  });
}

export function useLikedQuery(getToken: () => Promise<string | null>, enabled: boolean = true) {
  return useInfiniteQuery({
    queryKey: ["liked-videos"],
    queryFn: async ({ pageParam }) => {
      const token = await getToken();
      if (!token) return { videos: [], nextCursor: undefined };
      const response = await apiClient.get("/videos/liked", {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          cursor: pageParam,
          limit: 12,
        },
      });
      return response.data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
    enabled,
  });
}

export function useWatchLaterQuery(getToken: () => Promise<string | null>) {
  return useInfiniteQuery({
    queryKey: ["watch-later"],
    queryFn: async ({ pageParam }) => {
      const token = await getToken();
      const response = await apiClient.get("/videos/watch-later", {
        headers: { Authorization: `Bearer ${token}` },
        params: {
          cursor: pageParam,
          limit: 12,
        },
      });
      return response.data;
    },
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    initialPageParam: undefined as string | undefined,
  });
}

export function useClearHistoryMutation(getToken: () => Promise<string | null>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const token = await getToken();
      await apiClient.delete("/videos/history", {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["history"] });
    },
  });
}
