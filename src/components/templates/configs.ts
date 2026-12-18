import { ResumeTemplate } from "@/types/template";

import { classicConfig } from "./classic/config";
import { modernConfig } from "./modern/config";
import { leftRightConfig } from "./left-right/config";
import { timelineConfig } from "./timeline/config";
import { minimalistConfig } from "./minimalist/config";
import { elegantConfig } from "./elegant/config";
import { creativeConfig } from "./creative/config";
import { editorialConfig } from "./editorial/config";
import { swissConfig } from "./swiss/config";
import { jpRirekishoConfig } from "./jp-rirekisho/config";
import { jpShokumukeirekishoConfig } from "./jp-shokumukeirekisho/config";
import { deLebenslaufConfig } from "./de-lebenslauf/config";
import { deAnschreibenConfig } from "./de-anschreiben/config";
import { frCvConfig } from "./fr-cv/config";
import { frLettreMotivationConfig } from "./fr-lettre-motivation/config";
import { jakesLatexConfig } from "./jakes-latex/config";
import { careerHybridConfig } from "./career-hybrid/config";

export const DEFAULT_TEMPLATES: ResumeTemplate[] = [
  classicConfig,
  jakesLatexConfig,
  careerHybridConfig,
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
];

export {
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
};
