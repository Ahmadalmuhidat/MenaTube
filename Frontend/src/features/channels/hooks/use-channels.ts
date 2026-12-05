import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/shared/services/api-client";

export function useChannelQuery(
  channelId: string,
  getToken: () => Promise<string | null>,
  isSignedIn: boolean,
  isLoaded: boolean
) {
  return useQuery({
    queryKey: ["channel", channelId],
    queryFn: async () => {
      const token = isSignedIn ? await getToken() : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await apiClient.get(`/channels/${channelId}`, { headers });
      return response.data;
    },
    enabled: isLoaded,
  });
}

export function useSubscribeMutation(
  channelId: string,
  getToken: () => Promise<string | null>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (isSubscribed: boolean) => {
      const token = await getToken();
      const endpoint = isSubscribed
        ? `/channels/${channelId}/unsubscribe`
        : `/channels/${channelId}/subscribe`;
      const response = await apiClient.post(
        endpoint,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    },
    onSuccess: () => {
      // Invalidate queries to update sidebar subscriptions and channel details
      queryClient.invalidateQueries({ queryKey: ["subscriptions"] });
      queryClient.invalidateQueries({ queryKey: ["channel", channelId] });
      queryClient.invalidateQueries({ queryKey: ["video"] });
      queryClient.invalidateQueries({ queryKey: ["videos"] });
      queryClient.invalidateQueries({ queryKey: ["feed"] });
    },
  });
}
