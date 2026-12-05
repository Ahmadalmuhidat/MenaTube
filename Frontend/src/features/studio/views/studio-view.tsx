import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { formatDistanceToNow } from "date-fns";
import { Card, CardHeader, CardTitle, CardContent } from "@/shared/ui/card";
import {
  UsersIcon,
  VideoIcon,
  EyeIcon,
  MessageSquare,
  ThumbsUp,
} from "lucide-react";
import { useStudioStatsQuery, useStudioVideosQuery } from "../hooks/use-studio";

export default function StudioView() {
  const { getToken, isLoaded, isSignedIn } = useAuth();

  const { data: stats, isLoading: isStatsLoading } = useStudioStatsQuery(
    getToken,
    !!isSignedIn,
    isLoaded
  );

  const { data: videos = [], isLoading: isVideosLoading } = useStudioVideosQuery(
    getToken,
    !!isSignedIn,
    isLoaded
  );

  const isLoading = isStatsLoading || isVideosLoading;

  const statCards = [
    {
      title: "Total Subscribers",
      value: stats?.subscribers ?? "0",
      icon: UsersIcon,
      color: "text-blue-500",
    },
    {
      title: "Total Views",
      value: stats?.views ?? "0",
      icon: EyeIcon,
      color: "text-purple-500",
    },
    {
      title: "Total Likes",
      value: stats?.likes ?? "0",
      icon: ThumbsUp,
      color: "text-green-500",
    },
    {
      title: "Uploaded Videos",
      value: stats?.videos ?? "0",
      icon: VideoIcon,
      color: "text-red-500",
    },
  ];

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <div className="h-8 w-40 bg-slate-100 dark:bg-slate-900 rounded" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-slate-100 dark:bg-slate-900 rounded" />
          ))}
        </div>
        <div className="h-[300px] bg-slate-100 dark:bg-slate-900 rounded" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
          Channel Dashboard
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Welcome back! Here's what's happening with your channel.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat) => (
          <Card
            key={stat.title}
            className="rounded-lg border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-none"
          >
            <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
              <CardTitle className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                {stat.title}
              </CardTitle>
              <stat.icon className={`size-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {stat.value}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card className="rounded-lg border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-none overflow-hidden">
        <CardHeader className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
          <CardTitle className="text-lg font-bold">Recent Content</CardTitle>
        </CardHeader>
          <CardContent className="p-0">
            {videos.length > 0 ? (
              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {videos.slice(0, 5).map((video: any) => (
                  <div
                    key={video.id}
                    className="p-4 flex gap-4 hover:bg-slate-50 dark:hover:bg-slate-900 transition-colors"
                  >
                    <Link
                      to={`/watch/${video.id}`}
                      className="relative aspect-video w-32 flex-shrink-0 bg-slate-100 dark:bg-slate-900 rounded border border-slate-200 dark:border-slate-800 overflow-hidden"
                    >
                      {video.thumbnailUrl ? (
                        <img
                          src={video.thumbnailUrl}
                          alt={video.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-slate-200 dark:bg-slate-800" />
                      )}
                    </Link>
                    <div className="flex flex-col justify-between py-1">
                      <div>
                        <Link
                          to={`/watch/${video.id}`}
                          className="font-semibold text-slate-900 dark:text-white line-clamp-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          {video.title}
                        </Link>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 uppercase tracking-wider">
                          {formatDistanceToNow(new Date(video.createdAt))} ago
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <EyeIcon className="size-3.5" />
                          <span className="text-xs font-semibold">
                            {video.viewCount}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <MessageSquare className="size-3.5" />
                          <span className="text-xs font-semibold">
                            {video._count?.comments ?? 0}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-slate-500">
                          <ThumbsUp className="size-3.5" />
                          <span className="text-xs font-semibold">
                            {video._count?.likes ?? 0}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-[300px] flex flex-col items-center justify-center text-center p-8">
                <div className="p-4 bg-slate-100 dark:bg-slate-900 rounded-full mb-4">
                  <VideoIcon className="size-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  No videos yet
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-xs mt-2">
                  Start sharing your passion with the world by uploading your first
                  video.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
    </div>
  );
}
