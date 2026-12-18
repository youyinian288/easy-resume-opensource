import { ResumeTemplate } from "@/types/template";

export const careerHybridConfig: ResumeTemplate = {
  id: "career-hybrid",
  name: "Career Change Hybrid (Skills-First)",
  description:
    "ATS-safe single-column hybrid layout that leads with transferable skills & summary for career transitions and employment gaps",
  thumbnail: "minimalist",
  layout: "career-hybrid",
  atsFriendly: true,
  layoutColumns: 1,
  colorScheme: {
    primary: "#0F766E",
    secondary: "#475569",
    background: "#ffffff",
    text: "#1E293B",
  },
  spacing: {
    sectionGap: 16,
    itemGap: 10,
    contentPadding: 32,
  },
  basic: {
    layout: "left",
  },
  availableSections: [
    "selfEvaluation",
    "skills",
    "projects",
    "experience",
    "education",
    "publications",
    "certificates",
  ],
};
