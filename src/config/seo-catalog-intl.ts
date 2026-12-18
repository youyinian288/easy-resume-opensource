import type {
  FeatureSeoContent,
  FeatureSlug,
  TemplateSeoContent,
  TemplateSlug,
} from "./seo-catalog";

function makeIntlTemplate(
  data: Pick<
    TemplateSeoContent,
    "name" | "tagline" | "layoutLabel" | "atsLabel" | "bestFor"
  > & {
    seoTitle?: string;
    seoDescription?: string;
    keywords?: string[];
  },
): TemplateSeoContent {
  return {
    name: data.name,
    tagline: data.tagline,
    seoTitle: data.seoTitle ?? `${data.name} | EasyResume`,
    seoDescription: data.seoDescription ?? data.tagline,
    keywords: data.keywords ?? [data.name, data.layoutLabel],
    layoutLabel: data.layoutLabel,
    atsLabel: data.atsLabel,
    bestFor: data.bestFor,
    overview: [data.tagline],
    highlights: [data.layoutLabel, data.atsLabel],
    writingTips: [],
    faq: [],
  };
}

function makeIntlFeature(
  data: Pick<
    FeatureSeoContent,
    "badge" | "title" | "lead" | "ctaLabel" | "secondaryCtaLabel"
  >,
): FeatureSeoContent {
  return {
    badge: data.badge,
    title: data.title,
    seoTitle: `${data.title} | EasyResume`,
    seoDescription: data.lead,
    keywords: [data.title],
    lead: data.lead,
    ctaLabel: data.ctaLabel,
    secondaryCtaLabel: data.secondaryCtaLabel,
    highlights: [],
    steps: [],
    faq: [],
  };
}

export const TEMPLATE_SEO_ZH_HANT: Partial<Record<TemplateSlug, TemplateSeoContent>> = {
  "jakes-latex": makeIntlTemplate({
    name: "Jake 工程師 LaTeX 風格範本",
    tagline: "矽谷工程與資工求職經典高密度單欄 LaTeX 排版",
    layoutLabel: "高密度單欄 LaTeX 風格",
    atsLabel: "ATS 識別率極高",
    bestFor: ["軟體工程師 / SWE", "資工校招與實習", "海外科技大廠求職"],
  }),
  "career-hybrid": makeIntlTemplate({
    name: "轉職技能優先混合履歷範本",
    tagline: "凸顯核心技能與可遷移能力，適合轉職與跨領域候選人",
    layoutLabel: "單欄技能優先混合版式",
    atsLabel: "ATS 友善單欄",
    bestFor: ["跨領域轉職", "專案導向工程與營運", "自由接案與顧問"],
  }),
  minimalist: makeIntlTemplate({
    name: "極簡留白履歷範本",
    tagline: "充裕留白與細緻排印，適合產品、設計、人資與跨產業職位",
    layoutLabel: "極簡單欄留白",
    atsLabel: "ATS 識別率高",
    bestFor: ["產品經理", "設計與研究", "商管與營運職缺"],
  }),
  modern: makeIntlTemplate({
    name: "現代雙欄履歷範本",
    tagline: "左側深色強調個人資訊與技能，右側呈現工作與專案成果",
    layoutLabel: "雙欄現代側邊欄",
    atsLabel: "適合人工快速瀏覽",
    bestFor: ["設計師 / 前端開發", "行銷與內容", "新創團隊直投"],
  }),
  "left-right": makeIntlTemplate({
    name: "左右結構履歷範本",
    tagline: "左側資訊索引搭配右側詳細經歷，一頁容納高密度履歷內容",
    layoutLabel: "左右結構雙欄",
    atsLabel: "緊湊一頁雙欄",
    bestFor: ["資深工程師 / Tech Lead", "跨職能技術管理", "顧問與架構師"],
  }),
  timeline: makeIntlTemplate({
    name: "時間軸履歷範本",
    tagline: "沿左側時間軸依序展現職涯與學業進階軌跡",
    layoutLabel: "單欄時間軸",
    atsLabel: "ATS 友善時間線",
    bestFor: ["資深開發與技術主管", "顧問與專案經理", "清晰職涯晉升軌跡"],
  }),
  elegant: makeIntlTemplate({
    name: "優雅精緻履歷範本",
    tagline: "柔和裝飾與經典襯線標題，適合金融、法務、教育與文化產業",
    layoutLabel: "單欄襯線優雅版",
    atsLabel: "ATS 友善單欄",
    bestFor: ["金融與法務", "教育與研究單位", "中高階管理職"],
  }),
  creative: makeIntlTemplate({
    name: "創意個性履歷範本",
    tagline: "醒目頁首卡片與模組區塊，突出作品集與個人品牌識別",
    layoutLabel: "模組卡片創意版式",
    atsLabel: "作品集投遞優選",
    bestFor: ["UI/UX 設計師", "品牌創意與媒體", "新媒體營運"],
  }),
  editorial: makeIntlTemplate({
    name: "雜誌畫報風 Editorial 履歷範本",
    tagline: "紙本刊物般的大字標題與分欄節奏，呈現編輯感與專業氣場",
    layoutLabel: "編輯畫報風雙欄",
    atsLabel: "出版與傳媒優選",
    bestFor: ["編輯與公關", "藝術總監與品牌策略", "人文與研究職位"],
  }),
  swiss: makeIntlTemplate({
    name: "瑞士網格 Swiss 履歷範本",
    tagline: "理性網格線與極簡字體層級，體現嚴謹系統化的工程美感",
    layoutLabel: "單欄瑞士網格",
    atsLabel: "ATS 友善單欄",
    bestFor: ["系統與前端架構師", "工業與互動設計", "德語區 / 跨國職缺"],
  }),
  "jp-shokumukeirekisho": makeIntlTemplate({
    name: "日本職務經歷書範本",
    tagline: "對應日系轉職必備的逆編年/編年體職務要約、負責業務與成果格式",
    layoutLabel: "單欄日本職務經歷書",
    atsLabel: "日系轉職標準格式",
    bestFor: ["日本中途轉職", "日商資深技術與管理", "與 JIS 履歷書連動投遞"],
  }),
  "de-lebenslauf": makeIntlTemplate({
    name: "德國 DIN 履歷（Lebenslauf）範本",
    tagline: "遵循德語區（DACH）表格式履歷規範，支援證件照、出生資訊與親筆簽名欄",
    layoutLabel: "DACH 表格式雙欄",
    atsLabel: "德國 / 瑞士 / 奧地利標準",
    bestFor: ["德國 / 瑞士 / 奧地利求職", "工程與製造業職缺", "搭配 DIN 5008 求職信"],
  }),
  "de-anschreiben": makeIntlTemplate({
    name: "德國 DIN 5008 求職信（Anschreiben）範本",
    tagline: "符合 DIN 5008 商務信函邊界與寄收件人版位，自動帶入希望薪資與到職日",
    layoutLabel: "DIN 5008 單欄信函",
    atsLabel: "DACH 完整應徵套包",
    bestFor: ["德國正式投遞必備求職信", "與 Lebenslauf 合併 PDF 套包"],
  }),
  "fr-cv": makeIntlTemplate({
    name: "法國標準 CV 範本",
    tagline: "符合法國企業習慣的現代雙欄 CV，支援 3:4 照片、駕照（Permis B）與產學節奏",
    layoutLabel: "法式現代雙欄 CV",
    atsLabel: "法國 / 法語區求職標準",
    bestFor: ["法國企業與新創求職", "Alternance / 實習申請", "搭配法式動機信"],
  }),
  "fr-lettre-motivation": makeIntlTemplate({
    name: "法國求職動機信（Lettre de motivation）範本",
    tagline: "遵循法式公文抬頭、日期地點與禮貌敬語規範，一鍵與 CV 合併匯出",
    layoutLabel: "法式標準單欄動機信",
    atsLabel: "法國完整應徵套包",
    bestFor: ["法國企業 / 大學申請動機信", "與法國 CV 合併單一 PDF"],
  }),
};

export const TEMPLATE_SEO_DE: Partial<Record<TemplateSlug, TemplateSeoContent>> = {
  classic: makeIntlTemplate({
    name: "Klassische Einspaltige Lebenslauf-Vorlage",
    tagline: "Klares einspaltiges Layout mit höchster ATS-Lesbarkeit für internationale und deutsche Bewerbungen",
    layoutLabel: "Einspaltig Standard",
    atsLabel: "Maximale ATS-Kompatibilität",
    bestFor: ["Softwareentwicklung", "Finanzen & Beratung", "Berufseinsteiger & Konzerne"],
  }),
  "jakes-latex": makeIntlTemplate({
    name: "Jake's Engineering Lebenslauf (LaTeX-Stil)",
    tagline: "Kompaktes einspaltiges Tech-Layout im LaTeX-Stil – ganz ohne LaTeX-Code im Browser bearbeiten",
    layoutLabel: "Kompakt Einspaltig (LaTeX-Stil)",
    atsLabel: "Maximale ATS-Kompatibilität",
    bestFor: ["Software Engineers", "Informatik-Studierende", "Tech-Konzerne & Start-ups"],
  }),
  "career-hybrid": makeIntlTemplate({
    name: "Quereinstieg Hybrid-Lebenslauf",
    tagline: "Stellt Kernkompetenzen und übertragbare Erfolge vor den chronologischen Werdegang",
    layoutLabel: "Einspaltig Hybrid (Skills zuerst)",
    atsLabel: "ATS-optimiert einspaltig",
    bestFor: ["Quereinsteiger", "Projektbasierte Rollen", "Produkt & Beratung"],
  }),
  minimalist: makeIntlTemplate({
    name: "Minimalistische Lebenslauf-Vorlage",
    tagline: "Viel Weißraum und ruhige Typografie für Produkt, Design und Unternehmensrollen",
    layoutLabel: "Einspaltig Minimalistisch",
    atsLabel: "Hohe ATS-Lesbarkeit",
    bestFor: ["Produktmanagement", "Design & UX", "Kaufmännische Berufe"],
  }),
  modern: makeIntlTemplate({
    name: "Moderne Zweispaltige Lebenslauf-Vorlage",
    tagline: "Kontraststarke Seitenleiste für Profil & Kenntnisse kombiniert mit klarer Berufserfahrung",
    layoutLabel: "Zweispaltig Modern",
    atsLabel: "Ideal für Direktbewerbungen",
    bestFor: ["Frontend & Design", "Marketing & Kommunikation", "Start-ups"],
  }),
  "left-right": makeIntlTemplate({
    name: "Zweispaltiger Lebenslauf (Links-Rechts)",
    tagline: "Strukturierte Aufteilung zwischen linker Orientierungsspalte und detaillierten Stationen rechts",
    layoutLabel: "Zweispaltig strukturiert",
    atsLabel: "Kompakt für eine Seite",
    bestFor: ["Senior Engineers", "Teamleads & Projektleitung", "Beratung"],
  }),
  timeline: makeIntlTemplate({
    name: "Zeitstrahl-Lebenslauf-Vorlage",
    tagline: "Zeigt Karriereentwicklung und Meilensteine entlang einer klaren vertikalen Zeitlinie",
    layoutLabel: "Einspaltig Zeitstrahl",
    atsLabel: "ATS-freundliche Chronologie",
    bestFor: ["Senior-Fachkräfte", "Projektmanagement", "Lückenlose Karriereentwicklung"],
  }),
  elegant: makeIntlTemplate({
    name: "Elegante Lebenslauf-Vorlage",
    tagline: "Feine Linien und klassische Serifenschrift für Kanzleien, Banken, Forschung und Kultur",
    layoutLabel: "Einspaltig Serifen-Design",
    atsLabel: "ATS-freundlich einspaltig",
    bestFor: ["Recht & Finanzen", "Wissenschaft & Lehre", "Führungspositionen"],
  }),
  creative: makeIntlTemplate({
    name: "Kreative Lebenslauf-Vorlage",
    tagline: "Ausdrucksstarker Kopfbereich und modulare Blöcke für Portfolios und Agenturen",
    layoutLabel: "Modulares Kreativ-Layout",
    atsLabel: "Ideal für Agenturen & Portfolios",
    bestFor: ["UI/UX Design", "Kreativdirektion", "Medien & Brand"],
  }),
  editorial: makeIntlTemplate({
    name: "Editorial-Magazin Lebenslauf-Vorlage",
    tagline: "Redaktionelle Typografie und großzügiger Satz für Medien, Verlag und Strategie",
    layoutLabel: "Zweispaltig Editorial",
    atsLabel: "Starke visuelle Wirkung",
    bestFor: ["Redaktion & PR", "Markenstrategie", "Kreativ- & Kulturbetrieb"],
  }),
  swiss: makeIntlTemplate({
    name: "Swiss-Grid Lebenslauf-Vorlage",
    tagline: "Präzise Schweizer Raster-Typografie für Architektur, Engineering und Systemdesign",
    layoutLabel: "Einspaltig Swiss Grid",
    atsLabel: "ATS-freundlich einspaltig",
    bestFor: ["Systemarchitektur", "Industrie- & Produktdesign", "DACH-Tech-Teams"],
  }),
  "jp-rirekisho": makeIntlTemplate({
    name: "Japanischer JIS-Lebenslauf (Rirekisho)",
    tagline: "Offizielles japanisches Rirekisho-Formular nach MHLW-/JIS-Standard mit Passfoto-Rahmen",
    layoutLabel: "Japanisches Tabellenformular",
    atsLabel: "Japan-Standard (JIS / MHLW)",
    bestFor: ["Bewerbungen in Japan", "Japanische Unternehmen", "Berufseinstieg & Wechsel in Japan"],
  }),
  "jp-shokumukeirekisho": makeIntlTemplate({
    name: "Japanischer Tätigkeitsnachweis (Shokumukeirekisho)",
    tagline: "Strukturierter japanischer Projekt- und Erfahrungsbericht passend zum Rirekisho",
    layoutLabel: "Einspaltig Japan-Standard",
    atsLabel: "Japanischer Karriere-Nachweis",
    bestFor: ["Fach- & Führungskräfte in Japan", "Kombi mit Rirekisho-PDF"],
  }),
  "fr-cv": makeIntlTemplate({
    name: "Französischer Lebenslauf (CV Moderne)",
    tagline: "Modernes zweispaltiges französisches CV-Format mit 3:4-Foto, Führerschein und Mobilität",
    layoutLabel: "Zweispaltig (Frankreich)",
    atsLabel: "Frankreich-Standard",
    bestFor: ["Bewerbungen in Frankreich", "Alternance & Praktika", "Französische Unternehmen"],
  }),
  "fr-lettre-motivation": makeIntlTemplate({
    name: "Französisches Motivationsschreiben (Lettre de motivation)",
    tagline: "Klassisches französisches Anschreiben mit korrekter Anrede und Grußformel für das CV-Paket",
    layoutLabel: "Einspaltig (Frankreich)",
    atsLabel: "Komplettpaket mit CV",
    bestFor: ["Bewerbungen in Frankreich", "Kombi mit französischem CV"],
  }),
};

export const TEMPLATE_SEO_FR: Partial<Record<TemplateSlug, TemplateSeoContent>> = {
  classic: makeIntlTemplate({
    name: "Modèle de CV Classique (Une colonne)",
    tagline: "Mise en page sobre à une colonne optimisée pour la lecture rapide et les logiciels ATS",
    layoutLabel: "Une colonne standard",
    atsLabel: "Compatibilité ATS maximale",
    bestFor: ["Développeurs & Ingénieurs", "Finance & Conseil", "Candidatures internationales"],
  }),
  "jakes-latex": makeIntlTemplate({
    name: "Modèle de CV Ingénieur Jake (Style LaTeX)",
    tagline: "Format technique dense inspiré de Jake's Resume, éditable dans le navigateur sans code LaTeX",
    layoutLabel: "Une colonne dense (Style LaTeX)",
    atsLabel: "Compatibilité ATS maximale",
    bestFor: ["Ingénieurs logiciel", "Étudiants & Stagiaires IT", "Grands groupes tech"],
  }),
  "career-hybrid": makeIntlTemplate({
    name: "Modèle de CV Hybride (Compétences)",
    tagline: "Met en avant vos compétences clés et réalisations transférables avant l'historique détaillé",
    layoutLabel: "Une colonne hybride",
    atsLabel: "Une colonne compatible ATS",
    bestFor: ["Reconversion professionnelle", "Chefs de projet", "Profils polyvalents"],
  }),
  minimalist: makeIntlTemplate({
    name: "Modèle de CV Minimaliste",
    tagline: "Design épuré avec respirations généreuses pour mettre votre parcours au premier plan",
    layoutLabel: "Une colonne minimaliste",
    atsLabel: "Très bonne lisibilité ATS",
    bestFor: ["Produit & Stratégie", "Design & UX", "Fonctions support"],
  }),
  modern: makeIntlTemplate({
    name: "Modèle de CV Moderne (Deux colonnes)",
    tagline: "Colonne latérale contrastée pour vos coordonnées et compétences, bloc principal dédié aux résultats",
    layoutLabel: "Deux colonnes moderne",
    atsLabel: "Idéal lecture recruteur",
    bestFor: ["Design & Développement front", "Marketing & Communication", "Start-ups"],
  }),
  "left-right": makeIntlTemplate({
    name: "Modèle de CV Structuré (Gauche-Droite)",
    tagline: "Répartition claire entre colonne de repères à gauche et expériences détaillées à droite",
    layoutLabel: "Deux colonnes structuré",
    atsLabel: "Format compact 1 page",
    bestFor: ["Profils confirmés / Tech Lead", "Management de projet", "Conseil"],
  }),
  timeline: makeIntlTemplate({
    name: "Modèle de CV Chronologique (Timeline)",
    tagline: "Retrace votre progression de poste en poste le long d'une ligne temporelle lisible",
    layoutLabel: "Une colonne chronologique",
    atsLabel: "Une colonne compatible ATS",
    bestFor: ["Profils seniors", "Gestion de programme", "Parcours évolutif"],
  }),
  elegant: makeIntlTemplate({
    name: "Modèle de CV Élégant",
    tagline: "Titres sérif classiques et filets raffinés adaptés au droit, à la finance et à l'enseignement",
    layoutLabel: "Une colonne sérif élégante",
    atsLabel: "Une colonne compatible ATS",
    bestFor: ["Droit & Finance", "Enseignement & Recherche", "Postes de direction"],
  }),
  creative: makeIntlTemplate({
    name: "Modèle de CV Créatif",
    tagline: "En-tête affirmé et blocs modulaires pensés pour les métiers de l'image et du digital",
    layoutLabel: "Mise en page créative",
    atsLabel: "Adapté portfolio & agences",
    bestFor: ["UI/UX Design", "Direction artistique", "Médias & Contenu"],
  }),
  editorial: makeIntlTemplate({
    name: "Modèle de CV Éditorial",
    tagline: "Typographie inspirée de la presse et équilibre asymétrique pour un rendu éditorial soigné",
    layoutLabel: "Deux colonnes éditorial",
    atsLabel: "Forte personnalité visuelle",
    bestFor: ["Édition & Relations presse", "Stratégie de marque", "Secteur culturel"],
  }),
  swiss: makeIntlTemplate({
    name: "Modèle de CV Grille Suisse (Swiss)",
    tagline: "Grille rigoureuse et hiérarchie typographique suisse pour profils techniques et design",
    layoutLabel: "Une colonne grille suisse",
    atsLabel: "Une colonne compatible ATS",
    bestFor: ["Architecture logicielle", "Design industriel", "Ingénierie"],
  }),
  "jp-rirekisho": makeIntlTemplate({
    name: "CV Japonais JIS (Rirekisho)",
    tagline: "Formulaire officiel japonais Rirekisho (norme MHLW/JIS) avec cadre photo et dates japonaises",
    layoutLabel: "Tableau japonais JIS",
    atsLabel: "Norme Japon (JIS / MHLW)",
    bestFor: ["Candidatures au Japon", "Entreprises japonaises", "Stages et emploi au Japon"],
  }),
  "jp-shokumukeirekisho": makeIntlTemplate({
    name: "Dossier de carrière japonais (Shokumukeirekisho)",
    tagline: "Historique détaillé des missions et compétences conforme aux attentes des recruteurs japonais",
    layoutLabel: "Une colonne Japon",
    atsLabel: "Complément du Rirekisho",
    bestFor: ["Profils expérimentés au Japon", "Pack Rirekisho + Shokumukeirekisho"],
  }),
  "de-lebenslauf": makeIntlTemplate({
    name: "CV Allemand DIN (Lebenslauf)",
    tagline: "CV tabulaire conforme aux usages DACH (Allemagne, Autriche, Suisse) avec photo et signature",
    layoutLabel: "Tableau DACH (Allemagne)",
    atsLabel: "Norme Allemagne / Suisse / Autriche",
    bestFor: ["Candidatures en Allemagne / Suisse", "Ingénierie & Industrie", "Dossier avec Anschreiben"],
  }),
  "de-anschreiben": makeIntlTemplate({
    name: "Lettre de motivation allemande (DIN 5008 Anschreiben)",
    tagline: "Lettre conforme DIN 5008 avec bloc adresse normalisé, prétentions salariales et disponibilité",
    layoutLabel: "Une colonne DIN 5008",
    atsLabel: "Dossier DACH complet",
    bestFor: ["Candidatures en Allemagne", "Fusion PDF avec Lebenslauf"],
  }),
};

export const FEATURE_SEO_ZH_HANT: Partial<Record<FeatureSlug, FeatureSeoContent>> = {
  "ats-resume-checker": makeIntlFeature({
    badge: "本機 ATS 檢測 · 100% 瀏覽器離線執行",
    title: "免費 ATS 履歷檢測與職缺關鍵字比對工具",
    lead: "直接在瀏覽器本機即時解析純文字閱讀順序、預估資歷與缺失的 JD 關鍵字，無須上傳履歷或註冊帳號。",
    ctaLabel: "立即檢測履歷",
    secondaryCtaLabel: "瀏覽履歷範本",
  }),
  "regional-application-packet": makeIntlFeature({
    badge: "日 / 德 / 法 / 美合規 · 一鍵合併投遞套包 PDF",
    title: "多國求職合規模式與一鍵投遞套包 PDF",
    lead: "一鍵切換美式無照 ATS、日本 JIS 履歷書、德國 DIN 5008 與法國 CV 規範，並自動合併求職信與證明文件為單一 PDF。",
    ctaLabel: "建立合規履歷",
    secondaryCtaLabel: "查看履歷範本",
  }),
  "ios-web-sync": makeIntlFeature({
    badge: "Web 與 iOS 跨裝置互通 · JSON 與雲端同步",
    title: "Web 瀏覽器與 iPhone App 跨端履歷同步",
    lead: "電腦精修排版、手機隨時微調與匯出，支援本機 JSON 無損互換與選配 Apple 登入加密同步。",
    ctaLabel: "開始編輯履歷",
    secondaryCtaLabel: "瀏覽履歷範本",
  }),
  "ai-resume-optimizer": makeIntlFeature({
    badge: "零幻覺 AI 潤飾 · 先隱私遮罩再改寫",
    title: "零幻覺 AI 履歷精修（Pro 會員共享額度）",
    lead: "送出前本機自動遮罩姓名、聯絡方式與公司名稱，以紅綠逐行對照審閱每條改寫，決不憑空捏造數據。",
    ctaLabel: "體驗 AI 潤飾",
    secondaryCtaLabel: "瀏覽履歷範本",
  }),
  "mcp-agent-skill": makeIntlFeature({
    badge: "MCP Server · Agent Skill · A2A · WebMCP",
    title: "MCP Server 與 Agent Skill：讓 AI 助手直連生成與健檢履歷",
    lead: "免登入 Streamable HTTP MCP（/mcp）與標準 Agent Skill（/skill.md），支援 ChatGPT、Claude Code、Cursor、Codex 直接產生履歷與 ATS 診斷。",
    ctaLabel: "開啟履歷工作台",
    secondaryCtaLabel: "瀏覽履歷範本",
  }),
};

export const FEATURE_SEO_DE: Partial<Record<FeatureSlug, FeatureSeoContent>> = {
  "ats-resume-checker": makeIntlFeature({
    badge: "Lokaler ATS-Check · 100 % im Browser",
    title: "Kostenloser ATS-Lebenslauf-Check & JD-Keyword-Abgleich",
    lead: "Prüfe Klartext-Lesereihenfolge, berechnete Berufserfahrung und fehlende Stellen-Keywords lokal ohne Upload oder Registrierung.",
    ctaLabel: "Lebenslauf jetzt prüfen",
    secondaryCtaLabel: "Vorlagen ansehen",
  }),
  "ios-web-sync": makeIntlFeature({
    badge: "Web & iOS Sync · Verlustfreier JSON-Austausch",
    title: "Lebenslauf-Sync zwischen Browser & iOS",
    lead: "Am Desktop detailliert layouten und mobil auf dem iPhone aktualisieren – per lokalem JSON-Austausch oder optionalem Cloud-Sync.",
    ctaLabel: "Im Editor starten",
    secondaryCtaLabel: "Vorlagen ansehen",
  }),
  "ai-resume-optimizer": makeIntlFeature({
    badge: "Ehrliche KI-Formulierung · Mit lokalem PII-Schutz",
    title: "KI-Formulierungshilfe ohne erfundene Zahlen",
    lead: "Maskiert persönliche Daten vor dem Versand lokal, zeigt jede Änderung im Rot/Grün-Vergleich und respektiert echte Kennzahlen.",
    ctaLabel: "KI-Optimierung testen",
    secondaryCtaLabel: "Vorlagen ansehen",
  }),
  "mcp-agent-skill": makeIntlFeature({
    badge: "MCP Server · Agent Skill · A2A · WebMCP",
    title: "MCP Server & Agent Skill für KI-gestützte Lebensläufe",
    lead: "Zustandsloser MCP-Endpunkt (/mcp) & SKILL.md für ChatGPT, Claude Code, Cursor und Codex – inkl. ATS-Prüfung, Anonymisierung und Editor-Link.",
    ctaLabel: "Editor öffnen",
    secondaryCtaLabel: "Vorlagen ansehen",
  }),
};

export const FEATURE_SEO_FR: Partial<Record<FeatureSlug, FeatureSeoContent>> = {
  "ats-resume-checker": makeIntlFeature({
    badge: "Audit ATS local · 100 % dans votre navigateur",
    title: "Vérificateur de CV ATS gratuit et analyse des mots-clés",
    lead: "Contrôlez l'ordre de lecture brut, la durée d'expérience et les mots-clés manquants de l'offre localement sans inscription.",
    ctaLabel: "Analyser mon CV",
    secondaryCtaLabel: "Voir les modèles",
  }),
  "ios-web-sync": makeIntlFeature({
    badge: "Continuité Web & iOS · Échange JSON fidèle",
    title: "Synchronisation de CV entre navigateur et iOS",
    lead: "Rédigez confortablement sur ordinateur et mettez votre CV à jour sur iPhone via JSON local ou synchronisation Apple optionnelle.",
    ctaLabel: "Ouvrir l'éditeur",
    secondaryCtaLabel: "Voir les modèles",
  }),
  "ai-resume-optimizer": makeIntlFeature({
    badge: "Optimisation IA fidèle · Anonymisation locale",
    title: "Amélioration IA du CV sans données inventées",
    lead: "Masque automatiquement vos informations personnelles en local et affiche chaque suggestion ligne par ligne avec validation manuelle.",
    ctaLabel: "Essayer l'assistant IA",
    secondaryCtaLabel: "Voir les modèles",
  }),
  "mcp-agent-skill": makeIntlFeature({
    badge: "Serveur MCP · Agent Skill · A2A · WebMCP",
    title: "Serveur MCP & Agent Skill pour créer votre CV avec l'IA",
    lead: "Point d'accès MCP sans authentification (/mcp) et SKILL.md pour ChatGPT, Claude Code, Cursor et Codex avec audit ATS et lien d'édition direct.",
    ctaLabel: "Ouvrir l'éditeur",
    secondaryCtaLabel: "Voir les modèles",
  }),
};
