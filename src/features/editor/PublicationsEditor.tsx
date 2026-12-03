import { useId, useMemo, useState } from "react";
import { AnimatePresence, motion, Reorder, useDragControls } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  GripVertical,
  Plus,
  Trash2,
} from "lucide-react";
import type { Publication } from "@/domain/resume/schema";
import { useTranslations } from "@/i18n/LocaleProvider";
import { useResumeStore } from "@/store/useResumeStore";
import { generateUUID } from "@/services/idGenerator";
import { cn } from "@/shared/utils/formatters";
import {
  cleanAuthorName,
  getPublicationLink,
  PUBLICATION_STATUSES,
  splitAuthors,
} from "@/domain/resume/fieldHelpers";
import { Button } from "@/design-system/Button";
import { Input } from "@/design-system/Input";
import { Textarea } from "@/design-system/Textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/design-system/Select";
import ThemeModal from "@/features/common/ConfirmActionModal";
import FormField from "./FormField";

interface PublicationRowProps {
  item: Publication;
  expanded: boolean;
  index: number;
  count: number;
  onToggle: () => void;
  onChange: (patch: Partial<Publication>) => void;
  onDelete: () => void;
  onMove: (delta: number) => void;
}

function PublicationRow({
  item,
  expanded,
  index,
  count,
  onToggle,
  onChange,
  onDelete,
  onMove,
}: PublicationRowProps) {
  const t = useTranslations("workbench.publicationsPanel");
  const controls = useDragControls();
  const fieldPrefix = useId();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const ownerName = useResumeStore(
    (s) => s.activeResume?.basic?.name?.trim() || "",
  );
  const authors = useMemo(() => splitAuthors(item.authors), [item.authors]);
  const highlighted = cleanAuthorName(item.highlightedAuthor || "");
  const hasInvalidLink = !!item.link.trim() && !getPublicationLink(item.link);

  const renderTextField = (key: "title" | "venue" | "link") => (
    <div className="space-y-1.5">
      <label htmlFor={`${fieldPrefix}-${key}`} className="text-sm font-medium">
        {t(`labels.${key}`)}
      </label>
      {key === "title" ? (
        <Textarea
          id={`${fieldPrefix}-${key}`}
          value={item.title}
          onChange={(e) => onChange({ title: e.target.value })}
          placeholder={t("placeholders.title")}
          rows={2}
          className="min-h-[68px] resize-y leading-relaxed"
        />
      ) : (
        <Input
          id={`${fieldPrefix}-${key}`}
          value={item[key]}
          onChange={(e) => onChange({ [key]: e.target.value })}
          placeholder={t(`placeholders.${key}`)}
          aria-invalid={key === "link" && hasInvalidLink}
          aria-describedby={
            key === "link" && hasInvalidLink ? `${fieldPrefix}-link-error` : undefined
          }
        />
      )}
      {key === "link" && hasInvalidLink && (
        <p id={`${fieldPrefix}-link-error`} className="text-xs text-destructive">
          {t("invalidLink")}
        </p>
      )}
    </div>
  );

  return (
    <Reorder.Item
      value={item}
      layout="position"
      dragListener={false}
      dragControls={controls}
      className="overflow-hidden rounded-lg border border-border bg-card"
    >
      <div className="flex items-start gap-1 px-2 py-2">
        <button
          type="button"
          className="mt-1 flex h-9 w-6 shrink-0 touch-none items-center justify-center rounded text-muted-foreground hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-label={t("reorder")}
          title={t("reorder")}
          onPointerDown={(e) => controls.start(e)}
        >
          <GripVertical className="h-4 w-4" />
        </button>

        <button
          type="button"
          className="min-w-0 flex-1 rounded px-1 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          aria-expanded={expanded}
          aria-controls={`${fieldPrefix}-content`}
          onClick={onToggle}
        >
          <span
            className={cn(
              "block truncate text-sm font-medium",
              item.visible === false && "text-muted-foreground",
            )}
          >
            {item.title || t("untitled")}
          </span>
          <span className="mt-1 block truncate text-xs text-muted-foreground">
            {[item.venue, item.date, item.status && t(`statuses.${item.status}`)]
              .filter(Boolean)
              .join(" · ") || t("itemHint")}
          </span>
        </button>

        <div className="flex shrink-0 items-center gap-0.5 pt-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            aria-label={item.visible === false ? t("show") : t("hide")}
            title={item.visible === false ? t("show") : t("hide")}
            onClick={() => onChange({ visible: item.visible === false })}
          >
            {item.visible === false ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            aria-label={t("delete")}
            title={t("delete")}
            onClick={() => setConfirmDelete(true)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            aria-label={expanded ? t("collapse") : t("expand")}
            aria-expanded={expanded}
            aria-controls={`${fieldPrefix}-content`}
            onClick={onToggle}
          >
            <motion.span
              initial={false}
              animate={{ rotate: expanded ? 180 : 0 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="flex"
            >
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </Button>
        </div>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="content"
            id={`${fieldPrefix}-content`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{
              height: { duration: 0.25, ease: [0.4, 0, 0.2, 1] },
              opacity: { duration: 0.2 },
            }}
            className="overflow-hidden"
          >
            <div className="space-y-4 border-t border-border p-4">
              {renderTextField("title")}

              <div className="space-y-1.5">
                <label
                  htmlFor={`${fieldPrefix}-authors`}
                  className="text-sm font-medium"
                >
                  {t("labels.authors")}
                </label>
                <Textarea
                  id={`${fieldPrefix}-authors`}
                  value={item.authors}
                  onChange={(e) => onChange({ authors: e.target.value })}
                  placeholder={t("placeholders.authors")}
                  rows={2}
                  className="min-h-[68px] resize-y leading-relaxed"
                  aria-describedby={`${fieldPrefix}-authors-hint`}
                />
                <p
                  id={`${fieldPrefix}-authors-hint`}
                  className="text-xs leading-relaxed text-muted-foreground"
                >
                  {t("authorsHint")}
                </p>

                {authors.length > 0 && (
                  <div className="mt-2 space-y-2 rounded-lg border border-border/80 bg-muted/30 p-2.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="flex items-center gap-1.5 font-medium text-foreground">
                        <span className="inline-block h-3 w-1 rounded-full bg-primary" />
                        <span>{t("selectSelf")}</span>
                        <span className="text-[11px] font-normal text-muted-foreground">
                          （{t("selectSelfHint")}）
                        </span>
                      </span>
                      {highlighted && (
                        <button
                          type="button"
                          onClick={() => onChange({ highlightedAuthor: "" })}
                          className="text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
                        >
                          {t("clearHighlight")}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {authors.map((author, idx) => {
                        const clean = cleanAuthorName(author);
                        const selected =
                          !!highlighted &&
                          clean.toLocaleLowerCase() ===
                            highlighted.toLocaleLowerCase();
                        const isSelf =
                          !!ownerName &&
                          clean.toLocaleLowerCase() ===
                            ownerName.toLocaleLowerCase();
                        return (
                          <button
                            key={`${author}-${idx}`}
                            type="button"
                            onClick={() =>
                              onChange({
                                highlightedAuthor: selected ? "" : clean,
                              })
                            }
                            className={cn(
                              "inline-flex cursor-pointer select-none items-center gap-1 rounded-full px-2.5 py-1 text-xs transition-all",
                              selected
                                ? "bg-primary font-semibold text-primary-foreground shadow-xs"
                                : "border border-border/80 bg-background text-foreground hover:border-primary/50 hover:bg-muted",
                            )}
                            title={
                              selected
                                ? t("clearHighlight")
                                : `${t("selectSelf")}: ${clean}`
                            }
                          >
                            {selected && <Check className="h-3 w-3 stroke-[2.5]" />}
                            <span>{author}</span>
                            {isSelf && !selected && (
                              <span className="py-0.2 ml-0.5 rounded bg-muted px-1 text-[10px] font-normal text-muted-foreground">
                                {t("selfBadge")}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {renderTextField("venue")}

              <div className="grid grid-cols-2 items-start gap-3">
                <FormField
                  label={t("labels.date")}
                  value={item.date}
                  onChange={(date) => onChange({ date })}
                  type="date"
                />
                <div>
                  <label
                    htmlFor={`${fieldPrefix}-status`}
                    className="mb-1.5 block text-sm font-medium"
                  >
                    {t("labels.status")}
                  </label>
                  <Select
                    value={item.status || "none"}
                    onValueChange={(value) =>
                      onChange({
                        status:
                          value === "none" ? "" : (value as Publication["status"]),
                      })
                    }
                  >
                    <SelectTrigger id={`${fieldPrefix}-status`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("statuses.none")}</SelectItem>
                      {PUBLICATION_STATUSES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {t(`statuses.${st}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {renderTextField("link")}

              <details className="group" open={item.description ? true : undefined}>
                <summary className="cursor-pointer text-sm font-medium text-muted-foreground hover:text-foreground">
                  {t("labels.description")}
                </summary>
                <label htmlFor={`${fieldPrefix}-description`} className="sr-only">
                  {t("labels.description")}
                </label>
                <Textarea
                  id={`${fieldPrefix}-description`}
                  value={item.description}
                  onChange={(e) => onChange({ description: e.target.value })}
                  placeholder={t("placeholders.description")}
                  rows={3}
                  className="mt-3 min-h-[80px] resize-y"
                />
              </details>

              {count > 1 && (
                <div className="flex gap-2 border-t border-border pt-3">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground"
                    disabled={index === 0}
                    onClick={() => onMove(-1)}
                  >
                    <ArrowUp className="mr-1 h-3.5 w-3.5" />
                    {t("moveUp")}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-muted-foreground"
                    disabled={index === count - 1}
                    onClick={() => onMove(1)}
                  >
                    <ArrowDown className="mr-1 h-3.5 w-3.5" />
                    {t("moveDown")}
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ThemeModal
        isOpen={confirmDelete}
        title={item.title || t("untitled")}
        onClose={() => setConfirmDelete(false)}
        onConfirm={onDelete}
      />
    </Reorder.Item>
  );
}

export default function PublicationsEditor() {
  const t = useTranslations("workbench.publicationsPanel");
  const resumeId = useResumeStore((s) => s.activeResume?.id);
  const publications = useResumeStore((s) => s.activeResume?.publications);
  const updateResume = useResumeStore((s) => s.updateResume);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  if (!resumeId) return null;
  const items = publications ?? [];
  const persistList = (next: Publication[]) =>
    updateResume(resumeId, { publications: next });

  const addEntry = () => {
    const id = generateUUID();
    persistList([
      ...items,
      {
        id,
        title: "",
        authors: "",
        highlightedAuthor: "",
        venue: "",
        date: "",
        status: "",
        link: "",
        description: "",
        visible: true,
      },
    ]);
    setExpandedId(id);
  };

  return (
    <div className="space-y-4 p-4" data-testid="publications-panel">
      {items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border px-5 py-8 text-center">
          <BookOpen
            className="mx-auto mb-3 h-7 w-7 text-muted-foreground"
            aria-hidden="true"
          />
          <h3 className="text-sm font-medium">{t("emptyTitle")}</h3>
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {t("emptyDescription")}
          </p>
          <Button onClick={addEntry} className="mt-5">
            <Plus className="mr-2 h-4 w-4" />
            {t("addFirst")}
          </Button>
        </div>
      ) : (
        <>
          <Reorder.Group
            axis="y"
            values={items}
            onReorder={persistList}
            className="space-y-3"
          >
            {items.map((item, idx) => (
              <PublicationRow
                key={item.id}
                item={item}
                index={idx}
                count={items.length}
                expanded={expandedId === item.id}
                onToggle={() =>
                  setExpandedId(expandedId === item.id ? null : item.id)
                }
                onChange={(patch) =>
                  persistList(
                    items.map((entry) =>
                      entry.id === item.id ? { ...entry, ...patch } : entry,
                    ),
                  )
                }
                onDelete={() => {
                  persistList(items.filter((entry) => entry.id !== item.id));
                  if (expandedId === item.id) setExpandedId(null);
                }}
                onMove={(delta) => {
                  const reordered = [...items];
                  [reordered[idx], reordered[idx + delta]] = [
                    reordered[idx + delta],
                    reordered[idx],
                  ];
                  persistList(reordered);
                }}
              />
            ))}
          </Reorder.Group>
          <Button
            onClick={addEntry}
            variant="outline"
            className="w-full border-dashed"
          >
            <Plus className="mr-2 h-4 w-4" />
            {t("add")}
          </Button>
        </>
      )}
    </div>
  );
}
