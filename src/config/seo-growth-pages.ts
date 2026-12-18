import type { PublicLocale } from "@/i18n/config";

export interface GrowthComparisonRow {
  feature: string;
  easyResume: string;
  competitor: string;
}

export interface GrowthSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GrowthFaq {
  question: string;
  answer: string;
}

export interface GrowthLandingPageConfig {
  slug: string;
  locale: PublicLocale;
  routePath: string;
  badge: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  directAnswer: string;
  updatedAt: string;
  ctaLabel: string;
  ctaHref: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  embeddedTool?: "ats-parser" | "canva-rescue" | "anonymizer";
  comparison?: {
    title: string;
    competitorName: string;
    rows: GrowthComparisonRow[];
  };
  sections: GrowthSection[];
  faqs: GrowthFaq[];
}

export const GROWTH_LANDING_PAGES: GrowthLandingPageConfig[] = [
  // 1. /en/ats-parser-preview
  {
    slug: "ats-parser-preview",
    locale: "en",
    routePath: "/en/ats-parser-preview",
    badge: "Free Local ATS Tool",
    title: "Free ATS Resume Parser Preview — See Exactly What ATS Reads",
    seoTitle: "Free ATS Resume Parser Preview (Local PDF) | EasyResume",
    seoDescription:
      "Upload any resume PDF in your browser to compare your layout against the exact raw text ATS parsers extract, catching Canva columns and kerning bugs.",
    keywords: [
      "see how ats reads my resume",
      "free ats resume checker no sign up",
      "ats parser preview",
      "test resume pdf text extraction",
    ],
    directAnswer:
      "Most online ATS checkers output an arbitrary score that varies by 30 points across tools. EasyResume's local ATS Parser Preview extracts the exact raw linear text stream from your PDF directly inside your browser (zero server upload) so you can verify reading order, contact fields, and file size before submitting to Workday, Greenhouse, or Lever.",
    updatedAt: "2026-12-14",
    ctaLabel: "Open Free ATS Editor",
    ctaHref: "/app/dashboard/resumes?template=classic",
    embeddedTool: "ats-parser",
    sections: [
      {
        heading: "Why Raw Text Extraction Beats Arbitrary ATS Scores",
        paragraphs: [
          "Recruiters and hiring managers repeatedly confirm that there is no universal 'ATS score' that auto-rejects candidates. What actually breaks applications is garbled parsing: multi-column text boxes interleaving job titles with dates, decorative Canva graphics flattening text into an unreadable image, or broken font kerning splitting keywords apart.",
          "Inspecting the exact extracted text side by side with your PDF gives you immediate, deterministic truth in 5 seconds — with zero account creation and zero paywalls.",
        ],
      },
      {
        heading: "6 Parsing Red Flags Checked Automatically",
        paragraphs: [
          "Every local scan inspects your PDF metadata, text coordinates, and file size against real enterprise recruiting portal constraints.",
        ],
        bullets: [
          "Image-only / flattened PDF detection (flags files with <80 extractable characters)",
          "Multi-column row interleaving & Canva/Figma/Pages producer detection",
          "Broken letter-spacing / kerning checks (e.g. 'E x p e r i e n c e')",
          "File size verification against 500 KB best practice and Japan's strict 2 MB upload cap",
          "Plain-text email and phone extraction check",
          "One-click conversion into a clean, single-column ATS vector PDF + editable DOCX",
        ],
      },
    ],
    faqs: [
      {
        question: "Does this ATS parser upload my resume to a server?",
        answer:
          "No. Parsing runs 100% locally inside your browser using pdfjs-dist. Your PDF never leaves your device.",
      },
      {
        question: "Can I fix a broken Canva resume right after testing?",
        answer:
          "Yes. Click 'Reconstruct Clean ATS Resume' below your scan results to import the extracted text into EasyResume's single-column Classic or Jake's Engineering template and export a clean vector PDF or .docx for free.",
      },
    ],
  },

  // 2. /en/canva-to-ats-resume
  {
    slug: "canva-to-ats-resume",
    locale: "en",
    routePath: "/en/canva-to-ats-resume",
    badge: "Canva PDF Rescue",
    title: "Convert Your Canva Resume PDF to an ATS-Friendly Layout (Free)",
    seoTitle: "Convert Canva Resume PDF to ATS Friendly | EasyResume",
    seoDescription:
      "Canva resumes often break Workday and Greenhouse ATS parsing with text boxes. Inspect your Canva PDF locally and rebuild a clean single-column resume.",
    keywords: [
      "convert canva resume to ats friendly",
      "canva resume ats problem",
      "fix canva resume pdf parsing",
      "canva to ats converter free",
    ],
    directAnswer:
      "Canva is built for graphic design, not linear document parsing: its free-floating text boxes, sidebars, icons, and heavy vector layers often scramble job history when uploaded to Workday, Taleo, or Greenhouse. Upload your Canva PDF below to inspect what ATS actually sees, then convert it in one click into a clean single-column ATS PDF and editable Word (.docx) file — 100% free and local.",
    updatedAt: "2026-12-14",
    ctaLabel: "Import PDF in Workbench",
    ctaHref: "/app/dashboard/resumes?action=import",
    embeddedTool: "canva-rescue",
    comparison: {
      title: "Canva Resume vs. EasyResume ATS Single-Column",
      competitorName: "Canva Resume",
      rows: [
        { feature: "ATS linear text order", easyResume: "100% single-column linear stream", competitor: "Text boxes & columns often scramble" },
        { feature: "Editable Word (.docx) export", easyResume: "Free native .docx + vector PDF", competitor: "No native ATS .docx export" },
        { feature: "Auto-Fit 1-Page / 2-Page", easyResume: "Built-in smart Auto-Fit", competitor: "Manual box resizing on every edit" },
        { feature: "Local JD keyword + De-AI check", easyResume: "Free & unlimited in browser", competitor: "None" },
        { feature: "Account required", easyResume: "No sign-up needed", competitor: "Account mandatory" },
      ],
    },
    sections: [
      {
        heading: "Why Canva Resumes Silently Fail Corporate ATS Portals",
        paragraphs: [
          "When you drag text boxes onto a Canva canvas, the PDF stream stores fragments in layer order rather than top-to-bottom reading order. Recruiters who open your auto-parsed Workday profile see skills merged into job titles or missing dates.",
          "Switching to a clean single-column template preserves visual polish while guaranteeing clean parsing and compact file sizes under 300 KB.",
        ],
      },
    ],
    faqs: [
      {
        question: "Will I have to retype my entire Canva resume from scratch?",
        answer:
          "No. Upload your Canva PDF above, review the extracted text, click 'Reconstruct Clean ATS Resume', calibrate any fields, and export a clean PDF and .docx in under a minute.",
      },
      {
        question: "Is there any watermark or hidden subscription?",
        answer:
          "Never. All 17 templates, local ATS inspection, vector PDF export, and .docx export are free with zero watermark and no account required.",
      },
    ],
  },

  // 3. /en/no-sign-up-resume-builder
  {
    slug: "no-sign-up-resume-builder",
    locale: "en",
    routePath: "/en/no-sign-up-resume-builder",
    badge: "Zero Account · Zero Paywall",
    title: "Free Resume Builder With No Sign-Up, No Watermark & Instant PDF",
    seoTitle: "Free Resume Builder: No Sign-Up, Free PDF | EasyResume",
    seoDescription:
      "Build and download an ATS-safe resume PDF or Word .docx with no account or download paywall. Includes 17 free templates and local-first privacy.",
    keywords: [
      "free resume builder no sign up",
      "free resume builder pdf download without payment",
      "resume builder no watermark no subscription",
      "offline resume builder local storage",
    ],
    directAnswer:
      "EasyResume lets you build, customize, and export unlimited watermark-free PDF and editable Word (.docx) resumes right in your browser with zero account creation, zero credit card trials, and 100% local-first privacy. All 17 ATS and international templates (US, UK, Germany DIN, Japan JIS, France CV) are unlocked from the first click.",
    updatedAt: "2026-12-14",
    ctaLabel: "Start Building Now (No Login)",
    ctaHref: "/app/dashboard/resumes",
    secondaryCtaLabel: "Test Existing PDF in ATS Parser",
    secondaryCtaHref: "/en/ats-parser-preview",
    comparison: {
      title: "EasyResume vs. Typical 'Free' Subscription Builders",
      competitorName: "Trial-Trap Builders (Zety / Resume.io)",
      rows: [
        { feature: "Sign-up before editing or export", easyResume: "None required", competitor: "Account & email required" },
        { feature: "Free PDF download", easyResume: "Unlimited watermark-free vector PDF + .docx", competitor: "Plain TXT only; PDF locked behind $1.95–$2.95 trial" },
        { feature: "Auto-renew monthly fee", easyResume: "$0 — never auto-renews", competitor: "$23.95–$29.95 every 4 weeks" },
        { feature: "Data storage", easyResume: "100% local in browser + ZIP backup", competitor: "Stored on third-party servers" },
        { feature: "Local ATS & JD matcher", easyResume: "Unlimited & free", competitor: "Metered or paywalled" },
      ],
    },
    sections: [
      {
        heading: "No Sunk-Cost Download Paywalls — Ever",
        paragraphs: [
          "The #1 complaint from job seekers on Reddit and Trustpilot is spending an hour formatting a resume only to be handed a plain-text download unless they enter a credit card for an auto-renewing trial.",
          "With EasyResume, exporting vector PDF, editable .docx, Markdown, JSON, and multi-document Application Packets is permanently free with zero watermarks.",
        ],
      },
    ],
    faqs: [
      {
        question: "How does my resume stay saved if I don't create an account?",
        answer:
          "Your resumes are stored automatically in your browser's local storage, work offline via PWA caching, and can be exported anytime as a single ZIP backup or synced to a local desktop folder.",
      },
    ],
  },

  // 4. /en/one-time-payment-resume-builder
  {
    slug: "one-time-payment-resume-builder",
    locale: "en",
    routePath: "/en/one-time-payment-resume-builder",
    badge: "Anti-Subscription",
    title: "Resume Builder With Zero Subscriptions — Free Forever Core + Transparent Buy-Once Pro",
    seoTitle: "No-Subscription Resume Builder (Free Core) | EasyResume",
    seoDescription:
      "Job searching lasts a few months, not forever. EasyResume offers free watermark-free PDF and DOCX exports with zero subscriptions or auto-renewals.",
    keywords: [
      "resume builder one time payment no subscription",
      "resume builder no monthly fee",
      "anti subscription resume builder",
      "no auto renew resume maker",
    ],
    directAnswer:
      "Most commercial resume sites charge $75–$150 over a typical 3-month job search through recurring subscriptions or 14-day trials that auto-bill every 4 weeks. EasyResume completely rejects recurring billing: all 17 templates, local ATS & JD checks, PDF/DOCX export, and multi-version diffing are free forever, and optional Pro cloud sync/AI uses a single one-time unlock with zero auto-renewal.",
    updatedAt: "2026-12-14",
    ctaLabel: "Use Free Forever Editor",
    ctaHref: "/app/dashboard/resumes",
    comparison: {
      title: "3-Month Job Search Real Cost Comparison (2026)",
      competitorName: "Mainstream SaaS Builders",
      rows: [
        { feature: "EasyResume (Core PDF + DOCX + ATS)", easyResume: "$0 forever (no card, no watermark)", competitor: "$74.80–$92.80 (Resume.io / Zety / Resume Genius)" },
        { feature: "Jobscan / Resume Worded / Huntr (3 mos)", easyResume: "Free unlimited local JD match + De-AI check", competitor: "$89.95–$149.85 / 3 months" },
        { feature: "Auto-renewal trap risk", easyResume: "0% — no recurring subscription exists", competitor: "High (28-day auto-billing complaints)" },
        { feature: "International compliance (US/DE/JP/FR)", easyResume: "All 4 standards + Application Packet built in", competitor: "US-only single standard" },
      ],
    },
    sections: [
      {
        heading: "Built for Episodic Job Searches, Not SaaS Lock-In",
        paragraphs: [
          "You should never have to cancel a credit card because you forgot to turn off a $29.95/4-week resume subscription after landing a job. EasyResume's local-first architecture keeps marginal server costs near zero so core editing, PDF/DOCX exports, and ATS checks stay genuinely free.",
        ],
      },
    ],
    faqs: [
      {
        question: "Will EasyResume ever charge my card automatically?",
        answer:
          "No. EasyResume has zero recurring subscriptions and never asks for a credit card to edit or download your resume.",
      },
    ],
  },

  // 5. /en/japanese-resume-builder
  {
    slug: "japanese-resume-builder",
    locale: "en",
    routePath: "/en/japanese-resume-builder",
    badge: "English UI → Japan JIS Standard",
    title: "Japanese Resume Builder in English (JIS Rirekisho & Shokumukeirekisho)",
    seoTitle: "Japanese Resume Builder in English (JIS) | EasyResume",
    seoDescription:
      "Create Japanese JIS Rirekisho (履歴書) and Shokumukeirekisho (職務経歴書) from an English UI with auto Wareki era dates, 3:4 ID photo crop, and <2MB PDF.",
    keywords: [
      "japanese resume builder in english",
      "rirekisho template generator online free",
      "shokumukeirekisho template english to japanese",
      "bilingual resume builder english japanese",
    ],
    directAnswer:
      "Applying to jobs in Japan as an international engineer or bilingual professional requires two strict documents — a JIS Rirekisho (履歴書) and a Shokumukeirekisho (職務経歴書) — plus an ATS English CV for foreign firms. EasyResume lets you enter your profile once in English or Japanese, auto-calculates Wareki era dates and school timelines, exports both Japanese documents as a linked <2MB PDF packet, and translates between English ATS and Japanese JIS.",
    updatedAt: "2026-12-14",
    ctaLabel: "Create JIS Rirekisho Now",
    ctaHref: "/app/dashboard/resumes?template=jp-rirekisho",
    secondaryCtaLabel: "Create Shokumukeirekisho",
    secondaryCtaHref: "/app/dashboard/resumes?template=jp-shokumukeirekisho",
    sections: [
      {
        heading: "One Profile → Rirekisho, Shokumukeirekisho & English ATS CV",
        paragraphs: [
          "Unlike static Word/Excel templates or Japanese portals that force you to retype your education and career history twice (and bombard you with recruiter phone calls), EasyResume uses a single local data model.",
          "Switch seamlessly between JIS Rirekisho (with MHLW gender-optional preset, Furigana, nearest station, commute time, and 3:4 photo cropping) and Shokumukeirekisho, or export both merged into one lightweight PDF under Japan's 2 MB application limit.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does it automatically convert Western years into Japanese Wareki (Reiwa/Heisei)?",
        answer:
          "Yes. Toggle Seireki/Wareki mode and EasyResume formats birthdates, education, and employment dates accurately, including automatic age calculation and Japanese school timeline helper.",
      },
      {
        question: "Can I print the exported PDF at 7-Eleven, Lawson, or FamilyMart?",
        answer:
          "Yes. Export a standard A4 PDF under 2 MB and print directly via Network Print / PrintSmash at any Japanese convenience store.",
      },
    ],
  },

  // 6. /en/german-lebenslauf-builder
  {
    slug: "german-lebenslauf-builder",
    locale: "en",
    routePath: "/en/german-lebenslauf-builder",
    badge: "English UI → German DIN Standard",
    title: "German CV (Lebenslauf) & DIN 5008 Cover Letter Builder in English",
    seoTitle: "German Lebenslauf Builder in English (DIN) | EasyResume",
    seoDescription:
      "Build a German Tabellarischer Lebenslauf, DIN 5008 Anschreiben, optional Deckblatt, and merged Bewerbungsmappe PDF from an English UI — 100% locally.",
    keywords: [
      "german cv lebenslauf builder in english",
      "eu blue card german resume format",
      "din 5008 anschreiben generator english ui",
      "bewerbungsmappe pdf merger",
    ],
    directAnswer:
      "International candidates applying in Germany, Austria, or Switzerland (EU Blue Card, IT engineers, Werkstudent) are frequently rejected when submitting US-style resumes. EasyResume gives you an English UI that outputs an authentic German Tabellarischer Lebenslauf (3:4 portrait crop, DD.MM.YYYY dates, CEFR languages, handwritten signature), a linked DIN 5008 Anschreiben, optional Deckblatt cover page, and a single merged Bewerbungsmappe PDF with certificates.",
    updatedAt: "2026-12-14",
    ctaLabel: "Build German Lebenslauf",
    ctaHref: "/app/dashboard/resumes?template=de-lebenslauf",
    secondaryCtaLabel: "Build DIN 5008 Anschreiben",
    secondaryCtaHref: "/app/dashboard/resumes?template=de-anschreiben",
    sections: [
      {
        heading: "Complete German Bewerbungsmappe in One Click",
        paragraphs: [
          "German hiring managers expect a single, neatly ordered PDF packet: optional Deckblatt (cover sheet) → DIN 5008 Anschreiben (with salary expectation & earliest start date) → Tabellarischer Lebenslauf (with signature & city/date) → Arbeitszeugnisse & degree certificates.",
          "EasyResume shares your profile across all documents and merges them into one GDPR-compliant, locally generated PDF with zero subscription traps (kein Abo).",
        ],
      },
    ],
    faqs: [
      {
        question: "Is my personal data GDPR-compliant?",
        answer:
          "Yes. By default EasyResume runs 100% locally in your browser without creating an account or uploading your Lebenslauf, photo, or certificates to any external server.",
      },
    ],
  },

  // 7. /de/lebenslauf-ohne-abo
  {
    slug: "lebenslauf-ohne-abo",
    locale: "de",
    routePath: "/de/lebenslauf-ohne-abo",
    badge: "Kein Abo · 100 % DSGVO-lokal",
    title: "Lebenslauf erstellen kostenlos & ohne Abo-Falle (DIN 5008 + Bewerbungsmappe PDF)",
    seoTitle: "Lebenslauf ohne Abo & Anmeldung (PDF) | EasyResume",
    seoDescription:
      "Tabellarischer Lebenslauf, DIN 5008 Anschreiben, optionales Deckblatt, elektronische Unterschrift & Zeugnisse als eine Bewerbungsmappe-PDF — 100 % lokal.",
    keywords: [
      "lebenslauf erstellen ohne abo",
      "lebenslauf erstellen kostenlos ohne anmeldung",
      "anschreiben din 5008 generator kostenlos",
      "bewerbung als eine pdf zusammenfügen",
      "lebenslauf dsgvo konform offline erstellen",
    ],
    directAnswer:
      "Schluss mit 2,50-€-Testphasen, die sich heimlich in 29,95-€-Abos verwandeln: Mit EasyResume erstellen Sie Ihren tabellarischen Lebenslauf, Ihr DIN-5008-Anschreiben, ein optionales Deckblatt und eine komplette Bewerbungsmappe inklusive Zeugnissen als ein einziges PDF — dauerhaft kostenlos, ohne Anmeldung, ohne Wasserzeichen und 100 % lokal im Browser (DSGVO-konform).",
    updatedAt: "2026-12-14",
    ctaLabel: "Lebenslauf ohne Abo starten",
    ctaHref: "/app/dashboard/resumes?template=de-lebenslauf",
    secondaryCtaLabel: "DIN 5008 Anschreiben erstellen",
    secondaryCtaHref: "/app/dashboard/resumes?template=de-anschreiben",
    comparison: {
      title: "EasyResume vs. Abo-Fallen-Portale (DACH)",
      competitorName: "Klassische Abo-Generatoren",
      rows: [
        { feature: "Verstecktes Abo / automatische Verlängerung", easyResume: "Garantiert keins (0 € Kernfunktionen)", competitor: "Oft 1,95–2,95 € Test → 24–30 € alle 4 Wochen" },
        { feature: "Anmeldung / Account-Pflicht", easyResume: "Keine Anmeldung nötig", competitor: "E-Mail & Registrierung Pflicht" },
        { feature: "DIN 5008 Anschreiben + Deckblatt + Zeugnisse", easyResume: "Alles verknüpft als 1 Bewerbungsmappe-PDF", competitor: "Oft nur US-Lebenslauf ohne DIN 5008" },
        { feature: "Datenschutz (DSGVO)", easyResume: "100 % lokale Verarbeitung im Browser", competitor: "Speicherung auf externen Cloud-Servern" },
        { feature: "Exportformate", easyResume: "PDF, Bewerbungsmappe-PDF, Word (.docx), JSON", competitor: "Kostenlos oft nur TXT ohne Layout" },
      ],
    },
    sections: [
      {
        heading: "Alles für die deutsche & Schweizer Bewerbung (DACH-Standard)",
        paragraphs: [
          "Laden Sie Ihr Bewerbungsfoto lokal zu, schneiden Sie es direkt im 3:4-Format zu, zeichnen Sie Ihre Unterschrift auf dem digitalen Signaturpad und verknüpfen Sie Lebenslauf, DIN-5008-Anschreiben (inkl. Gehaltsvorstellung & Eintrittstermin) sowie Zeugnisse zu einer einzigen Bewerbungsmappe-PDF.",
        ],
      },
    ],
    faqs: [
      {
        question: "Entsteht wirklich kein Abo nach dem PDF-Download?",
        answer:
          "Nein. Sie müssen weder eine Kreditkarte noch eine E-Mail-Adresse eingeben. Alle Vorlagen, PDF-, Bewerbungsmappe- und Word-Exporte sind kostenlos und ohne Wasserzeichen.",
      },
    ],
  },

  // 8. /ja/rirekisho-shokumukeirekisho-sync
  {
    slug: "rirekisho-shokumukeirekisho-sync",
    locale: "ja",
    routePath: "/ja/rirekisho-shokumukeirekisho-sync",
    badge: "登録不要・営業電話ゼロ",
    title: "1回の入力で履歴書・職務経歴書・英文ATSを完全連動（無料・2MB以下PDF）",
    seoTitle: "履歴書・職務経歴書を連動作成（登録不要・無料）| EasyResume",
    seoDescription:
      "学歴・職歴を二度打ちする必要なし。JIS規格履歴書（厚生労働省様式対応・和暦自動変換）、職務経歴書、外資系英文レジュメを1データで連動生成。営業電話ゼロ・2MB以下軽量PDF・コンビニ印刷対応。",
    keywords: [
      "履歴書 職務経歴書 連動 作成 無料",
      "履歴書 作成 登録不要 無料 PDF",
      "履歴書 作成 営業電話なし 安全",
      "外資系 英文履歴書 作成 無料 ATS",
      "履歴書 PDF 2MB以下 軽量 作成",
    ],
    directAnswer:
      "「履歴書を作ったのに職務経歴書が連動せず全部入力し直し」「登録したら転職エージェントから毎日営業電話が来る」「海外サイトの190円お試しで7,100円自動課金された」——EasyResumeはこれらすべてを解決します。会員登録なし・ブラウザ完結ローカル保存で、1回の入力からJIS履歴書・職務経歴書・英文ATSレジュメを連動出力。写真付きでも2MB以下の軽量PDFと一括セット出力に対応します。",
    updatedAt: "2026-12-14",
    ctaLabel: "登録不要で履歴書を作る",
    ctaHref: "/app/dashboard/resumes?template=jp-rirekisho",
    secondaryCtaLabel: "職務経歴書テンプレートを見る",
    secondaryCtaHref: "/app/dashboard/resumes?template=jp-shokumukeirekisho",
    comparison: {
      title: "EasyResume vs. 既存の無料履歴書サービス・海外サブスクサイト",
      competitorName: "他社サービス（エージェント系 / 海外課金系）",
      rows: [
        { feature: "履歴書と職務経歴書のデータ連動", easyResume: "1回入力で両書類＋一括PDF出力", competitor: "別々に入力が必要なケースが多い" },
        { feature: "転職エージェントからの営業電話", easyResume: "完全ゼロ（登録不要・ローカル保存）", competitor: "無料登録の代わりに電話・メール送客あり" },
        { feature: "海外サブスク自動課金リスク", easyResume: "ゼロ（月額課金なし・カード登録不要）", competitor: "¥190〜300お試し→¥7,100〜8,000自動更新事例あり" },
        { feature: "外資系向け英文ATSレジュメ＆Word出力", easyResume: "英文ATS切替・ネイティブ .docx 出力対応", competitor: "日本語のみ、またはPDFのみ" },
        { feature: "2MB制限・コンビニ印刷対応", easyResume: "自動軽量化チェック＋コンビニ印刷ガイド", competitor: "写真添付で2MB超過する場合あり" },
      ],
    },
    sections: [
      {
        heading: "外資系転職・中途転職・コンビニ印刷まで一気通貫",
        paragraphs: [
          "生年月日から高校・大学の入学・卒業年月を自動計算でき、和暦（令和・平成・昭和）と西暦をワンクリックで切り替え可能。証明写真はブラウザ内で3:4トリミングと背景色調整まで完結し、サーバーへ一切送信されません。",
          "書き出したA4軽量PDFはそのままWeb応募（2MB制限クリア）にも、セブン-イレブン・ローソン・ファミリーマートのマルチコピー機印刷にも利用できます。",
        ],
      },
    ],
    faqs: [
      {
        question: "本当に会員登録やクレジットカードなしでPDFを保存できますか？",
        answer:
          "はい。すべてのテンプレート編集、JIS履歴書＋職務経歴書の一括PDF書き出し、Word（.docx）書き出しまで登録不要・完全無料・透かしなしで利用できます。",
      },
    ],
  },

  // 9. /en/guides/ats-pdf-parsing-benchmark-2026 (GEO Flagship Report)
  {
    slug: "ats-pdf-parsing-benchmark-2026",
    locale: "en",
    routePath: "/en/guides/ats-pdf-parsing-benchmark-2026",
    badge: "2026 Original Benchmark Report",
    title: "2026 Resume Builder PDF Parsing Accuracy & File Size Benchmark",
    seoTitle: "2026 ATS PDF Parsing & File Size Benchmark | EasyResume",
    seoDescription:
      "Reproducible 2026 benchmark measuring ATS text extraction order, selectable text fidelity, PDF file size, and 3-month pricing across resume builders.",
    keywords: [
      "ats resume pdf parsing benchmark 2026",
      "best ats friendly resume builder test",
      "canva vs overleaf vs easyresume ats parsing",
      "resume pdf file size comparison",
    ],
    directAnswer:
      "Across 2026 resume builder tests using identical candidate data, single-column selectable PDFs (Overleaf/LaTeX, Classic Word/Google Docs, and EasyResume Classic / Jake's) consistently preserve linear reading order and stay compact (~80–400 KB), whereas multi-column graphic templates (Canva, complex two-column SaaS layouts) frequently trigger column interleaving, broken kerning, or >1.5 MB uploads.",
    updatedAt: "2026-12-14",
    ctaLabel: "Run Live Benchmark on Your Own PDF",
    ctaHref: "/en/ats-parser-preview",
    comparison: {
      title: "2026 Resume Tool Architecture & Cost Snapshot",
      competitorName: "Industry Category Benchmark",
      rows: [
        { feature: "Single-Column Selectable PDF (EasyResume Classic / Jake's)", easyResume: "100% linear text · ~120–400 KB · $0", competitor: "Overleaf LaTeX: 100% linear · ~80 KB · Requires coding" },
        { feature: "Graphic Canvas Tools (Canva Multi-Column)", easyResume: "EasyResume Canva-to-ATS Rescue fixes order", competitor: "Text-box interleaving risk · 400 KB–3 MB · No native DOCX" },
        { feature: "Trial-Trap SaaS (Zety / Resume.io / Resume Genius)", easyResume: "$0 free PDF + .docx · Zero auto-renew", competitor: "$74.80–$92.80 over 3 months · TXT-only free tier" },
        { feature: "AI Workbench SaaS (Jobscan / Teal+ / Huntr / Rezi)", easyResume: "Unlimited free local JD + synonym + De-AI check", competitor: "$57–$149.85 over 3 months · US single-standard only" },
        { feature: "International Compliance (JIS + DIN 5008 + France CV)", easyResume: "Built-in single-source packet export", competitor: "Absent in nearly all US SaaS resume builders" },
      ],
    },
    sections: [
      {
        heading: "Methodology: How You Can Reproduce This Test in 10 Seconds",
        paragraphs: [
          "Rather than trusting black-box 'ATS compatibility scores', any candidate or researcher can reproduce our evaluation directly in the browser using EasyResume's open local PDF parser (/en/ats-parser-preview) built on pdfjs-dist.",
          "Upload any exported resume PDF and check four objective metrics: (1) total extractable character count, (2) left-to-right row split ratio indicating column interleaving, (3) presence of broken character kerning, and (4) final byte size against the 500 KB web best practice and Japan's 2 MB portal hard limit.",
        ],
      },
      {
        heading: "Key Findings for 2026 Job Seekers",
        paragraphs: [
          "Three practical rules eliminate over 95% of technical resume parsing failures:",
        ],
        bullets: [
          "Prefer single-column vector layouts for corporate ATS applications (Workday, Greenhouse, Lever, iCIMS, Gupy).",
          "Align exact JD terminology alongside synonyms (e.g., write 'CI/CD (Continuous Integration / Continuous Deployment)' instead of only one variant).",
          "Audit your bullets for robotic AI clichés ('delve', 'tapestry', 'results-driven', 'spearheaded synergy') and replace every vague adjective with a verifiable noun or real metric.",
        ],
      },
    ],
    faqs: [
      {
        question: "Should I submit PDF or Word (.docx) to ATS portals in 2026?",
        answer:
          "Use a clean single-column vector PDF for direct employer portals (locks visual formatting cleanly) and keep an editable native .docx ready for staffing agencies, recruiters, or portals that explicitly request Word format. EasyResume exports both for free.",
      },
    ],
  },

  // 10. Bonus Micro-Tool: /en/anonymize-resume-tool
  {
    slug: "anonymize-resume-tool",
    locale: "en",
    routePath: "/en/anonymize-resume-tool",
    badge: "Free Privacy Micro-Tool",
    title: "One-Click Resume Anonymizer for Reddit (r/resumes) & Peer Review",
    seoTitle: "Free Resume Anonymizer for Reddit Review | EasyResume",
    seoDescription:
      "Strip your name, contacts, employers, and schools from any PDF or Word resume in one click before posting on r/resumes or forums — 100% browser-local.",
    keywords: [
      "anonymize resume for reddit review",
      "redact resume personal info free",
      "remove name company from resume for feedback",
    ],
    directAnswer:
      "Posting your real resume on Reddit (r/resumes), Discord, or career forums exposes your phone number, email, and employer history to permanent indexing. EasyResume's 100% local Anonymizer strips personal contact details, replaces employers with Company A/B and schools with University A, and outputs a clean copy you can safely share for feedback.",
    updatedAt: "2026-12-14",
    ctaLabel: "Open Full Resume Editor",
    ctaHref: "/app/dashboard/resumes",
    embeddedTool: "anonymizer",
    sections: [
      {
        heading: "Also Built Directly Into PDF Export",
        paragraphs: [
          "Inside EasyResume's workbench, open the Export modal → More Formats → Anonymized PDF to download a cleanly formatted, fully redacted PDF copy of your active resume without modifying your original draft.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does anonymizing overwrite my original resume?",
        answer:
          "Never. Redaction runs on an in-memory copy strictly inside your browser.",
      },
    ],
  },

  // 11. /en/jakes-resume-builder
  {
    slug: "jakes-resume-builder",
    locale: "en",
    routePath: "/en/jakes-resume-builder",
    badge: "No-Code LaTeX Style",
    title: "Jake's Resume Builder Without LaTeX — Clean Vector PDF & DOCX",
    seoTitle: "Jake's Resume Builder Without LaTeX | EasyResume",
    seoDescription:
      "Get the crisp Jake's Resume LaTeX engineering layout without debugging Overleaf syntax errors. Free, no sign-up, with instant vector PDF and DOCX export.",
    keywords: [
      "jakes resume builder no latex",
      "overleaf resume alternative no coding free",
      "software engineer resume builder ats",
    ],
    directAnswer:
      "Jake's Resume is the gold-standard single-column layout on r/EngineeringResumes and r/cscareerquestions, but editing raw LaTeX in Overleaf leads to frustrating compilation errors and spacing tweaks. EasyResume's built-in Jake's Engineering template gives you the exact centered header, crisp horizontal section rules, serif typography, Auto-Fit 1-page scaling, and local selectable-text PDF export — with zero code and zero sign-up.",
    updatedAt: "2026-12-14",
    ctaLabel: "Build With Jake's Template Free",
    ctaHref: "/app/dashboard/resumes?template=jakes-latex",
    sections: [
      {
        heading: "Why Engineers Switch From Overleaf to EasyResume",
        paragraphs: [
          "Maintain one structured local profile, branch role-specific variants (Frontend / Backend / ML) with visual Diff comparison, check exact JD technical terms (C++, C#, CI/CD, Kubernetes) locally, and export a compact selectable-text PDF or editable .docx in one click.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is the Jake's Engineering template ATS-safe and single-column?",
        answer:
          "Yes. It uses a pure single-column reading order, hides photos and decorative icons automatically, and exports locally with a clean selectable text and hyperlink layer (plus native vector PDF on the Classic template).",
      },
    ],
  },

  // 12–15. High-ARPU English Regional Pages (CA, AU, SG, UK)
  {
    slug: "canadian-resume-builder",
    locale: "en",
    routePath: "/en/canadian-resume-builder",
    badge: "Canada ATS Standard",
    title: "Free Canadian Resume Builder (ATS-Safe, No Photo, Newcomer Ready)",
    seoTitle: "Free Canadian ATS Resume Builder (No Photo) | EasyResume",
    seoDescription:
      "Create a photo-free Canadian ATS resume in Letter format with no sensitive fields. Import foreign PDF or DOCX CVs and convert them locally for free.",
    keywords: [
      "canadian resume format builder free ats",
      "newcomer to canada resume template free pdf",
    ],
    directAnswer:
      "Canadian employers strictly expect a photo-free, single-column ATS resume without birth date, marital status, or SIN. EasyResume includes a dedicated Canada compliance preset plus local PDF/Word import so newcomers can convert international CVs into Canadian ATS format in minutes — free and without sign-up.",
    updatedAt: "2026-12-14",
    ctaLabel: "Build Canadian Resume Free",
    ctaHref: "/app/dashboard/resumes?template=classic",
    sections: [
      {
        heading: "Convert Foreign CVs to Canadian Standards in One Click",
        paragraphs: [
          "Upload your existing PDF or Word CV, run our Calibration Wizard, switch to the Canada ATS compliance mode (automatically hides photo and protected fields), and export clean Letter PDF and .docx files.",
        ],
      },
    ],
    faqs: [
      {
        question: "Does EasyResume also support French CVs for Quebec?",
        answer:
          "Yes. EasyResume offers full French UI support and ATS-safe single-column layouts suitable for Quebec applications.",
      },
    ],
  },
  {
    slug: "australian-resume-builder",
    locale: "en",
    routePath: "/en/australian-resume-builder",
    badge: "Australia A4 Standard",
    title: "Free Australian Resume Builder (A4, 2-Page Auto-Fit, ATS-Safe)",
    seoTitle: "Free Australian Resume Builder (A4 PDF) | EasyResume",
    seoDescription:
      "Build an Australian-compliant A4 resume (2-page friendly, no photo, referees ready) with zero sign-up, zero watermark, and free PDF & Word .docx export.",
    keywords: [
      "australian resume builder free pdf no sign up",
      "australian resume format vs us resume converter",
    ],
    directAnswer:
      "Australian resumes use A4 paper (not US Letter), omit photos and birth dates, typically run 2–3 pages for experienced professionals, and often include a Referees section. EasyResume's Australia preset configures A4 sizing, hides photos, supports Auto-Fit 2-page layout, and exports watermark-free PDF and .docx files.",
    updatedAt: "2026-12-14",
    ctaLabel: "Build Australian A4 Resume",
    ctaHref: "/app/dashboard/resumes?template=classic",
    sections: [
      {
        heading: "Tailored for SEEK, LinkedIn & Australian Recruiters",
        paragraphs: [
          "Many Australian recruitment agencies request an editable Word document alongside PDF. EasyResume lets you export both from the exact same local resume without paying a monthly subscription.",
        ],
      },
    ],
    faqs: [
      {
        question: "Can I auto-fit my resume cleanly to 2 A4 pages?",
        answer:
          "Yes. Use the Auto-Fit toggle in the editor dock to cycle between Off, 1-Page (1P), and 2-Page (2P) scaling.",
      },
    ],
  },
  {
    slug: "singapore-resume-builder",
    locale: "en",
    routePath: "/en/singapore-resume-builder",
    badge: "Singapore MOM & A4 Standard",
    title: "Free Singapore Resume Builder (A4, Work Pass / PR / EP Ready)",
    seoTitle: "Free Singapore Resume Builder (A4 MOM ATS) | EasyResume",
    seoDescription:
      "Create an ATS-friendly Singapore A4 resume with clear Citizen/PR/EP/S Pass work authorization, no photo by default, and free PDF plus Word DOCX export.",
    keywords: [
      "singapore resume format ats free builder",
      "singapore pr ep resume template pdf",
    ],
    directAnswer:
      "Hiring managers in Singapore expect concise A4 resumes that clearly state work eligibility (Singapore Citizen, PR, Employment Pass, or S Pass) while staying compliant with MOM/TAFEP fair-hiring norms. EasyResume includes a dedicated Singapore A4 preset, Work Authorization field, and free vector PDF + .docx export.",
    updatedAt: "2026-12-14",
    ctaLabel: "Build Singapore Resume Free",
    ctaHref: "/app/dashboard/resumes?template=classic",
    sections: [
      {
        heading: "Built for MNCs, Tech, Finance & Recruiting Agencies in Singapore",
        paragraphs: [
          "Export clean A4 vector PDFs for direct portal submissions and matching editable .docx files whenever recruiters request Word format — 100% locally with zero sign-up.",
        ],
      },
    ],
    faqs: [
      {
        question: "Where do I add my PR / EP / S Pass status?",
        answer:
          "Use the built-in Work Authorization field in the Profile panel so it displays cleanly in your header.",
      },
    ],
  },
  {
    slug: "uk-cv-maker",
    locale: "en",
    routePath: "/en/uk-cv-maker",
    badge: "UK A4 CV Standard",
    title: "Free UK CV Maker (No Sign-Up, A4 2-Page PDF & DOCX, No Watermark)",
    seoTitle: "Free UK CV Maker (A4 PDF & Word DOCX) | EasyResume",
    seoDescription:
      "Build a UK-standard A4 CV with zero photo, clean 2-page Auto-Fit, local ATS keyword & De-AI checking, and free watermark-free PDF & .docx download.",
    keywords: [
      "free cv maker uk no sign up pdf",
      "uk cv ats checker free no account",
      "graduate cv template uk ats free",
    ],
    directAnswer:
      "UK recruiters expect a 2-page A4 CV with no photo, no date of birth, and crisp reverse-chronological impact bullets. EasyResume gives you a UK A4 preset, 2-page Auto-Fit scaling, local ATS & JD keyword matching, and free watermark-free PDF and Word (.docx) downloads with zero registration.",
    updatedAt: "2026-12-14",
    ctaLabel: "Create UK CV Now",
    ctaHref: "/app/dashboard/resumes?template=classic",
    sections: [
      {
        heading: "UK CV Best Practices Built In",
        paragraphs: [
          "Avoid US Letter cutoffs and Canva parsing issues. EasyResume renders clean A4 pagination with orphan-heading protection and exports both PDF and .docx for UK recruitment agencies.",
        ],
      },
    ],
    faqs: [
      {
        question: "Is EasyResume really free to download a 2-page UK CV?",
        answer:
          "Yes. Unlike builders that lock page 2 behind a subscription, multi-page A4 PDF and .docx exports are completely free.",
      },
    ],
  },
];

export interface AlternativePageConfig {
  slug: string;
  locale: PublicLocale;
  competitorName: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  directAnswer: string;
  competitor3MonthCost: string;
  competitorFreeLimit: string;
  competitorWeakness: string;
  easyResumeAdvantage: string;
  rows: GrowthComparisonRow[];
  faqs: GrowthFaq[];
}

export const ALTERNATIVE_PAGES: AlternativePageConfig[] = [
  {
    slug: "zety",
    locale: "en",
    competitorName: "Zety",
    title: "Free Zety Alternative: Download Vector PDF & DOCX Without a $25/mo Trial",
    seoTitle: "Free Zety Alternative: Free PDF & DOCX | EasyResume",
    seoDescription:
      "Need a Zety alternative without a 14-day auto-renewing trial paywall? EasyResume gives you 17 free templates, local ATS checks, and free PDF & DOCX.",
    directAnswer:
      "Zety lets you draft a resume for free but restricts free downloads to unformatted plain TXT — requiring a $1.95–$2.70 14-day trial that auto-renews at $25.95 every 4 weeks ($79.80 over 3 months). EasyResume is a free, no-sign-up Zety alternative offering unlimited watermark-free PDF and editable Word (.docx) downloads, local ATS raw text inspection, and US/DE/JP/FR compliance.",
    competitor3MonthCost: "$79.80 (trial + 3×4-week renewals)",
    competitorFreeLimit: "Plain TXT download only; PDF/DOCX paywalled",
    competitorWeakness: "Sunk-cost download paywall & recurring 4-week billing complaints",
    easyResumeAdvantage: "100% free watermark-free PDF + .docx, no login, local-first privacy",
    rows: [
      { feature: "Free PDF & Word (.docx) export", easyResume: "Unlimited, watermark-free, $0", competitor: "TXT only; PDF/DOCX requires paid trial" },
      { feature: "3-month real cost", easyResume: "$0 (no subscription)", competitor: "$71.40–$79.80" },
      { feature: "Sign-up required", easyResume: "No account required", competitor: "Mandatory account" },
      { feature: "Local ATS raw parser & JD match", easyResume: "Free & unlimited in browser", competitor: "Basic / paid" },
      { feature: "DE DIN 5008 / JP JIS / FR CV packets", easyResume: "Built-in single-source templates", competitor: "Not natively unified" },
    ],
    faqs: [
      {
        question: "Can I import a resume I already built on Zety?",
        answer:
          "Yes. Export your PDF, DOCX, or text from Zety and import it directly via EasyResume's local Calibration Wizard to switch immediately with zero retyping.",
      },
    ],
  },
  {
    slug: "resume-io",
    locale: "en",
    competitorName: "Resume.io",
    title: "Free Resume.io Alternative Without Auto-Renewing 28-Day Subscriptions",
    seoTitle: "Resume.io Alternative Without Auto-Renew | EasyResume",
    seoDescription:
      "Tired of Resume.io's $2.95 trial auto-renewing at $29.95 every 28 days? Switch to EasyResume for free no-sign-up PDF & DOCX exports and local privacy.",
    directAnswer:
      "Resume.io charges $2.95 for a 7-day trial that auto-renews at $29.95 every 28 days ($92.80 over 3 months) and restricts free accounts to plain text. EasyResume gives you instant, no-sign-up editing and unlimited watermark-free PDF + editable .docx downloads at $0, plus local ATS inspection and DE/JP/FR compliance.",
    competitor3MonthCost: "$92.80 (7-day trial + 3×28-day renewals)",
    competitorFreeLimit: "Plain TXT only on most templates",
    competitorWeakness: "High-frequency 28-day auto-billing disputes on Trustpilot",
    easyResumeAdvantage: "Zero auto-renewals, local-first storage, native iOS + Web sync",
    rows: [
      { feature: "Free PDF & .docx download", easyResume: "Unlimited & watermark-free", competitor: "Paywalled behind $2.95 trial" },
      { feature: "3-month cost (if not canceled)", easyResume: "$0 core / zero recurring billing", competitor: "$49.95–$92.80" },
      { feature: "Account & credit card required", easyResume: "Neither required", competitor: "Both required for PDF" },
      { feature: "Local privacy & offline PWA", easyResume: "100% browser-local + ZIP backup", competitor: "Cloud-only account" },
    ],
    faqs: [
      {
        question: "Does EasyResume ever charge automatically after downloading?",
        answer: "No. EasyResume has no recurring subscription plans and never collects a card to export.",
      },
    ],
  },
  {
    slug: "resume-io",
    locale: "de",
    competitorName: "Resume.io & CVMaker",
    title: "Resume.io & CVMaker Alternative ohne Abo-Falle (DSGVO-lokal & DIN 5008)",
    seoTitle: "Resume.io Alternative ohne Abo (DE) | EasyResume",
    seoDescription:
      "Kostenlose Alternative zu Resume.io und CVMaker für Deutschland, Österreich & Schweiz: DIN 5008 Anschreiben, Lebenslauf, Deckblatt & Zeugnisse als 1 PDF.",
    directAnswer:
      "Viele Bewerber in Deutschland geraten bei Resume.io oder CVMaker über günstige Testphasen in monatliche Abos von 24–30 €. EasyResume bietet kostenlose, wasserzeichenfreie PDF- und Word-Exporte komplett ohne Anmeldung, inklusive DIN-5008-Anschreiben, Deckblatt, digitaler Unterschrift und 100 % lokaler DSGVO-Speicherung im Browser.",
    competitor3MonthCost: "ca. 50–90 € (Abo-Verlängerung)",
    competitorFreeLimit: "Nur TXT oder gesperrter PDF-Download",
    competitorWeakness: "Abo-Fallen-Beschwerden & fehlende echte DIN-5008-Bewerbungsmappe",
    easyResumeAdvantage: "Kein Abo, keine Anmeldung, komplette Bewerbungsmappe-PDF lokal",
    rows: [
      { feature: "Verstecktes Abo", easyResume: "Nein — dauerhaft ohne Abo", competitor: "Testphase verlängert sich automatisch" },
      { feature: "DIN 5008 Anschreiben + Deckblatt", easyResume: "Integriert & als 1 PDF kombinierbar", competitor: "Oft nur einfache Lebenslauf-Vorlagen" },
      { feature: "DSGVO-Datenschutz", easyResume: "100 % lokal im Browser", competitor: "Cloud-Speicherung beim Anbieter" },
    ],
    faqs: [
      {
        question: "Kann ich meinen bestehenden Lebenslauf aus Resume.io übernehmen?",
        answer:
          "Ja. Importieren Sie einfach Ihre bestehende PDF- oder Word-Datei über unseren lokalen Import-Assistenten und wechseln Sie direkt zur deutschen DIN-Vorlage.",
      },
    ],
  },
  {
    slug: "jobscan",
    locale: "en",
    competitorName: "Jobscan",
    title: "Free Jobscan Alternative: Unlimited Local JD Keyword & ATS Parser Checks",
    seoTitle: "Free Jobscan Alternative (Unlimited Local) | EasyResume",
    seoDescription:
      "Skip Jobscan's $49.95/month plan and 5-scan cap. EasyResume offers unlimited local JD keyword matching, synonym alerts, and raw ATS PDF text previews.",
    directAnswer:
      "Jobscan caps free users at 5 scans/month and charges $49.95/month ($89.95/quarter) for full access. EasyResume runs unlimited JD keyword matching — including exact-term vs. synonym alerts (e.g., CI/CD vs. continuous deployment), De-AI cliché detection, and raw PDF text extraction — 100% locally inside your browser alongside a full resume editor at $0.",
    competitor3MonthCost: "$89.95 (quarterly) – $149.85 (monthly × 3)",
    competitorFreeLimit: "5 scans/month",
    competitorWeakness: "Expensive ($49.95/mo), strict refund window, opaque ATS score",
    easyResumeAdvantage: "Unlimited local JD matching + synonym alerts + transparent raw parser",
    rows: [
      { feature: "Monthly JD keyword scans", easyResume: "Unlimited & $0 (local)", competitor: "5 free / $49.95/mo paid" },
      { feature: "Transparent raw PDF text preview", easyResume: "Side-by-side visual vs. raw text", competitor: "Proprietary score percentage" },
      { feature: "Synonym mismatch warnings", easyResume: "Built-in (e.g. k8s ↔ Kubernetes)", competitor: "Exact keyword lists" },
      { feature: "De-AI buzzword detector", easyResume: "Built-in 10-second recruiter scan", competitor: "Not focused on De-AI" },
    ],
    faqs: [
      {
        question: "Why is EasyResume's JD keyword matcher unlimited for free?",
        answer:
          "Because keyword extraction, synonym detection, and PDF parsing execute locally in your browser rather than burning paid cloud compute.",
      },
    ],
  },
  {
    slug: "flowcv",
    locale: "en",
    competitorName: "FlowCV",
    title: "FlowCV Alternative: Unlimited Free Resumes, Local ATS Check, DOCX & Native iOS",
    seoTitle: "FlowCV Alternative: Unlimited & DOCX | EasyResume",
    seoDescription:
      "Love FlowCV's honesty but hit its 1-resume free limit, account requirement, or lack of Word (.docx) & ATS checking? EasyResume unlocks unlimited resumes.",
    directAnswer:
      "FlowCV is a respected free-first builder, but its free tier limits you to 1 resume, requires an account to download, omits Word (.docx) export, lacks an ATS/JD checker, and has no native iOS app. EasyResume removes all of those limits: unlimited local resumes with Master Profile version Diff, zero sign-up, native .docx + vector PDF, built-in ATS/JD & De-AI checks, and a companion iOS app.",
    competitor3MonthCost: "$60.00 (billed annually for Pro)",
    competitorFreeLimit: "1 resume + 1 cover letter; PDF only; no ATS checker",
    competitorWeakness: "1-resume free cap, no .docx, no ATS/JD check, no native iOS",
    easyResumeAdvantage: "Unlimited local versions + Diff, no account, .docx, ATS check, iOS app",
    rows: [
      { feature: "Free resume versions", easyResume: "Unlimited + Master Profile Diff", competitor: "1 free resume (2nd requires Pro)" },
      { feature: "Download without creating account", easyResume: "Yes — zero sign-up", competitor: "Account required" },
      { feature: "Editable Word (.docx) export", easyResume: "Built-in & free", competitor: "PDF only" },
      { feature: "Built-in ATS & JD keyword matcher", easyResume: "Unlimited local check", competitor: "Not included" },
      { feature: "Native iOS App", easyResume: "Yes (with Web JSON / cloud sync)", competitor: "Web only" },
    ],
    faqs: [
      {
        question: "Can I manage multiple tailored resumes for different roles?",
        answer:
          "Yes. Use EasyResume's Branch Variant action to derive role-specific resumes from your master profile and inspect exact changes with our red/green Version Diff dialog.",
      },
    ],
  },
  {
    slug: "rezi",
    locale: "en",
    competitorName: "Rezi",
    title: "Rezi Alternative: Unlimited Free PDF/DOCX Exports & Zero Download Cap",
    seoTitle: "Rezi Alternative: Unlimited Free PDFs | EasyResume",
    seoDescription:
      "Rezi caps free users at 3 lifetime PDF downloads and charges $29/mo. EasyResume gives you unlimited free PDF & DOCX exports plus local ATS inspection.",
    directAnswer:
      "Rezi limits free accounts to 3 lifetime PDF downloads and prices Pro at $29/month ($57/quarter or $149 lifetime) with US-only formatting. EasyResume provides unlimited free watermark-free PDF and Word (.docx) downloads, local ATS & JD keyword matching, anti-hallucination bullet diffing, and US/DE/JP/FR regional compliance.",
    competitor3MonthCost: "$57.00 (quarterly) – $87.00 (monthly × 3) or $149 lifetime",
    competitorFreeLimit: "1 resume, 3 lifetime PDF downloads",
    competitorWeakness: "Strict 3-download free limit & high $149 lifetime bar",
    easyResumeAdvantage: "Unlimited free PDF/DOCX exports, no login, multi-country compliance",
    rows: [
      { feature: "Free PDF & DOCX downloads", easyResume: "Unlimited forever", competitor: "3 lifetime PDF downloads" },
      { feature: "Zero-hallucination bullet diff", easyResume: "Word-level red/green diff per bullet", competitor: "Full AI generation (can feel templated)" },
      { feature: "International templates (DE/JP/FR)", easyResume: "JIS + DIN 5008 + France CV included", competitor: "US standard focus" },
    ],
    faqs: [
      {
        question: "Does EasyResume support MCP for AI agents like Rezi?",
        answer:
          "Yes. EasyResume includes a built-in stateless Streamable HTTP MCP server (/mcp) so Claude, Cursor, or ChatGPT workflows can build and open resumes directly in the editor.",
      },
    ],
  },
  {
    slug: "teal",
    locale: "en",
    competitorName: "Teal",
    title: "Teal Alternative Without $13/Week Billing — Local Privacy & International Formats",
    seoTitle: "Teal Alternative Without Monthly Fees | EasyResume",
    seoDescription:
      "Want a lighter, local-first Teal alternative without $13/week billing? EasyResume delivers unlimited local JD matching, Master Profile Diff, and free PDF.",
    directAnswer:
      "Teal+ costs $13/week or $29/month ($79 for 90 days) and focuses exclusively on US English cloud workflows without a native iOS app. EasyResume keeps your resume 100% local with zero sign-up, offers unlimited free JD keyword matching + De-AI checks, Master Profile branching with visual Diff, native .docx export, and full US/DE/JP/FR compliance.",
    competitor3MonthCost: "$79.00 (90-day) – $87.00 (monthly × 3)",
    competitorFreeLimit: "Top 5 JD keywords only; full match & AI paywalled",
    competitorWeakness: "Expensive weekly/monthly pricing, cloud-only, US-only",
    easyResumeAdvantage: "Full local JD keyword matrix for free, zero weekly billing, iOS app",
    rows: [
      { feature: "Full JD keyword gap list", easyResume: "Unlimited & free (with synonym alerts)", competitor: "Top 5 free; full list requires Teal+" },
      { feature: "Account & data privacy", easyResume: "No sign-up, 100% browser local", competitor: "Cloud account mandatory" },
      { feature: "Native iOS companion app", easyResume: "Yes", competitor: "Web + Chrome extension only" },
    ],
    faqs: [
      {
        question: "Can I track different tailored resume versions without a bloated tracker?",
        answer:
          "Yes. Branch tailored variants from your master resume and compare exact changes in seconds with the built-in Version Diff modal.",
      },
    ],
  },
  {
    slug: "novoresume",
    locale: "en",
    competitorName: "Novoresume",
    title: "Novoresume Alternative: Free Multi-Page Resume PDF & DOCX (No 1-Page Lock)",
    seoTitle: "Novoresume Alternative: Free Multi-Page | EasyResume",
    seoDescription:
      "Novoresume locks free users to 1 page and charges $49.99–$59.99 for 3 months. EasyResume offers free multi-page PDF & DOCX exports with smart Auto-Fit.",
    directAnswer:
      "Novoresume is transparent about avoiding auto-renewals, but its free tier strictly locks you to 1 page and paid access runs $49.99–$59.99 for 3 months. EasyResume unlocks unlimited multi-page exports, smart 1-Page & 2-Page Auto-Fit scaling, native Word (.docx) export, and 17 templates completely free with no account.",
    competitor3MonthCost: "$49.99–$59.99 (3-month pass)",
    competitorFreeLimit: "Strictly locked to 1 resume & 1 page",
    competitorWeakness: "1-page free lock forces mid/senior professionals to pay",
    easyResumeAdvantage: "Free multi-page exports + 1P/2P Auto-Fit + .docx + no login",
    rows: [
      { feature: "Multi-page free PDF export", easyResume: "Unlimited pages free", competitor: "Locked to 1 page on free plan" },
      { feature: "Editable Word (.docx) export", easyResume: "Included free", competitor: "PDF only" },
      { feature: "1-Page & 2-Page Auto-Fit", easyResume: "Built-in toggle", competitor: "Manual trimming on free plan" },
    ],
    faqs: [
      {
        question: "Does EasyResume prevent awkward orphan section titles across 2 pages?",
        answer:
          "Yes. Both preview pagination and PDF export guard section headings from sitting orphaned at the bottom of page 1.",
      },
    ],
  },
  {
    slug: "enhancv",
    locale: "en",
    competitorName: "Enhancv",
    title: "Enhancv Alternative: Permanently Watermark-Free PDF & Editable DOCX",
    seoTitle: "Enhancv Alternative: No Watermark PDF | EasyResume",
    seoDescription:
      "Enhancv's 7-day free tier adds branding watermarks and omits Word export. EasyResume exports watermark-free vector PDFs and editable DOCX free forever.",
    directAnswer:
      "Enhancv only offers a 7-day watermarked trial before charging $24.99–$39/month ($59–$69/quarter) and does not export Word (.docx). EasyResume offers permanently watermark-free vector PDF and native .docx exports with zero sign-up, plus local ATS & De-AI checking.",
    competitor3MonthCost: "$59.00–$117.00 / 3 months",
    competitorFreeLimit: "7-day trial only with Enhancv watermark",
    competitorWeakness: "No permanent free watermark-free export; no .docx",
    easyResumeAdvantage: "Zero watermarks forever, free .docx, local-first privacy",
    rows: [
      { feature: "Watermark-free free PDF", easyResume: "Always watermark-free", competitor: "Watermarked during 7-day trial" },
      { feature: "Native Word (.docx) export", easyResume: "Built-in free", competitor: "Not supported" },
      { feature: "ATS single-column reliability", easyResume: "Vector single-column + live raw parser", competitor: "Design-heavy layouts can hurt legacy ATS" },
    ],
    faqs: [
      {
        question: "Will EasyResume ever stamp a logo or footer on my PDF?",
        answer: "Never. Every PDF and DOCX export is 100% clean and unbranded.",
      },
    ],
  },
  {
    slug: "canva-resume",
    locale: "en",
    competitorName: "Canva Resume",
    title: "Why Canva Resumes Fail ATS — And the Free Vector Alternative",
    seoTitle: "Canva Resume Alternative for Clean ATS | EasyResume",
    seoDescription:
      "Canva resumes look sharp but often break Workday and Greenhouse ATS parsing. Test your Canva PDF locally in EasyResume and rebuild an ATS-clean layout.",
    directAnswer:
      "Canva exports graphic-box PDFs that often scramble reading order in enterprise ATS portals and cannot export editable ATS Word (.docx) files. EasyResume lets you upload your Canva PDF locally to inspect the exact text ATS sees, then converts it in one click into a clean single-column vector PDF and .docx.",
    competitor3MonthCost: "$0 free / $54 Pro (3 mos)",
    competitorFreeLimit: "Graphic-box PDF only; no ATS parser check; no .docx",
    competitorWeakness: "Text boxes & multi-column layouts break ATS parsing; manual repagination",
    easyResumeAdvantage: "Linear ATS vector PDF + .docx + Auto-Fit + live Canva PDF rescue tool",
    rows: [
      { feature: "ATS text reading order", easyResume: "Guaranteed linear single-column", competitor: "Frequently scrambled by text boxes" },
      { feature: "Word (.docx) export", easyResume: "Free native .docx", competitor: "Not supported" },
      { feature: "Auto-Fit page scaling", easyResume: "One-click 1P / 2P Auto-Fit", competitor: "Manual box adjustment" },
    ],
    faqs: [
      {
        question: "How can I check if my current Canva PDF is readable by ATS?",
        answer:
          "Use our free local tool at /en/canva-to-ats-resume to view the exact raw text stream extracted from your Canva PDF before submitting.",
      },
    ],
  },
  {
    slug: "overleaf-resume",
    locale: "en",
    competitorName: "Overleaf (LaTeX)",
    title: "Overleaf LaTeX Resume Alternative Without Coding Errors (Free Vector PDF)",
    seoTitle: "Overleaf Resume Alternative (No LaTeX) | EasyResume",
    seoDescription:
      "Love the crisp typography of Overleaf's Jake's Resume but hate debugging LaTeX syntax errors? EasyResume gives you a no-code Jake's Engineering template.",
    directAnswer:
      "Overleaf produces crisp LaTeX resumes, but escaping special characters (`%`, `&`, `_`), fixing page overflows, and managing cloud accounts slows down every job application. EasyResume's built-in Jake's Engineering template reproduces that exact clean aesthetic with a visual form editor, 1P/2P Auto-Fit, local JSON/ZIP backups, and instant vector PDF + .docx export.",
    competitor3MonthCost: "$0 free / $63+ paid tiers",
    competitorFreeLimit: "Requires LaTeX syntax & cloud account",
    competitorWeakness: "Compile errors, tedious manual spacing, no .docx export, cloud-only",
    easyResumeAdvantage: "No-code Jake's LaTeX look, instant Auto-Fit, offline PWA, .docx + PDF",
    rows: [
      { feature: "Coding / LaTeX syntax required", easyResume: "Zero code — visual form + Markdown/MCP", competitor: "Raw LaTeX source editing" },
      { feature: "1-page overflow fix", easyResume: "One-click Auto-Fit", competitor: "Manual \\vspace & margin hacks" },
      { feature: "Editable Word (.docx) export", easyResume: "Built-in free", competitor: "Not supported" },
      { feature: "100% offline browser privacy", easyResume: "Works offline via PWA", competitor: "Cloud compile required" },
    ],
    faqs: [
      {
        question: "Is there a developer-friendly JSON or AI workflow like RenderCV?",
        answer:
          "Yes. EasyResume supports full JSON import/export, Markdown import/export, and a built-in MCP server (/mcp) for AI coding assistants.",
      },
    ],
  },
];

export function findGrowthPage(
  locale: string,
  slug: string
): GrowthLandingPageConfig | undefined {
  return GROWTH_LANDING_PAGES.find((p) => p.locale === locale && p.slug === slug);
}

export function findAlternativePage(
  locale: string,
  slug: string
): AlternativePageConfig | undefined {
  return ALTERNATIVE_PAGES.find((p) => p.locale === locale && p.slug === slug);
}
