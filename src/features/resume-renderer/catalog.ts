import type { ResumeTemplate } from "@/types/template";

type Preset = {
  id: string;
  name: string;
  description: string;
  colors: [primary: string, secondary: string, text: string];
  spacing: [section: number, paragraph: number, margin: number];
  layout?: "center" | "left";
  thumbnail?: string;
  sections?: string[];
};

const standardSections = ["skills", "experience", "projects", "education", "selfEvaluation", "publications", "certificates"];

function template(preset: Preset): ResumeTemplate {
  const [primary, secondary, text] = preset.colors;
  const [sectionGap, itemGap, contentPadding] = preset.spacing;
  return {
    id: preset.id, layout: preset.id, name: preset.name, description: preset.description,
    thumbnail: preset.thumbnail ?? preset.id,
    colorScheme: { primary, secondary, text, background: "#ffffff" },
    spacing: { sectionGap, itemGap, contentPadding },
    basic: { layout: preset.layout ?? "left" },
    availableSections: preset.sections ?? [...standardSections],
  };
}

export const DEFAULT_TEMPLATES: ResumeTemplate[] = [
  template({
    id: "classic", name: "经典模板", description: "传统简约的简历布局，适合大多数求职场景",
    colors: ["#000000", "#4b5563", "#212529"], spacing: [16, 12, 32],
  }),
  template({
    id: "modern", name: "两栏布局", description: "经典两栏，突出个人特色",
    colors: ["#000000", "#6b7280", "#212529"], spacing: [8, 4, 0],
    layout: "center",
  }),
  template({
    id: "left-right", name: "模块标题背景色", description: "模块标题背景鲜明，突出美观特色",
    colors: ["#000000", "#9ca3af", "#212529"], spacing: [24, 16, 32],
    thumbnail: "leftRight",
  }),
  template({
    id: "timeline", name: "时间线风格", description: "时间线布局，突出经历的时间顺序",
    colors: ["#18181b", "#64748b", "#212529"], spacing: [1, 12, 24],
  }),
  template({
    id: "minimalist", name: "极简模板", description: "大面积留白，干净纯粹的排版风格",
    colors: ["#171717", "#737373", "#171717"], spacing: [32, 24, 40],
    layout: "center",
  }),
  template({
    id: "elegant", name: "优雅模板", description: "居中标题单列设计，具有高级感的分隔线",
    colors: ["#18181b", "#71717a", "#27272a"], spacing: [28, 18, 32],
    layout: "center",
  }),
  template({
    id: "creative", name: "创意模板", description: "视觉错落设计，灵动活泼展现个性",
    colors: ["#18181b", "#64748b", "#1e293b"], spacing: [16, 16, 14],
  }),
  template({
    id: "editorial", name: "Editorial", description: "高端画报风模板，大号精美衬线体与窄体无衬线的完美结合，附带专属侧边时光轴设计，极具奢华感。",
    colors: ["#000000", "#666666", "#1a1a1a"], spacing: [32, 16, 36],
    sections: ["basic", "experience", "education", "projects", "skills", "selfEvaluation", "publications", "certificates", "languages", "custom"],
  }),
  template({
    id: "swiss", name: "瑞士美学", description: "极具艺术感的包豪斯国际排版，超粗字重对比与几何色块点缀，彰显理性与高级",
    colors: ["#0f172a", "#64748b", "#0f172a"], spacing: [36, 20, 36],
  }),
];
