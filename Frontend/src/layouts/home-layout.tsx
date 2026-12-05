import { SidebarInset, SidebarProvider } from "@/shared/ui/sidebar";
import HomeNavbar from "@/shared/components/navbar";
import HomeSidebar from "@/shared/components/sidebar";
import Categories from "@/features/videos/components/categories";

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      <div className="w-full relative min-h-screen bg-white dark:bg-slate-950">
        <HomeNavbar />
        <div className="flex min-h-screen pt-14 relative z-10 w-full">
          <HomeSidebar />
          <SidebarInset className="bg-white dark:bg-slate-950 w-full">
            <Categories />
            {children}
          </SidebarInset>
        </div>
      </div>
    </SidebarProvider>
  );
}
