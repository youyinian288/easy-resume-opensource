import { ResumeTemplate } from "@/types/template";

export const frCvConfig: ResumeTemplate = {
  id: "fr-cv",
  name: "CV Français Moderne",
  description: "CV français bicolonne moderne (CDI / Alternance, Permis B)",
  thumbnail: "fr-cv",
  layout: "fr-cv",
  region: "fr",
  documentKind: "resume",
  atsFriendly: false,
  layoutColumns: 2,
  colorScheme: {
    primary: "#1B2A4A",
    secondary: "#5C6E85",
    background: "#ffffff",
    text: "#1e242c",
  },
  spacing: {
    sectionGap: 14,
    itemGap: 6,
    contentPadding: 0,
  },
  basic: {
    layout: "left",
  },
  availableSections: [
    "basic",
    "selfEvaluation",
    "experience",
    "projects",
    "education",
    "skills",
    "custom-awards",
  ],
};
