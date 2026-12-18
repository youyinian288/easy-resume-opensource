import { ResumeTemplate } from "@/types/template";

export const jpRirekishoConfig: ResumeTemplate = {
  id: "jp-rirekisho",
  name: "履歴書（厚生労働省様式例）",
  description:
    "2021年4月公表の厚生労働省履歴書様式例に準拠（性別任意・和暦西暦切替・新卒/転職/バイト/外国人/旧JIS互換対応）",
  thumbnail: "jp-rirekisho",
  layout: "jp-rirekisho",
  region: "jp",
  documentKind: "resume",
  atsFriendly: false,
  layoutColumns: 2,
  colorScheme: {
    primary: "#111827",
    secondary: "#4b5563",
    background: "#ffffff",
    text: "#111827",
  },
  spacing: {
    sectionGap: 10,
    itemGap: 4,
    contentPadding: 24,
  },
  basic: {
    layout: "left",
  },
  availableSections: [
    "basic",
    "education",
    "experience",
    "skills",
    "selfEvaluation",
    "custom-awards",
  ],
};
