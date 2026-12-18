import { DEFAULT_FIELD_ORDER_EN } from "./constants";
import {
  initialResumeState,
  initialResumeStateEn,
  initialResumeStateZhHant,
} from "./initialResumeData";
import { toCoreLocale } from "@/i18n/config";
import type { ResumeData } from "@/types/resume";

const BASE_TIMESTAMP = new Date(0).toISOString();

const regionalFieldOrder = (labels: {
  name: string;
  title: string;
  employementStatus: string;
  birthDate: string;
  email: string;
  phone: string;
  location: string;
}) =>
  DEFAULT_FIELD_ORDER_EN.map((field) => {
    switch (field.key) {
      case "name":
        return { ...field, label: labels.name, visible: true };
      case "title":
        return { ...field, label: labels.title, visible: true };
      case "employementStatus":
        return { ...field, label: labels.employementStatus, visible: false };
      case "birthDate":
        return { ...field, label: labels.birthDate, visible: true };
      case "email":
        return { ...field, label: labels.email, visible: true };
      case "phone":
        return { ...field, label: labels.phone, visible: true };
      case "location":
        return { ...field, label: labels.location, visible: true };
      default:
        return { ...field };
    }
  });

const regionalIcons = {
  email: "Mail",
  phone: "Phone",
  birthDate: "CalendarRange",
  employementStatus: "Briefcase",
  location: "MapPin",
};

const regionalPhotoConfig = {
  width: 90,
  height: 120,
  aspectRatio: "3:4" as const,
  borderRadius: "none" as const,
  customBorderRadius: 0,
  visible: true,
};

export const initialResumeStateJp: ResumeData = {
  id: "sample-jp-jis",
  title: "履歴書・職務経歴書（佐藤 健太）",
  createdAt: BASE_TIMESTAMP,
  updatedAt: BASE_TIMESTAMP,
  templateId: "jp-rirekisho",
  basic: {
    name: "佐藤 健太",
    title: "シニアiOSエンジニア",
    employementStatus: "",
    email: "kenta.sato@example.jp",
    phone: "090-1234-5678",
    location: "〒150-0041 東京都渋谷区神南1-1-1",
    addressFurigana: "とうきょうとしぶやくじんなん",
    birthDate: "1995-04-12",
    furigana: "さとう けんた",
    gender: "",
    altContactSameAsCurrent: true,
    motivation:
      "モバイルアプリ領域で7年以上の設計・開発経験を持ち、要件定義から実装、自動テスト、リリース運用まで一貫して推進してまいりました。保守性の高いアーキテクチャ設計とユーザー体験の継続的な改善を強みとしており、貴社の主力プロダクトの品質向上と事業成長に貢献したく志望いたしました。",
    personalRequests: "貴社規定に従います。",
    shokumuSelfPr:
      "課題発見から設計・実装・計測まで一気通貫でやり切る推進力が強みです。前職では予約導線のボトルネックを定量分析し、SwiftUI刷新と自動テスト導入によって予約完了率+18%・不具合40%削減を実現しました。",
    nearestStation: "",
    commuteTime: "",
    dependentsCount: "",
    hasSpouse: "",
    fieldOrder: regionalFieldOrder({
      name: "氏名",
      title: "希望職種",
      employementStatus: "在職状況",
      birthDate: "生年月日",
      email: "E-mail",
      phone: "電話",
      location: "現住所",
    }),
    icons: regionalIcons,
    photoConfig: regionalPhotoConfig,
    customFields: [
      {
        id: "jp-web",
        label: "GitHub",
        value: "github.com/kentasato",
        icon: "Globe",
        visible: true,
        custom: true,
      },
    ],
    photo: "",
    githubKey: "",
    githubUseName: "",
    githubContributionsVisible: false,
    layout: "left",
  },
  education: [
    {
      id: "jp-edu-1",
      school: "東京工業大学",
      major: "情報理工学院",
      degree: "",
      startDate: "2014-04",
      endDate: "2018-03",
      visible: true,
      gpa: "",
      logo: "",
      description:
        "<ul><li>ソフトウェア工学・分散システム・ヒューマンコンピュータインタラクションを専攻。</li></ul>",
    },
  ],
  experience: [
    {
      id: "jp-exp-1",
      company: "株式会社ミライテック",
      position: "シニアiOSエンジニア",
      date: "2021-04 - 現在",
      employmentType: "正社員",
      companyBusiness: "予約・決済プラットフォーム開発",
      companyEmployees: "180名",
      techStack: "Swift / SwiftUI / Combine / XCTest / Fastlane",
      visible: true,
      logo: "",
      details:
        "<ul><li>事業内容：予約・決済プラットフォーム開発（従業員数：180名 / チーム規模：8名）</li><li>担当工程：要件定義、基本・詳細設計、実装、自動テスト構築、コードレビュー、リリース運用</li><li>Swift / SwiftUIを用いた予約・決済機能の新規設計および開発をリードし、予約完了率を18%向上。</li><li>MVVMモジュール分割とXCTest自動化を導入し、リリース前不具合発生率を40%削減。</li></ul>",
    },
    {
      id: "jp-exp-2",
      company: "株式会社さくらデジタル",
      position: "iOSエンジニア",
      date: "2018-04 - 2021-03",
      employmentType: "正社員",
      companyBusiness: "コンシューマー向けECアプリ運営",
      companyEmployees: "120名",
      techStack: "Swift / UIKit / CoreData / Instruments",
      visible: true,
      logo: "",
      details:
        "<ul><li>事業内容：コンシューマー向けECアプリ運営（従業員数：120名 / チーム規模：5名）</li><li>担当工程：詳細設計、機能実装、パフォーマンス改善、障害調査</li><li>UIKitベースの大規模ECアプリにおける検索・カート・購入履歴機能を開発。</li><li>Instrumentsを用いた起動時間およびスクロール描画性能のチューニングにより、初回表示を32%高速化。</li></ul>",
    },
  ],
  projects: [
    {
      id: "jp-proj-1",
      name: "統合予約プラットフォーム刷新",
      role: "テックリード",
      date: "2022-06 - 2024-12",
      description:
        "<ul><li>空き状況検索、日程変更、プッシュ通知および決済同期を一貫して設計・実装（SwiftUI / Combine / REST API）。</li><li>段階的マイグレーション計画を策定し、ダウンタイムなしで既存ユーザー50万人への移行を完了。</li></ul>",
      visible: true,
    },
  ],
  publications: [],
  certificates: [],
  customData: {
    "custom-awards": [
      {
        id: "jp-award-1",
        title: "応用情報技術者試験 合格",
        subtitle: "IPA",
        dateRange: "2019-10",
        description: "",
        visible: true,
      },
      {
        id: "jp-award-2",
        title: "TOEIC L&R 860点取得",
        subtitle: "英語ビジネス実務レベル",
        dateRange: "2022-05",
        description: "",
        visible: true,
      },
    ],
  },
  skillContent:
    "<ul><li>Swift, SwiftUI, UIKit, MVVM, Combine, REST API, SQL, Git, XCTest</li><li>Instrumentsによるパフォーマンス計測・アクセシビリティ対応・CI/CD構築（Fastlane / GitHub Actions）</li></ul>",
  selfEvaluationContent:
    "<p>モバイルアプリ領域で7年以上の設計・開発経験を持ち、要件定義から実装、自動テスト、リリース運用まで一貫して推進しています。保守性の高いアーキテクチャ設計とユーザー体験の継続的な改善を強みとしており、貴社の主力プロダクトの品質向上と事業成長に貢献したく志望いたしました。</p>",
  activeSection: "basic",
  draggingProjectId: null,
  menuSections: [
    { id: "basic", title: "基本情報", icon: "👤", enabled: true, order: 0 },
    { id: "education", title: "学歴", icon: "🎓", enabled: true, order: 1 },
    { id: "experience", title: "職歴", icon: "💼", enabled: true, order: 2 },
    { id: "projects", title: "プロジェクト", icon: "🚀", enabled: true, order: 3 },
    { id: "skills", title: "スキル・技術", icon: "⚡", enabled: true, order: 4 },
    { id: "selfEvaluation", title: "職務要約・自己PR", icon: "📝", enabled: true, order: 5 },
    { id: "custom-awards", title: "免許・資格", icon: "🏆", enabled: true, order: 6 },
  ],
  globalSettings: {
    baseFontSize: 14,
    pagePadding: 24,
    paragraphSpacing: 8,
    lineHeight: 1.45,
    sectionSpacing: 12,
    headerSize: 18,
    subheaderSize: 15,
    useIconMode: false,
    themeColor: "#111827",
    centerSubtitle: false,
    dateFormat: "YYYY/MM",
    pageSize: "A4",
    complianceMode: "jp-jis",
    jpRirekishoPreset: "mhlw",
    jpCalendarMode: "seireki",
    jpShokumuFormat: "reverse-chronological",
  },
};

export const initialResumeStateDe: ResumeData = {
  id: "sample-de-din",
  title: "Bewerbung – Lukas Weber",
  createdAt: BASE_TIMESTAMP,
  updatedAt: BASE_TIMESTAMP,
  templateId: "de-lebenslauf",
  basic: {
    name: "Lukas Weber",
    title: "Senior iOS-Entwickler",
    employementStatus: "",
    email: "lukas.weber@example.de",
    phone: "+49 176 12345678",
    location: "Leopoldstraße 42, 80802 München",
    birthDate: "1993-08-21",
    birthPlace: "Augsburg",
    nationality: "Deutsch",
    targetCompany: "AlpenCloud GmbH",
    salaryExpectation: "72.000 € brutto/Jahr",
    earliestStartDate: "ab sofort",
    coverLetterContent:
      "mit großem Interesse habe ich Ihre Stellenausschreibung für die Position als Senior iOS-Entwickler gelesen. Die Kombination aus skalierbarer Cloud-Architektur und nutzerzentrierten mobilen Produkten bei der AlpenCloud GmbH entspricht genau meinem fachlichen Schwerpunkt.\n\nSeit über fünf Jahren entwickle ich native iOS-Anwendungen in Swift und SwiftUI mit Fokus auf modulare Architektur, hohe Testabdeckung und messbare Produktqualität. In meiner aktuellen Rolle bei der AlpenTech GmbH verantworte ich die Weiterentwicklung der Buchungs- und Zahlungsabläufe und konnte durch eine gezielte Vereinfachung des Checkouts die Eingabeschritte um 30 % reduzieren.\n\nMein Informatikstudium (B.Sc.) an der Technischen Universität München sowie die iSAQB-Zertifizierung für Softwarearchitektur bilden dafür ein solides Fundament. Besonders schätze ich die enge Zusammenarbeit mit Produktmanagement, Design und Backend-Teams, um komplexe Anforderungen wartbar und barrierefrei umzusetzen.\n\nMeine Gehaltsvorstellung liegt bei 72.000 € brutto/Jahr; ein Eintritt ist ab sofort möglich. Über eine Einladung zu einem persönlichen Gespräch freue ich mich sehr.",
    fieldOrder: regionalFieldOrder({
      name: "Name",
      title: "Berufsbezeichnung",
      employementStatus: "Status",
      birthDate: "Geburtsdatum",
      email: "E-Mail",
      phone: "Telefon",
      location: "Adresse",
    }),
    icons: regionalIcons,
    photoConfig: regionalPhotoConfig,
    customFields: [
      {
        id: "de-web",
        label: "GitHub",
        value: "github.com/lukasweber",
        icon: "Globe",
        visible: true,
        custom: true,
      },
    ],
    photo: "",
    githubKey: "",
    githubUseName: "",
    githubContributionsVisible: false,
    layout: "left",
  },
  education: [
    {
      id: "de-edu-1",
      school: "Technische Universität München",
      major: "Informatik",
      degree: "Bachelor of Science",
      startDate: "2016-10",
      endDate: "2020-07",
      visible: true,
      gpa: "",
      logo: "",
      description:
        "<ul><li>Schwerpunkte in Softwaretechnik, Datenbanksystemen, mobilen Anwendungen und Mensch-Computer-Interaktion.</li></ul>",
    },
  ],
  experience: [
    {
      id: "de-exp-1",
      company: "AlpenTech GmbH",
      position: "Senior iOS-Entwickler",
      date: "2022-07 - Present",
      visible: true,
      logo: "",
      details:
        "<ul><li>Leitung der Konzeption und Umsetzung von Buchungs- und Bezahlfunktionen in Swift und SwiftUI.</li><li>Reduzierung der Eingabeschritte im Checkout um 30 % in enger Abstimmung mit dem Designteam.</li><li>Aufbau modularer MVVM-Komponenten zur Beschleunigung neuer Produktfeatures.</li></ul>",
    },
    {
      id: "de-exp-2",
      company: "Nordlicht Digital GmbH",
      position: "iOS-Entwickler",
      date: "2020-08 - 2022-06",
      visible: true,
      logo: "",
      details:
        "<ul><li>Entwicklung von Such-, Bestell- und Kontomodulen in UIKit für eine reichweitenstarke E-Commerce-App.</li><li>Analyse von Absturzberichten mit Instruments sowie Optimierung von Caching und Netzwerkanfragen.</li></ul>",
    },
  ],
  projects: [
    {
      id: "de-proj-1",
      name: "Einheitliche Buchungsplattform",
      role: "Projektleitung iOS",
      date: "2023-01 - 2024-06",
      description:
        "<ul><li>Umsetzung von Verfügbarkeitssuche, Terminumbuchung, Push-Erinnerungen und Zahlungsstatus-Synchronisation.</li></ul>",
      visible: true,
    },
  ],
  publications: [],
  languages: [
    { id: "de-lang-1", name: "Deutsch", level: "native", visible: true },
    { id: "de-lang-2", name: "Englisch", level: "C1", note: "Verhandlungssicher", visible: true },
  ],
  certificates: [],
  customData: {
    "custom-awards": [
      {
        id: "de-award-1",
        title: "iSAQB Certified Professional for Software Architecture",
        subtitle: "Foundation Level",
        dateRange: "2023-09",
        description: "",
        visible: true,
      },
    ],
  },
  skillContent:
    "<ul><li>Swift, SwiftUI, UIKit, MVVM, Combine, REST-APIs, SQL, Git, XCTest</li><li>CI/CD mit GitHub Actions & Fastlane, Barrierefreiheit (VoiceOver), Performance-Profiling (Instruments)</li></ul>",
  selfEvaluationContent:
    "<p>Erfahrener iOS-Entwickler mit über fünf Jahren Praxis in Swift, SwiftUI und modularer App-Architektur. Schwerpunkt auf wartbarem Code, automatisierten Tests und messbaren Produktverbesserungen von der Konzeption bis zum App-Store-Release.</p>",
  activeSection: "basic",
  draggingProjectId: null,
  menuSections: [
    { id: "basic", title: "Persönliche Daten", icon: "👤", enabled: true, order: 0 },
    { id: "selfEvaluation", title: "Profil", icon: "📝", enabled: true, order: 1 },
    { id: "experience", title: "Berufserfahrung", icon: "💼", enabled: true, order: 2 },
    { id: "projects", title: "Projekte", icon: "🚀", enabled: true, order: 3 },
    { id: "education", title: "Ausbildung", icon: "🎓", enabled: true, order: 4 },
    { id: "skills", title: "Kenntnisse & Fähigkeiten", icon: "⚡", enabled: true, order: 5 },
    { id: "custom-awards", title: "Zertifikate", icon: "🏆", enabled: true, order: 6 },
  ],
  globalSettings: {
    baseFontSize: 14,
    pagePadding: 28,
    paragraphSpacing: 8,
    lineHeight: 1.45,
    sectionSpacing: 14,
    headerSize: 18,
    subheaderSize: 15,
    useIconMode: false,
    themeColor: "#1D3557",
    centerSubtitle: false,
    dateFormat: "MM/YYYY",
    pageSize: "A4",
    complianceMode: "de-din",
  },
};

export const initialResumeStateFr: ResumeData = {
  id: "sample-fr-cv",
  title: "Candidature – Camille Laurent",
  createdAt: BASE_TIMESTAMP,
  updatedAt: BASE_TIMESTAMP,
  templateId: "fr-cv",
  basic: {
    name: "Camille Laurent",
    title: "Développeuse iOS Confirmée",
    employementStatus: "",
    email: "camille.laurent@example.fr",
    phone: "+33 6 12 34 56 78",
    location: "42 Rue de la Roquette, 75011 Paris",
    birthDate: "1998-05-14",
    drivingLicense: "Permis B",
    alternanceRhythm: "",
    targetCompany: "Mistral Mobile SAS",
    coverLetterContent:
      "Votre approche produit exigeante et la qualité technique des applications mobiles conçues par Mistral Mobile SAS ont immédiatement retenu mon attention. C'est avec un vif intérêt que je vous propose ma candidature au poste de Développeuse iOS Confirmée en CDI.\n\nDiplômée d'un Master 2 en Informatique & Mobilité à Sorbonne Université, j'exerce depuis plus de quatre ans en développement iOS natif (Swift, SwiftUI, UIKit). Chez Hexagone Tech SAS, je pilote la conception et l'évolution des parcours de réservation et de paiement\u00A0: la refonte menée avec l'équipe produit a permis de réduire de 30\u00A0% les étapes de saisie tout en maintenant un taux de stabilité supérieur à 99,8\u00A0%.\n\nRejoindre vos équipes serait l'occasion de mettre mon expertise en architecture MVVM modulaire, tests automatisés XCTest et intégration continue au service de votre feuille de route. Je serais ravie d'échanger avec vous lors d'un entretien afin de vous présenter plus en détail mes réalisations.\n\nDans l'attente de votre retour, je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
    fieldOrder: regionalFieldOrder({
      name: "Nom",
      title: "Poste visé",
      employementStatus: "Disponibilité",
      birthDate: "Date de naissance",
      email: "E-mail",
      phone: "Téléphone",
      location: "Adresse",
    }),
    icons: regionalIcons,
    photoConfig: regionalPhotoConfig,
    customFields: [
      {
        id: "fr-web",
        label: "GitHub",
        value: "github.com/camillelaurent",
        icon: "Globe",
        visible: true,
        custom: true,
      },
    ],
    photo: "",
    githubKey: "",
    githubUseName: "",
    githubContributionsVisible: false,
    layout: "left",
  },
  education: [
    {
      id: "fr-edu-1",
      school: "Sorbonne Université",
      major: "Informatique & Mobilité",
      degree: "Master 2",
      startDate: "2019-09",
      endDate: "2021-06",
      visible: true,
      gpa: "",
      logo: "",
      description:
        "<ul><li>Spécialisation en génie logiciel, architectures distribuées, développement mobile natif et ergonomie des interfaces.</li><li>Mémoire de fin d'études portant sur l'optimisation hors-ligne et la synchronisation temps réel sur iOS.</li></ul>",
    },
  ],
  experience: [
    {
      id: "fr-exp-1",
      company: "Hexagone Tech SAS",
      position: "Développeuse iOS Confirmée",
      date: "2021-07 - Present",
      visible: true,
      logo: "",
      details:
        "<ul><li>Conception et développement des parcours de réservation et de paiement en Swift et SwiftUI (450\u00A0000 utilisateurs actifs mensuels).</li><li>Réduction de 30\u00A0% des étapes de saisie en collaboration étroite avec les équipes produit et UX design.</li><li>Mise en place d'une architecture MVVM modulaire, de tests unitaires XCTest et du déploiement continu via Fastlane.</li><li>Encadrement technique de deux développeurs juniors et animation des revues de code hebdomadaires.</li></ul>",
    },
    {
      id: "fr-exp-2",
      company: "Atelier Numérique SAS",
      position: "Développeuse iOS (Alternance)",
      date: "2019-09 - 2021-06",
      visible: true,
      logo: "",
      details:
        "<ul><li>Développement de modules de recherche, commande et gestion de compte sous UIKit et Core Data.</li><li>Optimisation du cache d'images et suivi des performances avec Instruments, réduisant le temps de lancement de 28\u00A0%.</li><li>Participation à la mise en conformité accessibilité (VoiceOver et Dynamic Type) sur l'ensemble du tunnel d'achat.</li></ul>",
    },
  ],
  projects: [
    {
      id: "fr-proj-1",
      name: "Plateforme de Réservation Unifiée",
      role: "Lead iOS",
      date: "2023-01 - 2024-11",
      description:
        "<ul><li>Architecture complète de la recherche de disponibilités, des notifications locales et de la synchronisation Apple Pay.</li><li>Migration progressive de 18 écrans historiques UIKit vers SwiftUI sans interruption de service.</li></ul>",
      visible: true,
    },
  ],
  publications: [],
  languages: [
    { id: "fr-lang-1", name: "Français", level: "native", visible: true },
    { id: "fr-lang-2", name: "Anglais", level: "C1", note: "TOEIC 920", visible: true },
  ],
  certificates: [],
  customData: {
    "custom-awards": [
      {
        id: "fr-award-1",
        title: "Opquast – Maîtrise de la qualité Web",
        subtitle: "Niveau Avancé",
        dateRange: "2023-06",
        description: "",
        visible: true,
      },
    ],
  },
  skillContent:
    "<ul><li>Swift, SwiftUI, UIKit, MVVM, Combine, API REST, SQL, Git, XCTest</li><li>CI/CD (GitHub Actions, Fastlane), Core Data, Instruments, Accessibilité (VoiceOver)</li></ul>",
  selfEvaluationContent:
    "<p>Développeuse iOS spécialisée en Swift et SwiftUI avec plus de 4 ans d'expérience en architecture modulaire, tests automatisés et déploiement continu sur l'App Store. Sensible à la performance applicative et à la qualité d'expérience utilisateur.</p>",
  activeSection: "basic",
  draggingProjectId: null,
  menuSections: [
    { id: "basic", title: "Coordonnées", icon: "👤", enabled: true, order: 0 },
    { id: "selfEvaluation", title: "Profil", icon: "📝", enabled: true, order: 1 },
    { id: "experience", title: "Expériences professionnelles", icon: "💼", enabled: true, order: 2 },
    { id: "projects", title: "Projets", icon: "🚀", enabled: true, order: 3 },
    { id: "education", title: "Formation", icon: "🎓", enabled: true, order: 4 },
    { id: "skills", title: "Compétences", icon: "⚡", enabled: true, order: 5 },
    { id: "custom-awards", title: "Certifications", icon: "🏆", enabled: true, order: 6 },
  ],
  globalSettings: {
    baseFontSize: 13.5,
    pagePadding: 0,
    paragraphSpacing: 8,
    lineHeight: 1.45,
    sectionSpacing: 14,
    headerSize: 18,
    subheaderSize: 14,
    useIconMode: false,
    themeColor: "#1B2A4A",
    centerSubtitle: false,
    dateFormat: "MM/YYYY",
    pageSize: "A4",
    complianceMode: "fr-cv",
  },
};

export function getRegionalSampleForTemplate(
  templateId?: string | null
): ResumeData | null {
  if (!templateId) return null;
  if (templateId.startsWith("jp-")) {
    return { ...initialResumeStateJp, templateId };
  }
  if (templateId.startsWith("de-")) {
    return { ...initialResumeStateDe, templateId };
  }
  if (templateId.startsWith("fr-")) {
    return { ...initialResumeStateFr, templateId };
  }
  return null;
}

export function getInitialSampleForLocale(locale: string): ResumeData {
  const normalized = locale.toLowerCase();
  if (
    normalized === "zh-hant" ||
    normalized.startsWith("zh-tw") ||
    normalized.startsWith("zh-hk") ||
    normalized.startsWith("zh-mo")
  ) {
    return initialResumeStateZhHant as unknown as ResumeData;
  }
  if (toCoreLocale(locale) === "zh") {
    return initialResumeState as unknown as ResumeData;
  }
  if (normalized === "ja" || normalized.startsWith("ja-")) {
    return initialResumeStateJp;
  }
  if (normalized === "de" || normalized.startsWith("de-")) {
    return initialResumeStateDe;
  }
  if (normalized === "fr" || normalized.startsWith("fr-")) {
    return initialResumeStateFr;
  }
  return initialResumeStateEn as unknown as ResumeData;
}

export function getSampleResumeForTemplateAndLocale(
  templateId: string | null | undefined,
  locale: string
): ResumeData {
  return getRegionalSampleForTemplate(templateId) ?? getInitialSampleForLocale(locale);
}
