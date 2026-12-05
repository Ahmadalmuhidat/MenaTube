import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { cn } from "@/shared/utils/utils";
import {
  HomeIcon,
  ListVideoIcon,
  HistoryIcon,
  UserIcon,
  ClockIcon,
  ThumbsUpIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronRightIcon,
  PlaySquareIcon as SubscriptionsIcon,
} from "lucide-react";
import { useAuth, useClerk } from "@clerk/clerk-react";
import { useSubscriptionsQuery } from "@/features/subscriptions/hooks/use-subscriptions";
import { Avatar, AvatarFallback, AvatarImage } from "@/shared/ui/avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarSeparator,
} from "@/shared/ui/sidebar";

const mainItems = [
  {
    title: "Home",
    url: "/",
    icon: HomeIcon,
  },
];

const youItems = [
  {
    title: "Subscriptions",
    url: "/subscriptions",
    icon: SubscriptionsIcon,
  },
  {
    title: "Your channel",
    url: "/studio",
    icon: UserIcon,
  },
  {
    title: "History",
    url: "/history",
    icon: HistoryIcon,
  },
  {
    title: "Playlists",
    url: "/playlists",
    icon: ListVideoIcon,
  },
  {
    title: "Watch later",
    url: "/watch-later",
    icon: ClockIcon,
  },
  {
    title: "Liked videos",
    url: "/liked",
    icon: ThumbsUpIcon,
  },
];

export default function HomeSidebar() {
  const { pathname } = useLocation();
  const clerk = useClerk();
  const { isSignedIn, getToken } = useAuth();
  const [showMoreSubs, setShowMoreSubs] = useState(false);

  const { data: userSubscriptions = [] } = useSubscriptionsQuery(
    getToken,
    !!isSignedIn
  );

  const visibleSubscriptions = showMoreSubs
    ? userSubscriptions
    : userSubscriptions.slice(0, 7);

  return (
    <Sidebar
      className="pt-14 z-40 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950"
      collapsible="icon"
    >
      <SidebarContent className="bg-white dark:bg-slate-950">
        {/* Top Section: Home, Shorts, Subscriptions */}
        <SidebarGroup className="py-2">
          <SidebarGroupContent>
            <SidebarMenu>
              {mainItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    asChild
                    isActive={pathname === item.url}
                    className={cn(
                      "rounded-none px-6 py-5 hover:bg-slate-100 dark:hover:bg-slate-800",
                      pathname === item.url
                        ? "bg-slate-100 dark:bg-slate-800 font-bold"
                        : "text-slate-700 dark:text-slate-200"
                    )}
                  >
                    <Link to={item.url} className="flex items-center gap-4 w-full">
                      <item.icon
                        className={cn(
                          "size-5",
                          pathname === item.url ? "text-red-600" : ""
                        )}
                      />
                      <span className="text-sm font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarSeparator className="mx-0 bg-slate-200 dark:bg-slate-800" />

        {/* Subscriptions Section (Only rendered for real user subscriptions) */}
        {isSignedIn && userSubscriptions.length > 0 && (
          <>
            <SidebarGroup className="py-2">
              <div className="px-6 py-2">
                <Link
                  to="/subscriptions"
                  className="inline-flex items-center gap-1 font-bold text-xs text-slate-500 uppercase tracking-wider hover:text-slate-900 dark:hover:text-white transition-colors"
                >
                  <span>Subscriptions</span>
                  <ChevronRightIcon className="size-3.5 text-slate-400" />
                </Link>
              </div>
              <SidebarGroupContent>
                <SidebarMenu>
                  {visibleSubscriptions.map((channel: any) => (
                    <SidebarMenuItem key={channel.id}>
                      <SidebarMenuButton
                        tooltip={channel.name}
                        asChild
                        className="rounded-none px-6 py-5 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Link to={`/channels/${channel.id}`} className="flex items-center gap-4 w-full">
                          <Avatar className="size-6">
                            <AvatarImage src={channel.imageUrl || channel.user?.image} />
                            <AvatarFallback className="text-xs bg-slate-200 dark:bg-slate-700">
                              {channel.name?.[0] || "?"}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm truncate font-normal">{channel.name}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}

                  {userSubscriptions.length > 7 && (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        onClick={() => setShowMoreSubs(!showMoreSubs)}
                        className="rounded-none px-6 py-5 hover:bg-slate-100 dark:hover:bg-slate-800 w-full flex items-center gap-4 text-slate-700 dark:text-slate-200 cursor-pointer"
                      >
                        {showMoreSubs ? (
                          <>
                            <ChevronUpIcon className="size-4 text-slate-500" />
                            <span className="text-sm font-medium">Show less</span>
                          </>
                        ) : (
                          <>
                            <ChevronDownIcon className="size-4 text-slate-500" />
                            <span className="text-sm font-medium">Show more</span>
                          </>
                        )}
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  )}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
            <SidebarSeparator className="mx-0 bg-slate-200 dark:bg-slate-800" />
          </>
        )}

        {/* You Section */}
        <SidebarGroup className="py-2">
          <div className="px-6 py-2">
            <span className="text-base font-bold">You</span>
          </div>
          <SidebarGroupContent>
            <SidebarMenu>
              {youItems.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    asChild
                    isActive={pathname === item.url}
                    className={cn(
                      "rounded-none px-6 py-5 hover:bg-slate-100 dark:hover:bg-slate-800",
                      pathname === item.url
                        ? "bg-slate-100 dark:bg-slate-800 font-bold"
                        : "text-slate-700 dark:text-slate-200"
                    )}
                    onClick={(e) => {
                      if (!isSignedIn) {
                        e.preventDefault();
                        clerk.openSignIn();
                      }
                    }}
                  >
                    <Link to={item.url} className="flex items-center gap-4 w-full">
                      <item.icon
                        className={cn(
                          "size-5",
                          pathname === item.url ? "text-red-600" : ""
                        )}
                      />
                      <span className="text-sm font-medium">{item.title}</span>
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
