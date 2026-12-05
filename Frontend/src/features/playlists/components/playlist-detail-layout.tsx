import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  Play,
  Shuffle,
  Trash2,
  Globe,
  Lock,
  CheckCircle,
  FolderOpen,
  Clock,
  Check,
  ArrowLeft,
  Share2,
} from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import { useWatchLaterToggleMutation } from "@/features/videos/hooks/use-videos";

interface PlaylistVideo {
  id: string;
  title: string;
  description?: string | null;
  thumbnailUrl: string | null;
  duration?: number;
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
}

interface PlaylistDetailLayoutProps {
  title: string;
  description?: string | null;
  isPublic?: boolean;
  creatorName?: string;
  creatorImage?: string;
  videos: PlaylistVideo[];
  icon?: React.ReactNode;
  canEdit?: boolean;
  onRemoveVideo?: (videoId: string) => void;
  onToggleVisibility?: (isPublic: boolean) => void;
  onDeletePlaylist?: () => void;
  isActionPending?: boolean;
  backUrl?: string;
}

export function PlaylistDetailLayout({
  title,
  description,
  isPublic = true,
  creatorName = "Created by you",
  creatorImage,
  videos = [],
  icon,
  canEdit = false,
  onRemoveVideo,
  onToggleVisibility,
  onDeletePlaylist,
  isActionPending = false,
  backUrl = "/playlists",
}: PlaylistDetailLayoutProps) {
  const navigate = useNavigate();
  const firstVideo = videos[0];

  const handlePlayAll = () => {
    if (firstVideo) {
      navigate(`/watch/${firstVideo.id}`);
    } else {
      toast.info("Playlist is empty");
    }
  };

  const handleShuffle = () => {
    if (videos.length > 0) {
      const randomIndex = Math.floor(Math.random() * videos.length);
      navigate(`/watch/${videos[randomIndex].id}`);
    } else {
      toast.info("Playlist is empty");
    }
  };

  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Playlist link copied to clipboard");
    } catch {
      toast.error("Failed to copy link");
    }
  };

  return (
    <main className="w-full min-h-screen px-4 md:px-6 lg:px-10 py-6">
      {/* Navigation Back Link */}
      <div className="mb-6">
        <Button
          variant="ghost"
          size="sm"
          className="rounded-full text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-bold gap-2"
          onClick={() => navigate(backUrl)}
        >
          <ArrowLeft className="size-4" />
          Back
        </Button>
      </div>

      {/* Main Two-Column Layout */}
      <div className="flex flex-col lg:flex-row gap-8 items-start">
        {/* Left Column - YouTube Playlist Hero Card */}
        <aside className="w-full lg:w-[360px] xl:w-[400px] shrink-0 rounded-3xl p-6 bg-gradient-to-b from-slate-900 via-slate-900/95 to-black border border-slate-800 text-white shadow-2xl backdrop-blur-xl lg:sticky lg:top-20">
          {/* Main Thumbnail Stack Preview */}
          <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-slate-800 shadow-xl group mb-6">
            {firstVideo?.thumbnailUrl ? (
              <img
                src={firstVideo.thumbnailUrl}
                alt={title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  (e.target as HTMLImageElement).src =
                    "https://placehold.co/1280x720/1e293b/white?text=MenaTube";
                }}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-red-950 via-slate-900 to-black flex items-center justify-center">
                {icon || <FolderOpen className="size-16 text-red-500/80" />}
              </div>
            )}

            {/* Total Videos Overlay Badge */}
            <div className="absolute bottom-3 right-3 bg-black/80 backdrop-blur-md px-3 py-1 rounded-full text-xs font-black tracking-wider text-white">
              {videos.length} {videos.length === 1 ? "VIDEO" : "VIDEOS"}
            </div>

            {/* Quick Play Hover Button */}
            {firstVideo && (
              <div
                onClick={handlePlayAll}
                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center cursor-pointer"
              >
                <div className="size-14 rounded-full bg-red-600 text-white flex items-center justify-center shadow-xl transform scale-90 group-hover:scale-100 transition-transform">
                  <Play className="size-7 fill-current ml-1" />
                </div>
              </div>
            )}
          </div>

          {/* Playlist Info */}
          <div className="flex flex-col gap-2">
            <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight leading-tight">
              {title}
            </h1>

            {/* Creator details */}
            <div className="flex items-center gap-2.5 mt-2">
              <Avatar className="size-7 border border-white/20">
                <AvatarImage src={creatorImage} />
                <AvatarFallback className="bg-slate-800 text-xs font-bold text-white">
                  {creatorName[0]?.toUpperCase() || "U"}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-bold text-slate-200">{creatorName}</span>
            </div>

            {/* Meta info */}
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mt-2">
              <span className="flex items-center gap-1">
                {isPublic ? <Globe className="size-3.5 text-emerald-400" /> : <Lock className="size-3.5 text-amber-400" />}
                {isPublic ? "Public" : "Private"}
              </span>
              <span>•</span>
              <span>{videos.length} videos</span>
            </div>

            {description && (
              <p className="text-xs text-slate-300 mt-3 line-clamp-3 leading-relaxed">
                {description}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col gap-3 mt-8">
            <div className="flex items-center gap-3">
              <Button
                onClick={handlePlayAll}
                disabled={videos.length === 0}
                className="flex-1 h-11 rounded-full bg-white text-slate-950 hover:bg-slate-200 font-extrabold text-sm flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-md"
              >
                <Play className="size-4 fill-current" />
                Play all
              </Button>

              <Button
                onClick={handleShuffle}
                disabled={videos.length === 0}
                variant="secondary"
                className="flex-1 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white font-extrabold text-sm flex items-center justify-center gap-2 backdrop-blur-md border border-white/10 transition-transform active:scale-95"
              >
                <Shuffle className="size-4" />
                Shuffle
              </Button>
            </div>

            <div className="flex items-center justify-between pt-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleShare}
                className="rounded-full text-xs text-slate-300 hover:text-white hover:bg-white/10 font-bold gap-2"
              >
                <Share2 className="size-3.5" />
                Share
              </Button>

              {canEdit && onToggleVisibility && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onToggleVisibility(!isPublic)}
                  disabled={isActionPending}
                  className="rounded-full text-xs text-slate-300 hover:text-white hover:bg-white/10 font-bold gap-2"
                >
                  {isPublic ? <Lock className="size-3.5" /> : <Globe className="size-3.5" />}
                  Make {isPublic ? "Private" : "Public"}
                </Button>
              )}

              {canEdit && onDeletePlaylist && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onDeletePlaylist}
                  disabled={isActionPending}
                  className="rounded-full text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30 font-bold gap-2"
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              )}
            </div>
          </div>
        </aside>

        {/* Right Column - Video Queue List */}
        <section className="flex-1 min-w-0 w-full space-y-3 pb-20">
          {videos.length === 0 ? (
            <div className="flex min-h-[50vh] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center bg-slate-50/50 dark:bg-slate-900/20">
              <div className="size-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-4">
                <FolderOpen className="size-8" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">No videos in this playlist</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                Add videos from any video page or feed to start building your collection.
              </p>
              <Button asChild className="mt-6 rounded-full font-bold">
                <Link to="/">Explore Videos</Link>
              </Button>
            </div>
          ) : (
            videos.map((video, index) => (
              <PlaylistItemRow
                key={video.id}
                index={index + 1}
                video={video}
                canRemove={canEdit && !!onRemoveVideo}
                onRemove={() => onRemoveVideo?.(video.id)}
                isActionPending={isActionPending}
              />
            ))
          )}
        </section>
      </div>
    </main>
  );
}

function PlaylistItemRow({
  index,
  video,
  canRemove,
  onRemove,
  isActionPending,
}: {
  index: number;
  video: PlaylistVideo;
  canRemove?: boolean;
  onRemove?: () => void;
  isActionPending?: boolean;
}) {
  const navigate = useNavigate();
  const { getToken, isSignedIn } = useAuth();
  const [isWatchLater, setIsWatchLater] = useState(video.isWatchLater || false);
  const watchLaterMutation = useWatchLaterToggleMutation(video.id, getToken);

  const toggleWatchLater = async (e: React.MouseEvent) => {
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
    } catch {
      toast.error("Failed to update Watch Later");
    }
  };

  return (
    <div
      onClick={() => navigate(`/watch/${video.id}`)}
      className="group flex items-center gap-3 sm:gap-4 p-2 sm:p-3 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-900/80 transition-all cursor-pointer border border-transparent hover:border-slate-200 dark:hover:border-slate-800"
    >
      {/* Index Number */}
      <span className="text-sm font-black text-slate-400 group-hover:text-slate-900 dark:group-hover:text-white w-6 text-center shrink-0">
        {index}
      </span>

      {/* Video Thumbnail */}
      <div className="relative aspect-video w-36 sm:w-44 shrink-0 rounded-xl overflow-hidden bg-slate-200 dark:bg-slate-800">
        <img
          src={video.thumbnailUrl || "/placeholder-thumbnail.jpg"}
          alt={video.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          onError={(e) => {
            (e.target as HTMLImageElement).src =
              "https://placehold.co/1280x720/1e293b/white?text=MenaTube";
          }}
        />
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <Play className="size-6 text-white fill-current" />
        </div>
      </div>

      {/* Video Details */}
      <div className="flex flex-col flex-1 min-w-0 py-0.5">
        <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white line-clamp-2 leading-snug group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
          {video.title}
        </h4>

        <div className="flex items-center gap-1.5 mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
          <Avatar className="size-4 shrink-0">
            <AvatarImage src={video.channel?.imageUrl || video.channel?.user?.image} />
            <AvatarFallback className="text-[6px]">CH</AvatarFallback>
          </Avatar>
          <span className="truncate">{video.channel?.name || "Unknown Channel"}</span>
          <CheckCircle className="size-3 text-slate-400 shrink-0" />
        </div>

        <div className="flex items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500 mt-1">
          <span>{video.viewCount} views</span>
          <span>•</span>
          <span>
            {video.createdAt && !isNaN(new Date(video.createdAt).getTime())
              ? formatDistanceToNow(new Date(video.createdAt))
              : "Recently"}{" "}
            ago
          </span>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 rounded-full text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800"
          onClick={toggleWatchLater}
          title={isWatchLater ? "Remove from Watch Later" : "Save to Watch Later"}
        >
          {isWatchLater ? <Check className="size-4 text-emerald-500" /> : <Clock className="size-4" />}
        </Button>

        {canRemove && onRemove && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 rounded-full text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
            onClick={(e) => {
              e.stopPropagation();
              onRemove();
            }}
            disabled={isActionPending}
            title="Remove from playlist"
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
    </div>
  );
}
