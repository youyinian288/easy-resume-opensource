import { Font } from "@react-pdf/renderer";
import { getPdfFontSources } from "@/services/fontRegistry";

export function registerResumeFont(selection?: string) {
  const sources = getPdfFontSources(selection);
  const family = sources[0].family;
  if (!Font.getRegisteredFontFamilies().includes(family)) {
    Font.register({ family, fonts: sources.flatMap(source =>
      (["normal", "italic"] as const).map(fontStyle => ({
        src: source.originalUrl,
        fontWeight: Number(source.weight),
        fontStyle,
      }))
    ) });
  }
  return family;
}
