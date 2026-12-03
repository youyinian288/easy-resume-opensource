import { useEffect, useRef, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { createMarkdownExit } from "markdown-exit";
import { toast } from "sonner";
import { Streamdown } from "streamdown";
import "streamdown/styles.css";
import TurndownService from "turndown";
import { Button } from "@/design-system/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/design-system/Dialog";
import { Label } from "@/design-system/Label";
import { Textarea } from "@/design-system/Textarea";
import {
  getTaskModel,
  isModelConfigured,
  toAIConnection,
} from "@/config/ai-models";
import { useAIConfigStore } from "@/features/ai-config/aiConfigStore";
import { useTranslations } from "@/i18n/LocaleProvider";
import { fetchAIClient } from "@/services/aiClient";
import { pdfImportErrorMessage } from "@/services/aiClient";
import { ResumeImportError } from "@/domain/resume/importSchema";
import { cn } from "@/shared/utils/formatters";

export interface PolishTextModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  content: string;
  onApply: (content: string) => void;
}

const markdownRenderer = createMarkdownExit({
  html: true,
  breaks: true,
  linkify: false,
});

const htmlToMarkdown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
});

async function parseErrorFromResponse(
  response: Response,
  fallbackMessage: string,
  allTranslations: ReturnType<typeof useTranslations>
): Promise<string> {
  try {
    const contentType = response.headers.get("content-type") || "";
    const text = await response.text();
    if (!text) {
      return response.status === 401
        ? "认证失败（401），请检查 API Key、模型和 API Endpoint 配置。"
        : fallbackMessage;
    }

    if (contentType.includes("application/json") || text.startsWith("{")) {
      const parsed = JSON.parse(text) as {
        code?: string;
        error?: string | { message?: string };
        message?: string;
      };
      if (parsed.code) {
        return pdfImportErrorMessage(
          new ResumeImportError(parsed.code),
          allTranslations
        );
      }
      if (typeof parsed.error === "string" && parsed.error.trim()) {
        return parsed.error.trim();
      }
      if (typeof parsed.error === "object" && parsed.error?.message?.trim()) {
        return parsed.error.message.trim();
      }
      if (parsed.message?.trim()) {
        return parsed.message.trim();
      }
    } else if (text.trim()) {
      return text.trim();
    }
  } catch {
    // Fall through to status fallback.
  }

  if (response.status === 401) {
    return "认证失败（401），请检查 API Key、模型和 API Endpoint 配置。";
  }
  return fallbackMessage;
}

export default function PolishTextModal({
  open,
  onOpenChange,
  content,
  onApply,
}: PolishTextModalProps) {
  const t = useTranslations("aiPolishDialog");
  const allTranslations = useTranslations();
  const aiConfig = useAIConfigStore();

  const [streaming, setStreaming] = useState(false);
  const [resultMarkdown, setResultMarkdown] = useState("");
  const [guidance, setGuidance] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const outputBoxRef = useRef<HTMLDivElement>(null);

  const originalMarkdown = htmlToMarkdown.turndown(content);

  const cancelInflight = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      cancelInflight();
      setResultMarkdown("");
      setGuidance("");
    }
  }, [open]);

  useEffect(() => {
    if (resultMarkdown && outputBoxRef.current) {
      const box = outputBoxRef.current;
      requestAnimationFrame(() => {
        box.scrollTop = box.scrollHeight;
      });
    }
  }, [resultMarkdown]);

  const startPolish = async () => {
    const model = getTaskModel(aiConfig, "text");
    if (!isModelConfigured(model)) {
      toast.error(t("error.configRequired"));
      return;
    }

    setStreaming(true);
    setResultMarkdown("");
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetchAIClient(model, "/api/polish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          content: originalMarkdown,
          connection: toAIConnection(model),
          customInstructions: guidance.trim() || undefined,
        }),
      });

      if (!response.ok) {
        const message = await parseErrorFromResponse(
          response,
          `${t("error.polishFailed")} (${response.status})`,
          allTranslations
        );
        throw new Error(message);
      }

      if (!response.body) {
        throw new Error("No response body");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        setResultMarkdown((prev) => prev + chunk);
      }
      const trailing = decoder.decode();
      if (trailing) {
        setResultMarkdown((prev) => prev + trailing);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") {
        return;
      }
      console.error("Polish error:", error);
      toast.error(
        error instanceof Error ? error.message : t("error.polishFailed")
      );
    } finally {
      setStreaming(false);
    }
  };

  const applyResult = () => {
    onApply(markdownRenderer.render(resultMarkdown));
    cancelInflight();
    onOpenChange(false);
    setResultMarkdown("");
    toast.success(t("error.applied"));
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !streaming) {
          onOpenChange(false);
        }
      }}
    >
      <DialogContent
        className={cn(
          "rounded-2xl border shadow-2xl dark:shadow-none sm:max-w-[1000px]",
          "border-neutral-200 bg-white dark:border-border dark:bg-popover"
        )}
        onPointerDownOutside={(e) => e.preventDefault()}
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader className="pb-6">
          <DialogTitle className="flex items-center gap-2 text-2xl text-neutral-800 dark:text-foreground">
            <Sparkles className="h-6 w-6 text-primary" />
            {t("title")}
          </DialogTitle>
          <DialogDescription className="text-base text-neutral-600 dark:text-muted-foreground">
            {streaming
              ? t("description.polishing")
              : resultMarkdown
                ? t("description.finished")
                : t("description.ready")}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label
            htmlFor="custom-instructions"
            className="text-sm font-medium text-neutral-600 dark:text-muted-foreground"
          >
            {t("customInstructions")}
          </Label>
          <Textarea
            id="custom-instructions"
            placeholder={t("customInstructionsPlaceholder")}
            value={guidance}
            onChange={(e) => setGuidance(e.target.value)}
            disabled={streaming}
            rows={2}
            className={cn(
              "resize-none rounded-xl border",
              "border-neutral-200 bg-neutral-50 dark:border-border dark:bg-secondary/50",
              "text-neutral-700 dark:text-foreground/85",
              "placeholder:text-neutral-400 dark:placeholder:text-muted-foreground"
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 px-3">
              <div className="h-1.5 w-1.5 rounded-full bg-neutral-500 dark:bg-muted-foreground" />
              <span className="text-sm font-medium text-neutral-600 dark:text-muted-foreground">
                {t("content.original")}
              </span>
            </div>
            <div className="relative h-[400px] overflow-auto rounded-xl border border-neutral-200 bg-neutral-50 p-6 shadow-sm dark:border-border dark:bg-secondary/50">
              <Streamdown className="prose max-w-none text-neutral-700 dark:prose-invert dark:text-foreground/85">
                {originalMarkdown}
              </Streamdown>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 px-3">
              <div className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
              <span className="text-sm font-medium text-primary">
                {t("content.polished")}
              </span>
            </div>
            <div
              ref={outputBoxRef}
              className="relative h-[400px] overflow-auto scroll-smooth rounded-xl border border-primary/20 bg-primary/[0.03] p-6 shadow-sm dark:border-border dark:bg-secondary/50"
            >
              <Streamdown
                animated
                isAnimating={streaming}
                className="prose max-w-none text-neutral-800 dark:prose-invert dark:text-foreground"
              >
                {resultMarkdown}
              </Streamdown>
            </div>
          </div>
        </div>

        <DialogFooter className="mt-6 flex items-center gap-3">
          <Button
            onClick={startPolish}
            disabled={streaming}
            variant="secondary"
            className="h-11 flex-1"
          >
            {streaming ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                {t("button.generating")}
              </div>
            ) : !resultMarkdown ? (
              t("button.start")
            ) : (
              t("button.regenerate")
            )}
          </Button>
          <Button
            onClick={applyResult}
            disabled={!resultMarkdown || streaming}
            className="h-11 flex-1 bg-primary text-primary-foreground hover:bg-primary/90"
          >
            {t("button.apply")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
