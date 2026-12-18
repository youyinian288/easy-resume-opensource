import { ResumeTemplate } from "@/types/template";

export const jpShokumukeirekishoConfig: ResumeTemplate = {
  id: "jp-shokumukeirekisho",
  name: "職務経歴書",
  description: "キャリア・実績を体系的に示す日本式職務経歴書",
  thumbnail: "jp-shokumukeirekisho",
  layout: "jp-shokumukeirekisho",
  region: "jp",
  documentKind: "resume",
  atsFriendly: false,
  layoutColumns: 2,
  colorScheme: {
    primary: "#1e3a5f",
    secondary: "#4b5563",
    background: "#ffffff",
    text: "#111827",
  },
  spacing: {
    sectionGap: 14,
    itemGap: 6,
    contentPadding: 28,
  },
  basic: {
    layout: "left",
  },
  availableSections: [
    "basic",
    "selfEvaluation",
    "experience",
    "projects",
    "skills",
    "education",
    "custom-awards",
  ],
};
