import { useState } from "react";
import {
  Cloud,
  Crown,
  FileSearch,
  LayoutTemplate,
  Lock,
  RefreshCw,
  Smartphone,
  Sparkles,
  Target,
  ArrowRight,
  ArrowUpRight,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { useRouter } from "@/lib/navigation";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/useAuthStore";
import { isCloudSyncConfigured } from "@/lib/cloud/config";
import {
  HAS_IOS_APP_STORE,
  HAS_WEB_PRO_CHECKOUT,
  IOS_APP_STORE_URL,
  WEB_PRO_CHECKOUT_URL,
} from "@/config/brand";
import { syncAllResumesWithCloud } from "@/utils/cloudResumeSync";
import { cn } from "@/lib/utils";

export default function ProToolsPage() {
  const t = useTranslations("dashboard.pro");
  const tIosApp = useTranslations("iosApp");
  const router = useRouter();
  const [isSyncing, setIsSyncing] = useState(false);

  const session = useAuthStore((state) => state.session);
  const entitlement = useAuthStore((state) => state.entitlement);
  const startAppleSignIn = useAuthStore((state) => state.startAppleSignIn);
  const refreshEntitlement = useAuthStore((state) => state.refreshEntitlement);
  const cloudSyncConfigured = isCloudSyncConfigured();

  const creditsTotal = entitlement.creditsTotal || 20;
  const creditsPercent = entitlement.isPro
    ? Math.max(
        0,
        Math.min(100, Math.round((entitlement.creditsRemaining / creditsTotal) * 100))
      )
    : 0;

  const handleSignIn = async () => {
    try {
      await startAppleSignIn("/app/dashboard/pro");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("syncFailed"));
    }
  };

  const handleSyncNow = async () => {
    setIsSyncing(true);
    try {
      const latestEntitlement = await refreshEntitlement();
      if (!latestEntitlement.isPro) {
        return;
      }
      const result = await syncAllResumesWithCloud();
      toast.success(
        t("syncSuccess", { pulled: result.pulled, pushed: result.pushed })
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("syncFailed"));
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRefreshStatus = async () => {
    setIsSyncing(true);
    try {
      const latestEntitlement = await refreshEntitlement();
      if (latestEntitlement.isPro) {
        const result = await syncAllResumesWithCloud();
        toast.success(
          t("syncSuccess", { pulled: result.pulled, pushed: result.pushed })
        );
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("syncFailed"));
    } finally {
      setIsSyncing(false);
    }
  };

  const featureCards = [
    {
      id: "cloudPolish",
      icon: Sparkles,
      title: t("cards.cloudPolish.title"),
      description: t("cards.cloudPolish.description", {
        remaining: entitlement.creditsRemaining,
        total: creditsTotal,
      }),
      actionLabel: t("cards.cloudPolish.action"),
      onAction: () => router.push("/app/dashboard/resumes"),
    },
    {
      id: "cloudSync",
      icon: Cloud,
      title: t("cards.cloudSync.title"),
      description: t("cards.cloudSync.description"),
      actionLabel: t("cards.cloudSync.action"),
      onAction: () => {
        void handleSyncNow();
      },
    },
    {
      id: "aiDiagnosis",
      icon: FileSearch,
      title: t("cards.aiDiagnosis.title"),
      description: t("cards.aiDiagnosis.description"),
      actionLabel: t("cards.aiDiagnosis.action"),
      onAction: () => router.push("/app/dashboard/resumes"),
    },
    {
      id: "jdMatch",
      icon: Target,
      title: t("cards.jdMatch.title"),
      description: t("cards.jdMatch.description"),
      actionLabel: t("cards.jdMatch.action"),
      onAction: () => router.push("/app/dashboard/resumes"),
    },
    {
      id: "proTemplates",
      icon: LayoutTemplate,
      title: t("cards.proTemplates.title"),
      description: t("cards.proTemplates.description"),
      actionLabel: t("cards.proTemplates.action"),
      onAction: () => router.push("/app/dashboard/templates"),
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1600px] px-4 py-8 sm:px-6">
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <Crown className="h-7 w-7 text-amber-500" />
            <h1 className="font-serif text-3xl sm:text-4xl font-normal tracking-tight text-craft-ink">
              {t("title")}
            </h1>
          </div>
          <p className="mt-1.5 text-sm text-muted-foreground">
            {t("subtitle")}
          </p>
        </div>

        {session && entitlement.isPro && (
          <Button
            type="button"
            variant="outline"
            onClick={handleSyncNow}
            disabled={isSyncing}
            className="h-10 rounded-xl"
          >
            <RefreshCw
              className={cn("mr-2 size-4", isSyncing && "animate-spin")}
            />
            {t("syncNow")}
          </Button>
        )}
      </header>

      {!session || !entitlement.isPro ? (
        <div className="rounded-3xl border border-white/10 bg-[#030302] p-6 text-white shadow-[0_24px_48px_-20px_rgba(0,0,0,0.28)] sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-medium text-craft-yellow">
                <Lock className="size-3.5" />
                {session ? t("gateBadgeFree") : t("gateBadgeSignedOut")}
              </div>
              <h2 className="font-serif text-2xl font-normal text-white">
                {session ? t("gateTitleFree") : t("gateTitleSignedOut")}
              </h2>
              <p className="text-sm leading-relaxed text-white/70">
                {session
                  ? t("gateDescriptionFree")
                  : t("gateDescriptionSignedOut")}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {!session ? (
                <Button
                  type="button"
                  onClick={handleSignIn}
                  disabled={!cloudSyncConfigured}
                  className="h-11 rounded-full bg-white px-6 text-[#030302] hover:bg-white/90"
                >
                  {t("signInWithApple")}
                </Button>
              ) : (
                <Button
                  type="button"
                  onClick={handleRefreshStatus}
                  disabled={isSyncing}
                  className="h-11 rounded-full bg-white px-6 text-[#030302] hover:bg-white/90"
                >
                  <RefreshCw
                    className={cn("mr-2 size-4", isSyncing && "animate-spin")}
                  />
                  {t("refreshStatus")}
                </Button>
              )}
              <Button
                type="button"
                variant="outline"
                onClick={() => router.push("/app/dashboard/settings")}
                className="h-11 rounded-full border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
              >
                {t("openSettings")}
              </Button>
              {HAS_WEB_PRO_CHECKOUT && (
                <Button
                  asChild
                  type="button"
                  className="h-11 rounded-full bg-craft-green-deep px-6 text-[#030302] hover:bg-craft-green-deep/90"
                >
                  <a
                    href={WEB_PRO_CHECKOUT_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Crown className="mr-2 size-4" />
                    {t("webCheckoutCta")}
                    <ArrowUpRight className="ml-1 size-4" />
                  </a>
                </Button>
              )}
              {HAS_IOS_APP_STORE && (
                <Button
                  asChild
                  type="button"
                  variant="outline"
                  className="h-11 rounded-full border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white"
                >
                  <a
                    href={IOS_APP_STORE_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Smartphone className="mr-2 size-4" />
                    {tIosApp("proGateCta")}
                    <ArrowUpRight className="ml-1 size-4" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-6 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-primary/5 to-transparent p-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                <Crown className="size-3.5" />
                {t("activeBadge")}
              </div>
              <p className="text-sm text-muted-foreground">
                {t("activeSummary", {
                  email: session.user.email || session.user.id,
                })}
              </p>
            </div>

            <div className="min-w-[240px] rounded-xl border border-border/70 bg-card/80 p-3.5">
              <div className="flex items-center justify-between text-xs font-medium">
                <span className="text-muted-foreground">
                  {t("creditsLabel")}
                </span>
                <span className="text-foreground">
                  {entitlement.creditsRemaining} / {creditsTotal}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-secondary">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${creditsPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {featureCards.map((card) => {
          const Icon = card.icon;
          const isUnlocked = entitlement.isPro && Boolean(session);
          return (
            <div
              key={card.id}
              className={cn(
                "flex flex-col justify-between rounded-2xl border border-black/[0.08] bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.03),0_12px_28px_-16px_rgba(0,0,0,0.09)] transition-all",
                !isUnlocked && "opacity-85"
              )}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </div>
                  <span
                    className={cn(
                      "rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
                      isUnlocked
                        ? "border-status-success/30 bg-status-success-soft text-status-success"
                        : "border-border bg-secondary text-muted-foreground"
                    )}
                  >
                    {isUnlocked ? t("statusUnlocked") : t("statusLocked")}
                  </span>
                </div>
                <h3 className="mt-4 text-base font-semibold text-foreground">
                  {card.title}
                </h3>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-muted-foreground">
                  {card.description}
                </p>
              </div>

              <div className="mt-5">
                {card.actionLabel && card.onAction && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!isUnlocked || isSyncing}
                    onClick={card.onAction}
                    className="h-9 w-full justify-between rounded-xl text-xs sm:text-sm"
                  >
                    <span>{card.actionLabel}</span>
                    <ArrowRight className="size-4" />
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
