import type { PublicLocale, SeoCoreLocale } from "@/i18n/config";

export interface FooterTemplateNavItem {
  id: string;
  region: "general" | "jp" | "de" | "fr";
  locales: Partial<Record<PublicLocale, { name: string }>>;
}

export interface FooterFeatureNavItem {
  slug: string;
  locales: Partial<Record<PublicLocale, { title: string }>>;
}

export interface FooterGuideNavItem {
  slug: string;
  locales: Partial<Record<PublicLocale, { title: string }>>;
}

export interface FooterSolutionNavItem {
  slug: string;
  locales: SeoCoreLocale[];
  navLabels: Partial<Record<SeoCoreLocale, string>>;
}

export const FOOTER_TEMPLATES: FooterTemplateNavItem[] = [
  {
    id: "classic",
    region: "general",
    locales: {
      zh: { name: "经典单栏简历模板" },
      "zh-hant": { name: "經典單欄英文 ATS 履歷範本" },
      en: { name: "Classic Single-Column Resume Template" },
      ja: { name: "クラシック単一カラム履歴書テンプレート" },
      de: { name: "Klassische Einspaltige Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Classique (Une colonne)" },
    },
  },
  {
    id: "jakes-latex",
    region: "general",
    locales: {
      zh: { name: "Jake 工程师 LaTeX 风格模板" },
      "zh-hant": { name: "Jake 工程師 LaTeX 風格範本" },
      en: { name: "Jake's Engineering (LaTeX Style) Resume Template" },
      ja: { name: "Jake エンジニア向け LaTeX 風テンプレート" },
      de: { name: "Jake's Engineering Lebenslauf (LaTeX-Stil)" },
      fr: { name: "Modèle de CV Ingénieur Jake (Style LaTeX)" },
    },
  },
  {
    id: "career-hybrid",
    region: "general",
    locales: {
      zh: { name: "转行技能优先混合简历模板" },
      "zh-hant": { name: "轉職技能優先混合履歷範本" },
      en: { name: "Career Change Hybrid (Skills-First) Resume Template" },
      ja: { name: "キャリアチェンジ向けスキル優先ハイブリッドテンプレート" },
      de: { name: "Quereinstieg Hybrid-Lebenslauf" },
      fr: { name: "Modèle de CV Hybride (Compétences)" },
    },
  },
  {
    id: "minimalist",
    region: "general",
    locales: {
      zh: { name: "极简留白简历模板" },
      "zh-hant": { name: "極簡留白履歷範本" },
      en: { name: "Minimalist Resume Template" },
      ja: { name: "ミニマル余白履歴書テンプレート" },
      de: { name: "Minimalistische Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Minimaliste" },
    },
  },
  {
    id: "modern",
    region: "general",
    locales: {
      zh: { name: "现代两栏简历模板" },
      "zh-hant": { name: "現代雙欄履歷範本" },
      en: { name: "Modern Two-Column Resume Template" },
      ja: { name: "モダン 2 カラム履歴書テンプレート" },
      de: { name: "Moderne Zweispaltige Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Moderne (Deux colonnes)" },
    },
  },
  {
    id: "left-right",
    region: "general",
    locales: {
      zh: { name: "左右结构简历模板" },
      "zh-hant": { name: "左右結構履歷範本" },
      en: { name: "Left-Right Split Resume Template" },
      ja: { name: "左右分割レイアウト履歴書テンプレート" },
      de: { name: "Zweispaltiger Lebenslauf (Links-Rechts)" },
      fr: { name: "Modèle de CV Structuré (Gauche-Droite)" },
    },
  },
  {
    id: "timeline",
    region: "general",
    locales: {
      zh: { name: "时间线简历模板" },
      "zh-hant": { name: "時間軸履歷範本" },
      en: { name: "Timeline Resume Template" },
      ja: { name: "タイムライン履歴書テンプレート" },
      de: { name: "Zeitstrahl-Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Chronologique (Timeline)" },
    },
  },
  {
    id: "elegant",
    region: "general",
    locales: {
      zh: { name: "优雅精致简历模板" },
      "zh-hant": { name: "優雅精緻履歷範本" },
      en: { name: "Elegant Resume Template" },
      ja: { name: "エレガント履歴書テンプレート" },
      de: { name: "Elegante Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Élégant" },
    },
  },
  {
    id: "creative",
    region: "general",
    locales: {
      zh: { name: "创意个性简历模板" },
      "zh-hant": { name: "創意個性履歷範本" },
      en: { name: "Creative Resume Template" },
      ja: { name: "クリエイティブ履歴書テンプレート" },
      de: { name: "Kreative Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Créatif" },
    },
  },
  {
    id: "editorial",
    region: "general",
    locales: {
      zh: { name: "画报风 Editorial 简历模板" },
      "zh-hant": { name: "雜誌畫報風 Editorial 履歷範本" },
      en: { name: "Editorial Magazine Resume Template" },
      ja: { name: "エディトリアル雑誌風履歴書テンプレート" },
      de: { name: "Editorial-Magazin Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Éditorial" },
    },
  },
  {
    id: "swiss",
    region: "general",
    locales: {
      zh: { name: "瑞士美学 Swiss 简历模板" },
      "zh-hant": { name: "瑞士網格 Swiss 履歷範本" },
      en: { name: "Swiss Grid Resume Template" },
      ja: { name: "スイスグリッド履歴書テンプレート" },
      de: { name: "Swiss-Grid Lebenslauf-Vorlage" },
      fr: { name: "Modèle de CV Grille Suisse (Swiss)" },
    },
  },
  {
    id: "jp-rirekisho",
    region: "jp",
    locales: {
      zh: { name: "日本 JIS 履歴書模板" },
      "zh-hant": { name: "日本 JIS 履歷書範本（和曆・證件照）" },
      en: { name: "Japanese JIS Rirekisho Template" },
      ja: { name: "厚生労働省様式例 履歴書テンプレート" },
      de: { name: "Japanischer JIS-Lebenslauf (Rirekisho)" },
      fr: { name: "CV Japonais JIS (Rirekisho)" },
    },
  },
  {
    id: "jp-shokumukeirekisho",
    region: "jp",
    locales: {
      zh: { name: "日本職務経歴書模板" },
      "zh-hant": { name: "日本職務經歷書範本" },
      en: { name: "Japanese Shokumukeirekisho Template" },
      ja: { name: "職務経歴書テンプレート" },
      de: { name: "Japanischer Tätigkeitsnachweis (Shokumukeirekisho)" },
      fr: { name: "Dossier de carrière japonais (Shokumukeirekisho)" },
    },
  },
  {
    id: "de-lebenslauf",
    region: "de",
    locales: {
      zh: { name: "德国 DIN 履历（Lebenslauf）模板" },
      "zh-hant": { name: "德國 DIN 履歷（Lebenslauf）範本" },
      en: { name: "German Lebenslauf Template (DACH)" },
      ja: { name: "ドイツ DIN 規格履歴書（Lebenslauf）テンプレート" },
      de: { name: "Tabellarischer Lebenslauf (DACH)" },
      fr: { name: "CV Allemand DIN (Lebenslauf)" },
    },
  },
  {
    id: "de-anschreiben",
    region: "de",
    locales: {
      zh: { name: "德国 DIN 5008 求职信（Anschreiben）模板" },
      "zh-hant": { name: "德國 DIN 5008 求職信（Anschreiben）範本" },
      en: { name: "German DIN 5008 Anschreiben Template" },
      ja: { name: "ドイツ DIN 5008 志望動機書（Anschreiben）テンプレート" },
      de: { name: "DIN 5008 Anschreiben-Vorlage" },
      fr: { name: "Lettre de motivation allemande (DIN 5008 Anschreiben)" },
    },
  },
  {
    id: "fr-cv",
    region: "fr",
    locales: {
      zh: { name: "法国标准 CV 模板" },
      "zh-hant": { name: "法國標準 CV 範本" },
      en: { name: "French CV Template (Modern France)" },
      ja: { name: "フランス標準 CV（CV Moderne）テンプレート" },
      de: { name: "Französischer Lebenslauf (CV Moderne)" },
      fr: { name: "Modèle de CV Français Moderne" },
    },
  },
  {
    id: "fr-lettre-motivation",
    region: "fr",
    locales: {
      zh: { name: "法国求职动机信（Lettre de motivation）模板" },
      "zh-hant": { name: "法國求職動機信（Lettre de motivation）範本" },
      en: { name: "French Lettre de motivation Template" },
      ja: { name: "フランス志望動機書（Lettre de motivation）テンプレート" },
      de: { name: "Französisches Motivationsschreiben (Lettre de motivation)" },
      fr: { name: "Modèle Lettre de motivation" },
    },
  },
];

export const FOOTER_FEATURES: FooterFeatureNavItem[] = [
  {
    slug: "ats-resume-checker",
    locales: {
      zh: { title: "免费 ATS 简历体检与 JD 关键词匹配检测（免登录本地运行）" },
      "zh-hant": { title: "免費 ATS 履歷檢測與職缺關鍵字比對工具" },
      en: { title: "Free ATS Resume Checker & Job Description Keyword Matcher" },
      ja: { title: "無料 ATS 履歴書診断＆求人票（JD）キーワード照合" },
      de: { title: "Kostenloser ATS-Lebenslauf-Check & JD-Keyword-Abgleich" },
      fr: { title: "Vérificateur de CV ATS gratuit et analyse des mots-clés" },
    },
  },
  {
    slug: "regional-application-packet",
    locales: {
      zh: { title: "美/日/德/法多国求职合规模式与一键投递套包 PDF" },
      "zh-hant": { title: "多國求職合規模式與一鍵投遞套包 PDF" },
      en: { title: "Regional Compliance Modes & One-Click Application Packet PDF" },
      ja: { title: "厚生労働省様式例・米国 ATS・ドイツ DIN・フランス CV 準拠出力" },
      de: { title: "Regionale Normen & komplette Bewerbungsmappe als ein PDF" },
      fr: { title: "Normes régionales et Dossier de candidature PDF en un clic" },
    },
  },
  {
    slug: "ios-web-sync",
    locales: {
      zh: { title: "Web 浏览器与 iPhone App 跨端同步（JSON 互通 & Apple 登录）" },
      "zh-hant": { title: "Web 瀏覽器與 iPhone App 跨端履歷同步" },
      en: { title: "Cross-Device Resume Sync Between Browser and iOS" },
      ja: { title: "iPhoneアプリとPCブラウザの履歴書同期（買い切りPro対応）" },
      de: { title: "Lebenslauf-Sync zwischen Browser & iOS" },
      fr: { title: "Synchronisation de CV entre navigateur et iOS" },
    },
  },
  {
    slug: "ai-resume-optimizer",
    locales: {
      zh: { title: "零幻觉 AI 简历精修（Pro 会员共享额度）" },
      "zh-hant": { title: "零幻覺 AI 履歷精修（Pro 會員共享額度）" },
      en: { title: "Honest AI Bullet Polish (Included with Pro)" },
      ja: { title: "個人情報マスク対応 AI 履歴書・職務経歴書添削（買い切り Pro）" },
      de: { title: "KI-Formulierungshilfe ohne erfundene Zahlen" },
      fr: { title: "Amélioration IA du CV sans données inventées" },
    },
  },
  {
    slug: "free-no-login-resume",
    locales: {
      zh: { title: "真正免费、免登录、无水印的在线简历制作工具" },
      "zh-hant": { title: "免登入、無浮水印、無訂閱的免費履歷產生器" },
      en: { title: "Truly Free, No-Sign-Up Online Resume Builder" },
      ja: { title: "登録不要・営業電話なしの無料履歴書作成ツール" },
      de: { title: "Kostenloser Lebenslauf-Editor ohne Anmeldung & ohne Abo" },
      fr: { title: "Créateur de CV gratuit sans inscription ni filigrane" },
    },
  },
  {
    slug: "mcp-agent-skill",
    locales: {
      zh: { title: "MCP Server 与 Agent Skill：让 AI 助手直连生成与体检简历" },
      "zh-hant": { title: "MCP Server 與 Agent Skill：讓 AI 助手直連生成與健檢履歷" },
      en: { title: "MCP Server & Agent Skill for AI Resume Building" },
      ja: { title: "MCP Server・Agent Skill 連携で AI エージェントから履歴書を直接生成" },
      de: { title: "MCP Server & Agent Skill für KI-gestützte Lebensläufe" },
      fr: { title: "Serveur MCP & Agent Skill pour créer votre CV avec l'IA" },
    },
  },
];

export const FOOTER_GUIDES: FooterGuideNavItem[] = [
  {
    slug: "ats-resume-guide",
    locales: {
      zh: { title: "ATS 简历筛选系统避坑指南：怎么排版才不会被机器误杀？" },
      "zh-hant": { title: "台灣外商與香港見工 ATS 英文履歷避坑指南" },
      en: { title: "ATS Resume Guide: How to Format Your PDF So Scanners Read It Cleanly" },
      ja: { title: "ATS 履歴書対策ガイド：採用管理システムに正しく読まれる PDF の作り方" },
    },
  },
  {
    slug: "star-method-resume",
    locales: {
      zh: { title: "STAR 法则写工作与项目经历：附真实前后改写范例" },
      en: { title: "How to Write STAR Method Resume Bullets (With Before & After Examples)" },
      ja: { title: "STAR 法で書く職務経歴書：業務の羅列を定量成果に変える実例集" },
    },
  },
  {
    slug: "fresh-graduate-resume",
    locales: {
      zh: { title: "应届生 / 校招没大厂实习怎么写简历？一页高分结构示范" },
      en: { title: "New Grad Resume Guide: How to Stand Out With Limited Work Experience" },
      ja: { title: "新卒・インターン経験が少ない学生向け履歴書の書き方と 1 ページ構成" },
    },
  },
  {
    slug: "tech-developer-resume",
    locales: {
      zh: { title: "程序员 / 软件工程师简历写作与排版实战指南" },
      en: { title: "Software Engineer Resume Guide: Architecture, Metrics & Clean Layout" },
      ja: { title: "ソフトウェアエンジニア職務経歴書・技術レジュメ実践ガイド" },
    },
  },
  {
    slug: "resume-pdf-export-tips",
    locales: {
      zh: { title: "简历导出 PDF 排版错乱、字体模糊、文件过大怎么办？" },
      en: { title: "Fixing Resume PDF Export Issues: Blurry Text, Awkward Page Breaks & Large Files" },
      ja: { title: "履歴書 PDF の文字ぼやけ・改ページ崩れ・ファイル容量過大を直すチェックリスト" },
    },
  },
  {
    slug: "jis-rirekisho-guide",
    locales: {
      zh: { title: "日本 JIS 履歴書与職務経歴書写法指南：日期、证件照与 PDF 导出规范" },
      en: { title: "Japanese Rirekisho & Shokumukeirekisho Guide: JIS Rules, Dates & Photos" },
      ja: { title: "厚生労働省様式例 履歴書と職務経歴書の正しい書き方ガイド" },
    },
  },
  {
    slug: "jis-vs-mhlw",
    locales: {
      ja: { title: "JIS規格履歴書は廃止？厚生労働省様式例との違い・性別欄・通勤時間の最新ルール" },
    },
  },
  {
    slug: "convenience-store-print",
    locales: {
      ja: { title: "スマホ履歴書をコンビニで20円〜印刷する完全ガイド（セブン・ファミマ・ローソン）" },
    },
  },
  {
    slug: "safe-resume-tool-comparison",
    locales: {
      ja: { title: "無料履歴書作成ツールの安全な選び方｜営業電話・海外自動課金を避ける4基準" },
    },
  },
  {
    slug: "foreigner-rirekisho-guide",
    locales: {
      ja: { title: "在日外国人向け履歴書・職務経歴書の書き方｜在留資格・JLPT・通称名完全ガイド" },
    },
  },
  {
    slug: "ai-resume-natural",
    locales: {
      ja: { title: "AIで作った履歴書・職務経歴書はバレる？採用担当に響く自然な添削・個人情報マスク術" },
    },
  },
  {
    slug: "resume-size-a4-b5",
    locales: {
      ja: { title: "履歴書のサイズ A4・B5・A3・B4 の違いと封筒（角形2号・3号）の選び方" },
    },
  },
];

export const FOOTER_SOLUTIONS: FooterSolutionNavItem[] = [
  {
    slug: "student-resume",
    locales: ["zh", "en", "ja"],
    navLabels: { zh: "应届生简历", en: "Student Resume", ja: "新卒・学生向け履歴書" },
  },
  {
    slug: "developer-resume",
    locales: ["zh", "en", "ja"],
    navLabels: { zh: "程序员简历", en: "Developer Resume", ja: "エンジニア職務経歴書" },
  },
  {
    slug: "examples",
    locales: ["zh", "en", "ja"],
    navLabels: { zh: "优秀简历案例", en: "Resume Examples", ja: "職種別サンプル 10 選" },
  },
  {
    slug: "resume-builder",
    locales: ["en"],
    navLabels: { en: "Resume Builder" },
  },
  {
    slug: "cv-maker",
    locales: ["en"],
    navLabels: { en: "CV Maker" },
  },
  {
    slug: "free-ats-tools",
    locales: ["en"],
    navLabels: { en: "Free ATS & PDF Tools" },
  },
  {
    slug: "zety-alternative",
    locales: ["en"],
    navLabels: { en: "Zety Alternative" },
  },
  {
    slug: "resume-io-alternative",
    locales: ["en"],
    navLabels: { en: "Resume.io Alternative" },
  },
  {
    slug: "canva-resume-ats",
    locales: ["en"],
    navLabels: { en: "Canva ATS Fix" },
  },
];

export const FOOTER_REGIONAL_LABELS: Partial<
  Record<
    "fr" | "de" | "zh-hant",
    {
      guides: Record<string, string>;
      solutions: Record<string, string>;
    }
  >
> = {
  "zh-hant": {
    guides: {
      "resume-pdf-export-tips": "履歷匯出 PDF 排版錯亂、字體模糊與檔案過大排解",
    },
    solutions: {
      "student-resume": "應屆生履歷範本與寫法",
      "developer-resume": "軟體工程師履歷專區",
      examples: "各職務精選履歷範例",
    },
  },
  fr: {
    guides: {
      "ats-resume-guide": "Guide CV ATS : formater un PDF lisible",
      "resume-pdf-export-tips": "Conseils d'export PDF de CV",
    },
    solutions: {
      "student-resume": "CV Étudiant & Jeune diplômé",
      "developer-resume": "CV Développeur & Ingénieur",
      examples: "Exemples de CV par métier",
    },
  },
  de: {
    guides: {
      "ats-resume-guide": "ATS-Lebenslauf-Leitfaden für PDF-Exports",
      "resume-pdf-export-tips": "PDF-Export-Tipps für Bewerbungen",
    },
    solutions: {
      "student-resume": "Lebenslauf für Studierende & Absolventen",
      "developer-resume": "Lebenslauf für Softwareentwickler",
      examples: "Lebenslauf-Beispiele nach Beruf",
    },
  },
};
