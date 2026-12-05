import { memo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { CheckCircle, MoreVertical, Clock, Check, ListPlus } from "lucide-react";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { cn } from "@/shared/utils/utils";
import { useWatchLaterToggleMutation } from "../hooks/use-videos";
import { usePlaylistVideoMutation, usePlaylistsQuery } from "@/features/playlists/hooks/use-playlists";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";

interface VideoCardProps {
  video: {
    id: string;
    title: string;
    thumbnailUrl: string | null;
    viewCount: number;
    createdAt: string;
    isWatchLater?: boolean;
    channel: {
      id: string;
      name: string;
      imageUrl?: string | null;
      user?: {
        image?: string;
      };
    };
  };
}

export const VideoCard = memo(function VideoCard({ video }: VideoCardProps) {
  const { getToken, isSignedIn } = useAuth();
  const [isWatchLater, setIsWatchLater] = useState(video.isWatchLater || false);
  const [isPlaylistDialogOpen, setIsPlaylistDialogOpen] = useState(false);

  useEffect(() => {
    setIsWatchLater(video.isWatchLater || false);
  }, [video.isWatchLater]);

  const watchLaterMutation = useWatchLaterToggleMutation(video.id, getToken);
  const { data: playlists = [] } = usePlaylistsQuery(getToken, !!isSignedIn);
  const playlistVideoMutation = usePlaylistVideoMutation(getToken);

  const toggleWatchLater = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!isSignedIn) {
      toast.error("Please sign in to save videos");
      return;
    }

    try {
      const response = await watchLaterMutation.mutateAsync();
      const added = response.action === "added";
      setIsWatchLater(added);
      toast.success(added ? "Added to Watch Later" : "Removed from Watch Later");
    } catch (error) {
      console.error("Failed to toggle watch later:", error);
      toast.error("Something went wrong");
    }
  };

  const addToPlaylist = async (playlistId: string) => {
    try {
      await playlistVideoMutation.mutateAsync({ playlistId, videoId: video.id });
      setIsPlaylistDialogOpen(false);
      toast.success("Added to playlist");
    } catch {
      toast.error("Failed to add video to playlist");
    }
  };

  return (
    <div className="group flex flex-col gap-2 cursor-pointer">
      {/* Thumbnail */}
      <Link
        to={`/watch/${video.id}`}
        className="relative aspect-video w-full bg-slate-200 dark:bg-slate-800 rounded-lg overflow-hidden block"
      >
        <img
          src={video.thumbnailUrl || "/placeholder-thumbnail.svg"}
          alt={video.title}
          className="w-full h-full object-cover"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            (e.target as HTMLImageElement).src = "/placeholder-thumbnail.svg";
          }}
        />

        {/* Watch Later Button */}
        <Button
          onClick={toggleWatchLater}
          disabled={watchLaterMutation.isPending}
          variant="secondary"
          size="icon"
          className={cn(
            "absolute top-1.5 right-1.5 size-7 rounded-md bg-black/70 hover:bg-black/90 border-none text-white opacity-0 group-hover:opacity-100 transition-opacity",
            isWatchLater && "bg-red-600 hover:bg-red-700 opacity-100"
          )}
          title={isWatchLater ? "Added to Watch Later" : "Watch Later"}
        >
          {isWatchLater ? <Check className="size-3.5" /> : <Clock className="size-3.5" />}
        </Button>
      </Link>

      {isSignedIn && (
        <Dialog open={isPlaylistDialogOpen} onOpenChange={setIsPlaylistDialogOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add to playlist</DialogTitle>
            </DialogHeader>
            {playlists.length === 0 ? (
              <p className="text-sm text-slate-500">Create a playlist first from the Playlists page.</p>
            ) : (
              <div className="flex flex-col gap-2">
                {playlists.map((playlist) => (
                  <Button
                    key={playlist.id}
                    variant="outline"
                    className="justify-start"
                    onClick={() => void addToPlaylist(playlist.id)}
                    disabled={playlistVideoMutation.isPending}
                  >
                    {playlist.title}
                  </Button>
                ))}
              </div>
            )}
          </DialogContent>
        </Dialog>
      )}

      <div className="flex gap-2">
        {/* Channel Avatar */}
        <Link to={`/channels/${video.channel?.id || '#'}`} className="flex-shrink-0 pt-1">
          <Avatar className="size-8">
            <AvatarImage src={video.channel?.imageUrl || video.channel?.user?.image} />
            <AvatarFallback className="bg-slate-100 dark:bg-slate-800 text-[10px]">
              {video.channel?.name?.substring(0, 2).toUpperCase() || "CH"}
            </AvatarFallback>
          </Avatar>
        </Link>

        <div className="flex flex-col flex-1 min-w-0">
          <div className="flex justify-between items-start gap-1">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 leading-tight">
              {video.title}
            </h3>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 -mr-2 flex-shrink-0 opacity-0 group-hover:opacity-100 rounded-full"
                  aria-label="More video actions"
                >
                  <MoreVertical className="size-4 text-slate-500" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem
                  onSelect={(event) => {
                    event.preventDefault();
                    setIsPlaylistDialogOpen(true);
                  }}
                >
                  <ListPlus className="size-4" />
                  Add to playlist
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div className="flex flex-col mt-1">
            <Link to={`/channels/${video.channel?.id || '#'}`} className="flex items-center gap-1">
              <span className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors">
                {video.channel?.name || "Unknown Channel"}
              </span>
              <CheckCircle className="size-3 text-slate-400" />
            </Link>

            <div className="flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
              <span>{video.viewCount} views</span>
              <span>•</span>
              <span>{video.createdAt && !isNaN(new Date(video.createdAt).getTime()) ? formatDistanceToNow(new Date(video.createdAt)) : "Unknown time"} ago</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
