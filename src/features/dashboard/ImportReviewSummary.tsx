import type { ReactNode } from "react";
import { useTranslations } from "@/i18n/LocaleProvider";
import type { ImportedResumeContent } from "@/domain/resume/importSchema";
import { Button } from "@/design-system/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/design-system/Dialog";

function BulletList({ items }: { items: string[] }) {
  if (!items.length) return null;
  return (
    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm leading-relaxed text-muted-foreground">
      {items.map((text, idx) => (
        <li key={idx} className="whitespace-pre-wrap break-words">
          {text}
        </li>
      ))}
    </ul>
  );
}

function ReviewGroup({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3 border-t pt-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export interface ImportReviewSummaryProps {
  content: ImportedResumeContent | null;
  source?: "pdf" | "markdown";
  warnings?: string[];
  onCancel: () => void;
  onConfirm: () => void;
}

export function ImportReviewSummary({
  content,
  source,
  warnings = [],
  onCancel,
  onConfirm,
}: ImportReviewSummaryProps) {
  const t = useTranslations("dashboard.resumes.importDialog");

  return (
    <Dialog
      open={Boolean(content)}
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent className="flex max-h-[90dvh] flex-col sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("previewTitle")}</DialogTitle>
          <DialogDescription>
            {t(
              source === "markdown"
                ? "markdownPreviewDescription"
                : "previewDescription",
            )}
          </DialogDescription>
        </DialogHeader>

        {content && (
          <div className="min-h-0 space-y-5 overflow-y-auto py-2 pr-2">
            {warnings.includes("missingName") && (
              <p role="status" className="rounded-md bg-muted p-3 text-sm">
                {t("missingName")}
              </p>
            )}

            <div className="space-y-2 break-words">
              <p className="text-xl font-semibold">
                {content.basic.name || content.title}
              </p>
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">
                {[
                  content.basic.title,
                  content.basic.email,
                  content.basic.phone,
                  content.basic.location,
                  content.basic.employementStatus,
                  content.basic.birthDate,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {content.basic.customFields.map((field, idx) => (
                <p key={idx} className="text-sm text-muted-foreground">
                  {[field.label, field.value].filter(Boolean).join(": ")}
                </p>
              ))}
            </div>

            {content.skills.length > 0 && (
              <ReviewGroup title={t("skills")}>
                <BulletList items={content.skills} />
              </ReviewGroup>
            )}

            {content.selfEvaluation.length > 0 && (
              <ReviewGroup title={t("selfEvaluation")}>
                <BulletList items={content.selfEvaluation} />
              </ReviewGroup>
            )}

            {content.education.length > 0 && (
              <ReviewGroup title={t("education")}>
                {content.education.map((edu, idx) => (
                  <article key={idx} className="break-words">
                    <p className="text-sm font-medium">
                      {[edu.school, edu.major, edu.degree]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[
                        edu.startDate,
                        edu.endDate,
                        edu.gpa && `GPA: ${edu.gpa}`,
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <BulletList items={edu.description} />
                  </article>
                ))}
              </ReviewGroup>
            )}

            {content.experience.length > 0 && (
              <ReviewGroup title={t("experience")}>
                {content.experience.map((exp, idx) => (
                  <article key={idx} className="break-words">
                    <p className="text-sm font-medium">
                      {[exp.company, exp.position, exp.date]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <BulletList items={exp.details} />
                  </article>
                ))}
              </ReviewGroup>
            )}

            {content.projects.length > 0 && (
              <ReviewGroup title={t("projects")}>
                {content.projects.map((proj, idx) => (
                  <article key={idx} className="break-words">
                    <p className="text-sm font-medium">
                      {[proj.name, proj.role, proj.date]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    {proj.link && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {[proj.linkLabel, proj.link].filter(Boolean).join(": ")}
                      </p>
                    )}
                    <BulletList items={proj.description} />
                  </article>
                ))}
              </ReviewGroup>
            )}

            {content.publications.length > 0 && (
              <ReviewGroup title={t("publications")}>
                {content.publications.map((pub, idx) => (
                  <article key={idx} className="break-words">
                    <p className="text-sm font-medium">{pub.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {[pub.authors, pub.venue, pub.date, pub.status, pub.link]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <BulletList items={pub.description} />
                  </article>
                ))}
              </ReviewGroup>
            )}

            {content.customSections.map((sec, idx) => (
              <ReviewGroup
                key={idx}
                title={sec.title || t("additionalInformation")}
              >
                {sec.items.map((item, j) => (
                  <article key={j} className="break-words">
                    <p className="text-sm font-medium">
                      {[item.title, item.subtitle, item.dateRange]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <BulletList items={item.description} />
                  </article>
                ))}
              </ReviewGroup>
            ))}
          </div>
        )}

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            {t(source === "markdown" ? "backToMarkdown" : "cancelImport")}
          </Button>
          <Button onClick={onConfirm}>{t("confirmImport")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
