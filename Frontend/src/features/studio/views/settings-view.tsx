import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useAuth } from "@clerk/clerk-react";
import { toast } from "sonner";
import { CameraIcon, Loader2Icon, SaveIcon } from "lucide-react";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormDescription,
} from "@/shared/ui/form";
import { Input } from "@/shared/ui/input";
import { Textarea } from "@/shared/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import { useChannelMyQuery, useUpdateChannelMutation } from "../hooks/use-studio";

const channelSchema = z.object({
  name: z.string().min(3, "Name must be at least 3 characters").max(50),
  description: z.string().max(1000).optional(),
});

type ChannelFormValues = z.infer<typeof channelSchema>;

export default function SettingsView() {
  const { getToken, isSignedIn, isLoaded } = useAuth();
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewBanner, setPreviewBanner] = useState<string | null>(null);
  const [selectedBannerFile, setSelectedBannerFile] = useState<File | null>(null);

  const { data: channel, isLoading } = useChannelMyQuery(
    getToken,
    !!isSignedIn,
    isLoaded
  );

  const updateChannelMutation = useUpdateChannelMutation(getToken);

  const form = useForm<ChannelFormValues>({
    resolver: zodResolver(channelSchema),
    defaultValues: {
      name: "",
      description: "",
    },
  });

  const resetToChannel = () => {
    if (!channel) return;
    form.reset({
      name: channel.name,
      description: channel.description || "",
    });
    setSelectedFile(null);
    setSelectedBannerFile(null);
    setPreviewImage(channel.imageUrl || channel.user?.image || null);
    setPreviewBanner(channel.bannerUrl || null);
  };

  useEffect(() => {
    resetToChannel();
  }, [channel]);

  useEffect(() => {
    return () => {
      if (previewImage && previewImage.startsWith("blob:")) {
        URL.revokeObjectURL(previewImage);
      }
    };
  }, [previewImage]);

  useEffect(() => {
    return () => {
      if (previewBanner && previewBanner.startsWith("blob:")) {
        URL.revokeObjectURL(previewBanner);
      }
    };
  }, [previewBanner]);

  const onImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setPreviewImage(URL.createObjectURL(file));
    }
  };

  const onBannerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedBannerFile(file);
      setPreviewBanner(URL.createObjectURL(file));
    }
  };

  const onSubmit = async (values: ChannelFormValues) => {
    try {
      const formData = new FormData();
      formData.append("name", values.name);
      formData.append("description", values.description || "");
      if (selectedFile) formData.append("image", selectedFile);
      if (selectedBannerFile) formData.append("banner", selectedBannerFile);

      await updateChannelMutation.mutateAsync(formData);
      setSelectedFile(null);
      setSelectedBannerFile(null);
      toast.success("Channel updated successfully");
    } catch (error: any) {
      console.error("Failed to update channel:", error);
      toast.error(error.response?.data?.error || "Failed to update channel");
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2Icon className="size-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Channel customization
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Manage your channel branding, display name, and description
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={resetToChannel}
            disabled={updateChannelMutation.isPending}
            className="rounded-md"
          >
            Discard
          </Button>
          <Button
            onClick={form.handleSubmit(onSubmit)}
            disabled={updateChannelMutation.isPending}
            className="rounded-md bg-red-600 hover:bg-red-700 text-white font-semibold flex items-center gap-2"
          >
            {updateChannelMutation.isPending ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              <SaveIcon className="size-4" />
            )}
            Publish
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          <Card className="rounded-lg border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-none">
            <CardHeader className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <CardTitle className="text-base font-bold">Branding</CardTitle>
              <CardDescription>
                Customize your channel banner and profile picture.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-8">
              <div className="space-y-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Banner image
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Appears across the top of your channel. Recommended: 2048 × 1152 pixels.
                  </p>
                </div>

                <div className="relative group/banner overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700">
                  <div className="aspect-[6/1] w-full relative">
                    {previewBanner ? (
                      <img
                        src={previewBanner}
                        alt="Channel banner preview"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs font-medium text-slate-400">
                        No banner uploaded
                      </div>
                    )}

                    <label
                      htmlFor="banner-upload"
                      className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/50 opacity-0 group-hover/banner:opacity-100 transition-opacity cursor-pointer"
                    >
                      <CameraIcon className="size-6 text-white mb-1" />
                      <span className="text-white text-xs font-semibold uppercase tracking-wider">
                        Change Banner
                      </span>
                    </label>

                    <input
                      id="banner-upload"
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={onBannerChange}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
                <div className="relative group/image">
                  <Avatar className="size-24 border border-slate-200 dark:border-slate-800">
                    <AvatarImage
                      src={previewImage || channel?.imageUrl || channel?.user?.image || ""}
                      className="object-cover"
                    />
                    <AvatarFallback className="text-2xl font-bold bg-slate-100 dark:bg-slate-800">
                      {form.getValues("name")?.substring(0, 2).toUpperCase()}
                    </AvatarFallback>
                  </Avatar>

                  <label
                    htmlFor="image-upload"
                    className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/60 opacity-0 group-hover/image:opacity-100 transition-opacity rounded-full cursor-pointer"
                  >
                    <CameraIcon className="size-5 text-white mb-0.5" />
                    <span className="text-white text-[10px] font-semibold uppercase tracking-wider">
                      Change
                    </span>
                  </label>

                  <input
                    id="image-upload"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={onImageChange}
                  />
                </div>

                <div className="space-y-1">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    Picture
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md">
                    Your profile picture appears next to your videos and comments. Recommended: square image, 2MB max.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="rounded-lg border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-none">
            <CardHeader className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
              <CardTitle className="text-base font-bold">Basic info</CardTitle>
              <CardDescription>
                Update your channel name and description.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-6 space-y-6">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Enter channel name"
                        className="rounded-md border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
                      />
                    </FormControl>
                    <FormDescription>
                      Choose a channel name that represents you and your content.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        {...field}
                        placeholder="Tell viewers about your channel..."
                        className="min-h-[140px] rounded-md border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 resize-y"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
          </Card>
        </form>
      </Form>
    </div>
  );
}
