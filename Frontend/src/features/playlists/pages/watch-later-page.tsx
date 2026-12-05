import { useAuth } from "@clerk/clerk-react";
import { useInView } from "react-intersection-observer";
import { Skeleton } from "@/shared/ui/skeleton";
import { Clock } from "lucide-react";
import { useWatchLaterQuery } from "../hooks/use-playlists";
import { PlaylistDetailLayout } from "../components/playlist-detail-layout";

export default function WatchLaterPage() {
  const { getToken } = useAuth();
  const { ref, inView } = useInView();

  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    isError,
  } = useWatchLaterQuery(getToken);

  // Fetch next page when scrolling
  if (inView && hasNextPage && !isFetchingNextPage) {
    fetchNextPage();
  }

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

  if (isError) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center p-4">
        <h2 className="text-xl font-bold text-red-600">Failed to load watch later videos</h2>
        <p className="text-slate-500">Please try again later.</p>
      </div>
    );
  }

  const videos = data?.pages.flatMap((page: any) => page.videos) || [];

  return (
    <div>
      <PlaylistDetailLayout
        title="Watch later"
        description="Save videos that catch your eye to watch them later."
        isPublic={false}
        creatorName="Auto-generated playlist"
        videos={videos}
        icon={<Clock className="size-16 text-red-500/80" />}
        canEdit={false}
        backUrl="/"
      />
      {/* Infinite Scroll Trigger */}
      <div ref={ref} className="h-10 flex items-center justify-center pb-8">
        {isFetchingNextPage && (
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
        )}
      </div>
    </div>
  );
}
