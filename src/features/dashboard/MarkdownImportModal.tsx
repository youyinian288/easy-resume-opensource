import { useEffect, useRef, useState } from "react";
import { FileText, Loader2, Upload } from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";
import {
  isModelConfigured,
  modelDisplayName,
  toAIConnection,
  type AIModelProfile,
} from "@/config/ai-models";
import { MAX_MARKDOWN_CHARACTERS } from "@/config/markdown-import";
import { readMarkdownFile } from "@/domain/resume/importSchema";
import {
  pdfImportErrorMessage,
  requestMarkdownImport,
} from "@/services/aiClient";
import {
  ResumeImportError,
  validateResume,
  type ImportedResumeContent,
} from "@/domain/resume/importSchema";
import { cn } from "@/shared/utils/formatters";
import { ProviderBadge } from "@/features/ai-settings/ProviderBadge";
import { Button } from "@/design-system/Button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/design-system/Dialog";
import { Textarea } from "@/design-system/Textarea";

export interface MarkdownImportModalProps {
  open: boolean;
  connection: AIModelProfile | null;
  onOpenChange: (open: boolean) => void;
  onConfigure: () => void;
  onParsed: (
    content: ImportedResumeContent,
    fileName: string,
    warnings: string[],
  ) => void;
}

export function MarkdownImportModal({
  open,
  connection,
  onOpenChange,
  onConfigure,
  onParsed,
}: MarkdownImportModalProps) {
  const t = useTranslations();
  const [markdownText, setMarkdownText] = useState("");
  const [sourceName, setSourceName] = useState("");
  const [errorText, setErrorText] = useState("");
  const [parsing, setParsing] = useState(false);
  const [readingFile, setReadingFile] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const draftRevision = useRef(0);

  useEffect(
    () => () => {
      abortRef.current?.abort();
      draftRevision.current += 1;
    },
    [],
  );

  const handleClose = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    draftRevision.current += 1;
    setParsing(false);
    setReadingFile(false);
    onOpenChange(false);
  };

  const handleParse = async () => {
    if (parsing || readingFile || !isModelConfigured(connection)) return;
    const controller = new AbortController();
    abortRef.current = controller;
    setParsing(true);
    setErrorText("");

    try {
      const payload = await requestMarkdownImport(
        toAIConnection(connection),
        markdownText,
        controller.signal,
      );
      if (abortRef.current !== controller || controller.signal.aborted) return;
      const validated = validateResume(payload.resume);
      onParsed(
        validated.resume,
        sourceName || t("dashboard.resumes.importDialog.markdownDefaultTitle"),
        validated.warnings,
      );
      onOpenChange(false);
    } catch (err) {
      if (
        abortRef.current === controller &&
        !(err instanceof ResumeImportError && err.code === "cancelled")
      ) {
        setErrorText(pdfImportErrorMessage(err, t));
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
        setParsing(false);
      }
    }
  };

  const ready = isModelConfigured(connection);
  const overLimit = markdownText.length > MAX_MARKDOWN_CHARACTERS;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) handleClose();
      }}
    >
      <DialogContent
        aria-describedby={undefined}
        className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden border border-border/80 bg-background p-6 shadow-[0_24px_64px_-16px_rgba(28,28,24,0.14)] dark:border-border/70 dark:shadow-[0_24px_64px_-16px_rgba(0,0,0,0.65)] sm:max-w-[600px] sm:rounded-2xl"
      >
        <DialogHeader className="text-left">
          <DialogTitle className="text-lg font-semibold tracking-tight text-foreground">
            {t("dashboard.resumes.importDialog.markdownTitle")}
          </DialogTitle>
        </DialogHeader>

        <input
          ref={fileInputRef}
          type="file"
          accept=".md,.markdown,text/markdown,text/plain"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (!file || parsing) return;
            const rev = ++draftRevision.current;
            setReadingFile(true);
            try {
              const content = await readMarkdownFile(file);
              if (rev !== draftRevision.current) return;
              setMarkdownText(content);
              setSourceName(file.name.replace(/\.[^.]+$/, ""));
              setErrorText("");
            } catch (err) {
              if (rev === draftRevision.current) {
                setErrorText(pdfImportErrorMessage(err, t));
              }
            } finally {
              if (rev === draftRevision.current) setReadingFile(false);
            }
          }}
        />

        <div className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-border/80 bg-white dark:border-border/70 dark:bg-card">
          <div className="flex items-center justify-between gap-3 border-b border-border/60 bg-secondary/35 px-3.5 py-2 dark:border-border/60 dark:bg-secondary/25">
            <div className="flex min-w-0 items-center gap-2">
              <label
                htmlFor="markdown-resume-text"
                className="shrink-0 text-xs font-medium text-muted-foreground"
              >
                {t("dashboard.resumes.importDialog.markdownTextLabel")}
              </label>
              {sourceName && (
                <span className="inline-flex min-w-0 items-center gap-1 rounded-md border border-border/70 bg-white px-2 py-0.5 text-[11px] font-medium text-foreground/80 dark:bg-secondary">
                  <FileText className="h-3 w-3 shrink-0 text-muted-foreground" />
                  <span className="truncate">{sourceName}.md</span>
                </span>
              )}
            </div>

            <button
              type="button"
              disabled={parsing || readingFile}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-border/80 bg-white px-2.5 py-1 text-xs font-medium text-foreground shadow-[0_1px_2px_rgba(28,28,24,0.03)] transition-colors hover:bg-secondary/60 disabled:opacity-50 dark:border-border/70 dark:bg-secondary/80 dark:hover:bg-secondary"
            >
              <Upload className="h-3 w-3 text-muted-foreground" />
              <span>{t("dashboard.resumes.importDialog.markdownUpload")}</span>
            </button>
          </div>

          <Textarea
            id="markdown-resume-text"
            value={markdownText}
            disabled={parsing || readingFile}
            placeholder={t(
              "dashboard.resumes.importDialog.markdownPlaceholder",
            )}
            className="min-h-[240px] flex-1 resize-none rounded-none border-0 bg-transparent px-4 py-3 font-mono text-[13px] leading-relaxed shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 sm:min-h-[280px]"
            onChange={(e) => {
              draftRevision.current += 1;
              setMarkdownText(e.target.value);
              setErrorText("");
            }}
          />

          <div className="flex items-center justify-between gap-3 border-t border-border/50 bg-secondary/20 px-3.5 py-2 text-xs text-muted-foreground dark:border-border/50 dark:bg-secondary/15">
            <div className="flex min-w-0 items-center gap-1.5">
              {parsing ? (
                <p
                  role="status"
                  className="flex items-center gap-1.5 text-xs font-medium text-foreground/80"
                >
                  <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-primary" />
                  <span className="truncate">
                    {t("dashboard.resumes.importDialog.markdownParsing")}
                  </span>
                </p>
              ) : ready && connection ? (
                <>
                  <ProviderBadge
                    provider={connection.provider}
                    size="xs"
                    className="h-3.5 w-3.5 border-0 bg-transparent shadow-none dark:bg-transparent"
                  />
                  <span className="truncate text-foreground/75">
                    {modelDisplayName(connection)}
                  </span>
                </>
              ) : (
                <>
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-red-500 dark:bg-red-400" />
                  <span className="truncate font-medium text-red-600 dark:text-red-400">
                    {t("dashboard.resumes.importDialog.modelNotConfigured")}
                  </span>
                </>
              )}
            </div>

            <span
              className={cn(
                "shrink-0 font-mono text-[11px] tabular-nums",
                overLimit
                  ? "font-medium text-red-600 dark:text-red-400"
                  : "text-muted-foreground/75",
              )}
            >
              {markdownText.length.toLocaleString()} /{" "}
              {MAX_MARKDOWN_CHARACTERS.toLocaleString()}
            </span>
          </div>
        </div>

        {errorText && (
          <p
            role="alert"
            className="mt-3 text-xs font-medium text-red-600 dark:text-red-400"
          >
            {errorText}
          </p>
        )}

        <DialogFooter className="mt-5 flex-row justify-end gap-2 sm:space-x-0">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            className="h-9 rounded-xl border-border/80 bg-white px-4 text-xs font-medium hover:bg-secondary/60 dark:bg-card"
          >
            {t(
              parsing
                ? "dashboard.resumes.importDialog.cancelParsing"
                : "dashboard.resumes.importDialog.cancelImport",
            )}
          </Button>
          {ready ? (
            <Button
              type="button"
              disabled={
                parsing || readingFile || !markdownText.trim() || overLimit
              }
              onClick={() => void handleParse()}
              className="h-9 rounded-xl px-4 text-xs font-medium"
            >
              {t("dashboard.resumes.importDialog.markdownParse")}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={() => {
                handleClose();
                onConfigure();
              }}
              className="h-9 rounded-xl px-4 text-xs font-medium"
            >
              {t("dashboard.resumes.importDialog.configure")}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
