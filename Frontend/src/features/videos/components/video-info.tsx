import { useState, useEffect } from "react";
import { useAuth, useUser } from "@clerk/clerk-react";
import { toast } from "sonner";
import { Link } from "react-router-dom";
import { ThumbsUp, ThumbsDown, Share2, CheckCircle, Clock, Check } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/shared/utils/utils";
import {
  useLikeMutation,
  useDislikeMutation,
  useWatchLaterToggleMutation,
} from "../hooks/use-videos";
import { useSubscribeMutation } from "@/features/channels/hooks/use-channels";

interface VideoInfoProps {
  video?: {
    id: string;
    title: string;
    description: string | null;
    viewCount: number;
    likeCount: number;
    dislikeCount: number;
    isLiked: boolean;
    isDisliked: boolean;
    isSubscribed: boolean;
    isWatchLater: boolean;
    createdAt: string;
    channel: {
      id: string;
      name: string;
      imageUrl?: string | null;
      subscriberCount: number;
      videoCount: number;
      userId?: string;
      user?: {
        id?: string;
        clerkId?: string;
        image?: string;
      };
    };
  };
}

export const VideoInfo = ({ video }: VideoInfoProps) => {
  const { getToken, isSignedIn } = useAuth();
  const { user } = useUser();
  const [likes, setLikes] = useState(video?.likeCount || 0);
  const [dislikes, setDislikes] = useState(video?.dislikeCount || 0);
  const [isLiked, setIsLiked] = useState(video?.isLiked || false);
  const [isDisliked, setIsDisliked] = useState(video?.isDisliked || false);
  const [isSubscribed, setIsSubscribed] = useState(video?.isSubscribed || false);
  const [isWatchLater, setIsWatchLater] = useState(video?.isWatchLater || false);
  const [isShareMenuOpen, setIsShareMenuOpen] = useState(false);

  const isOwner = isSignedIn && !!user?.id && (
    video?.channel?.user?.clerkId === user.id ||
    video?.channel?.userId === user.id ||
    video?.channel?.user?.id === user.id
  );

  useEffect(() => {
    if (video) {
      setLikes(video.likeCount);
      setDislikes(video.dislikeCount);
      setIsLiked(video.isLiked);
      setIsDisliked(video.isDisliked);
      setIsSubscribed(video.isSubscribed);
      setIsWatchLater(video.isWatchLater);
    }
  }, [video]);

  useEffect(() => {
    if (!isShareMenuOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target?.closest("[data-share-menu]")) {
        setIsShareMenuOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isShareMenuOpen]);

  if (!video) return null;

  const likeMutation = useLikeMutation(video.id, getToken);
  const dislikeMutation = useDislikeMutation(video.id, getToken);
  const watchLaterMutation = useWatchLaterToggleMutation(video.id, getToken);
  const subscribeMutation = useSubscribeMutation(video.channel?.id, getToken);

  const handleWatchLater = async () => {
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
      console.error("Watch Later error:", error);
      toast.error("Failed to update Watch Later");
    }
  };

  const handleLike = async () => {
    if (!isSignedIn) {
      toast.error("Please sign in to like this video");
      return;
    }

    try {
      const response = await likeMutation.mutateAsync();
      if (response.action === "liked") {
        setLikes((prev) => prev + 1);
        setIsLiked(true);
        if (response.removedDislike) {
          setDislikes((prev) => prev - 1);
          setIsDisliked(false);
        }
        toast.success("Liked!");
      } else if (response.action === "removed_like") {
        setLikes((prev) => prev - 1);
        setIsLiked(false);
      }
    } catch (error) {
      console.error("Like error:", error);
      toast.error("Failed to update like");
    }
  };

  const handleDislike = async () => {
    if (!isSignedIn) {
      toast.error("Please sign in to dislike this video");
      return;
    }

    try {
      const response = await dislikeMutation.mutateAsync();
      if (response.action === "disliked") {
        setDislikes((prev) => prev + 1);
        setIsDisliked(true);
        if (response.removedLike) {
          setLikes((prev) => prev - 1);
          setIsLiked(false);
        }
        toast.success("Disliked");
      } else if (response.action === "removed_dislike") {
        setDislikes((prev) => prev - 1);
        setIsDisliked(false);
      }
    } catch (error) {
      console.error("Dislike error:", error);
      toast.error("Failed to update dislike");
    }
  };

  const handleSubscribe = async () => {
    if (!isSignedIn) {
      toast.error("Please sign in to subscribe");
      return;
    }

    try {
      await subscribeMutation.mutateAsync(isSubscribed);
      setIsSubscribed(!isSubscribed);
      toast.success(isSubscribed ? "Unsubscribed" : "Subscribed!");
    } catch (error) {
      console.error("Subscribe error:", error);
      toast.error("Failed to update subscription");
    }
  };

  const shareUrl = window.location.href;

  const shareToExternal = (platform: "facebook" | "whatsapp") => {
    const encoded = encodeURIComponent(shareUrl);
    const text = encodeURIComponent(`Watch "${video.title}" on MenaTube`);

    const urls = {
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${encoded}`,
      whatsapp: `https://wa.me/?text=${text}%20${encoded}`,
    };

    window.open(urls[platform], "_blank", "noopener,noreferrer");
    toast.success(`${platform === "facebook" ? "Facebook" : "WhatsApp"} share opened`);
    setIsShareMenuOpen(false);
  };

  const handleShare = async (mode: "native" | "copy" | "facebook" | "whatsapp" = "native") => {
    try {
      if (mode === "facebook") {
        shareToExternal("facebook");
        return;
      }

      if (mode === "whatsapp") {
        shareToExternal("whatsapp");
        return;
      }

      if (mode === "copy") {
        await navigator.clipboard.writeText(shareUrl);
        toast.success("Video link copied to clipboard");
        setIsShareMenuOpen(false);
        return;
      }

      if (navigator.share) {
        await navigator.share({
          title: video.title,
          text: `Watch "${video.title}" on MenaTube`,
          url: shareUrl,
        });
        toast.success("Share sheet opened");
        setIsShareMenuOpen(false);
        return;
      }

      await navigator.clipboard.writeText(shareUrl);
      toast.success("Video link copied to clipboard");
      setIsShareMenuOpen(false);
    } catch (error) {
      console.error("Share error:", error);
      toast.error("Unable to share this video right now");
    }
  };

  return (
    <div className="mt-4 px-4 sm:px-0">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white leading-tight">
        {video.title}
      </h1>

      <div className="mt-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Channel Info */}
        <div className="flex items-center gap-4">
          <Link to={`/channels/${video.channel.id}`}>
            <Avatar className="size-10">
              <AvatarImage src={video.channel.imageUrl || video.channel.user?.image} />
              <AvatarFallback>{video.channel.name[0]}</AvatarFallback>
            </Avatar>
          </Link>

          <div className="flex flex-col">
            <Link to={`/channels/${video.channel.id}`} className="flex items-center gap-1">
              <span className="font-bold text-slate-900 dark:text-white text-base">
                {video.channel.name}
              </span>
              <CheckCircle className="size-3.5 text-slate-500" />
            </Link>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {(video.channel?.subscriberCount || 0).toLocaleString()} subscribers
            </span>
          </div>

          {isSignedIn && !isOwner && (
            <Button
              variant={isSubscribed ? "secondary" : "default"}
              disabled={subscribeMutation.isPending}
              onClick={handleSubscribe}
              className={cn(
                "ml-4 rounded-full px-6 font-bold transition-colors",
                !isSubscribed &&
                  "bg-slate-900 text-white dark:bg-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-slate-100",
                isSubscribed && "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white"
              )}
            >
              {isSubscribed ? "Subscribed" : "Subscribe"}
            </Button>
          )}
        </div>

        {/* Actions Bar */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 md:pb-0">
          {isSignedIn && (
            <>
              <div className="flex bg-slate-100 dark:bg-slate-800 rounded-full h-10 p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={likeMutation.isPending}
                  onClick={handleLike}
                  className={cn(
                    "rounded-l-full px-4 flex items-center gap-2 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold border-r border-slate-200 dark:border-slate-700",
                    isLiked && "text-blue-600 dark:text-blue-400"
                  )}
                >
                  <ThumbsUp className={cn("size-4", isLiked && "fill-current")} /> {likes}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={dislikeMutation.isPending}
                  onClick={handleDislike}
                  className={cn(
                    "rounded-r-full px-4 hover:bg-slate-200 dark:hover:bg-slate-700 font-semibold",
                    isDisliked && "text-red-600 dark:text-red-400"
                  )}
                >
                  <ThumbsDown className={cn("size-4", isDisliked && "fill-current")} />{" "}
                  {dislikes > 0 && dislikes}
                </Button>
              </div>

              <Button
                variant="secondary"
                onClick={handleWatchLater}
                disabled={watchLaterMutation.isPending}
                className={cn(
                  "rounded-full h-10 px-4 flex items-center gap-2 font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors",
                  isWatchLater && "bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400"
                )}
              >
                {isWatchLater ? <Check className="size-4" /> : <Clock className="size-4" />}
                Watch Later
              </Button>
            </>
          )}

          <div className="relative" data-share-menu>
            <Button
              variant="secondary"
              onClick={() => {
                void handleShare("native");
              }}
              className="rounded-full h-10 px-4 flex items-center gap-2 font-semibold bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700"
            >
              <Share2 className="size-4" /> Share
            </Button>
          </div>
        </div>
      </div>

      {/* Video Description */}
      <div className="mt-4 p-4 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-2">
          <span>{video.viewCount} views</span>
          <span className="text-slate-400">•</span>
          <span>{formatDistanceToNow(new Date(video.createdAt))} ago</span>
        </div>
        <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
          {video.description || "No description provided."}
        </p>
      </div>
    </div>
  );
};
