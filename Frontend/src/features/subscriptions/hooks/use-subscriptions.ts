import { useQuery } from "@tanstack/react-query";
import apiClient from "@/shared/services/api-client";

export function useSubscriptionsQuery(
  getToken: () => Promise<string | null>,
  enabled: boolean
) {
  return useQuery<any[]>({
    queryKey: ["subscriptions"],
    queryFn: async () => {
      const token = await getToken();
      const response = await apiClient.get("/channels/subscriptions", {
        headers: { Authorization: `Bearer ${token}` },
      });
      return response.data || [];
    },
    enabled,
  });
}
