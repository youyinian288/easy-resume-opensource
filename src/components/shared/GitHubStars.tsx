import { Github } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { cn } from "@/lib/utils";
import { GITHUB_REPO_URL, HAS_GITHUB_REPO } from "@/config";

export function GitHubStars({
  appearance = "default",
}: {
  appearance?: "default" | "landing";
}) {
  const t = useTranslations("githubWidget");

  if (!HAS_GITHUB_REPO) return null;

  if (appearance === "landing") {
    return (
      <a
        href={GITHUB_REPO_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={t("starOnGitHub")}
        className="landing-github-stamp"
      >
        <Github size={15} strokeWidth={1.8} aria-hidden="true" />
        <span>Star</span>
      </a>
    );
  }

  return (
    <a
      href={GITHUB_REPO_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t("starOnGitHub")}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 h-[34px] px-3.5 rounded-full",
        "border border-[#685a4c]/35 dark:border-white/25",
        "text-[#544a40] dark:text-stone-200 text-[13px] font-medium leading-none tracking-[-0.01em]",
        "hover:bg-accent/60 hover:border-[#685a4c]/55 dark:hover:border-white/40 hover:text-foreground",
        "transition-colors cursor-pointer select-none whitespace-nowrap"
      )}
    >
      <Github size={15} strokeWidth={1.8} aria-hidden="true" />
      <span>Star</span>
    </a>
  );
}
