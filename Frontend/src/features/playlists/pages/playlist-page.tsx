import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import { Skeleton } from "@/shared/ui/skeleton";
import { PlaylistDetailLayout } from "../components/playlist-detail-layout";
import {
  usePlaylistQuery,
  usePlaylistVideoMutation,
  useUpdatePlaylistMutation,
  useDeletePlaylistMutation,
} from "../hooks/use-playlists";

export default function PlaylistPage() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { getToken } = useAuth();
  const { data: playlist, isLoading, isError } = usePlaylistQuery(id, getToken);
  const videoMutation = usePlaylistVideoMutation(getToken);
  const updatePlaylist = useUpdatePlaylistMutation(getToken);
  const deletePlaylist = useDeletePlaylistMutation(getToken);

  if (isLoading) {
    return (
      <main className="w-full min-h-screen px-4 md:px-8 lg:px-12 py-8">
        <Skeleton className="h-8 w-32 mb-8" />
        <div className="flex flex-col lg:flex-row gap-8">
          <Skeleton className="w-full lg:w-[360px] h-[480px] rounded-3xl" />
          <div className="flex-1 space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        </div>
      </main>
    );
  }

  if (isError || !playlist) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center text-center p-4">
        <h2 className="text-xl font-bold text-red-600">Playlist not found or unavailable</h2>
        <p className="text-sm text-slate-500 mt-1">It may have been deleted or made private.</p>
      </div>
    );
  }

  const handleRemove = async (videoId: string) => {
    try {
      await videoMutation.mutateAsync({ playlistId: id, videoId, remove: true });
      toast.success("Video removed from playlist");
    } catch {
      toast.error("Failed to remove video");
    }
  };

  const handleVisibilityChange = async (isPublic: boolean) => {
    try {
      await updatePlaylist.mutateAsync({ id, isPublic });
      toast.success(isPublic ? "Playlist is now public" : "Playlist is now private");
    } catch {
      toast.error("Failed to update playlist visibility");
    }
  };

  const handleDeletePlaylist = async () => {
    try {
      await deletePlaylist.mutateAsync(id);
      toast.success("Playlist deleted");
      navigate("/playlists");
    } catch {
      toast.error("Failed to delete playlist");
    }
  };

  return (
    <PlaylistDetailLayout
      title={playlist.title}
      description={playlist.description}
      isPublic={playlist.isPublic}
      creatorName="Created by you"
      videos={playlist.videos || []}
      canEdit={playlist.canEdit}
      onRemoveVideo={handleRemove}
      onToggleVisibility={handleVisibilityChange}
      onDeletePlaylist={handleDeletePlaylist}
      isActionPending={videoMutation.isPending || updatePlaylist.isPending || deletePlaylist.isPending}
      backUrl="/playlists"
    />
  );
}
