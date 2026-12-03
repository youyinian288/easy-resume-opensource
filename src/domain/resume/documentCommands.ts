import type { BasicInfo, Certificate, CustomItem, Education, Experience, GlobalSettings, MenuSection, Project, ResumeData } from "@/types/resume";
import { DEFAULT_TEMPLATES } from "@/features/resume-renderer/catalog";
import { generateUUID } from "@/services/idGenerator";

type EditDocument = (change: (document: ResumeData) => Partial<ResumeData>, options?: { recordHistory: boolean }) => void;
type Identified = { id: string };

function upsert<T extends Identified>(items: T[], value: T): T[] {
  return items.some(item => item.id === value.id)
    ? items.map(item => item.id === value.id ? value : item)
    : [...items, value];
}

function without<T extends Identified>(items: T[], id: string) {
  return items.filter(item => item.id !== id);
}

export function newCustomItem(): CustomItem {
  return { id: generateUUID(), title: "未命名模块", subtitle: "", dateRange: "", description: "", visible: true };
}

// The caller owns persistence, history and the choice of active document.
// Commands return only the changed top-level fields to that single write path.
export function createDocumentCommands(edit: EditDocument) {
  function editCustom(id: string, transform: (items: CustomItem[]) => CustomItem[]) {
    edit(doc => ({ customData: { ...doc.customData, [id]: transform(doc.customData?.[id] ?? []) } }));
  }
  function updateGlobalSettings(settings: Partial<GlobalSettings>) {
    edit(doc => ({ globalSettings: { ...doc.globalSettings, ...settings } }));
  }

  return {
    updateResumeTitle: (title: string) => edit(() => ({ title })),
    updateBasicInfo: (patch: Partial<BasicInfo>) => edit(doc => ({ basic: { ...doc.basic, ...patch } })),
    updateSkillContent: (skillContent: string) => edit(() => ({ skillContent })),
    updateSelfEvaluationContent: (selfEvaluationContent: string) => edit(() => ({ selfEvaluationContent })),

    updateEducation: (item: Education) => edit(doc => ({ education: upsert(doc.education, item) })),
    updateEducationBatch: (education: Education[]) => edit(() => ({ education })),
    deleteEducation: (id: string) => edit(doc => ({ education: without(doc.education, id) })),
    updateExperience: (item: Experience) => edit(doc => ({ experience: upsert(doc.experience, item) })),
    updateExperienceBatch: (experience: Experience[]) => edit(() => ({ experience })),
    deleteExperience: (id: string) => edit(doc => ({ experience: without(doc.experience, id) })),
    updateProjects: (item: Project) => edit(doc => ({ projects: upsert(doc.projects, item) })),
    updateProjectsBatch: (projects: Project[]) => edit(() => ({ projects })),
    deleteProject: (id: string) => edit(doc => ({ projects: without(doc.projects, id) })),

    addCertificate: (item: Certificate) => edit(doc => ({ certificates: upsert(doc.certificates ?? [], item) })),
    updateCertificate: (id: string, patch: Partial<Certificate>) => edit(doc => ({
      certificates: (doc.certificates ?? []).map(item => item.id === id ? { ...item, ...patch } : item),
    })),
    updateCertificatesBatch: (certificates: Certificate[]) => edit(() => ({ certificates })),
    removeCertificate: (id: string) => edit(doc => ({ certificates: without(doc.certificates ?? [], id) })),

    createCustomSection: (section: MenuSection) => edit(doc => ({
      menuSections: [...doc.menuSections, section],
      customData: { ...doc.customData, [section.id]: [newCustomItem()] },
      activeSection: section.id,
    })),
    updateCustomData: (id: string, items: CustomItem[]) => editCustom(id, () => items),
    removeCustomData: (id: string) => edit(doc => {
      const { [id]: removed, ...customData } = doc.customData;
      return { customData };
    }),
    addCustomItem: (id: string) => editCustom(id, items => [...items, newCustomItem()]),
    updateCustomItem: (sectionId: string, id: string, patch: Partial<CustomItem>) =>
      editCustom(sectionId, items => items.map(item => item.id === id ? { ...item, ...patch } : item)),
    removeCustomItem: (sectionId: string, id: string) => editCustom(sectionId, items => without(items, id)),

    reorderSections: (sections: MenuSection[]) => edit(doc => {
      const basic = doc.menuSections.find(section => section.id === "basic");
      const rest = sections.filter(section => section.id !== "basic");
      return { menuSections: (basic ? [basic, ...rest] : rest).map((section, order) => ({ ...section, order })) };
    }),
    toggleSectionVisibility: (id: string) => edit(doc => ({
      menuSections: doc.menuSections.map(section => section.id === id ? { ...section, enabled: !section.enabled } : section),
    })),
    updateMenuSections: (menuSections: MenuSection[]) => edit(() => ({ menuSections })),
    setActiveSection: (activeSection: string) => edit(() => ({ activeSection }), { recordHistory: false }),
    setDraggingProjectId: (draggingProjectId: string | null) => edit(() => ({ draggingProjectId }), { recordHistory: false }),

    updateGlobalSettings,
    setThemeColor: (themeColor: string) => updateGlobalSettings({ themeColor }),
    setTemplate: (id: string) => {
      const template = DEFAULT_TEMPLATES.find(item => item.id === id);
      if (!template) return;
      edit(doc => ({
        templateId: id,
        basic: { ...doc.basic, layout: template.basic.layout },
        globalSettings: {
          ...doc.globalSettings,
          themeColor: template.colorScheme.primary, sectionSpacing: template.spacing.sectionGap,
          paragraphSpacing: template.spacing.itemGap, pagePadding: template.spacing.contentPadding,
        },
      }));
    },
  };
}
