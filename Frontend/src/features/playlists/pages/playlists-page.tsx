import { useState } from "react";
import { useAuth } from "@clerk/clerk-react";
import { FolderOpen, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Skeleton } from "@/shared/ui/skeleton";
import { PlaylistCard } from "../components/playlist-card";
import {
  useCreatePlaylistMutation,
  useDeletePlaylistMutation,
  usePlaylistsQuery,
} from "../hooks/use-playlists";

export default function PlaylistsPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [title, setTitle] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const { data: playlists = [], isLoading, isError } = usePlaylistsQuery(getToken, !!isLoaded && !!isSignedIn);
  const createPlaylist = useCreatePlaylistMutation(getToken);
  const deletePlaylist = useDeletePlaylistMutation(getToken);

  if (!isLoaded || (isSignedIn && isLoading)) {
    return (
      <div className="w-full min-h-screen px-4 md:px-8 lg:px-12 py-8">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((item) => <Skeleton key={item} className="h-64 rounded-2xl" />)}
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center text-center p-4">
        <FolderOpen className="size-12 text-slate-400 mb-4" />
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">Sign in to view your playlists</h2>
        <p className="text-sm text-slate-500 mt-1">Organize and save videos into your personal collections.</p>
      </div>
    );
  }

  const handleCreate = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    try {
      await createPlaylist.mutateAsync({ name: trimmedTitle, isPublic });
      setTitle("");
      toast.success("Playlist created");
    } catch {
      toast.error("Failed to create playlist");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePlaylist.mutateAsync(id);
      toast.success("Playlist deleted");
    } catch {
      toast.error("Failed to delete playlist");
    }
  };

  return (
    <main className="w-full min-h-screen px-4 md:px-8 lg:px-12 py-8">
      {/* Header & Create Playlist Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 text-red-600 dark:text-red-500">
              <FolderOpen className="size-7" />
            </div>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Playlists
            </h1>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 font-medium">
            Your personal video collections and saved playlists.
          </p>
        </div>

        {/* Create Playlist Form */}
        <form onSubmit={handleCreate} className="flex flex-wrap items-center gap-3 bg-slate-50 dark:bg-slate-900/60 p-2.5 rounded-2xl border border-slate-200 dark:border-slate-800">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="New playlist title"
            maxLength={100}
            aria-label="New playlist title"
            className="md:w-60 h-10 rounded-xl bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800"
          />
          <label className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer px-1">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(event) => setIsPublic(event.target.checked)}
              className="rounded accent-red-600"
            />
            Public
          </label>
          <Button
            type="submit"
            disabled={!title.trim() || createPlaylist.isPending}
            className="h-10 rounded-xl font-bold px-4 gap-1.5"
          >
            <Plus className="size-4" />
            Create
          </Button>
        </form>
      </div>

      {/* Playlists Content Grid */}
      {isError ? (
        <div className="flex flex-col items-center justify-center min-h-[40vh] text-center">
          <p className="text-red-600 font-bold">Failed to load playlists.</p>
          <p className="text-sm text-slate-500 mt-1">Please try refreshing the page.</p>
        </div>
      ) : playlists.length === 0 ? (
        <div className="flex min-h-[40vh] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 dark:border-slate-800 p-8 text-center bg-slate-50/50 dark:bg-slate-900/20">
          <div className="size-16 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 mb-4">
            <FolderOpen className="size-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">No playlists yet</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
            Create a playlist using the form above or add videos to playlists directly from video options.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-20">
          {playlists.map((playlist) => (
            <PlaylistCard
              key={playlist.id}
              playlist={playlist}
              onDelete={handleDelete}
              isDeleting={deletePlaylist.isPending}
            />
          ))}
        </div>
      )}
    </main>
  );
}
