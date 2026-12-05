import { Suspense, lazy } from "react";
import { useAuth } from "@clerk/clerk-react";
import { VideoInfo } from "./video-info";
import { Skeleton } from "@/shared/ui/skeleton";

const VideoPlayer = lazy(() => import("./video-player").then((module) => ({ default: module.VideoPlayer })));
import { CommentsSection } from "@/features/comments/components/comments-section";
import { SuggestionsSection } from "./suggestions-section";
import { useVideoDetailsQuery } from "../hooks/use-videos";

interface WatchViewProps {
  videoId: string;
}

export const WatchView = ({ videoId }: WatchViewProps) => {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  const { data: video, isLoading } = useVideoDetailsQuery(
    videoId,
    getToken,
    !!isSignedIn,
    isLoaded
  );

  if (isLoading) {
    return (
      <div className="max-w-[1800px] mx-auto px-4 sm:px-8 lg:px-12 py-6">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 space-y-4">
            <Skeleton className="aspect-video w-full rounded-2xl" />
            <Skeleton className="h-8 w-[70%] rounded-xl" />
            <Skeleton className="h-5 w-[30%] rounded-lg" />
            <div className="space-y-3">
              <Skeleton className="h-4 w-full rounded" />
              <Skeleton className="h-4 w-[85%] rounded" />
              <Skeleton className="h-4 w-[60%] rounded" />
            </div>
          </div>

          <aside className="w-full lg:w-[380px] xl:w-[420px] flex-shrink-0 space-y-4">
            {[1, 2, 3, 4, 5].map((item) => (
              <div key={item} className="flex gap-3">
                <Skeleton className="w-[160px] aspect-video rounded-lg" />
                <div className="flex-1 space-y-2 pt-1">
                  <Skeleton className="h-3 w-full rounded" />
                  <Skeleton className="h-3 w-[60%] rounded" />
                  <Skeleton className="h-3 w-[50%] rounded" />
                </div>
              </div>
            ))}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row gap-8 px-4 sm:px-8 lg:px-12 py-6 max-w-[1800px] mx-auto">
      {/* Main Content (Left) */}
      <div className="flex-1 w-full lg:max-w-[calc(100%-420px)] xl:max-w-[calc(100%-450px)]">
        <div className="relative group/player rounded-2xl overflow-hidden shadow-[0_32px_64px_-12px_rgba(0,0,0,0.14)] dark:shadow-[0_32px_64px_-12px_rgba(0,0,0,0.4)] transition-all hover:translate-y-[-4px] duration-500">
          <Suspense fallback={<div className="aspect-video bg-slate-900 rounded-xl flex items-center justify-center"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white" /></div>}>
            <VideoPlayer
              videoUrl={video?.videoUrl}
              thumbnailUrl={video?.thumbnailUrl}
              videoId={video?.id}
              resolutions={video?.resolutions}
            />
          </Suspense>
        </div>
        <div className="space-y-6">
          <VideoInfo video={video} />
          <div className="h-px w-full bg-slate-200 dark:bg-slate-800/60 my-6" />
          <CommentsSection videoId={videoId} videoComments={video?.comments || []} />
        </div>
      </div>

      {/* Sidebar Suggestions (Right) */}
      <aside className="w-full lg:w-[380px] xl:w-[420px] flex-shrink-0">
        <SuggestionsSection videoId={videoId} />
      </aside>
    </div>
  );
};
