import { Link } from "react-router-dom";
import { FolderOpen, Globe, Lock, Play, ListVideo, Trash2 } from "lucide-react";
import { Button } from "@/shared/ui/button";

interface PlaylistCardProps {
  playlist: {
    id: string;
    title: string;
    description?: string | null;
    isPublic: boolean;
    _count?: {
      videos: number;
    };
    videos?: Array<{
      thumbnailUrl: string | null;
    }>;
  };
  onDelete?: (id: string) => void;
  isDeleting?: boolean;
}

export function PlaylistCard({ playlist, onDelete, isDeleting }: PlaylistCardProps) {
  const videoCount = Math.max(playlist._count?.videos ?? 0, playlist.videos?.length ?? 0);
  const firstThumbnail = playlist.videos?.[0]?.thumbnailUrl;

  return (
    <article className="group flex flex-col w-full bg-white dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800/80 rounded-2xl overflow-hidden hover:border-slate-300 dark:hover:border-slate-700 transition-all hover:shadow-xl">
      {/* Card Thumbnail Area */}
      <Link to={`/playlists/${playlist.id}`} className="relative aspect-video w-full bg-slate-900 overflow-hidden block">
        {firstThumbnail ? (
          <img
            src={firstThumbnail}
            alt={playlist.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                "https://placehold.co/1280x720/1e293b/white?text=MenaTube";
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 via-slate-900 to-black flex items-center justify-center">
            <FolderOpen className="size-12 text-slate-600 group-hover:text-red-500 transition-colors" />
          </div>
        )}

        {/* Video Count Overlay Sidebar Badge */}
        <div className="absolute top-0 right-0 bottom-0 w-1/3 bg-black/70 backdrop-blur-md flex flex-col items-center justify-center text-white gap-1 font-bold">
          <span className="text-sm">{videoCount}</span>
          <ListVideo className="size-5" />
        </div>

        {/* Hover Play All Overlay */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
          <div className="size-12 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-transform">
            <Play className="size-6 fill-current ml-0.5" />
          </div>
        </div>
      </Link>

      {/* Info Section */}
      <div className="p-4 flex flex-col flex-1 justify-between gap-3">
        <div>
          <Link to={`/playlists/${playlist.id}`}>
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white line-clamp-1 group-hover:text-red-600 transition-colors">
              {playlist.title}
            </h3>
          </Link>

          <div className="flex items-center gap-2 mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-medium">
            <span className="flex items-center gap-1">
              {playlist.isPublic ? <Globe className="size-3 text-emerald-500" /> : <Lock className="size-3 text-amber-500" />}
              {playlist.isPublic ? "Public" : "Private"}
            </span>
            <span>•</span>
            <span>{videoCount} {videoCount === 1 ? "video" : "videos"}</span>
          </div>
        </div>

        {/* Actions */}
        {onDelete && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between">
            <Link
              to={`/playlists/${playlist.id}`}
              className="text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
            >
              View full playlist
            </Link>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg transition-colors"
              onClick={() => onDelete(playlist.id)}
              disabled={isDeleting}
              title="Delete playlist"
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}
