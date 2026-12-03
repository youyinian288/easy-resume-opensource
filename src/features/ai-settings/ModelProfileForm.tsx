import { useState } from "react";
import {
  Check,
  ChevronDown,
  Loader2,
  RefreshCw,
  Trash2,
  Wifi,
} from "lucide-react";
import {
  BUILTIN_AI_MODELS,
  isModelConfigured,
  type AIModelProfile,
  type AIProvider,
  type BuiltinAIModel,
} from "@/config/ai-models";
import { useTranslations } from "@/i18n/LocaleProvider";
import { ResumeImportError } from "@/domain/resume/importSchema";
import { upstreamErrorMessage } from "@/shared/types/upstreamError";
import { cn } from "@/shared/utils/formatters";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/design-system/AlertDialog";
import { Badge } from "@/design-system/Badge";
import { Button } from "@/design-system/Button";
import { useConnectionProbe } from "./useConnectionProbe";

export interface DiscoveredModel {
  id: string;
  name?: string;
  description?: string;
  contextLength?: number;
  supportsImages?: boolean;
}

function ModelProfileCard({
  model,
  profile,
  textModelId,
  pdfModelId,
  onDelete,
}: {
  model: BuiltinAIModel;
  profile: AIModelProfile;
  textModelId: string | null;
  pdfModelId: string | null;
  onDelete?: () => void;
}) {
  const t = useTranslations("dashboard.settings.ai.workspace");
  const tErr = useTranslations("dashboard.settings.ai.workspace.connectionErrors");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const probe = useConnectionProbe(profile);

  const usedText = profile.id === textModelId;
  const usedPdf = profile.id === pdfModelId;

  const statusText = (() => {
    const st = probe.state;
    if (st.status === "idle") return null;
    if (st.status === "running") return t("detecting");
    if (st.status === "success") return t("connectionSuccess");
    if (st.error instanceof ResumeImportError && st.error.upstream) {
      return upstreamErrorMessage(st.error.upstream);
    }
    return st.error instanceof ResumeImportError
      ? tErr(st.error.code as never)
      : t("connectionFailed");
  })();

  return (
    <>
      <article
        className={cn(
          "flex flex-col justify-between rounded-xl border p-4 transition-colors",
          usedText || usedPdf
            ? "border-foreground/20 bg-white/75 shadow-[0_1px_2px_rgba(28,28,24,0.03)] dark:bg-secondary/40"
            : "border-border/70 bg-background/35 hover:border-border",
        )}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="min-w-0 break-all font-sans text-sm font-semibold leading-5 text-foreground">
                {model.name}
              </h3>
              {model.recommended && (
                <Badge
                  variant="secondary"
                  className="px-2 py-0 text-[10px] font-normal"
                >
                  {t("recommended")}
                </Badge>
              )}
            </div>
            {model.descriptionKey && (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {t(model.descriptionKey)}
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <Badge
              variant="secondary"
              className="px-2 py-0 text-[10px] font-normal"
            >
              {t("textTag")}
            </Badge>
            {model.supportsPdf && (
              <Badge
                variant="outline"
                className="px-2 py-0 text-[10px] font-medium text-primary"
              >
                PDF
              </Badge>
            )}
          </div>
        </div>

        <div className="mt-4 flex min-h-9 flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={
                !isModelConfigured(profile) || probe.state.status === "running"
              }
              onClick={() => void probe.run()}
              className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium shadow-none"
            >
              {probe.state.status === "running" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Wifi className="h-3.5 w-3.5" />
              )}
              <span>{t("detectConnection")}</span>
            </Button>

            {onDelete && (
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmOpen(true)}
                aria-label={t("deleteModel", { model: model.name })}
                className="h-8 gap-1.5 rounded-lg px-2.5 text-xs font-medium text-muted-foreground shadow-none hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t("delete")}</span>
              </Button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {usedText && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t("usedByText")}
              </span>
            )}
            {usedPdf && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                {t("usedByPdf")}
              </span>
            )}
            {statusText && (
              <span
                role="status"
                className={cn(
                  "text-xs font-medium",
                  probe.state.status === "success"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : probe.state.status === "error"
                      ? "text-destructive"
                      : "text-muted-foreground",
                )}
              >
                {statusText}
              </span>
            )}
          </div>
        </div>
      </article>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {t("deleteTitle", { name: model.name })}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t("deleteDescription")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                onDelete?.();
                setConfirmOpen(false);
              }}
            >
              {t("delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

export interface ModelProfileFormProps {
  provider: AIProvider;
  models: AIModelProfile[];
  builtinProfiles: { model: BuiltinAIModel; profile: AIModelProfile }[];
  customProfiles: AIModelProfile[];
  textModelId: string | null;
  pdfModelId: string | null;
  fetchedModels: DiscoveredModel[];
  fetchingModels: boolean;
  modelListOpen: boolean;
  onToggleList: () => void;
  onFetchModels: () => void;
  onAddCustomModel: (modelId: string) => void;
  onDeleteModel: (id: string) => void;
}

export function ModelProfileForm({
  provider,
  models,
  builtinProfiles,
  customProfiles,
  textModelId,
  pdfModelId,
  fetchedModels,
  fetchingModels,
  modelListOpen,
  onToggleList,
  onFetchModels,
  onAddCustomModel,
  onDeleteModel,
}: ModelProfileFormProps) {
  const t = useTranslations("dashboard.settings.ai.workspace");

  return (
    <div className="mt-8">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h3 className="font-sans text-sm font-semibold tracking-tight text-foreground">
            {t("availableModels")}
          </h3>
          <span className="rounded-md bg-secondary/60 px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
            {t("modelCount", {
              count: builtinProfiles.length + customProfiles.length,
            })}
          </span>
        </div>

        <button
          type="button"
          onClick={onFetchModels}
          disabled={fetchingModels}
          className="flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
        >
          {fetchingModels ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          {t(fetchingModels ? "fetchModels.loading" : "fetchModels.button")}
        </button>
      </div>

      {fetchedModels.length > 0 && (
        <div className="mb-4 overflow-hidden rounded-xl border border-border/70 bg-background/60">
          <button
            type="button"
            onClick={onToggleList}
            aria-expanded={modelListOpen}
            className="flex w-full cursor-pointer items-center gap-2 border-b border-border/60 bg-secondary/40 px-3.5 py-2.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronDown
              className={cn(
                "h-3.5 w-3.5 shrink-0 transition-transform duration-200",
                !modelListOpen && "-rotate-90",
              )}
            />
            <span>{t("fetchModels.listTitle")}</span>
            <span className="ml-auto text-[10px] font-normal">
              {fetchedModels.length}
            </span>
          </button>

          {modelListOpen && (
            <div className="max-h-72 overflow-y-auto">
              {fetchedModels.map((item) => {
                const builtin = BUILTIN_AI_MODELS[provider].some(
                  (m) => m.id === item.id,
                );
                const added = models.some(
                  (p) => p.provider === provider && p.model === item.id,
                );
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 border-b border-border/40 px-3.5 py-2 last:border-b-0"
                  >
                    <div className="flex min-w-0 items-baseline gap-2">
                      <span className="truncate font-mono text-xs text-foreground">
                        {item.id}
                      </span>
                      {item.description && (
                        <span className="truncate text-xs text-muted-foreground">
                          {item.description}
                        </span>
                      )}
                    </div>
                    {builtin || added ? (
                      <span className="flex shrink-0 items-center gap-1 text-[11px] text-muted-foreground">
                        <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                        {t("fetchModels.added")}
                      </span>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => onAddCustomModel(item.id)}
                        aria-label={t("fetchModels.addModel", {
                          model: item.id,
                        })}
                        className="h-7 rounded-lg px-2 text-xs font-medium"
                      >
                        {t("fetchModels.add")}
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-2">
        {builtinProfiles.map(({ model, profile }) => (
          <ModelProfileCard
            key={model.id}
            model={model}
            profile={profile}
            textModelId={textModelId}
            pdfModelId={pdfModelId}
          />
        ))}
        {customProfiles.map((profile) => (
          <ModelProfileCard
            key={profile.id}
            model={{
              id: profile.model,
              name: profile.model,
              descriptionKey: "",
              supportsPdf: profile.supportsPdf,
            }}
            profile={profile}
            textModelId={textModelId}
            pdfModelId={pdfModelId}
            onDelete={() => onDeleteModel(profile.id)}
          />
        ))}
      </div>
    </div>
  );
}
