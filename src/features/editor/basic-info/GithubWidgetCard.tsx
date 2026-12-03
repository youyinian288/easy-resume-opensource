import type { BasicInfo } from "@/domain/resume/schema";
import { useTranslations } from "@/i18n/LocaleProvider";
import { Input } from "@/design-system/Input";
import { Switch } from "@/design-system/Switch";

export interface GithubWidgetCardProps {
  visible: boolean;
  token: string;
  username: string;
  onPatch: (patch: Partial<BasicInfo>) => void;
}

export function GithubWidgetCard({
  visible,
  token,
  username,
  onPatch,
}: GithubWidgetCardProps) {
  const t = useTranslations("workbench.basicPanel");

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="px-1 font-medium text-neutral-900 dark:text-foreground">
          {t("githubContributions")}
        </h3>
        <Switch
          checked={visible}
          onCheckedChange={(checked) =>
            onPatch({ githubContributionsVisible: checked })
          }
        />
      </div>

      <div className="mt-4 space-y-4">
        <div className="ml-3 flex items-center space-x-2">
          <div className="w-[110px]">Access Token</div>
          <Input
            placeholder="请输入github access token"
            className="flex-1"
            value={token}
            onChange={(e) => onPatch({ githubKey: e.target.value })}
          />
        </div>
        <div className="ml-3 flex items-center space-x-2">
          <div className="w-[110px]">UseName</div>
          <Input
            placeholder="请输入github username"
            className="flex-1"
            value={username}
            onChange={(e) => onPatch({ githubUseName: e.target.value })}
          />
        </div>
      </div>
    </div>
  );
}
