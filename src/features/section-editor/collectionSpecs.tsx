import type { Translator } from "@/i18n/LocaleProvider";
import type { CustomItem, Education, Experience, Project, ResumeData } from "@/types/resume";
import type { useResumeStore } from "@/store/useResumeStore";
import { generateUUID } from "@/services/idGenerator";
import { newCustomItem } from "@/domain/resume/documentCommands";
import LogoSelector from "@/features/media/BrandLogoField";
import type { EntryFields } from "./EntryForm";

type Store = ReturnType<typeof useResumeStore.getState>;
export interface EditableItem { id: string; visible?: boolean }
export interface CollectionSpec<T extends EditableItem> extends EntryFields<T> {
  panel: string;
  read: (doc: ResumeData) => T[];
  create: (t: Translator) => T;
  summary: (item: T) => { title: string; subtitle?: string };
  save: (store: Store, item: T) => void;
  remove: (store: Store, id: string) => void;
  reorder: (store: Store, items: T[]) => void;
  onDrag?: (store: Store, id: string | null) => void;
  addLabel?: string;
}

export const education: CollectionSpec<Education> = {
  panel: "workbench.educationPanel", namespace: "workbench.educationItem",
  read: doc => doc.education,
  create: t => ({
    id: generateUUID(), school: t("defaultProject.school"), degree: t("defaultProject.degree"), major: t("defaultProject.major"),
    startDate: "2015-09-01", endDate: "2019-06-30", description: "", visible: true,
  }),
  summary: item => ({ title: item.school || "未填写学校", subtitle: [item.major, item.degree].filter(Boolean).join(" · ") }),
  rows: [
    { key: "school", half: true }, { key: "major", half: true }, "accessory",
    { key: "degree", half: true }, { key: "gpa", half: true },
    { key: "startDate", type: "date", half: true, placeholder: "YYYY-MM" },
    { key: "endDate", type: "date", half: true, present: true, placeholder: "YYYY-MM" },
    { key: "description", type: "editor" },
  ],
  accessory: (item, patch) => <LogoSelector schoolName={item.school} logo={item.logo} config={item.logoConfig}
    onLogoChange={(logo, logoConfig) => patch({ logo: logo || "", logoConfig })} onConfigChange={logoConfig => patch({ logoConfig })} />,
  save: (store, item) => store.updateEducation(item),
  remove: (store, id) => store.deleteEducation(id),
  reorder: (store, items) => store.updateEducationBatch(items),
};

export const experience: CollectionSpec<Experience> = {
  panel: "workbench.experiencePanel", namespace: "workbench.experienceItem",
  read: doc => doc.experience,
  create: t => ({
    id: generateUUID(), company: t("defaultProject.company"), position: t("defaultProject.position"),
    date: t("defaultProject.date"), details: t("defaultProject.details"), visible: true,
  }),
  summary: item => ({ title: item.company || "家里蹲公司" }),
  rows: [
    { key: "company", half: true }, { key: "position", half: true }, "accessory",
    { key: "date", type: "date-range", present: true }, { key: "details", type: "editor" },
  ],
  accessory: (item, patch) => <LogoSelector logo={item.logo} config={item.logoConfig}
    onLogoChange={(logo, logoConfig) => patch({ logo: logo || "", logoConfig })} onConfigChange={logoConfig => patch({ logoConfig })} />,
  save: (store, item) => store.updateExperience(item),
  remove: (store, id) => store.deleteExperience(id),
  reorder: (store, items) => store.updateExperienceBatch(items),
};

export const projects: CollectionSpec<Project> = {
  panel: "workbench.projectPanel", namespace: "workbench.projectItem",
  read: doc => doc.projects,
  create: t => ({
    id: generateUUID(), name: t("defaultProject.name"), role: t("defaultProject.role"),
    date: t("defaultProject.date"), description: t("defaultProject.description"), visible: true,
  }),
  summary: item => ({ title: item.name || "未命名项目" }),
  rows: [
    { key: "name", half: true }, { key: "role", half: true }, { key: "link", half: true }, { key: "linkLabel", half: true },
    "accessory", { key: "date", type: "date-range", present: true }, { key: "description", type: "editor" },
  ],
  accessory: () => <ProjectLinkHint />,
  save: (store, item) => store.updateProjects(item),
  remove: (store, id) => store.deleteProject(id),
  reorder: (store, items) => store.updateProjectsBatch(items),
  onDrag: (store, id) => store.setDraggingProjectId(id),
};

import { useTranslations } from "@/i18n/LocaleProvider";

function ProjectLinkHint() {
  const t = useTranslations("workbench.projectItem.hints");
  return <p className="text-xs text-muted-foreground">{t("linkLabel")}</p>;
}

export function customSection(sectionId: string): CollectionSpec<CustomItem> {
  return {
    panel: "workbench", namespace: "workbench", addLabel: "添加",
    read: doc => doc.customData?.[sectionId] ?? [],
    create: newCustomItem,
    summary: item => ({ title: item.title || "未命名模块", subtitle: item.subtitle }),
    rows: [
      { key: "title", half: true, label: "标题", placeholder: "标题" },
      { key: "subtitle", half: true, label: "副标题", placeholder: "副标题" },
      { key: "dateRange", type: "date-range", label: "时间范围", placeholder: "例如: 2023.01 - 2024.01" },
      { key: "description", type: "editor", label: "详细描述", placeholder: "请输入详细描述..." },
    ],
    save: (store, item) => {
      const items = store.activeResume?.customData?.[sectionId] ?? [];
      if (items.some(other => other.id === item.id)) store.updateCustomItem(sectionId, item.id, item);
      else store.updateCustomData(sectionId, [...items, item]);
    },
    remove: (store, id) => store.removeCustomItem(sectionId, id),
    reorder: (store, items) => store.updateCustomData(sectionId, items),
  };
}
