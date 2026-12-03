import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check, X } from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/LocaleProvider";
import { useGrammarCheck } from "@/features/grammar/useGrammarReview";
import { useResumeStore } from "@/store/useResumeStore";
import { cloneDocument } from "@/domain/resume/historyTimeline";
import type { GrammarError } from "@/features/grammar/grammarStore";
import { cn } from "@/shared/utils/formatters";
import { Badge } from "@/design-system/Badge";
import { Button } from "@/design-system/Button";
import { ScrollArea } from "@/design-system/ScrollArea";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from "@/design-system/Sheet";

function patchStringInObject(
  node: unknown,
  issue: GrammarError,
): boolean {
  if (!node || typeof node !== "object") return false;
  const record = node as Record<string, unknown>;
  let changed = false;

  for (const key of Object.keys(record)) {
    const val = record[key];
    if (typeof val === "string") {
      if (issue.context && val.includes(issue.context) && issue.context.includes(issue.text)) {
        const updatedContext = issue.context.replace(issue.text, issue.suggestion);
        record[key] = val.replace(issue.context, updatedContext);
        changed = true;
      } else if (issue.text && issue.text.length > 2 && val.includes(issue.text)) {
        record[key] = val.replace(issue.text, issue.suggestion);
        changed = true;
      }
    } else if (val && typeof val === "object") {
      if (patchStringInObject(val, issue)) changed = true;
    }
  }
  return changed;
}

export function GrammarCheckDrawer() {
  const t = useTranslations("grammarCheck");
  const { errors, clearErrors, selectError, selectedErrorIndex, dismissError } =
    useGrammarCheck();
  const updateResume = useResumeStore((s) => s.updateResume);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (errors.length > 0) setOpen(true);
  }, [errors.length]);

  useEffect(() => {
    const openDrawer = () => setOpen(true);
    document.addEventListener("open-grammar-drawer", openDrawer);
    return () => document.removeEventListener("open-grammar-drawer", openDrawer);
  }, []);

  const applySuggestion = (index: number) => {
    const issue = errors[index];
    const currentDoc = useResumeStore.getState().activeResume;
    if (!issue || !currentDoc) return;

    const draft = cloneDocument(currentDoc);
    if (patchStringInObject(draft, issue)) {
      updateResume(currentDoc.id, draft);
      dismissError(index);
      toast.success(t("applied_success"));
    } else {
      toast.error(t("apply_error"));
    }
  };

  return (
    <Sheet open={open} onOpenChange={setOpen} modal={false}>
      <SheetContent
        overlay={false}
        side="left"
        className="flex w-[400px] flex-col gap-0 border-r bg-muted/30 p-0 shadow-lg backdrop-blur-xl sm:w-[450px]"
      >
        <div className="sticky top-0 z-10 border-b bg-background/80 p-6 pb-4 backdrop-blur-sm">
          <div className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="rounded-lg bg-primary/10 p-2">
                <Check className="h-5 w-5 text-primary" />
              </div>
              <div>
                <SheetTitle className="text-lg font-semibold">
                  {t("title")}
                </SheetTitle>
                <SheetDescription className="text-xs">
                  {t("description", { count: errors.length })}
                </SheetDescription>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              onClick={() => {
                clearErrors();
                setOpen(false);
              }}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <ScrollArea className="h-full flex-1 px-6 py-6">
          <div className="space-y-6 pb-20">
            <AnimatePresence mode="popLayout">
              {errors.map((issue, idx) => (
                <motion.div
                  key={`${issue.text}-${idx}`}
                  layout
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  className={cn(
                    "group relative overflow-hidden rounded-xl border border-border/50 bg-card shadow-sm transition-all duration-300 hover:border-primary/20 hover:shadow-md",
                    selectedErrorIndex === idx &&
                      "border-primary bg-primary/5 shadow-sm",
                  )}
                  onClick={() => selectError(idx)}
                >
                  <div className="flex items-center justify-between rounded-t-xl border-b border-border/50 bg-muted/20 px-4 py-3">
                    <Badge
                      variant="secondary"
                      className={cn(
                        "h-5 px-2 py-0.5 text-[10px] font-normal tracking-wide",
                        issue.type === "spelling"
                          ? "border-orange-100 bg-orange-50 text-orange-600 dark:border-orange-900/50 dark:bg-orange-950/30 dark:text-orange-400"
                          : "border-blue-100 bg-blue-50 text-blue-600 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-400",
                      )}
                    >
                      {issue.type === "spelling"
                        ? t("spelling")
                        : t("punctuation")}
                    </Badge>
                    {issue.reason &&
                      issue.reason !== "错别字" &&
                      issue.reason !== "标点符号" && (
                        <span className="max-w-[180px] truncate text-[10px] italic text-muted-foreground/70">
                          {issue.reason}
                        </span>
                      )}
                  </div>

                  <div className="space-y-5 p-5">
                    <div className="grid gap-3">
                      <div className="group/original space-y-1.5">
                        <div className="pl-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                          {t("original")}
                        </div>
                        <div className="rounded-lg border border-red-100/50 bg-red-50/50 p-3 text-sm leading-relaxed text-foreground/80 transition-colors group-hover/original:bg-red-50 dark:border-red-900/30 dark:bg-red-950/20 dark:group-hover/original:bg-red-950/30">
                          <span className="text-muted-foreground/80 line-through decoration-red-400/30">
                            {issue.context}
                          </span>
                          {issue.text && issue.text !== issue.context && (
                            <div className="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-500/80">
                              <span className="inline-block h-1 w-1 rounded-full bg-red-400" />
                              {issue.text}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="-my-1 flex justify-center text-muted-foreground/20">
                        <ArrowRight className="h-4 w-4 rotate-90" />
                      </div>

                      <div className="group/suggestion space-y-1.5">
                        <div className="pl-1 text-[10px] font-medium uppercase tracking-wider text-emerald-600/80 dark:text-emerald-400/80">
                          {t("suggestion")}
                        </div>
                        <div className="rounded-lg border border-emerald-100/50 bg-emerald-50/50 p-3 text-sm font-medium leading-relaxed text-foreground transition-colors group-hover/suggestion:bg-emerald-50 dark:border-emerald-900/30 dark:bg-emerald-950/20 dark:group-hover/suggestion:bg-emerald-950/30">
                          {issue.suggestion}
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 pt-1">
                      <Button
                        size="sm"
                        className="flex-1 bg-primary text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow"
                        onClick={(e) => {
                          e.stopPropagation();
                          applySuggestion(idx);
                        }}
                      >
                        <Check className="mr-2 h-4 w-4" />
                        {t("accept")}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 border-muted-foreground/20 text-muted-foreground transition-all hover:border-muted-foreground/30 hover:bg-muted/50 hover:text-foreground"
                        onClick={(e) => {
                          e.stopPropagation();
                          dismissError(idx);
                        }}
                      >
                        <X className="mr-2 h-4 w-4" />
                        {t("ignore")}
                      </Button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>

            {errors.length === 0 && (
              <div className="flex flex-col items-center justify-center px-4 py-20 text-center">
                <div className="mb-6 flex h-20 w-20 animate-in zoom-in items-center justify-center rounded-full bg-green-50 duration-500 dark:bg-green-900/20">
                  <Check className="h-10 w-10 text-green-500 dark:text-green-400" />
                </div>
                <h3 className="mb-2 text-xl font-semibold">
                  {t("no_errors_title")}
                </h3>
                <p className="max-w-[250px] text-muted-foreground">
                  {t("no_errors_desc")}
                </p>
              </div>
            )}
          </div>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
}
