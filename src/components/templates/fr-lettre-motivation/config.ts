import { ResumeTemplate } from "@/types/template";

export const frLettreMotivationConfig: ResumeTemplate = {
  id: "fr-lettre-motivation",
  name: "Lettre de motivation",
  description: "Lettre de motivation française structurée (Alternance / CDI)",
  thumbnail: "fr-lettre-motivation",
  layout: "fr-lettre-motivation",
  region: "fr",
  documentKind: "cover-letter",
  atsFriendly: false,
  layoutColumns: 1,
  colorScheme: {
    primary: "#1B2A4A",
    secondary: "#5C6E85",
    background: "#ffffff",
    text: "#1c222a",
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
