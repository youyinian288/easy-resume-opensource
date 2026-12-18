import React, { useMemo, useState } from "react";
import {
  Briefcase,
  Check,
  Download,
  Eye,
  EyeOff,
  FolderKanban,
  Layers,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useTranslations } from "@/i18n/compat/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_TEMPLATES } from "@/config";
import { runAtsAudit } from "@/lib/atsAudit";
import { cn } from "@/lib/utils";
import { useResumeStore } from "@/store/useResumeStore";
import {
  buildUnemploymentLogCsv,
  useApplicationTrackerStore,
  type ApplicationStatus,
} from "@/store/useApplicationTrackerStore";
import { downloadBlob } from "@/utils/export";
import {
  collectAllResumeTags,
  extractActiveBullets,
  filterEntriesByTag,
  hideBulletAt,
  hiddenBulletText,
  restoreHiddenBulletAt,
} from "@/utils/masterResume";

const STATUS_OPTIONS: ApplicationStatus[] = [
  "saved",
  "applied",
  "interview",
  "offer",
  "rejected",
];

export default function TailorTrackDialog() {
  const t = useTranslations("tailorTrack");
  const [open, setOpen] = useState(false);
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [jdText, setJdText] = useState("");
  const [company, setCompany] = useState("");
  const [role, setRole] = useState("");
  const [jobUrl, setJobUrl] = useState("");
  const [expandedRecordId, setExpandedRecordId] = useState<string | null>(null);

  const activeResume = useResumeStore((state) => state.activeResume);
  const updateExperience = useResumeStore((state) => state.updateExperience);
  const updateExperienceBatch = useResumeStore(
    (state) => state.updateExperienceBatch
  );
  const updateProjects = useResumeStore((state) => state.updateProjects);
  const updateProjectsBatch = useResumeStore(
    (state) => state.updateProjectsBatch
  );

  const records = useApplicationTrackerStore((state) => state.records);
  const addRecord = useApplicationTrackerStore((state) => state.addRecord);
  const updateRecord = useApplicationTrackerStore((state) => state.updateRecord);
  const deleteRecord = useApplicationTrackerStore((state) => state.deleteRecord);

  const allTags = useMemo(
    () => (activeResume ? collectAllResumeTags(activeResume) : []),
    [activeResume]
  );

  const currentTemplate = useMemo(
    () =>
      DEFAULT_TEMPLATES.find((tpl) => tpl.id === activeResume?.templateId) ??
      DEFAULT_TEMPLATES[0],
    [activeResume?.templateId]
  );

  const jdAudit = useMemo(() => {
    if (!activeResume || !jdText.trim()) return null;
    return runAtsAudit(activeResume, currentTemplate, jdText);
  }, [activeResume, currentTemplate, jdText]);

  const handleApplyTagFilter = (tag: string | null) => {
    if (!activeResume) return;
    setSelectedTag(tag);
    updateExperienceBatch(filterEntriesByTag(activeResume.experience ?? [], tag));
    updateProjectsBatch(filterEntriesByTag(activeResume.projects ?? [], tag));
    toast.success(
      tag ? t("tagFiltered", { tag }) : t("tagFilterCleared")
    );
  };

  const handleSaveApplication = () => {
    if (!activeResume) return;
    if (!company.trim() && !role.trim()) {
      toast.error(t("missingCompanyOrRole"));
      return;
    }
    addRecord({
      company: company.trim() || t("untitledCompany"),
      role: role.trim() || activeResume.basic?.title || t("untitledRole"),
      appliedAt: new Date().toISOString().slice(0, 10),
      status: "applied",
      resumeId: activeResume.id,
      resumeTitle: activeResume.title || activeResume.basic?.name || "Resume",
      jobUrl: jobUrl.trim() || undefined,
      jdSnapshot: jdText.trim() || undefined,
    });
    setCompany("");
    setRole("");
    setJobUrl("");
    toast.success(t("applicationSaved"));
  };

  const handleExportUnemploymentCsv = () => {
    if (records.length === 0) {
      toast.error(t("noRecordsToExport"));
      return;
    }
    const csv = buildUnemploymentLogCsv(records);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadBlob(blob, `Work_Search_Log_${dateStamp}.csv`, 10_000);
    toast.success(t("csvExported"));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1.5 px-2.5 text-xs"
        >
          <Layers className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t("triggerButton")}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-3xl max-h-[88dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" />
            <span>{t("title")}</span>
          </DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="tailor" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="tailor" className="gap-1.5 text-xs sm:text-sm">
              <FolderKanban className="h-3.5 w-3.5" />
              <span>{t("tabs.tailor")}</span>
            </TabsTrigger>
            <TabsTrigger value="tracker" className="gap-1.5 text-xs sm:text-sm">
              <Briefcase className="h-3.5 w-3.5" />
              <span>
                {t("tabs.tracker")} ({records.length})
              </span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="tailor" className="space-y-4 mt-4">
            {allTags.length > 0 && (
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-muted-foreground">
                  {t("filterByTag")}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant={selectedTag === null ? "default" : "outline"}
                    className="h-7 px-2.5 text-xs"
                    onClick={() => handleApplyTagFilter(null)}
                  >
                    {t("allTags")}
                  </Button>
                  {allTags.map((tag) => (
                    <Button
                      key={tag}
                      type="button"
                      size="sm"
                      variant={selectedTag === tag ? "default" : "outline"}
                      className="h-7 px-2.5 text-xs"
                      onClick={() => handleApplyTagFilter(tag)}
                    >
                      {tag}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="master-jd-paste" className="text-xs font-medium">
                {t("jdLabel")}
              </Label>
              <Textarea
                id="master-jd-paste"
                rows={3}
                value={jdText}
                onChange={(e) => setJdText(e.target.value)}
                placeholder={t("jdPlaceholder")}
                className="text-xs"
              />
              {jdAudit && jdAudit.keywordScore !== null && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 text-xs">
                  <span className="font-medium text-foreground">
                    {t("jdMatchSummary", {
                      matched: jdAudit.matchedKeywords.length,
                      total:
                        jdAudit.matchedKeywords.length +
                        jdAudit.missingKeywords.length,
                    })}
                  </span>
                  {jdAudit.missingKeywords.slice(0, 8).map((kw) => (
                    <span
                      key={kw}
                      className="rounded border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[11px] text-amber-800 dark:text-amber-300"
                    >
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {activeResume && (
              <div className="space-y-3">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {t("experienceBank")}
                </div>
                {(activeResume.experience ?? []).map((exp) => {
                  const activeBullets = extractActiveBullets(exp.details);
                  const hiddenBullets = exp.hiddenBullets ?? [];
                  return (
                    <div
                      key={exp.id}
                      className={cn(
                        "rounded-xl border p-3 space-y-2 transition-colors",
                        exp.visible === false
                          ? "border-border/60 bg-muted/30 opacity-70"
                          : "border-border bg-card"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-foreground truncate">
                            {exp.company || t("untitledCompany")}{" "}
                            {exp.position ? `· ${exp.position}` : ""}
                          </div>
                          {exp.tags && exp.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1">
                              {exp.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded bg-secondary px-1.5 py-0.5 text-[10px] text-secondary-foreground"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={exp.visible === false ? "outline" : "secondary"}
                          className="h-7 gap-1 px-2.5 text-xs shrink-0"
                          onClick={() =>
                            updateExperience({
                              ...exp,
                              hiddenByTag: undefined,
                              visible: exp.visible === false ? true : false,
                            })
                          }
                        >
                          {exp.visible === false ? (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              {t("hidden")}
                            </>
                          ) : (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              {t("shown")}
                            </>
                          )}
                        </Button>
                      </div>

                      {(activeBullets.length > 0 || hiddenBullets.length > 0) && (
                        <div className="space-y-1 pl-1 pt-1 border-t border-border/60">
                          {activeBullets.map((bullet, idx) => (
                            <label
                              key={`act-${idx}`}
                              className="flex items-start gap-2 text-xs text-foreground cursor-pointer py-0.5"
                            >
                              <input
                                type="checkbox"
                                checked
                                className="mt-0.5 rounded border-border"
                                onChange={() => {
                                  const next = hideBulletAt(
                                    exp.details,
                                    exp.hiddenBullets,
                                    idx
                                  );
                                  updateExperience({
                                    ...exp,
                                    details: next.html,
                                    hiddenBullets: next.hiddenBullets,
                                  });
                                }}
                              />
                              <span className="leading-relaxed">{hiddenBulletText(bullet)}</span>
                            </label>
                          ))}
                          {hiddenBullets.map((bullet, idx) => (
                            <label
                              key={`hid-${idx}`}
                              className="flex items-start gap-2 text-xs text-muted-foreground line-through cursor-pointer py-0.5"
                            >
                              <input
                                type="checkbox"
                                checked={false}
                                className="mt-0.5 rounded border-border"
                                onChange={() => {
                                  const next = restoreHiddenBulletAt(
                                    exp.details,
                                    exp.hiddenBullets,
                                    idx
                                  );
                                  updateExperience({
                                    ...exp,
                                    details: next.html,
                                    hiddenBullets: next.hiddenBullets,
                                  });
                                }}
                              />
                              <span className="leading-relaxed">{hiddenBulletText(bullet)}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}

                {(activeResume.projects ?? []).length > 0 && (
                  <>
                    <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground pt-1">
                      {t("projectBank")}
                    </div>
                    {(activeResume.projects ?? []).map((proj) => {
                      const activeBullets = extractActiveBullets(proj.description);
                      const hiddenBullets = proj.hiddenBullets ?? [];
                      return (
                        <div
                          key={proj.id}
                          className={cn(
                            "rounded-xl border p-3 space-y-2 transition-colors",
                            proj.visible === false
                              ? "border-border/60 bg-muted/30 opacity-70"
                              : "border-border bg-card"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="text-sm font-medium text-foreground truncate">
                              {proj.name} {proj.role ? `· ${proj.role}` : ""}
                            </div>
                            <Button
                              type="button"
                              size="sm"
                              variant={proj.visible === false ? "outline" : "secondary"}
                              className="h-7 gap-1 px-2.5 text-xs shrink-0"
                              onClick={() =>
                                updateProjects({
                                  ...proj,
                                  hiddenByTag: undefined,
                                  visible: proj.visible === false,
                                })
                              }
                            >
                              {proj.visible === false ? (
                                <>
                                  <EyeOff className="h-3.5 w-3.5" />
                                  {t("hidden")}
                                </>
                              ) : (
                                <>
                                  <Eye className="h-3.5 w-3.5" />
                                  {t("shown")}
                                </>
                              )}
                            </Button>
                          </div>
                          {(activeBullets.length > 0 || hiddenBullets.length > 0) && (
                            <div className="space-y-1 pl-1 pt-1 border-t border-border/60">
                              {activeBullets.map((bullet, idx) => (
                                <label
                                  key={`pact-${idx}`}
                                  className="flex items-start gap-2 text-xs text-foreground cursor-pointer py-0.5"
                                >
                                  <input
                                    type="checkbox"
                                    checked
                                    className="mt-0.5 rounded border-border"
                                    onChange={() => {
                                      const next = hideBulletAt(
                                        proj.description,
                                        proj.hiddenBullets,
                                        idx
                                      );
                                      updateProjects({
                                        ...proj,
                                        description: next.html,
                                        hiddenBullets: next.hiddenBullets,
                                      });
                                    }}
                                  />
                                  <span className="leading-relaxed">{hiddenBulletText(bullet)}</span>
                                </label>
                              ))}
                              {hiddenBullets.map((bullet, idx) => (
                                <label
                                  key={`phid-${idx}`}
                                  className="flex items-start gap-2 text-xs text-muted-foreground line-through cursor-pointer py-0.5"
                                >
                                  <input
                                    type="checkbox"
                                    checked={false}
                                    className="mt-0.5 rounded border-border"
                                    onChange={() => {
                                      const next = restoreHiddenBulletAt(
                                        proj.description,
                                        proj.hiddenBullets,
                                        idx
                                      );
                                      updateProjects({
                                        ...proj,
                                        description: next.html,
                                        hiddenBullets: next.hiddenBullets,
                                      });
                                    }}
                                  />
                                  <span className="leading-relaxed">{hiddenBulletText(bullet)}</span>
                                </label>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}

                <div className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-2.5">
                  <div className="text-xs font-semibold text-foreground">
                    {t("saveSnapshotTitle")}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <Input
                      value={company}
                      onChange={(e) => setCompany(e.target.value)}
                      placeholder={t("companyPlaceholder")}
                      className="h-8 text-xs bg-background"
                    />
                    <Input
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder={t("rolePlaceholder")}
                      className="h-8 text-xs bg-background"
                    />
                    <Input
                      value={jobUrl}
                      onChange={(e) => setJobUrl(e.target.value)}
                      placeholder={t("urlPlaceholder")}
                      className="h-8 text-xs bg-background"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleSaveApplication}
                    className="h-8 gap-1.5 text-xs"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {t("saveSnapshotButton")}
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="tracker" className="space-y-4 mt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-muted-foreground">
                {t("trackerLocalHint")}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={handleExportUnemploymentCsv}
                disabled={records.length === 0}
                className="h-8 gap-1.5 text-xs"
              >
                <Download className="h-3.5 w-3.5" />
                {t("exportUnemploymentCsv")}
              </Button>
            </div>

            {records.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border p-8 text-center text-xs text-muted-foreground">
                {t("emptyTracker")}
              </div>
            ) : (
              <div className="space-y-2.5">
                {records.map((rec) => (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-border bg-card p-3 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground">
                          {rec.company} — {rec.role}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {rec.appliedAt} · {rec.resumeTitle}
                          {rec.jobUrl ? ` · ${rec.jobUrl}` : ""}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Select
                          value={rec.status}
                          onValueChange={(value) =>
                            updateRecord(rec.id, {
                              status: value as ApplicationStatus,
                            })
                          }
                        >
                          <SelectTrigger className="h-7 w-28 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {STATUS_OPTIONS.map((status) => (
                              <SelectItem key={status} value={status} className="text-xs">
                                {t(`status.${status}`)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {rec.jdSnapshot && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            className="h-7 px-2 text-xs"
                            onClick={() =>
                              setExpandedRecordId((cur) =>
                                cur === rec.id ? null : rec.id
                              )
                            }
                          >
                            {expandedRecordId === rec.id ? t("hideJd") : t("viewJd")}
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7 text-muted-foreground hover:text-destructive"
                          onClick={() => deleteRecord(rec.id)}
                          aria-label={t("deleteRecord")}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                    {expandedRecordId === rec.id && rec.jdSnapshot && (
                      <pre className="max-h-40 overflow-y-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-2.5 text-[11px] text-muted-foreground">
                        {rec.jdSnapshot}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
