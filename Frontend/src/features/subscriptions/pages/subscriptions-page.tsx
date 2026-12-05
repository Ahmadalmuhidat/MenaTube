import { useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { Link } from "react-router-dom";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { CheckCircle, Bell, ChevronDown, Users, SlidersHorizontal } from "lucide-react";
import { Skeleton } from "@/shared/ui/skeleton";
import { toast } from "sonner";
import { useSubscriptionsQuery } from "../hooks/use-subscriptions";
import { useSubscribeMutation } from "@/features/channels/hooks/use-channels";

interface ChannelItem {
  id: string;
  name: string;
  handle: string;
  subscriberCount: string;
  description: string;
  imageUrl?: string | null;
  user?: { image?: string };
  isSubscribed?: boolean;
}

export default function SubscriptionsPage() {
  const { isSignedIn, isLoaded, getToken } = useAuth();
  const [sortBy, setSortBy] = useState<"a-z" | "relevant">("a-z");
  const [unsubscribedIds, setUnsubscribedIds] = useState<Set<string>>(new Set());

  const isAuthenticated = !!isSignedIn && isLoaded;
  const { data: userSubscriptions = [], isLoading } = useSubscriptionsQuery(
    getToken,
    isAuthenticated
  );

  const isPageLoading = !isLoaded || (isAuthenticated && isLoading);

  if (isPageLoading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8 pb-6 border-b border-slate-200 dark:border-slate-800">
          <Skeleton className="h-10 w-48" />
        </div>
        <div className="space-y-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="flex gap-6 items-start p-4">
              <Skeleton className="size-28 rounded-full shrink-0" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-6 w-48 rounded-md" />
                <Skeleton className="h-4 w-32 rounded-md" />
                <Skeleton className="h-4 w-full max-w-xl rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Format real database subscriptions to match YouTube channel row structure
  const formattedSubscriptions: ChannelItem[] = userSubscriptions.map((c: any) => ({
    id: c.id,
    name: c.name,
    handle: `@${c.name.toLowerCase().replace(/\s+/g, "")}`,
    subscriberCount: `${(c.subscriberCount ?? c._count?.subscribers ?? 0).toLocaleString()} subscribers`,
    description: c.description || "No description provided.",
    imageUrl: c.imageUrl || c.user?.image,
    isSubscribed: true,
  }));

  // Filter out any unsubscribed channels
  const activeChannels = formattedSubscriptions.filter((c) => !unsubscribedIds.has(c.id));

  // Sort channels
  const sortedChannels = [...activeChannels].sort((a, b) => {
    if (sortBy === "a-z") {
      return a.name.localeCompare(b.name);
    }
    return 0;
  });

  return (
    <main className="max-w-[1200px] mx-auto px-4 sm:px-8 py-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 pb-6 border-b border-slate-200 dark:border-slate-800">
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
          All subscriptions
        </h1>

        {/* Filter Controls */}
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-4 text-slate-500" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-slate-100 dark:bg-slate-900 text-xs font-bold text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 rounded-full px-4 py-2 cursor-pointer outline-none"
          >
            <option value="a-z">A-Z</option>
            <option value="relevant">Most relevant</option>
          </select>
        </div>
      </div>

      {/* Subscribed Channels (YouTube List View) */}
      <section className="flex flex-col space-y-6 pb-20">
        {sortedChannels.length === 0 ? (
          <div className="flex flex-col items-center justify-center min-h-[40vh] text-center border border-dashed border-slate-200 dark:border-slate-800 rounded-3xl p-8">
            <div className="size-20 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4 text-slate-400">
              <Users className="size-10" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white">No subscriptions found</h2>
            <p className="text-sm text-slate-500 mt-1 max-w-sm">
              Explore channels and click Subscribe to build your subscriptions list.
            </p>
          </div>
        ) : (
          sortedChannels.map((channel) => (
            <SubscriptionRowItem
              key={channel.id}
              channel={channel}
              getToken={getToken}
              onUnsubscribeToggle={(id) => {
                setUnsubscribedIds((prev) => {
                  const next = new Set(prev);
                  if (next.has(id)) {
                    next.delete(id);
                    toast.success("Subscribed!");
                  } else {
                    next.add(id);
                    toast.success("Unsubscribed");
                  }
                  return next;
                });
              }}
            />
          ))
        )}
      </section>
    </main>
  );
}

function SubscriptionRowItem({
  channel,
  getToken,
  onUnsubscribeToggle,
}: {
  channel: ChannelItem;
  getToken: () => Promise<string | null>;
  onUnsubscribeToggle: (id: string) => void;
}) {
  const subscribeMutation = useSubscribeMutation(channel.id, getToken);
  const [isSubscribed, setIsSubscribed] = useState(channel.isSubscribed ?? true);

  const handleToggle = async () => {
    const wasSubscribed = isSubscribed;
    setIsSubscribed(!wasSubscribed);

    try {
      await subscribeMutation.mutateAsync(wasSubscribed);
      onUnsubscribeToggle(channel.id);
    } catch {
      setIsSubscribed(wasSubscribed);
      toast.error("Failed to update subscription");
    }
  };

  return (
    <div className="group flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 p-4 md:p-6 rounded-3xl hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors border border-transparent hover:border-slate-200 dark:hover:border-slate-800/80">
      {/* Avatar & Channel Details */}
      <div className="flex items-start sm:items-center gap-5 md:gap-8 flex-1 min-w-0">
        <Link to={`/channels/${channel.id}`} className="shrink-0">
          <Avatar className="size-24 sm:size-28 md:size-32 rounded-full border border-slate-200 dark:border-slate-800 shadow-md group-hover:scale-105 transition-transform duration-300">
            {channel.imageUrl ? (
              <AvatarImage src={channel.imageUrl} alt={channel.name} />
            ) : null}
            <AvatarFallback className="text-3xl font-black bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200">
              {channel.name[0]?.toUpperCase() || "C"}
            </AvatarFallback>
          </Avatar>
        </Link>

        <div className="flex flex-col flex-1 min-w-0">
          <Link
            to={`/channels/${channel.id}`}
            className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
          >
            <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white line-clamp-1">
              {channel.name}
            </h3>
            <CheckCircle className="size-4 text-slate-400 shrink-0" />
          </Link>

          <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mt-1">
            {channel.handle} • {channel.subscriberCount}
          </p>

          <p className="text-xs text-slate-600 dark:text-slate-400 mt-2 line-clamp-2 md:line-clamp-3 leading-relaxed font-normal">
            {channel.description}
          </p>
        </div>
      </div>

      {/* Subscribed Action Button */}
      <div className="shrink-0 self-end sm:self-center">
        <Button
          onClick={handleToggle}
          disabled={subscribeMutation.isPending}
          variant="secondary"
          className="rounded-full px-5 py-2.5 h-auto text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-900 dark:text-white flex items-center gap-2 border border-slate-200 dark:border-slate-700 shadow-sm transition-colors"
        >
          <Bell className="size-3.5 fill-current" />
          <span>{isSubscribed ? "Subscribed" : "Subscribe"}</span>
          <ChevronDown className="size-3.5 text-slate-500" />
        </Button>
      </div>
    </div>
  );
}
