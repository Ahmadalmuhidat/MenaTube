
import { useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/shared/ui/dialog";
import { Form } from "@/shared/ui/form";
import { VideoIcon } from "lucide-react";
import { toast } from "sonner";
import { useUploadModal } from "@/features/studio/hooks/use-upload-modal";
import { useAuth } from "@clerk/clerk-react";
import rawAxios from "axios";
import axios from "@/shared/services/api-client";
import { videoSchema, VideoFormValues } from "./types";
import { UploadStep } from "./upload-step";
import { DetailsStep } from "./details-step";
import { SuccessStep } from "./success-step";

export default function VideoUploadModal() {
  const { isOpen, onClose } = useUploadModal();
  const [step, setStep] = useState<"upload" | "details" | "success">("upload");
  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | Blob | null>(null);

  const form = useForm<VideoFormValues>({
    resolver: zodResolver(videoSchema),
    defaultValues: {
      title: "",
      description: "",
      videoUrl: "",
      thumbnailUrl: "",
      categoryIds: [],
      visibility: "PUBLIC",
    },
  });

  const generateThumbnail = (file: File): Promise<string> => {
    return new Promise<string>((resolve, reject) => {
      const video = document.createElement("video");
      const canvas = document.createElement("canvas");
      video.preload = "metadata";
      video.src = URL.createObjectURL(file);
      video.muted = true;
      video.playsInline = true;

      video.onloadedmetadata = () => {
        video.currentTime = Math.min(1, video.duration / 2);
      };

      video.onseeked = () => {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg");
        URL.revokeObjectURL(video.src);
        resolve(dataUrl);
      };

      video.onerror = (error) => {
        URL.revokeObjectURL(video.src);
        reject(error);
      };
    });
  };

  const { getToken } = useAuth();

  const onUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setVideoFile(file);
    setIsUploading(true);
    setUploadProgress(0);
    setStep("upload");

    try {
      // 1. Local Preview & Preparation
      const autoThumbnail = await generateThumbnail(file);
      form.setValue("thumbnailUrl", autoThumbnail);
      form.setValue("title", file.name.replace(/\.[^/.]+$/, ""));
      
      const res = await fetch(autoThumbnail);
      const thumbnailBlob = await res.blob();
      setThumbnailFile(thumbnailBlob);

      // Proceed immediately to details step without uploading
      setIsUploading(false);
      setStep("details");
    } catch (error: any) {
      console.error("Preparation error:", error);
      toast.error("Failed to prepare video. Please try again.");
      setIsUploading(false);
      setStep("upload");
    }
  };

  const onSubmit = async (values: VideoFormValues) => {
    setIsSaving(true);
    setUploadProgress(0);
    try {
      const token = await getToken();
      
      if (!token || !videoFile) {
        toast.error("Video file missing or you are not logged in. Please try again.");
        setIsSaving(false);
        return;
      }
      
      // 1. Request presigned upload URL for direct-to-cloud video upload
      const { data: videoUploadData } = await axios.post(
        '/videos/upload-url',
        {
          fileName: videoFile.name,
          contentType: videoFile.type || 'video/mp4',
          type: 'video',
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      // 2. Upload raw video binary directly to Google Cloud Storage (bypasses Node.js memory)
      await rawAxios.put(videoUploadData.uploadUrl, videoFile, {
        headers: {
          'Content-Type': videoFile.type || 'video/mp4',
        },
        onUploadProgress: (progressEvent) => {
          const percentCompleted = Math.round(
            (progressEvent.loaded * 100) / (progressEvent.total || 1)
          );
          setUploadProgress(percentCompleted);
        },
      });

      // 3. Upload thumbnail directly to GCS via presigned upload URL
      let finalThumbnailUrl = values.thumbnailUrl;
      const thumbFileToUpload = values.thumbnailFile || thumbnailFile;

      if (thumbFileToUpload) {
        const thumbName = (thumbFileToUpload as File).name || 'thumbnail.jpg';
        const thumbType = thumbFileToUpload.type || 'image/jpeg';

        try {
          const { data: thumbUploadData } = await axios.post(
            '/videos/upload-url',
            {
              fileName: thumbName,
              contentType: thumbType,
              type: 'thumbnail',
            },
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          await rawAxios.put(thumbUploadData.uploadUrl, thumbFileToUpload, {
            headers: {
              'Content-Type': thumbType,
            },
          });

          finalThumbnailUrl = thumbUploadData.publicUrl;
        } catch (thumbError) {
          console.warn("Direct thumbnail upload failed, continuing with generated preview:", thumbError);
        }
      }

      // 4. Save video record and trigger processing queue with direct storage URLs
      const response = await axios.post(
        '/videos',
        {
          title: values.title,
          description: values.description,
          visibility: values.visibility,
          categoryIds: values.categoryIds,
          videoUrl: videoUploadData.publicUrl,
          thumbnailUrl: finalThumbnailUrl,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.status === 201) {
        setStep("success");
        toast.success("Video created successfully!");
      }
    } catch (error: any) {
      console.error("Save error:", error);
      toast.error(error.response?.data?.message || "Failed to create video");
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setStep("upload");
    setVideoFile(null);
    setThumbnailFile(null);
    setUploadProgress(0);
    form.reset();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl">
        <div className="flex flex-col h-full">
          <DialogHeader className="p-6 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-600 rounded">
                <VideoIcon className="size-5 text-white" />
              </div>
              <div>
                <DialogTitle className="text-xl font-bold">Upload Video</DialogTitle>
                <DialogDescription className="text-sm text-slate-500">
                  {step === "upload" ? "Select a video file to share with your audience" : 
                   step === "details" ? "Add some details to help people find your video" : 
                   "Your video is ready to be published!"}
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="p-8">
            <FormProvider {...form}>
              <Form {...form}>
                {step === "upload" && (
                  <UploadStep 
                    onUpload={onUpload} 
                    isUploading={isUploading} 
                    uploadProgress={uploadProgress} 
                  />
                )}

                {step === "details" && (
                  <DetailsStep 
                    onBack={() => setStep("upload")} 
                    onSubmit={onSubmit} 
                    isSaving={isSaving}
                    uploadProgress={uploadProgress}
                  />
                )}

                {step === "success" && (
                  <SuccessStep 
                    onClose={onClose} 
                    onReset={handleReset} 
                  />
                )}
              </Form>
            </FormProvider>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
