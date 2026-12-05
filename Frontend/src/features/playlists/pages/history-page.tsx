import { useAuth } from "@clerk/clerk-react";
import { useInView } from "react-intersection-observer";
import { SearchResultCard } from "@/features/search/components/search-result-card";
import { Skeleton } from "@/shared/ui/skeleton";
import { History, Clock, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { useHistoryQuery, useClearHistoryMutation } from "../hooks/use-playlists";

export default function HistoryPage() {
  const { getToken } = useAuth();
  const { ref, inView } = useInView();

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useHistoryQuery(getToken);

  const clearHistoryMutation = useClearHistoryMutation(getToken);

  // Fetch next page when scrolling
  if (inView && hasNextPage && !isFetchingNextPage) {
    fetchNextPage();
  }

  if (isLoading) {
    return (
      <div className="w-full min-h-screen px-4 md:px-8 lg:px-16 py-6 border-l border-slate-200/50 dark:border-slate-800/50">
        <div className="space-y-6">
          {[1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex flex-col md:flex-row gap-4 p-2 h-auto md:h-[140px]">
              <Skeleton className="aspect-video w-full md:w-[240px] lg:w-[280px] rounded-xl flex-shrink-0" />
              <div className="flex flex-col flex-1 gap-2 py-1">
                <Skeleton className="h-5 w-[60%] rounded-md" />
                <Skeleton className="h-3 w-[20%] rounded-md mt-1" />
                <div className="flex items-center gap-2 mt-3">
                  <Skeleton className="size-6 rounded-full" />
                  <Skeleton className="h-3 w-[15%] rounded-md" />
                </div>
                <Skeleton className="h-3 w-[70%] rounded-md mt-3" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-4">
        <h2 className="text-xl font-bold text-red-600">Failed to load history</h2>
        <p className="text-slate-500">Please try again later.</p>
      </div>
    );
  }

  const videos = data?.pages.flatMap((page: any) => page.videos) || [];

  return (
    <div className="w-full min-h-screen px-4 md:px-8 lg:px-16 py-6 border-l border-slate-200/50 dark:border-slate-800/50">
      <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 pl-2 gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <History className="size-6 text-red-600" />
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Watch history
            </h1>
          </div>
          <p className="text-[11px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mt-3 flex items-center gap-2">
            <Clock className="size-3" />
            Your journey through the galaxy
          </p>
        </div>

        {videos.length > 0 && (
          <Button
            variant="outline"
            size="sm"
            className="rounded-xl border-slate-200 dark:border-slate-800 font-bold text-xs gap-2 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-all"
            onClick={() => clearHistoryMutation.mutate()}
            disabled={clearHistoryMutation.isPending}
          >
            <Trash2 className="size-3.5" />
            {clearHistoryMutation.isPending ? "Clearing..." : "Clear all history"}
          </Button>
        )}
      </div>

      {videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
          <div className="size-20 bg-slate-100 dark:bg-slate-800 rounded-[2rem] flex items-center justify-center mb-6">
            <History className="size-10 text-slate-300 dark:text-slate-600" />
          </div>
          <h2 className="text-2xl font-black text-slate-900 dark:text-white">Your history is empty</h2>
          <p className="text-slate-500 dark:text-slate-400 mt-2 font-medium max-w-sm">
            Content you watch will appear here. Start exploring to build your history!
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4 pb-20 max-w-[1200px]">
          {videos.map((video: any) => (
            <SearchResultCard key={video.id} video={video} />
          ))}

          {/* Infinite Scroll Trigger */}
          <div ref={ref} className="h-10 flex items-center justify-center">
            {isFetchingNextPage && (
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
