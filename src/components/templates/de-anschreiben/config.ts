import { ResumeTemplate } from "@/types/template";

export const deAnschreibenConfig: ResumeTemplate = {
  id: "de-anschreiben",
  name: "DIN 5008 Anschreiben",
  description: "Deutsches Bewerbungsanschreiben nach DIN 5008",
  thumbnail: "de-anschreiben",
  layout: "de-anschreiben",
  region: "de",
  documentKind: "cover-letter",
  atsFriendly: false,
  layoutColumns: 1,
  colorScheme: {
    primary: "#1D3557",
    secondary: "#64748b",
    background: "#ffffff",
    text: "#1e293b",
  },
  spacing: {
    sectionGap: 14,
    itemGap: 8,
    contentPadding: 34,
  },
  basic: {
    layout: "left",
  },
  availableSections: ["basic", "selfEvaluation", "experience", "education", "skills"],
};
