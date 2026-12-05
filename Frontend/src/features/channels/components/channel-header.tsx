import { useAuth, useUser } from "@clerk/clerk-react";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { CheckCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { toast } from "sonner";
import { useSubscribeMutation } from "../hooks/use-channels";

interface ChannelHeaderProps {
  channel: {
    id: string;
    name: string;
    description: string | null;
    imageUrl: string | null;
    bannerUrl: string | null;
    subscriberCount: number;
    videoCount: number;
    userId?: string;
    user: {
      id?: string;
      clerkId?: string;
      image: string;
    };
    isSubscribed: boolean;
  };
}

export const ChannelHeader = ({ channel }: ChannelHeaderProps) => {
  const { getToken, isSignedIn } = useAuth();
  const { user } = useUser();
  const [isSubscribed, setIsSubscribed] = useState(channel.isSubscribed);
  const [subCount, setSubCount] = useState(channel.subscriberCount);

  const isOwner = isSignedIn && !!user?.id && (
    channel.user?.clerkId === user.id ||
    channel.userId === user.id ||
    channel.user?.id === user.id
  );

  // Sync state with channel prop in case it updates
  useEffect(() => {
    setIsSubscribed(channel.isSubscribed);
    setSubCount(channel.subscriberCount);
  }, [channel.isSubscribed, channel.subscriberCount]);

  const subscribeMutation = useSubscribeMutation(channel.id, getToken);

  const onSubscribe = async () => {
    if (!isSignedIn) {
      toast.error("Please sign in to subscribe");
      return;
    }

    const wasSubscribed = isSubscribed;
    // Optimistic UI updates
    setIsSubscribed(!wasSubscribed);
    setSubCount((prev) => (wasSubscribed ? prev - 1 : prev + 1));

    try {
      await subscribeMutation.mutateAsync(wasSubscribed);
      toast.success(wasSubscribed ? "Unsubscribed" : "Subscribed!");
    } catch (error) {
      console.error("Subscription error:", error);
      // Revert optimistic update on failure
      setIsSubscribed(wasSubscribed);
      setSubCount((prev) => (wasSubscribed ? prev + 1 : prev - 1));
      toast.error("Something went wrong");
    }
  };

  return (
    <div className="flex flex-col w-full">
      {/* Banner */}
      <div className="relative w-full aspect-[6/1] md:aspect-[7/1] lg:aspect-[8/1] bg-slate-200 dark:bg-slate-800 overflow-hidden">
        {channel.bannerUrl ? (
          <img
            src={channel.bannerUrl}
            alt={`${channel.name} banner`}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full bg-slate-100 dark:bg-slate-900 flex items-center justify-center">
            <span className="text-slate-300 dark:text-slate-700 font-bold text-4xl tracking-widest uppercase select-none opacity-50">
              MenaTube
            </span>
          </div>
        )}
      </div>

      {/* Profile Info */}
      <div className="flex flex-col md:flex-row gap-6 px-4 md:px-8 py-8 relative z-10 bg-white dark:bg-slate-950">
        <Avatar className="size-24 md:size-40 rounded-full border-none shadow-none">
          <AvatarImage src={channel.imageUrl || channel.user?.image} />
          <AvatarFallback className="bg-slate-100 dark:bg-slate-800 text-3xl font-bold text-slate-500">
            {channel.name.substring(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="flex flex-col justify-center gap-2 flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-4xl font-bold text-slate-900 dark:text-white">
              {channel.name}
            </h1>
            <CheckCircle className="size-5 text-slate-400" />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm text-slate-500">
            <span className="font-bold text-slate-900 dark:text-white">
              {subCount.toLocaleString()} Subscribers
            </span>
            <span>•</span>
            <span>{channel.videoCount} videos</span>
          </div>

          <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 max-w-2xl mt-1">
            {channel.description || "No description provided."}
          </p>

          <div className="pt-2">
            {isOwner ? (
              <Button
                asChild
                variant="secondary"
                className="rounded-full px-6 py-2.5 h-auto font-bold bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Link to="/studio/settings">Manage Channel</Link>
              </Button>
            ) : (
              <Button
                onClick={onSubscribe}
                disabled={subscribeMutation.isPending}
                className={`rounded-full px-6 py-2.5 h-auto font-bold transition-colors ${
                  isSubscribed
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-white hover:bg-slate-200 dark:hover:bg-slate-700"
                    : "bg-slate-950 text-white dark:bg-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-100 shadow-none"
                }`}
              >
                {isSubscribed ? "Subscribed" : "Subscribe"}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
