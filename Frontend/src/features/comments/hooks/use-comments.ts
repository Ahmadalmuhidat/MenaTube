import { useMutation, useQueryClient } from "@tanstack/react-query";
import apiClient from "@/shared/services/api-client";

export function useAddCommentMutation(
  videoId: string,
  getToken: () => Promise<string | null>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (content: string) => {
      const token = await getToken();
      const response = await apiClient.post(
        "/videos/comment",
        { videoId, content },
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      return response.data;
    },
    onSuccess: () => {
      // Invalidate watch queries to update comment lists
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
    },
  });
}

export function useDeleteCommentMutation(
  videoId: string,
  getToken: () => Promise<string | null>
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (commentId: string) => {
      const token = await getToken();
      await apiClient.delete(`/videos/comment/${commentId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["video", videoId] });
    },
  });
}
