import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@clerk/clerk-react";
import { format } from "date-fns";
import {
  VideoIcon,
  MoreVertical,
  PencilIcon,
  Trash2Icon,
  GlobeIcon,
  LockIcon,
  EyeIcon,
  Loader2,
  SearchIcon,
} from "lucide-react";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/ui/dropdown-menu";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { EditVideoDialog } from "../components/edit-video-dialog";
import { useStudioVideosQuery, useDeleteVideoMutation } from "../hooks/use-studio";

interface StudioVideo {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  visibility: "PUBLIC" | "PRIVATE" | "UNLISTED" | "DRAFT";
  viewCount: number;
  createdAt: string;
  _count: {
    comments: number;
    likes: number;
    dislikes: number;
  };
}

export default function ContentView() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [editingVideo, setEditingVideo] = useState<StudioVideo | null>(null);
  const [deletingVideo, setDeletingVideo] = useState<StudioVideo | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState<string>("ALL");

  const { data: videos = [], isLoading } = useStudioVideosQuery(
    getToken,
    !!isSignedIn,
    isLoaded
  );

  const deleteMutation = useDeleteVideoMutation(getToken);

  const filteredVideos = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return videos.filter((video: StudioVideo) => {
      const matchesVisibility =
        visibilityFilter === "ALL" || video.visibility === visibilityFilter;
      const matchesQuery =
        !query ||
        video.title?.toLowerCase().includes(query) ||
        video.description?.toLowerCase().includes(query);
      return matchesVisibility && matchesQuery;
    });
  }, [videos, searchQuery, visibilityFilter]);

  const getVisibilityIcon = (visibility: string) => {
    switch (visibility) {
      case "PUBLIC":
        return <GlobeIcon className="size-4 text-green-500" />;
      case "PRIVATE":
        return <LockIcon className="size-4 text-slate-400" />;
      case "UNLISTED":
        return <EyeIcon className="size-4 text-blue-400" />;
      default:
        return <Loader2 className="size-4 text-slate-400" />;
    }
  };

  const confirmDelete = () => {
    if (!deletingVideo) return;
    deleteMutation.mutate(deletingVideo.id, {
      onSuccess: () => {
        toast.success("Video deleted successfully");
        setDeletingVideo(null);
      },
      onError: () => {
        toast.error("Failed to delete video");
      },
    });
  };

  if (isLoading) {
    return (
      <div className="p-8 space-y-6">
        <div className="h-8 w-48 bg-slate-100 dark:bg-slate-800 rounded animate-pulse" />
        <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="h-14 bg-slate-50 dark:bg-slate-900 animate-pulse border-b border-slate-200 dark:border-slate-800" />
          {[1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="h-16 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 animate-pulse px-6 flex items-center gap-4"
            >
              <div className="size-10 rounded bg-slate-100 dark:bg-slate-800" />
              <div className="space-y-2 flex-1">
                <div className="h-3 w-[40%] bg-slate-100 dark:bg-slate-800 rounded" />
                <div className="h-3 w-[20%] bg-slate-100 dark:bg-slate-800 rounded" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Channel content
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your video library
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-64">
            <SearchIcon className="size-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter videos..."
              className="pl-9 h-9 rounded-md border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
          <select
            value={visibilityFilter}
            onChange={(e) => setVisibilityFilter(e.target.value)}
            className="h-9 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 text-sm text-slate-700 dark:text-slate-200"
          >
            <option value="ALL">All visibility</option>
            <option value="PUBLIC">Public</option>
            <option value="UNLISTED">Unlisted</option>
            <option value="PRIVATE">Private</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <Table>
          <TableHeader className="bg-slate-50 dark:bg-slate-900">
            <TableRow className="hover:bg-transparent border-b border-slate-200 dark:border-slate-800">
              <TableHead className="w-[450px] font-semibold text-xs px-6">
                Video
              </TableHead>
              <TableHead className="font-semibold text-xs">Visibility</TableHead>
              <TableHead className="font-semibold text-xs">Date</TableHead>
              <TableHead className="font-semibold text-xs text-right">Views</TableHead>
              <TableHead className="font-semibold text-xs text-right">
                Comments
              </TableHead>
              <TableHead className="font-semibold text-xs text-right">Likes</TableHead>
              <TableHead className="w-[100px] text-right px-6"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredVideos.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-80 text-center">
                  <div className="flex flex-col items-center justify-center gap-4">
                    <div className="p-6 bg-slate-100 dark:bg-slate-900 rounded-full">
                      <VideoIcon className="size-10 text-slate-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-bold text-slate-900 dark:text-white text-lg">
                        No content found
                      </p>
                      <p className="text-sm text-slate-500">
                        {videos.length === 0
                          ? "You haven't uploaded any videos yet."
                          : "No videos match your current search or filter."}
                      </p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredVideos.map((video: any) => (
                <TableRow
                  key={video.id}
                  className="group hover:bg-slate-50 dark:hover:bg-slate-900 border-b border-slate-100 dark:border-slate-800 transition-colors"
                >
                  <TableCell className="px-6 py-4">
                    <div className="flex gap-4">
                      <Link
                        to={`/watch/${video.id}`}
                        className="relative aspect-video w-32 flex-shrink-0 bg-slate-200 dark:bg-slate-800 rounded overflow-hidden"
                      >
                        {video.thumbnailUrl ? (
                          <img
                            src={video.thumbnailUrl}
                            alt={video.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <VideoIcon className="size-5 text-slate-400" />
                          </div>
                        )}
                      </Link>
                      <div className="flex flex-col justify-center">
                        <Link
                          to={`/watch/${video.id}`}
                          className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-1 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                        >
                          {video.title}
                        </Link>
                        <p className="text-xs text-slate-500 line-clamp-1">
                          {video.description || "No description provided"}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {getVisibilityIcon(video.visibility)}
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {video.visibility}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                        {format(new Date(video.createdAt), "MMM d, yyyy")}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">
                        {video.visibility === "DRAFT" ? "Draft" : "Published"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right font-semibold text-slate-900 dark:text-white">
                    {video.viewCount}
                  </TableCell>
                  <TableCell className="text-right text-slate-600 dark:text-slate-400">
                    {video._count?.comments ?? 0}
                  </TableCell>
                  <TableCell className="text-right text-slate-600 dark:text-slate-400">
                    {video._count?.likes ?? 0}
                  </TableCell>
                  <TableCell className="px-6 text-right">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="rounded-full">
                          <MoreVertical className="size-4 text-slate-400" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent
                        align="end"
                        className="w-48 rounded-md bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 shadow-md"
                      >
                        <DropdownMenuItem
                          onClick={() => setEditingVideo(video)}
                          className="gap-3 p-2 font-medium cursor-pointer"
                        >
                          <PencilIcon className="size-4" />
                          Edit video
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setDeletingVideo(video)}
                          className="gap-3 p-2 font-medium cursor-pointer text-red-600"
                        >
                          <Trash2Icon className="size-4" />
                          Delete video
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {editingVideo && (
        <EditVideoDialog
          video={editingVideo}
          open={!!editingVideo}
          onOpenChange={(open) => !open && setEditingVideo(null)}
        />
      )}

      <Dialog
        open={!!deletingVideo}
        onOpenChange={(open) => !open && setDeletingVideo(null)}
      >
        <DialogContent className="sm:max-w-[420px] rounded-lg border border-slate-200 dark:border-slate-800">
          <DialogHeader>
            <DialogTitle>Delete video?</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete{" "}
              <span className="font-semibold text-slate-900 dark:text-white">
                {deletingVideo?.title}
              </span>
              ? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingVideo(null)}
              disabled={deleteMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="size-4 animate-spin mr-2" />
              ) : null}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
