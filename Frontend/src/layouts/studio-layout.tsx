
import { SidebarInset, SidebarProvider } from "@/shared/ui/sidebar";
import StudioNavbar from "@/features/studio/components/studio-navbar";
import StudioSidebar from "@/features/studio/components/studio-sidebar";
import VideoUploadModal from "@/features/studio/components/video-upload-modal";

export function StudioLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="w-full relative min-h-screen bg-white dark:bg-slate-950">
        <StudioNavbar />
        <div className="flex min-h-screen pt-14 relative z-10 w-full">
          <StudioSidebar />
          <SidebarInset className="bg-white dark:bg-slate-950 w-full">
            {children}
          </SidebarInset>
        </div>
        <VideoUploadModal />
      </div>
    </SidebarProvider>
  );
}
