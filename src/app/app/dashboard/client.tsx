import { useState } from "react";
import { Crown } from "lucide-react";
import {
  IconResumes,
  IconTemplates,
  IconSettings,
} from "@/components/shared/icons/SidebarIcons";
import { usePathname, useRouter } from "@/lib/navigation";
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
  SidebarTrigger
} from "@/components/ui/sidebar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from "@/components/ui/tooltip";
import Logo from "@/components/shared/Logo";
import { useLocale, useTranslations } from "@/i18n/compat/client";
import { brandName } from "@/config/brand";
import { useAuthStore } from "@/store/useAuthStore";
import { isCloudSyncConfigured } from "@/lib/cloud/config";

interface MenuItem {
  title: string;
  url?: string;
  href?: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  items?: { title: string; href: string }[];
}

const ProSidebarIcon = ({ className }: { className?: string }) => (
  <Crown className={className ?? "size-5"} />
);

const DashboardLayout = ({ children }: { children: React.ReactNode }) => {
  const t = useTranslations("dashboard");
  const locale = useLocale();
  const session = useAuthStore((state) => state.session);
  const entitlement = useAuthStore((state) => state.entitlement);
  const showCloudCard = isCloudSyncConfigured() || Boolean(session);

  const sidebarItems: MenuItem[] = [
    {
      title: t("sidebar.resumes"),
      url: "/app/dashboard/resumes",
      icon: IconResumes,
    },
    {
      title: t("sidebar.templates"),
      url: "/app/dashboard/templates",
      icon: IconTemplates,
    },
    {
      title: t("sidebar.pro"),
      url: "/app/dashboard/pro",
      icon: ProSidebarIcon,
    },
    {
      title: t("sidebar.settings"),
      url: "/app/dashboard/settings",
      icon: IconSettings,
    },
  ];

  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(true);
  const [collapsible, setCollapsible] = useState<"offcanvas" | "icon" | "none">(
    "icon"
  );

  const handleItemClick = (item: MenuItem) => {
    if (item.items) {

    } else {
      router.push(item.url || item.href || "/");
    }
  };

  const isItemActive = (item: MenuItem) => {
    if (item.items) {
      return item.items.some((subItem) => pathname === subItem.href);
    }
    return item.url === pathname || item.href === pathname;
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-craft-beige text-craft-ink">
      <SidebarProvider className="min-h-0" open={open} onOpenChange={setOpen}>
        <Sidebar
          collapsible={collapsible}
          className="border-r border-black/[0.07] bg-[#f7f3ef]"
        >
          <SidebarHeader className="h-16 flex items-center justify-center border-b border-black/[0.06]">
            <div className="w-full cursor-pointer justify-center flex items-center gap-2" onClick={() => router.push(`/${locale}`)}
            >
              <Logo
                className="shrink-0 hover:opacity-80 transition-opacity"
                size={36}
              />
              {open && (
                <span className="font-bold text-[15px] leading-tight tracking-tight text-craft-ink">
                  {brandName(locale).split(/\s*[-–—|·]\s*/)[0]}
                </span>
              )}
            </div>
          </SidebarHeader>
          <SidebarContent className="px-3 py-4">
            <SidebarGroup>
              <SidebarGroupContent>
                <SidebarMenu className="space-y-1">
                  {sidebarItems.map((item) => {
                    const active = isItemActive(item);
                    return (
                      <TooltipProvider delayDuration={0} key={item.title}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <SidebarMenuItem key={item.title}>
                              <SidebarMenuButton
                                asChild
                                isActive={active}
                                className={`w-full transition-all duration-150 h-11 mb-1 rounded-xl [&>svg]:size-5 ${active
                                  ? "bg-white text-craft-ink font-medium shadow-[0_1px_4px_rgba(0,0,0,0.07),0_0_0_1px_rgba(3,3,2,0.06)] hover:bg-white hover:text-craft-ink"
                                  : "text-black/60 hover:bg-black/[0.04] hover:text-craft-ink"
                                  }`}
                              >
                                <div
                                  className="flex items-center gap-3 px-2 cursor-pointer w-full"
                                  onClick={() => handleItemClick(item)}
                                >
                                  <item.icon />
                                  {open && (
                                    <span className="flex-1 text-sm truncate">
                                      {item.title}
                                    </span>
                                  )}
                                </div>
                              </SidebarMenuButton>
                              {item.items && open && (
                                <div className="ml-9 mt-1 space-y-1 border-l-2 border-muted pl-2">
                                  {item.items.map((subItem) => (
                                    <div
                                      key={subItem.href}
                                      className={`cursor-pointer px-3 py-2 rounded-md text-sm transition-colors ${pathname === subItem.href
                                        ? "text-primary font-medium bg-primary/10"
                                        : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
                                        }`}
                                      onClick={() => router.push(subItem.href)}
                                    >
                                      {subItem.title}
                                    </div>
                                  ))}
                                </div>
                              )}
                            </SidebarMenuItem>
                          </TooltipTrigger>
                          {!open && (
                            <TooltipContent side="right" className="font-medium">
                              {item.title}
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
          <SidebarFooter className="p-3">
            {open && showCloudCard && (
              <button
                type="button"
                onClick={() =>
                  router.push(
                    session && entitlement.isPro
                      ? "/app/dashboard/pro"
                      : "/app/dashboard/settings"
                  )
                }
                className="w-full rounded-2xl border border-black/[0.08] bg-gradient-to-br from-[#d6e0f7]/55 to-white p-3.5 text-left shadow-[0_4px_14px_-8px_rgba(0,0,0,0.12)] transition-all hover:shadow-[0_8px_20px_-8px_rgba(0,0,0,0.16)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                    <Crown
                      className={
                        entitlement.isPro
                          ? "size-3.5 text-amber-500"
                          : "size-3.5 text-muted-foreground"
                      }
                    />
                    {session
                      ? entitlement.isPro
                        ? t("sidebar.proSynced")
                        : t("sidebar.freeAccount")
                      : t("sidebar.appleSyncCta")}
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-muted-foreground">
                  {session
                    ? entitlement.isPro
                      ? t("sidebar.creditsRemaining", {
                          remaining: entitlement.creditsRemaining,
                          total: entitlement.creditsTotal || 20,
                        })
                      : session.user.email || session.user.id
                    : t("sidebar.appleSyncHint")}
                </p>
              </button>
            )}
          </SidebarFooter>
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
};

export default DashboardLayout;
