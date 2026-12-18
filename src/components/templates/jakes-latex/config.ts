import { ResumeTemplate } from "@/types/template";

export const jakesLatexConfig: ResumeTemplate = {
  id: "jakes-latex",
  name: "Jake's Engineering (LaTeX)",
  description:
    "Code-free LaTeX / Jake's Resume single-column layout for software engineers, students, and technical roles",
  thumbnail: "classic",
  layout: "jakes-latex",
  atsFriendly: true,
  layoutColumns: 1,
  colorScheme: {
    primary: "#111827",
    secondary: "#374151",
    background: "#ffffff",
    text: "#111827",
  },
  spacing: {
    sectionGap: 12,
    itemGap: 8,
    contentPadding: 28,
  },
  basic: {
    layout: "center",
  },
  availableSections: [
    "education",
    "experience",
    "projects",
    "skills",
    "publications",
    "selfEvaluation",
    "certificates",
  ],
};
