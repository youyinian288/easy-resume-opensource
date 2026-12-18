import { ResumeTemplate } from "@/types/template";

export const deLebenslaufConfig: ResumeTemplate = {
  id: "de-lebenslauf",
  name: "Tabellarischer Lebenslauf",
  description: "Deutscher Standard-Lebenslauf (DACH / DIN-konform mit Foto)",
  thumbnail: "de-lebenslauf",
  layout: "de-lebenslauf",
  region: "de",
  documentKind: "resume",
  atsFriendly: false,
  layoutColumns: 2,
  colorScheme: {
    primary: "#1D3557",
    secondary: "#475569",
    background: "#ffffff",
    text: "#1e293b",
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
    "education",
    "skills",
    "custom-awards",
  ],
};
