
import { Link } from "react-router-dom";
import { SidebarTrigger } from "@/shared/ui/sidebar";
import { Button } from "@/shared/ui/button";
import { UploadIcon } from "lucide-react";
import AuthButton from "@/features/auth/components/auth-button";
import { useUploadModal } from "@/features/studio/hooks/use-upload-modal";

export default function StudioNavbar() {
  const { onOpen } = useUploadModal();

  return (
    <nav className="fixed top-0 left-0 right-0 h-14 bg-white dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center px-4 z-50 transition-all duration-300">
      <div className="flex items-center gap-4 w-full justify-between">
        <div className="flex items-center flex-shrink-0">
          <SidebarTrigger className="hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors rounded-sm" />
          <Link to="/studio" className="flex items-center gap-2 ml-4">
            <img src="/logo.png" alt="MenaTube Logo" className="h-12 w-auto object-contain" />
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-widest text-red-600 dark:text-red-500 mt-0.5">
                Studio
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <Button 
            variant="outline" 
            className="rounded-sm border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2 cursor-pointer"
            onClick={onOpen}
          >
            <UploadIcon className="size-4" />
            <span className="font-semibold">Create</span>
          </Button>
          <div className="pl-2 border-l border-slate-200 dark:border-slate-800">
            <AuthButton />
          </div>
        </div>
      </div>
    </nav>
  );
}
