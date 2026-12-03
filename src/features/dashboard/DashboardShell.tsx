import type React from "react";
import { useState } from "react";
import {
  IconAI,
  IconResumes,
  IconSettings,
  IconTemplates,
} from "@/features/common/icons/DocumentIcons";
import Logo from "@/features/common/BrandMark";
import { brandName } from "@/config/brand";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import { usePathname, useRouter } from "@/shared/utils/navigation";
import { cn } from "@/shared/utils/formatters";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/design-system/AppSidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/design-system/Tooltip";

interface NavDestination {
  labelKey: "resumes" | "templates" | "ai" | "settings";
  path: string;
  icon: typeof IconResumes;
}

const NAV_ITEMS: NavDestination[] = [
  { labelKey: "resumes", path: "/app/dashboard/resumes", icon: IconResumes },
  { labelKey: "templates", path: "/app/dashboard/templates", icon: IconTemplates },
  { labelKey: "ai", path: "/app/dashboard/ai", icon: IconAI },
  { labelKey: "settings", path: "/app/dashboard/settings", icon: IconSettings },
];

export default function DashboardShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <SidebarProvider
        className="min-h-0"
        open={sidebarOpen}
        onOpenChange={setSidebarOpen}
      >
        <Sidebar
          collapsible="icon"
          className="border-r border-border/40 bg-card/50 backdrop-blur-xl"
        >
          <SidebarHeader className="flex h-16 items-center justify-center border-b border-border/40">
            <div
              className="flex w-full cursor-pointer items-center justify-center"
              onClick={() => router.push(`/${locale}`)}
            >
              <Logo
                className="shrink-0 transition-opacity hover:opacity-80"
                size={48}
              />
              {sidebarOpen && (
                <span className="text-base font-bold leading-tight tracking-tight">
                  {brandName(locale)}
                </span>
              )}
            </div>
          </SidebarHeader>

          <SidebarContent className="px-3 py-4">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {NAV_ITEMS.map(({ labelKey, path, icon: Icon }) => {
                    const label = t(`sidebar.${labelKey}`);
                    const active = pathname === path;

                    return (
                      <TooltipProvider delayDuration={0} key={path}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <SidebarMenuItem>
                              <SidebarMenuButton
                                asChild
                                isActive={active}
                                className={cn(
                                  "mb-1 h-12 w-full transition-colors duration-200 [&>svg]:size-5",
                                  active
                                    ? "bg-primary/10 font-medium text-primary hover:bg-primary/20 hover:text-primary"
                                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                                )}
                              >
                                <div
                                  className="flex w-full cursor-pointer items-center gap-3 px-2"
                                  onClick={() => router.push(path)}
                                >
                                  <Icon />
                                  {sidebarOpen && (
                                    <span className="flex-1 truncate text-sm">
                                      {label}
                                    </span>
                                  )}
                                </div>
                              </SidebarMenuButton>
                            </SidebarMenuItem>
                          </TooltipTrigger>
                          {!sidebarOpen && (
                            <TooltipContent side="right" className="font-medium">
                              {label}
                            </TooltipContent>
                          )}
                        </Tooltip>
                      </TooltipProvider>
                    );
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter />
        </Sidebar>

        <main className="flex min-h-0 min-w-0 flex-1 flex-col">
          <div className="shrink-0 p-2">
            <SidebarTrigger />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
        </main>
      </SidebarProvider>
    </div>
  );
}
