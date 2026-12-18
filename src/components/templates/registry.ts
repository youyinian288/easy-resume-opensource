import React from "react";
import { ResumeTemplate } from "@/types/template";
import {
  DEFAULT_TEMPLATES,
  classicConfig,
  modernConfig,
  leftRightConfig,
  timelineConfig,
  minimalistConfig,
  elegantConfig,
  creativeConfig,
  editorialConfig,
  swissConfig,
  jpRirekishoConfig,
  jpShokumukeirekishoConfig,
  deLebenslaufConfig,
  deAnschreibenConfig,
  frCvConfig,
  frLettreMotivationConfig,
  jakesLatexConfig,
  careerHybridConfig,
} from "./configs";
import { registerTemplateComponent } from "./loader";

import ClassicTemplate from "./classic";
import ModernTemplate from "./modern";
import LeftRightTemplate from "./left-right";
import TimelineTemplate from "./timeline";
import MinimalistTemplate from "./minimalist";
import ElegantTemplate from "./elegant";
import CreativeTemplate from "./creative";
import EditorialTemplate from "./editorial";
import SwissTemplate from "./swiss";
import JPRirekishoTemplate from "./jp-rirekisho";
import JPShokumukeirekishoTemplate from "./jp-shokumukeirekisho";
import DELebenslaufTemplate from "./de-lebenslauf";
import DEAnschreibenTemplate from "./de-anschreiben";
import FRCVTemplate from "./fr-cv";
import FRLettreMotivationTemplate from "./fr-lettre-motivation";
import JakesLatexTemplate from "./jakes-latex";
import CareerHybridTemplate from "./career-hybrid";

export interface TemplateRegistryEntry {
  config: ResumeTemplate;
  Component: React.ComponentType<{ data: any; template: ResumeTemplate }>;
}

export const TEMPLATE_REGISTRY: TemplateRegistryEntry[] = [
  { config: classicConfig, Component: ClassicTemplate },
  { config: jakesLatexConfig, Component: JakesLatexTemplate },
  { config: careerHybridConfig, Component: CareerHybridTemplate },
  { config: modernConfig, Component: ModernTemplate },
  { config: leftRightConfig, Component: LeftRightTemplate },
  { config: timelineConfig, Component: TimelineTemplate },
  { config: minimalistConfig, Component: MinimalistTemplate },
  { config: elegantConfig, Component: ElegantTemplate },
  { config: creativeConfig, Component: CreativeTemplate },
  { config: editorialConfig, Component: EditorialTemplate },
  { config: swissConfig, Component: SwissTemplate },
  { config: jpRirekishoConfig, Component: JPRirekishoTemplate },
  { config: jpShokumukeirekishoConfig, Component: JPShokumukeirekishoTemplate },
  { config: deLebenslaufConfig, Component: DELebenslaufTemplate },
  { config: deAnschreibenConfig, Component: DEAnschreibenTemplate },
  { config: frCvConfig, Component: FRCVTemplate },
  { config: frLettreMotivationConfig, Component: FRLettreMotivationTemplate },
];

for (const entry of TEMPLATE_REGISTRY) {
  registerTemplateComponent(entry.config.layout, entry.Component);
}

export { DEFAULT_TEMPLATES };

export function getTemplateComponent(
  layout: string
): React.ComponentType<{ data: any; template: ResumeTemplate }> {
  return (
    TEMPLATE_REGISTRY.find((entry) => entry.config.layout === layout)
      ?.Component ?? ClassicTemplate
  );
}
