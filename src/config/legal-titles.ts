import type { PublicLocale } from "@/i18n/config";

export const LEGAL_TITLES: Record<PublicLocale, { privacy: string; terms: string }> = {
  zh: { privacy: "隐私政策", terms: "使用条款" },
  "zh-hant": { privacy: "隱私政策", terms: "使用條款" },
  en: { privacy: "Privacy Policy", terms: "Terms of Use" },
  ja: { privacy: "プライバシーポリシー", terms: "利用規約" },
  de: { privacy: "Datenschutz", terms: "Nutzungsbedingungen" },
  fr: { privacy: "Confidentialité", terms: "Conditions d'utilisation" },
};

export const LEGAL_DESCRIPTIONS: Record<PublicLocale, { privacy: string; terms: string }> = {
  zh: {
    privacy: "EasyResume 隐私政策：说明本地优先存储、可选 Apple 云同步、DeepSeek AI 润色数据边界及用户隐私权利。",
    terms: "EasyResume 使用条款：涵盖免费版与 iOS Pro 一次性买断权益、AI 润色额度使用规范与免责声明。",
  },
  "zh-hant": {
    privacy: "EasyResume 隱私政策：說明本機優先儲存、可選 Apple 雲端同步、DeepSeek AI 潤飾資料邊界及使用者隱私權利。",
    terms: "EasyResume 使用條款：涵蓋免費版與 iOS Pro 一次性買斷權益、AI 潤飾額度使用規範與免責聲明。",
  },
  en: {
    privacy: "EasyResume Privacy Policy: how local-first resume storage, optional Apple cloud sync, and DeepSeek AI polish handle your data.",
    terms: "EasyResume Terms of Use: free web features, one-time iOS Pro unlock, AI credit usage, and service terms.",
  },
  ja: {
    privacy: "EasyResume プライバシーポリシー：ローカル優先保存、任意のAppleクラウド同期、AI添削におけるデータの取り扱いを説明します。",
    terms: "EasyResume 利用規約：無料機能、買い切り型iOS Proの特典、AI添削クレジットおよびサービス利用条件。",
  },
  de: {
    privacy: "EasyResume Datenschutz: Informationen zur lokalen Speicherung im Browser, optionalem Apple-Cloud-Sync und KI-Verarbeitung.",
    terms: "EasyResume Nutzungsbedingungen: kostenlose Web-Funktionen, einmalige iOS-Pro-Freischaltung und KI-Nutzung.",
  },
  fr: {
    privacy: "Confidentialité EasyResume : stockage local prioritaire, synchronisation Apple optionnelle et traitement des données par IA.",
    terms: "Conditions d'utilisation EasyResume : fonctionnalités gratuites, achat unique iOS Pro et utilisation des crédits IA.",
  },
};

export function legalTitle(locale: PublicLocale, kind: "privacy" | "terms"): string {
  return (LEGAL_TITLES[locale] ?? LEGAL_TITLES.en)[kind];
}

export function legalDescription(locale: PublicLocale, kind: "privacy" | "terms"): string {
  return (LEGAL_DESCRIPTIONS[locale] ?? LEGAL_DESCRIPTIONS.en)[kind];
}
