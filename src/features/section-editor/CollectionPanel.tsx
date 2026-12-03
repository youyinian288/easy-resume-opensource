import { useMemo, useState } from "react";
import { Reorder, useDragControls } from "framer-motion";
import { ChevronDown, Eye, EyeOff, GripVertical, PlusCircle, Trash2 } from "lucide-react";
import ThemeModal from "@/features/common/ConfirmActionModal";
import { Button } from "@/design-system/Button";
import { useResumeStore } from "@/store/useResumeStore";
import { useTranslations } from "@/i18n/LocaleProvider";
import EntryForm from "./EntryForm";
import { customSection, education, experience, projects, type CollectionSpec, type EditableItem } from "./collectionSpecs";

function EntryCard<T extends EditableItem>({ item, spec, resumeId }: {
  item: T; spec: CollectionSpec<T>; resumeId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const drag = useDragControls();
  const t = useTranslations();
  const summary = spec.summary(item);
  const setDragging = (id: string | null) => spec.onDrag?.(useResumeStore.getState(), id);
  function patch(changes: Partial<T>) {
    const store = useResumeStore.getState();
    const document = store.activeResume;
    if (document?.id !== resumeId) return;
    const current = spec.read(document).find(row => row.id === item.id);
    if (current) spec.save(store, { ...current, ...changes });
  }
  return (
    <Reorder.Item id={item.id} value={item} dragControls={drag} dragListener={false}
      onDragEnd={() => setDragging(null)} className="flex overflow-hidden rounded-lg border bg-card">
      <div className="flex w-12 shrink-0 touch-none items-center justify-center border-r"
        style={{ cursor: expanded ? "default" : "grab" }}
        onPointerDown={e => { if (!expanded) { drag.start(e); setDragging(item.id); } }}
        onPointerUp={() => setDragging(null)} onPointerCancel={() => setDragging(null)}>
        <GripVertical className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 p-4">
          <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)} className="min-w-0 flex-1 text-left">
            <h3 className="truncate font-medium">{summary.title}</h3>
            {summary.subtitle && <p className="truncate text-sm text-muted-foreground">{summary.subtitle}</p>}
          </button>
          <Button size="sm" variant="ghost" aria-label={t(`workbench.basicPanel.fieldVisibility.${item.visible ? "hide" : "show"}`)}
            onClick={() => patch({ visible: !item.visible } as Partial<T>)}>
            {item.visible ? <Eye size={16} /> : <EyeOff size={16} />}
          </Button>
          <Button size="sm" variant="ghost" className="text-red-600" aria-label={t("common.delete")} onClick={() => setConfirming(true)}>
            <Trash2 size={16} />
          </Button>
          <button type="button" aria-label={summary.title} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
            <ChevronDown size={18} className={expanded ? "rotate-180" : ""} />
          </button>
        </div>
        {expanded && <EntryForm spec={spec} item={item} patch={patch} />}
        <ThemeModal title={summary.title} isOpen={confirming} onClose={() => setConfirming(false)}
          onConfirm={() => { spec.remove(useResumeStore.getState(), item.id); setConfirming(false); }} />
      </div>
    </Reorder.Item>
  );
}

function Collection<T extends EditableItem>({ spec }: { spec: CollectionSpec<T> }) {
  const resumeId = useResumeStore(state => state.activeResumeId);
  const items = useResumeStore(state => state.activeResume && spec.read(state.activeResume));
  const t = useTranslations(spec.panel);
  if (!resumeId || !items) return null;
  return (
    <div className="space-y-3 rounded-lg bg-card p-4">
      <Reorder.Group axis="y" values={items} onReorder={rows => spec.reorder(useResumeStore.getState(), rows)} className="space-y-3">
        {items.map(item => <EntryCard key={item.id} item={item} spec={spec} resumeId={resumeId} />)}
      </Reorder.Group>
      <Button className="w-full" onClick={() => spec.save(useResumeStore.getState(), spec.create(t))}>
        <PlusCircle className="mr-2 h-4 w-4" />{spec.addLabel ?? t("addButton")}
      </Button>
    </div>
  );
}

export default function CollectionPanel({ sectionId }: { sectionId: string }) {
  const custom = useMemo(() => customSection(sectionId), [sectionId]);
  switch (sectionId) {
    case "education": return <Collection spec={education} />;
    case "experience": return <Collection spec={experience} />;
    case "projects": return <Collection spec={projects} />;
    default: return <Collection spec={custom} />;
  }
}
