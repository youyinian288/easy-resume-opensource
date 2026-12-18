export interface GrowthUiCopy {
  updated: string;
  dimension: string;
  faqTitle: string;
  loadingTool: string;
  alternativeBadge: (name: string) => string;
  comparisonTitle: (name: string) => string;
  whySwitchHeading: (name: string) => string;
  costReality: (name: string, cost: string, freeLimit: string) => string;
  coreFriction: (weakness: string, advantage: string) => string;
  altCtaLabel: string;
  altSecondaryCtaLabel: string;
  altSecondaryCtaHref: string;
}

export const GROWTH_UI_COPY: Record<"en" | "de" | "ja", GrowthUiCopy> = {
  en: {
    updated: "Updated",
    dimension: "Dimension",
    faqTitle: "FAQ",
    loadingTool: "Loading local browser tool...",
    alternativeBadge: (name) => `Alternative to ${name}`,
    comparisonTitle: (name) => `EasyResume vs. ${name} (2026 Comparison)`,
    whySwitchHeading: (name) => `Why Job Seekers Switch From ${name}`,
    costReality: (name, cost, freeLimit) =>
      `3-Month Cost Reality: ${name} typically costs ${cost} while limiting free users to: ${freeLimit}.`,
    coreFriction: (weakness, advantage) =>
      `Core Friction: ${weakness}. EasyResume solves this directly: ${advantage}.`,
    altCtaLabel: "Switch to EasyResume Free",
    altSecondaryCtaLabel: "Test Existing PDF in ATS Parser",
    altSecondaryCtaHref: "/en/ats-parser-preview",
  },
  de: {
    updated: "Aktualisiert",
    dimension: "Kriterium",
    faqTitle: "Häufige Fragen (FAQ)",
    loadingTool: "Lokales Browser-Tool wird geladen...",
    alternativeBadge: (name) => `Alternative zu ${name}`,
    comparisonTitle: (name) => `EasyResume vs. ${name} (Vergleich 2026)`,
    whySwitchHeading: (name) => `Warum Bewerber von ${name} wechseln`,
    costReality: (name, cost, freeLimit) =>
      `Realistische 3-Monats-Kosten: ${name} kostet typischerweise ${cost} und schränkt kostenlose Konten wie folgt ein: ${freeLimit}.`,
    coreFriction: (weakness, advantage) =>
      `Zentraler Nachteil: ${weakness}. EasyResume löst dies direkt: ${advantage}.`,
    altCtaLabel: "Kostenlos ohne Abo starten",
    altSecondaryCtaLabel: "Lebenslauf ohne Abo ansehen",
    altSecondaryCtaHref: "/de/lebenslauf-ohne-abo",
  },
  ja: {
    updated: "更新日",
    dimension: "比較項目",
    faqTitle: "よくある質問（FAQ）",
    loadingTool: "ブラウザ内ツールを読み込み中...",
    alternativeBadge: (name) => `${name} の代替ツール`,
    comparisonTitle: (name) => `EasyResume と ${name} の比較（2026年版）`,
    whySwitchHeading: (name) => `${name} から EasyResume に乗り換える理由`,
    costReality: (name, cost, freeLimit) =>
      `3ヶ月間の実コスト比較：${name} は通常 ${cost} かかり、無料プランには次の制限があります：${freeLimit}。`,
    coreFriction: (weakness, advantage) =>
      `主な課題：${weakness}。EasyResume なら直接解決できます：${advantage}。`,
    altCtaLabel: "無料で EasyResume に乗り換える",
    altSecondaryCtaLabel: "履歴書・職務経歴書の連動作成を見る",
    altSecondaryCtaHref: "/ja/rirekisho-shokumukeirekisho-sync",
  },
};

export function getGrowthUiCopy(locale: string): GrowthUiCopy {
  if (locale === "de") return GROWTH_UI_COPY.de;
  if (locale === "ja") return GROWTH_UI_COPY.ja;
  return GROWTH_UI_COPY.en;
}
