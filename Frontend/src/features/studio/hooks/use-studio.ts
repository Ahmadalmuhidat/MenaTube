import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/shared/services/api-client";

export function useStudioStatsQuery(
  getToken: () => Promise<string | null>,
  isSignedIn: boolean,
  isLoaded: boolean
) {
  return useQuery({
    queryKey: ["studio-stats"],
    queryFn: async () => {
      const token = await getToken();
      const response = await apiClient.get("/studio/stats", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    enabled: isLoaded && isSignedIn,
  });
}

export function useStudioVideosQuery(
  getToken: () => Promise<string | null>,
  isSignedIn: boolean,
  isLoaded: boolean
) {
  return useQuery({
    queryKey: ["studio-videos"],
    queryFn: async () => {
      const token = await getToken();
      const response = await apiClient.get("/studio/videos", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    enabled: isLoaded && isSignedIn,
  });
}

export function useDeleteVideoMutation(
  getToken: () => Promise<string | null>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const token = await getToken();
      await apiClient.delete(`/videos/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["studio-videos"] });
      queryClient.invalidateQueries({ queryKey: ["studio-stats"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}

export function useEditVideoMutation(
  videoId: string,
  getToken: () => Promise<string | null>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (values: FormData | Record<string, any>) => {
      const token = await getToken();
      const isFormData = values instanceof FormData;
      const response = await apiClient.put(`/videos/${videoId}`, values, {
        headers: {
          Authorization: `Bearer ${token}`,
          ...(isFormData ? { "Content-Type": "multipart/form-data" } : {}),
        },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["studio-videos"] });
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
    },
  });
}

export function useChannelMyQuery(
  getToken: () => Promise<string | null>,
  isSignedIn: boolean,
  isLoaded: boolean
) {
  return useQuery({
    queryKey: ["channel-my"],
    queryFn: async () => {
      const token = await getToken();
      const response = await apiClient.get("/channels/my", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data;
    },
    enabled: isLoaded && isSignedIn,
  });
}

export function useUpdateChannelMutation(
  getToken: () => Promise<string | null>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (formData: FormData) => {
      const token = await getToken();
      const response = await apiClient.patch("/channels/me", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channel-my"] });
      queryClient.invalidateQueries({ queryKey: ["channel"] });
    },
  });
}
