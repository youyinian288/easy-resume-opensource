import { Github } from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";
import { GITHUB_REPO_URL, HAS_GITHUB_REPO } from "@/config/brand";

// Public header stamp-style pill badge linking to the GitHub repository.
export function LandingGitHubStars() {
  const t = useTranslations("githubWidget");
  if (!HAS_GITHUB_REPO) return null;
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
