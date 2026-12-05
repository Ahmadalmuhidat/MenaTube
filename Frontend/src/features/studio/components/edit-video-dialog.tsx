
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter
} from "@/shared/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Button } from "@/shared/ui/button";
import {
  GlobeIcon,
  LockIcon,
  EyeIcon,
  Loader2,
  SaveIcon,
  ImageIcon
} from "lucide-react";
import { cn } from "@/shared/utils/utils";
import { useEditVideoMutation } from "../hooks/use-studio";

const editSchema = z.object({
  title: z.string().min(1, "Title is required").max(100),
  description: z.string().max(5000).optional(),
  visibility: z.enum(["PUBLIC", "PRIVATE", "UNLISTED", "DRAFT"]),
});

type EditFormValues = z.infer<typeof editSchema>;

interface EditVideoDialogProps {
  video: {
    id: string;
    title: string;
    description: string;
    thumbnailUrl?: string;
    visibility: "PUBLIC" | "PRIVATE" | "UNLISTED" | "DRAFT";
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditVideoDialog({ video, open, onOpenChange }: EditVideoDialogProps) {
  const { getToken } = useAuth();
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(video.thumbnailUrl || null);

  const form = useForm<EditFormValues>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      title: video.title,
      description: video.description || "",
      visibility: video.visibility,
    },
  });

  useEffect(() => {
    form.reset({
      title: video.title,
      description: video.description || "",
      visibility: video.visibility,
    });
    setThumbnailFile(null);
    setThumbnailPreview(video.thumbnailUrl || null);
  }, [video, form]);

  useEffect(() => {
    return () => {
      if (thumbnailPreview && thumbnailPreview.startsWith("blob:")) {
        URL.revokeObjectURL(thumbnailPreview);
      }
    };
  }, [thumbnailPreview]);

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setThumbnailFile(file);
    setThumbnailPreview(URL.createObjectURL(file));
  };

  const editVideoMutation = useEditVideoMutation(video.id, getToken);

  const handleSubmit = (values: EditFormValues) => {
    const formData = new FormData();
    formData.append("title", values.title);
    formData.append("description", values.description || "");
    formData.append("visibility", values.visibility);
    if (thumbnailFile) {
      formData.append("thumbnail", thumbnailFile);
    }

    editVideoMutation.mutate(formData, {
      onSuccess: () => {
        toast.success("Video updated successfully");
        onOpenChange(false);
      },
      onError: () => {
        toast.error("Failed to update video");
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[600px] rounded-lg p-0 overflow-hidden border border-slate-200 dark:border-slate-800 shadow-lg">
        <DialogHeader className="p-6 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <DialogTitle className="text-xl font-bold">Edit video details</DialogTitle>
          <DialogDescription className="text-sm text-slate-500">Update your video's metadata and visibility settings.</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="p-8 space-y-6">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Title</FormLabel>
                  <FormControl>
                    <Input {...field} className="h-10 rounded-md border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 px-3 font-medium text-base focus-visible:ring-1 focus-visible:ring-blue-500 transition-colors" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Description</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      className="min-h-[120px] rounded-md border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 p-3 text-sm focus-visible:ring-1 focus-visible:ring-blue-500 resize-none transition-colors"
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">
                Thumbnail
              </label>
              <div className="flex items-center gap-4">
                <div className="relative aspect-video w-40 rounded-md overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                  {thumbnailPreview ? (
                    <img
                      src={thumbnailPreview}
                      alt={video.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="size-6 text-slate-400" />
                  )}
                </div>
                <div>
                  <label
                    htmlFor="edit-thumbnail-upload"
                    className="inline-flex items-center gap-2 px-3 py-2 text-xs font-semibold rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 hover:bg-slate-50 dark:hover:bg-slate-900 cursor-pointer transition-colors"
                  >
                    <ImageIcon className="size-3.5" />
                    Change thumbnail
                  </label>
                  <input
                    id="edit-thumbnail-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleThumbnailChange}
                  />
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Recommended 16:9 image (JPG, PNG, WebP).
                  </p>
                </div>
              </div>
            </div>

            <FormField
              control={form.control}
              name="visibility"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Visibility</FormLabel>
                  <FormControl>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { value: 'PUBLIC', label: 'Public', icon: GlobeIcon },
                        { value: 'PRIVATE', label: 'Private', icon: LockIcon },
                        { value: 'UNLISTED', label: 'Unlisted', icon: EyeIcon },
                        { value: 'DRAFT', label: 'Draft', icon: Loader2 },
                      ].map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => field.onChange(opt.value)}
                          className={cn(
                            "flex items-center gap-3 p-3 rounded-md border transition-colors text-left",
                            field.value === opt.value
                              ? "bg-slate-50 dark:bg-slate-900 border-blue-500"
                              : "bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900"
                          )}
                        >
                          <opt.icon className={cn("size-4", field.value === opt.value ? "text-blue-500" : "text-slate-500")} />
                          <span className={cn(
                            "text-sm font-medium",
                            field.value === opt.value ? "text-slate-900 dark:text-white" : "text-slate-600 dark:text-slate-400"
                          )}>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="pt-4 flex gap-2">
              <Button
                type="button"
                variant="ghost"
                className="rounded-md font-semibold text-slate-500"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={editVideoMutation.isPending}
                className="rounded-md px-6 bg-blue-600 hover:bg-blue-700 text-white font-semibold flex gap-2"
              >
                {editVideoMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <SaveIcon className="size-4" />}
                Save Change
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
