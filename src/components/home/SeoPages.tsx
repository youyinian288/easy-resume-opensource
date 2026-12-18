import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, Check, ChevronRight } from "lucide-react";
import {
  toSeoCoreLocale,
  type PublicLocale,
  type SeoCoreLocale,
} from "@/i18n/config";
import { useTranslations } from "@/i18n/compat/client";
import { resolvePublicLink } from "@/config/seo-route-map";
import { toHtmlLang } from "@/lib/utils";
import LandingHeader from "./LandingHeader";
import Footer from "./Footer";
import McpSetupCard from "./McpSetupCard";
import SeoWalkthrough from "./SeoWalkthrough";
import Link from "@/lib/link";
import { TEMPLATE_SNAPSHOT_MANIFEST } from "@/generated/templateSnapshotManifest";
import {
  FEATURE_SEO_CATALOG,
  GUIDE_SEO_CATALOG,
  TEMPLATE_SEO_CATALOG,
  getTemplateSeo,
  type FeatureSeoEntry,
  type GuideSeoEntry,
  type SeoFaqItem,
  type TemplateSeoEntry,
  type TemplateSlug,
} from "@/config/seo-catalog";

export function getTemplatePreviewImage(locale: PublicLocale, id: TemplateSlug): string {
  const snapshotLocale = locale === "zh" || locale === "zh-hant" ? "zh" : "en";
  return `/landing/${snapshotLocale}-${id}.webp?v=${encodeURIComponent(TEMPLATE_SNAPSHOT_MANIFEST.generatedAt)}`;
}

export function getTemplatePreviewThumb(locale: PublicLocale, id: TemplateSlug): string {
  const snapshotLocale = locale === "zh" || locale === "zh-hant" ? "zh" : "en";
  return `/landing/${snapshotLocale}-${id}-400w.webp?v=${encodeURIComponent(TEMPLATE_SNAPSHOT_MANIFEST.generatedAt)}`;
}

export function getTemplatePreviewSrcSet(locale: PublicLocale, id: TemplateSlug): string {
  return `${getTemplatePreviewThumb(locale, id)} 400w, ${getTemplatePreviewImage(locale, id)} 800w`;
}

export function getTemplatePlaceholderStyle(locale: PublicLocale, id: TemplateSlug) {
  const placeholders = TEMPLATE_SNAPSHOT_MANIFEST.placeholders[
    locale === "zh" || locale === "zh-hant" ? "zh" : "en"
  ] as Record<string, string | undefined>;
  const placeholder = placeholders?.[id];
  return placeholder
    ? {
        backgroundImage: `url(${placeholder})`,
        backgroundSize: "cover",
        backgroundPosition: "top",
      }
    : undefined;
}

interface BreadcrumbItem {
  label: string;
  href?: string;
}

export function SeoBreadcrumbs({
  items,
}: {
  locale?: PublicLocale;
  items: BreadcrumbItem[];
}) {
  const t = useTranslations("seoUi");
  return (
    <nav
      className="seo-breadcrumbs"
      aria-label={t("breadcrumbAria")}
    >
      <ol>
        {items.map((item, idx) => (
          <li key={`${item.label}-${idx}`}>
            {idx > 0 && <ChevronRight size={14} aria-hidden="true" />}
            {item.href ? (
              <Link href={item.href}>{item.label}</Link>
            ) : (
              <span aria-current="page">{item.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function SeoFaqList({
  items,
}: {
  locale?: PublicLocale;
  items: SeoFaqItem[];
}) {
  const t = useTranslations("seoUi");
  return (
    <section className="seo-section seo-faq-block" aria-labelledby="seo-faq-heading">
      <h2 id="seo-faq-heading">{t("faqTitle")}</h2>
      <div className="seo-faq-list">
        {items.map((item) => (
          <details key={item.question} className="seo-faq-item" open>
            <summary>{item.question}</summary>
            <p>{item.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

export function SeoPageShell({
  locale,
  children,
}: {
  locale: PublicLocale;
  children: ReactNode;
}) {
  return (
    <div className="landing-page seo-page" lang={toHtmlLang(locale)}>
      <LandingHeader />
      <main id="main-content" className="seo-main">
        {children}
      </main>
      <Footer />
    </div>
  );
}

const SINGLE_COLUMN_ATS_TEMPLATES = new Set<TemplateSlug>([
  "classic",
  "jakes-latex",
  "career-hybrid",
  "minimalist",
  "elegant",
  "timeline",
  "swiss",
  "jp-shokumukeirekisho",
  "de-anschreiben",
  "fr-lettre-motivation",
]);

const TABLE_COPY: Record<
  PublicLocale,
  {
    heading: string;
    note: string;
    colTemplate: string;
    colLayout: string;
    colPdf: string;
    colOrder: string;
    colBestFor: string;
    regionJp: string;
    regionDe: string;
    regionFr: string;
    orderSingle: string;
    orderMulti: string;
    pdfClassic: string;
    pdfPacket: string;
    pdfLayout: string;
    useTemplate: string;
    viewDetails: string;
  }
> = {
  zh: {
    heading: "17 套模板版式、地区合规与 ATS 解析对比",
    note: "基于 EasyResume 本地 PDF 导出引擎的实际实现（经典模板使用原生矢量文本流，其余单/多页与日德法合规模板输出可选中文本与超链接层），17 套模板均保留可检索文本。导出后建议用 Cmd/Ctrl+F 搜索关键词并复制文本自检阅读顺序。",
    colTemplate: "模板",
    colLayout: "版式结构",
    colPdf: "PDF 导出与文本层",
    colOrder: "阅读顺序 / 适用规范",
    colBestFor: "推荐场景",
    regionJp: "日本 JIS",
    regionDe: "德国 DIN",
    regionFr: "法国 CV",
    orderSingle: "单栏线性阅读顺序",
    orderMulti: "多栏 / 分区布局",
    pdfClassic: "原生矢量 PDF（线性文本流）",
    pdfPacket: "版式 PDF + 投递套包合并 PDF",
    pdfLayout: "版式 PDF + 可选中文本与超链接层",
    useTemplate: "使用此模板",
    viewDetails: "查看介绍",
  },
  "zh-hant": {
    heading: "17 套範本版式、地區合規與 ATS 解析對比",
    note: "基於 EasyResume 本地 PDF 匯出引擎的實際實作（經典範本使用原生向量文字流，其餘單/多頁與日德法合規範本輸出可選取文字與超連結層），17 套範本皆保留可檢索文字。匯出後建議用 Cmd/Ctrl+F 搜尋關鍵字並複製文字自檢閱讀順序。",
    colTemplate: "範本",
    colLayout: "版式結構",
    colPdf: "PDF 匯出與文字層",
    colOrder: "閱讀順序 / 適用規範",
    colBestFor: "推薦場景",
    regionJp: "日本 JIS",
    regionDe: "德國 DIN",
    regionFr: "法國 CV",
    orderSingle: "單欄線性閱讀順序",
    orderMulti: "多欄 / 分區排版",
    pdfClassic: "原生向量 PDF（線性文字流）",
    pdfPacket: "版式 PDF + 投遞套包合併 PDF",
    pdfLayout: "版式 PDF + 可選取文字與超連結層",
    useTemplate: "使用此範本",
    viewDetails: "查看介紹",
  },
  en: {
    heading: "17-Template Layout, Compliance & ATS Comparison",
    note: "Powered by EasyResume's local browser PDF engine (with a native vector text stream on Classic and a selectable text & hyperlink layer across all other single-page, multi-page, and regional Packet PDFs). After exporting, verify with two quick checks: search a keyword (Cmd/Ctrl+F) and copy-paste into plain text to confirm reading order.",
    colTemplate: "Template",
    colLayout: "Layout",
    colPdf: "PDF Export & Text Layer",
    colOrder: "Reading Order / Region",
    colBestFor: "Best For",
    regionJp: "Japan JIS",
    regionDe: "Germany DIN",
    regionFr: "France CV",
    orderSingle: "Single-column linear",
    orderMulti: "Multi-column / split",
    pdfClassic: "Native vector PDF (linear text stream)",
    pdfPacket: "Layout PDF + combined Packet PDF",
    pdfLayout: "Layout PDF + selectable text & link layer",
    useTemplate: "Use Template",
    viewDetails: "View Details",
  },
  ja: {
    heading: "17 テンプレートのレイアウト・地域規格・ATS 対応比較",
    note: "EasyResume のローカル PDF 出力エンジン（クラシックはネイティブベクター、その他の単一／複数ページおよび日独仏規格は選択可能テキスト・リンク層付き PDF）により、全 17 テンプレートでテキスト検索・コピーに対応しています。書き出し後は Cmd/Ctrl+F 検索とプレーンテキストへの貼り付けで読み取り順を確認するのがおすすめです。",
    colTemplate: "テンプレート",
    colLayout: "レイアウト構成",
    colPdf: "PDF 出力とテキスト層",
    colOrder: "読み取り順 / 地域規格",
    colBestFor: "おすすめの用途",
    regionJp: "日本 JIS",
    regionDe: "ドイツ DIN",
    regionFr: "フランス CV",
    orderSingle: "単一カラム線形読み取り",
    orderMulti: "複数カラム / 分割構成",
    pdfClassic: "ネイティブベクター PDF（線形テキスト流）",
    pdfPacket: "レイアウト PDF + 応募書類一式結合 PDF",
    pdfLayout: "レイアウト PDF + 選択可能テキスト・リンク層",
    useTemplate: "このテンプレートを使う",
    viewDetails: "詳細を見る",
  },
  de: {
    heading: "Vergleich aller 17 Vorlagen: Layout, DACH-Norm & ATS-Lesbarkeit",
    note: "Basierend auf der lokalen PDF-Engine von EasyResume (nativer Vektor-Textstream bei Classic sowie auswählbare Text- und Hyperlink-Ebene bei allen weiteren Designs und Bewerbungsmappen). Nach dem Export kurz per Cmd/Ctrl+F nach Begriffen suchen und den Text in Klartext kopieren, um die Lesereihenfolge zu prüfen.",
    colTemplate: "Vorlage",
    colLayout: "Layout",
    colPdf: "PDF-Export & Textebene",
    colOrder: "Lesereihenfolge / Region",
    colBestFor: "Ideal für",
    regionJp: "Japan JIS",
    regionDe: "Deutschland DIN",
    regionFr: "Frankreich CV",
    orderSingle: "Einspaltig linear",
    orderMulti: "Zweispaltig / strukturiert",
    pdfClassic: "Natives Vektor-PDF (linearer Textstream)",
    pdfPacket: "Layout-PDF + komplette Bewerbungsmappe (PDF)",
    pdfLayout: "Layout-PDF + auswählbarer Text & Links",
    useTemplate: "Vorlage nutzen",
    viewDetails: "Details ansehen",
  },
  fr: {
    heading: "Comparatif des 17 modèles : mise en page, conformité et lecture ATS",
    note: "Propulsé par le moteur PDF local d'EasyResume (flux vectoriel natif sur Classique et couche texte + liens hypertextes sélectionnables sur tous les autres modèles et dossiers de candidature). Après export, vérifiez la recherche Cmd/Ctrl+F et un copier-coller en texte brut.",
    colTemplate: "Modèle",
    colLayout: "Mise en page",
    colPdf: "Export PDF & couche texte",
    colOrder: "Ordre de lecture / Zone",
    colBestFor: "Idéal pour",
    regionJp: "Japon JIS",
    regionDe: "Allemagne DIN",
    regionFr: "France CV",
    orderSingle: "Colonne unique linéaire",
    orderMulti: "Multi-colonnes / structuré",
    pdfClassic: "PDF vectoriel natif (flux linéaire)",
    pdfPacket: "PDF mise en page + Dossier complet PDF",
    pdfLayout: "PDF mise en page + texte et liens sélectionnables",
    useTemplate: "Utiliser ce modèle",
    viewDetails: "Voir les détails",
  },
};

export function TemplateComparisonTable({ locale }: { locale: PublicLocale }) {
  const seoCore = toSeoCoreLocale(locale);
  const copy = TABLE_COPY[locale];

  return (
    <section className="seo-section">
      <h2>{copy.heading}</h2>
      <p className="seo-lead seo-table-note">{copy.note}</p>
      <div className="seo-table-wrap">
        <table className="seo-table">
          <thead>
            <tr>
              <th scope="col">{copy.colTemplate}</th>
              <th scope="col">{copy.colLayout}</th>
              <th scope="col">{copy.colPdf}</th>
              <th scope="col">{copy.colOrder}</th>
              <th scope="col">{copy.colBestFor}</th>
            </tr>
          </thead>
          <tbody>
            {TEMPLATE_SEO_CATALOG.map((entry) => {
              const data = entry.locales[locale] ?? entry.locales[seoCore] ?? entry.locales.en;
              const isClassic = entry.id === "classic";
              const isSingleOrder = SINGLE_COLUMN_ATS_TEMPLATES.has(entry.id);
              const regionBadge =
                entry.region === "jp"
                  ? copy.regionJp
                  : entry.region === "de"
                    ? copy.regionDe
                    : entry.region === "fr"
                      ? copy.regionFr
                      : isSingleOrder
                        ? copy.orderSingle
                        : copy.orderMulti;
              return (
                <tr key={entry.id}>
                  <td>
                    <Link href={resolvePublicLink(locale, `/templates/${entry.id}`)}>
                      {data.name}
                    </Link>
                  </td>
                  <td>{data.layoutLabel}</td>
                  <td>
                    {isClassic
                      ? copy.pdfClassic
                      : entry.region === "de" || entry.region === "fr"
                        ? copy.pdfPacket
                        : copy.pdfLayout}
                  </td>
                  <td>{regionBadge}</td>
                  <td>{data.bestFor.slice(0, 2).join(" / ")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function renderTemplateCards(locale: PublicLocale, entries: TemplateSeoEntry[]) {
  const seoCore = toSeoCoreLocale(locale);
  const copy = TABLE_COPY[locale];
  const useTemplateLabel = copy.useTemplate;
  const viewDetailsLabel = copy.viewDetails;
  return (
    <div className="seo-template-grid">
      {entries.map((entry) => {
        const data = entry.locales[locale] ?? entry.locales[seoCore] ?? entry.locales.en;
        const detailHref = resolvePublicLink(locale, `/templates/${entry.id}`);
        return (
          <article key={entry.id} className="seo-template-card">
            <Link
              href={detailHref}
              className="seo-template-thumb"
            >
              <img
                src={getTemplatePreviewThumb(locale, entry.id)}
                srcSet={getTemplatePreviewSrcSet(locale, entry.id)}
                sizes="(max-width: 767px) 92vw, (max-width: 1100px) 46vw, 360px"
                alt={data.name}
                width={800}
                height={1132}
                loading="lazy"
                decoding="async"
                style={getTemplatePlaceholderStyle(locale, entry.id)}
              />
            </Link>
            <div className="seo-template-body">
              <div className="seo-meta-pills">
                <span>{data.layoutLabel}</span>
                <span>{data.atsLabel}</span>
              </div>
              <h2>
                <Link href={detailHref}>
                  {data.name}
                </Link>
              </h2>
              <p>{data.tagline}</p>
              <div className="seo-card-actions">
                <Link
                  href={`/app/dashboard/resumes?action=create&template=${entry.id}`}
                  className="seo-primary-inline"
                >
                  {useTemplateLabel}
                  <ArrowUpRight size={15} aria-hidden="true" />
                </Link>
                <Link
                  href={detailHref}
                  className="seo-secondary-inline"
                >
                  {viewDetailsLabel}
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        );
      })}
    </div>
  );
}

const TEMPLATES_HUB_COPY: Record<
  PublicLocale,
  {
    home: string;
    crumb: string;
    badge: string;
    h1: string;
    lead: string;
    createBtn: string;
    importBtn: string;
    generalAria: string;
    generalH2: string;
    regionalAria: string;
    regionalH2: string;
    exploreH2: string;
  }
> = {
  zh: {
    home: "首页",
    crumb: "简历模板",
    badge: "17 套免费模板 · 通用 ATS + 日/德/法合规 · 无水印 PDF",
    h1: "免费在线简历模板库：17 套通用 ATS 与多国标准版式",
    lead: "涵盖 11 套通用 ATS 友好简历模板，以及日本 JIS 履历书/职务经历书、德国 DIN 履历/求职信与法国 CV/动机信共 6 套地区标准版式。免登录本地保存，一键免费导出无水印 PDF 与投递套包。",
    createBtn: "免登录新建简历",
    importBtn: "导入 Web / iOS 简历 JSON",
    generalAria: "通用 ATS 简历模板",
    generalH2: "通用 ATS 与排版美学模板（11 套）",
    regionalAria: "地区标准合规模板",
    regionalH2: "海外与多国标准模板：日本 JIS · 德国 DIN · 法国 CV（6 套）",
    exploreH2: "更多简历工具与写作指南",
  },
  "zh-hant": {
    home: "首頁",
    crumb: "履歷範本",
    badge: "17 套免費範本 · 通用 ATS + 日/德/法合規 · 無浮水印 PDF",
    h1: "免費線上履歷範本庫：17 套通用 ATS 與多國標準版式",
    lead: "涵蓋 11 套通用 ATS 友善履歷範本，以及日本 JIS 履歷書/職務經歷書、德國 DIN 履歷/求職信與法國 CV/動機信共 6 套地區標準版式。免登入本地儲存，一鍵免費匯出無浮水印 PDF 與投遞套包。",
    createBtn: "免登入新建履歷",
    importBtn: "匯入 Web / iOS 履歷 JSON",
    generalAria: "通用 ATS 履歷範本",
    generalH2: "通用 ATS 與排版美學範本（11 套）",
    regionalAria: "地區標準合規範本",
    regionalH2: "海外與多國標準範本：日本 JIS · 德國 DIN · 法國 CV（6 套）",
    exploreH2: "更多履歷工具與撰寫指南",
  },
  en: {
    home: "Home",
    crumb: "Resume Templates",
    badge: "17 Free Templates · ATS + JIS / DIN / FR · Watermark-Free PDF",
    h1: "Free Online Resume Templates for Global & Local Hiring",
    lead: "Choose from 11 general ATS-ready resume templates plus 6 regional compliance layouts for Japan JIS Rirekisho, Germany DIN Lebenslauf & Anschreiben, and France CV. Free, no sign-up, and watermark-free PDF export.",
    createBtn: "Create Resume Now",
    importBtn: "Import Web / iOS JSON",
    generalAria: "General ATS templates",
    generalH2: "General ATS & Design Templates (11)",
    regionalAria: "Regional compliance templates",
    regionalH2: "Regional Compliance Templates: Japan JIS, Germany DIN & France CV (6)",
    exploreH2: "Explore Resume Workflows & Guides",
  },
  ja: {
    home: "ホーム",
    crumb: "テンプレート一覧",
    badge: "無料テンプレート 17 選 · JIS / ATS / DIN / FR · 透かしなし PDF",
    h1: "無料履歴書・職務経歴書テンプレート一覧（全 17 種類）",
    lead: "外資系・国内転職に使える汎用 ATS 対応 11 種類と、日本 JIS 規格履歴書・職務経歴書・ドイツ DIN・フランス CV の地域規格 6 種類をすべて無料で利用可能。登録不要・ローカル保存で透かしなし PDF を書き出せます。",
    createBtn: "登録不要で作成を開始",
    importBtn: "Web / iOS の JSON をインポート",
    generalAria: "汎用 ATS テンプレート",
    generalH2: "汎用 ATS・デザインテンプレート（11 種類）",
    regionalAria: "地域規格テンプレート",
    regionalH2: "地域規格テンプレート：日本 JIS・ドイツ DIN・フランス CV（6 種類）",
    exploreH2: "関連機能と書き方ガイドを見る",
  },
  fr: {
    home: "Accueil",
    crumb: "Modèles de CV",
    badge: "17 modèles gratuits · CV FR + ATS / DIN / JIS · PDF sans filigrane",
    h1: "Modèles de CV gratuits en ligne (17 mises en page)",
    lead: "Choisissez parmi 11 modèles ATS polyvalents et 6 formats régionaux conformes : CV français moderne, Lettre de motivation, Lebenslauf DIN allemand et JIS japonais. Gratuit, sans inscription et export PDF local sans filigrane.",
    createBtn: "Créer mon CV gratuitement",
    importBtn: "Importer un fichier JSON",
    generalAria: "Modèles de CV ATS généraux",
    generalH2: "Modèles ATS & Design polyvalents (11)",
    regionalAria: "Modèles régionaux conformes",
    regionalH2: "Modèles régionaux : France CV, Allemagne DIN & Japon JIS (6)",
    exploreH2: "Découvrir nos outils et guides",
  },
  de: {
    home: "Startseite",
    crumb: "Vorlagen",
    badge: "17 kostenlose Vorlagen · DIN / DACH + ATS / FR / JIS · PDF ohne Wasserzeichen",
    h1: "Kostenlose Lebenslauf-Vorlagen online (17 Designs)",
    lead: "Wähle aus 11 ATS-kompatiblen Standardvorlagen und 6 regionalen Bewerbungsformaten: Tabellarischer Lebenslauf (DACH), DIN-5008-Anschreiben, französischer CV und japanischer Rirekisho. Kostenlos, ohne Anmeldung und lokaler PDF-Export ohne Wasserzeichen.",
    createBtn: "Lebenslauf kostenlos erstellen",
    importBtn: "JSON-Datei importieren",
    generalAria: "Allgemeine ATS-Vorlagen",
    generalH2: "Allgemeine ATS- & Design-Vorlagen (11)",
    regionalAria: "Regionale Bewerbungsvorlagen",
    regionalH2: "Regionale Vorlagen: Deutschland DIN, Frankreich CV & Japan JIS (6)",
    exploreH2: "Weitere Tools & Bewerbungsratgeber",
  },
};

export function TemplatesHubView({ locale }: { locale: PublicLocale }) {
  const seoCore = toSeoCoreLocale(locale);
  const copy = TEMPLATES_HUB_COPY[locale];
  const generalTemplates = TEMPLATE_SEO_CATALOG.filter(
    (item) => item.region === "general",
  );
  const regionalTemplates = TEMPLATE_SEO_CATALOG.filter(
    (item) => item.region !== "general",
  );

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: copy.home, href: `/${locale}` },
            { label: copy.crumb },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">{copy.badge}</span>
          <h1>{copy.h1}</h1>
          <p className="seo-lead">{copy.lead}</p>
          <div className="seo-cta-row">
            <Link
              href="/app/dashboard/resumes?action=create"
              className="landing-button"
            >
              {copy.createBtn}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href="/app/dashboard/resumes?action=import"
              className="landing-button landing-button-secondary"
            >
              {copy.importBtn}
            </Link>
          </div>
        </header>

        <section className="seo-section" aria-label={copy.generalAria}>
          <h2>{copy.generalH2}</h2>
          {renderTemplateCards(locale, generalTemplates)}
        </section>

        <section className="seo-section" aria-label={copy.regionalAria}>
          <h2>{copy.regionalH2}</h2>
          {renderTemplateCards(locale, regionalTemplates)}
        </section>

        <TemplateComparisonTable locale={locale} />

        <section className="seo-section seo-cross-links">
          <h2>{copy.exploreH2}</h2>
          <div className="seo-link-cards">
            {FEATURE_SEO_CATALOG.map((feat) => {
              const featData = feat.locales[locale] ?? feat.locales[seoCore] ?? feat.locales.en;
              return (
                <Link
                  key={feat.slug}
                  href={resolvePublicLink(locale, `/features/${feat.slug}`)}
                  className="seo-link-card"
                >
                  <span className="seo-card-eyebrow">{featData.badge}</span>
                  <strong>{featData.title}</strong>
                  <span>{featData.lead}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}

export function TemplateDetailView({
  locale,
  entry,
}: {
  locale: PublicLocale;
  entry: TemplateSeoEntry;
}) {
  const seoCore = toSeoCoreLocale(locale);
  const t = useTranslations("seoUi");
  const data = entry.locales[locale] ?? entry.locales[seoCore];
  const otherTemplates = TEMPLATE_SEO_CATALOG.filter((tItem) => tItem.id !== entry.id)
    .sort((a, b) => {
      const aScore = a.region === entry.region ? 0 : 1;
      const bScore = b.region === entry.region ? 0 : 1;
      return aScore - bScore;
    })
    .slice(0, 4);

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: t("home"), href: `/${locale}` },
            {
              label: t("templates"),
              href: resolvePublicLink(locale, "/templates"),
            },
            { label: data.name },
          ]}
        />

        <div className="seo-detail-split">
          <div className="seo-detail-copy">
            <div className="seo-meta-pills">
              <span>{data.layoutLabel}</span>
              <span>{data.atsLabel}</span>
            </div>
            <h1>{data.name}</h1>
            <p className="seo-lead">{data.tagline}</p>

            <div className="seo-cta-row">
              <Link
                href={`/app/dashboard/resumes?action=create&template=${entry.id}`}
                className="landing-button"
              >
                {t("useTemplateFree")}
                <ArrowUpRight size={16} aria-hidden="true" />
              </Link>
              <Link
                href="/app/dashboard/resumes?action=import"
                className="landing-button landing-button-secondary"
              >
                {t("importJson")}
              </Link>
            </div>

            <div className="seo-info-box">
              <h2>{t("bestFor")}</h2>
              <div className="seo-tag-list">
                {data.bestFor.map((role) => (
                  <span key={role} className="seo-tag">
                    {role}
                  </span>
                ))}
              </div>
            </div>

            <section className="seo-prose">
              <h2>{t("aboutLayout")}</h2>
              {data.overview.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>

            <section className="seo-prose">
              <h2>{t("keyHighlights")}</h2>
              <ul className="seo-check-list">
                {data.highlights.map((item) => (
                  <li key={item}>
                    <Check size={16} aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="seo-prose">
              <h2>{t("writingTips")}</h2>
              <ol className="seo-ordered-list">
                {data.writingTips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="seo-detail-preview">
            <div className="seo-preview-frame">
              <img
                src={getTemplatePreviewImage(locale, entry.id)}
                srcSet={getTemplatePreviewSrcSet(locale, entry.id)}
                sizes="(max-width: 900px) 92vw, 440px"
                alt={data.name}
                width={800}
                height={1132}
                decoding="async"
                {...({ fetchpriority: "high" } as Record<string, string>)}
                style={getTemplatePlaceholderStyle(locale, entry.id)}
              />
            </div>
            <p className="seo-preview-caption">{t("previewCaption")}</p>
          </aside>
        </div>

        <SeoFaqList locale={locale} items={data.faq} />

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{t("moreTemplates")}</h2>
            <Link
              href={resolvePublicLink(locale, "/templates")}
              className="seo-secondary-inline"
            >
              {t("allTemplatesLink")}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid">
            {otherTemplates.map((item) => {
              const itemData = item.locales[locale] ?? item.locales[seoCore];
              return (
                <Link
                  key={item.id}
                  href={resolvePublicLink(locale, `/templates/${item.id}`)}
                  className="seo-mini-template-card"
                >
                  <img
                    src={getTemplatePreviewThumb(locale, item.id)}
                    srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                    sizes="(max-width: 767px) 46vw, 260px"
                    alt={itemData.name}
                    width={400}
                    height={566}
                    loading="lazy"
                    decoding="async"
                    style={getTemplatePlaceholderStyle(locale, item.id)}
                  />
                  <strong>{itemData.name}</strong>
                  <span>{itemData.layoutLabel}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}

export function FeatureDetailView({
  locale,
  entry,
}: {
  locale: PublicLocale;
  entry: FeatureSeoEntry;
}) {
  const seoCore = toSeoCoreLocale(locale);
  const t = useTranslations("seoUi");
  const data = entry.locales[locale] ?? entry.locales[seoCore];
  const templates = entry.relatedTemplates
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: t("home"), href: `/${locale}` },
            { label: data.title },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">{data.badge}</span>
          <h1>{data.title}</h1>
          <p className="seo-lead">{data.lead}</p>
          <div className="seo-cta-row">
            <Link href={entry.ctaHref} className="landing-button">
              {data.ctaLabel}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={entry.secondaryCtaHref(locale)}
              className="landing-button landing-button-secondary"
            >
              {data.secondaryCtaLabel}
            </Link>
          </div>
        </header>

        <section className="seo-section">
          <h2>{t("whyWorkflow")}</h2>
          <div className="seo-feature-grid">
            {data.highlights.map((item) => (
              <article key={item.title} className="seo-feature-card">
                <h3>{item.title}</h3>
                <p>{item.detail}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="seo-section">
          <h2>{t("howItWorks")}</h2>
          <ol className="seo-step-grid">
            {data.steps.map((step, index) => (
              <li key={step.title} className="seo-step-card">
                <span className="seo-step-num">0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        {(locale === "zh" || locale === "en" || locale === "ja") && (
          entry.slug === "free-no-login-resume" ||
          entry.slug === "regional-application-packet" ||
          entry.slug === "ios-web-sync"
        ) && <SeoWalkthrough slug={entry.slug} locale={locale} />}

        {entry.slug === "mcp-agent-skill" && <McpSetupCard locale={locale} />}

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{t("recommendedTemplates")}</h2>
            <Link
              href={resolvePublicLink(locale, "/templates")}
              className="seo-secondary-inline"
            >
              {t("browseAllTemplates")}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid seo-mini-template-grid-3">
            {templates.map((item) => {
              const itemData = item.locales[locale] ?? item.locales[seoCore];
              return (
                <Link
                  key={item.id}
                  href={resolvePublicLink(locale, `/templates/${item.id}`)}
                  className="seo-mini-template-card"
                >
                  <img
                    src={getTemplatePreviewThumb(locale, item.id)}
                    srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                    sizes="(max-width: 767px) 46vw, 260px"
                    alt={itemData.name}
                    width={400}
                    height={566}
                    loading="lazy"
                    decoding="async"
                    style={getTemplatePlaceholderStyle(locale, item.id)}
                  />
                  <strong>{itemData.name}</strong>
                  <span>{itemData.tagline}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <SeoFaqList locale={locale} items={data.faq} />
      </div>
    </SeoPageShell>
  );
}

const FEATURES_HUB_COPY: Record<
  SeoCoreLocale,
  {
    home: string;
    crumb: string;
    badge: string;
    h1: string;
    lead: string;
    tryBtn: string;
    browseBtn: string;
    listH2: string;
    readMore: string;
    workflowH2: string;
    steps: { title: string; detail: string }[];
    startH2: string;
    allTemplates: string;
    ctaH2: string;
    ctaP: string;
    ctaBtn: string;
  }
> = {
  zh: {
    home: "首页",
    crumb: "特色功能",
    badge: "功能总览",
    h1: "简历制作功能：ATS 体检、多国合规套包与 DeepSeek AI 润色",
    lead: "五个核心功能，每一个都写清了解决什么问题、怎么用、边界在哪里。基础编辑与 17 套模板导出全部无需注册即可使用。",
    tryBtn: "免费试用",
    browseBtn: "查看 17 套模板",
    listH2: "5 个核心功能，逐个说明",
    readMore: "查看详情",
    workflowH2: "从起草、合规到多端投递的完整流程",
    steps: [
      {
        title: "选 17 套模板或导入 Web/iOS JSON",
        detail: "免登录新建简历，按需切换到 US-ATS、日本 JIS、德国 DIN 或法国 CV 标准，或直接导入已有 JSON 继续改。",
      },
      {
        title: "用 ATS 体检与 DeepSeek AI 打磨表达",
        detail: "本地粘贴目标 JD 检查关键词匹配，再通过 Pro 共享的 20 次云端 DeepSeek AI 额度逐段润色，每处建议手动确认。",
      },
      {
        title: "本地导出无水印 PDF / 套包并跨端备份",
        detail: "一键导出矢量 PDF 或求职信+简历+证书合并套包 PDF，并通过 JSON、本机文件夹或 Apple 登录在多端保留。",
      },
    ],
    startH2: "从一套模板开始",
    allTemplates: "全部 17 套模板",
    ctaH2: "不用注册，直接开始",
    ctaP: "打开编辑器选一套模板，在浏览器里本地渲染并导出无水印 PDF，简历数据默认不上传服务器。",
    ctaBtn: "免费开始制作简历",
  },
  en: {
    home: "Home",
    crumb: "Features",
    badge: "Product Features",
    h1: "Resume Builder Features: ATS Check, Compliance, Sync & DeepSeek AI",
    lead: "Five core workflows—local ATS keyword checking, regional compliance packets, Web/iOS continuity, DeepSeek AI bullet polish, and watermark-free local export—with transparent limits and privacy rules.",
    tryBtn: "Try It Free",
    browseBtn: "Browse 17 Templates",
    listH2: "Five Features, Explained",
    readMore: "Read the details",
    workflowH2: "How the Pieces Fit Together",
    steps: [
      {
        title: "Start from 17 templates or Web/iOS JSON",
        detail: "Create a new resume from scratch, pick a regional standard (US-ATS, JIS, DIN, FR), or import an existing Web/iOS JSON file.",
      },
      {
        title: "Check ATS fit & refine bullets with DeepSeek AI",
        detail: "Match target job description keywords locally, then polish work and project bullets line by line with 20 shared Pro DeepSeek AI credits.",
      },
      {
        title: "Export clean PDFs or packet bundles",
        detail: "Download a watermark-free PDF or merged cover-letter + certificate packet locally, and back up via JSON or Apple sync.",
      },
    ],
    startH2: "Start From a Template",
    allTemplates: "All 17 templates",
    ctaH2: "No account needed",
    ctaP: "Open the editor, pick a template, and export a watermark-free PDF rendered locally in your browser.",
    ctaBtn: "Build My Resume Free",
  },
  ja: {
    home: "ホーム",
    crumb: "機能一覧",
    badge: "機能ガイド",
    h1: "EasyResume の主な機能：ATS 診断・地域規格 PDF・iOS 同期・AI 添削",
    lead: "ローカル ATS チェック、厚生労働省様式例・欧米規格対応、Web / iPhone 同期、個人情報マスク対応 AI 添削、登録不要の無料 PDF/Word 書き出しまで 5 つの主要機能を解説します。",
    tryBtn: "無料で試す",
    browseBtn: "17 テンプレートを見る",
    listH2: "5 つの主要機能",
    readMore: "詳しく見る",
    workflowH2: "作成から書き出し・同期までの流れ",
    steps: [
      {
        title: "17 テンプレートまたは JSON から開始",
        detail: "登録不要で新規作成し、日本 JIS・米国 ATS・ドイツ DIN・フランス CV に応じて切り替え。Web/iOS の JSON もそのまま読み込めます。",
      },
      {
        title: "日本式セルフチェックと個人情報マスク対応 AI 添削で表現を磨く",
        detail: "提出前マナー点検や求人票キーワード照合をブラウザ内で実行し、氏名・社名を自動マスクした上で自然なビジネス表現へ添削できます。",
      },
      {
        title: "透かしなし PDF・一式 PDF を書き出してバックアップ",
        detail: "ローカル生成で高品質 PDF や応募書類一式 PDF を出力し、JSON または Apple サインインで PC と iPhone に保存できます。",
      },
    ],
    startH2: "テンプレートから始める",
    allTemplates: "全 17 テンプレートを見る",
    ctaH2: "登録不要ですぐに作成開始",
    ctaP: "エディタを開いてテンプレートを選び、ブラウザ内で透かしなし PDF を書き出せます。データは初期設定でサーバーに送信されません。",
    ctaBtn: "無料で履歴書を作成する",
  },
};

export function FeaturesHubView({ locale }: { locale: SeoCoreLocale }) {
  const copy = FEATURES_HUB_COPY[locale];
  const templates = ["classic", "jp-rirekisho", "de-lebenslauf"]
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: copy.home, href: `/${locale}` },
            { label: copy.crumb },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">{copy.badge}</span>
          <h1>{copy.h1}</h1>
          <p className="seo-lead">{copy.lead}</p>
          <div className="seo-cta-row">
            <Link
              href="/app/dashboard/resumes?action=create"
              className="landing-button"
            >
              {copy.tryBtn}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
            <Link
              href={`/${locale}/templates`}
              className="landing-button landing-button-secondary"
            >
              {copy.browseBtn}
            </Link>
          </div>
        </header>

        <section className="seo-section">
          <h2>{copy.listH2}</h2>
          <div className="seo-feature-grid">
            {FEATURE_SEO_CATALOG.map((feature) => {
              const data = feature.locales[locale] ?? feature.locales.en;
              return (
                <article key={feature.slug} className="seo-feature-card">
                  <span className="seo-card-eyebrow">{data.badge}</span>
                  <h3>
                    <Link href={`/${locale}/features/${feature.slug}`}>
                      {data.title}
                    </Link>
                  </h3>
                  <p>{data.lead}</p>
                  <Link
                    href={`/${locale}/features/${feature.slug}`}
                    className="seo-secondary-inline"
                  >
                    {copy.readMore}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>

        <section className="seo-section">
          <h2>{copy.workflowH2}</h2>
          <ol className="seo-step-grid">
            {copy.steps.map((step, index) => (
              <li key={step.title} className="seo-step-card">
                <span className="seo-step-num">0{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.detail}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{copy.startH2}</h2>
            <Link href={`/${locale}/templates`} className="seo-secondary-inline">
              {copy.allTemplates}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid seo-mini-template-grid-3">
            {templates.map((item) => {
              const tData = item.locales[locale] ?? item.locales.en;
              return (
                <Link
                  key={item.id}
                  href={`/${locale}/templates/${item.id}`}
                  className="seo-mini-template-card"
                >
                  <img
                    src={getTemplatePreviewThumb(locale, item.id)}
                    srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                    sizes="(max-width: 767px) 46vw, 260px"
                    alt={tData.name}
                    width={400}
                    height={566}
                    loading="lazy"
                    decoding="async"
                    style={getTemplatePlaceholderStyle(locale, item.id)}
                  />
                  <strong>{tData.name}</strong>
                  <span>{tData.layoutLabel}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="seo-inline-cta">
          <div>
            <h2>{copy.ctaH2}</h2>
            <p>{copy.ctaP}</p>
          </div>
          <Link
            href="/app/dashboard/resumes?action=create"
            className="landing-button"
          >
            {copy.ctaBtn}
            <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
        </aside>
      </div>
    </SeoPageShell>
  );
}

const GUIDES_HUB_COPY: Record<
  SeoCoreLocale,
  {
    home: string;
    crumb: string;
    badge: string;
    h1: string;
    lead: string;
    readMinutes: (n: number) => string;
    readGuide: string;
  }
> = {
  zh: {
    home: "首页",
    crumb: "求职与简历写作指南",
    badge: "实用求职与简历写作指南",
    h1: "写出一份高面试转化率简历的实战指南",
    lead: "从 ATS 筛选避坑、STAR 法则项目经历范例，到应届生校招、程序员技术栈、日本 JIS 履历书规范与 PDF 导出检查，帮你少走弯路。",
    readMinutes: (n) => `阅读约 ${n} 分钟`,
    readGuide: "阅读全文",
  },
  en: {
    home: "Home",
    crumb: "Resume Guides",
    badge: "Practical Resume Handbook",
    h1: "Resume Writing, ATS & JIS Formatting Guides",
    lead: "Actionable playbooks covering ATS parsing, STAR method bullet examples, new grad structure, software engineer resumes, Japanese JIS Rirekisho rules, and crisp PDF exports.",
    readMinutes: (n) => `${n} min read`,
    readGuide: "Read guide",
  },
  ja: {
    home: "ホーム",
    crumb: "書き方ガイド",
    badge: "実践・履歴書＆職務経歴書ハンドブック",
    h1: "書類通過率を高める履歴書・職務経歴書の書き方ガイド",
    lead: "日本 JIS 規格履歴書・職務経歴書のマナーから、外資系 ATS 対策、STAR 法の実績記述、新卒・エンジニア向け構成、PDF 書き出しチェックまで実例付きで解説。",
    readMinutes: (n) => `読了目安 ${n} 分`,
    readGuide: "記事を読む",
  },
};

export function GuidesHubView({ locale }: { locale: SeoCoreLocale }) {
  const copy = GUIDES_HUB_COPY[locale];
  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: copy.home, href: `/${locale}` },
            { label: copy.crumb },
          ]}
        />

        <header className="seo-hero">
          <span className="seo-badge">{copy.badge}</span>
          <h1>{copy.h1}</h1>
          <p className="seo-lead">{copy.lead}</p>
        </header>

        <section className="seo-section">
          <div className="seo-guide-grid">
            {GUIDE_SEO_CATALOG.filter(
              (guide) => Boolean(guide.locales[locale] ?? (locale !== "ja" ? guide.locales.en : undefined)),
            ).map((guide) => {
              const data = (guide.locales[locale] ?? guide.locales.en)!;
              return (
                <article key={guide.slug} className="seo-guide-card">
                  <div className="seo-meta-pills">
                    <span>{data.category}</span>
                    <span>{copy.readMinutes(data.readingMinutes)}</span>
                  </div>
                  <h2>
                    <Link href={`/${locale}/guides/${guide.slug}`}>
                      {data.title}
                    </Link>
                  </h2>
                  <p>{data.summary}</p>
                  <Link
                    href={`/${locale}/guides/${guide.slug}`}
                    className="seo-secondary-inline"
                  >
                    {copy.readGuide}
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}

export function GuideDetailView({
  locale,
  entry,
}: {
  locale: PublicLocale;
  entry: GuideSeoEntry;
}) {
  const seoCore = toSeoCoreLocale(locale);
  const t = useTranslations("seoUi");
  const data = entry.locales[locale] ?? entry.locales[seoCore];
  const templates = entry.recommendedTemplates
    .map((id) => getTemplateSeo(id))
    .filter((item): item is TemplateSeoEntry => Boolean(item));
  const otherGuides = GUIDE_SEO_CATALOG.filter(
    (g) => g.slug !== entry.slug && Boolean(g.locales[locale] ?? (locale !== "ja" ? g.locales.en : undefined)),
  );

  return (
    <SeoPageShell locale={locale}>
      <div className="landing-shell seo-container seo-article-container">
        <SeoBreadcrumbs
          locale={locale}
          items={[
            { label: t("home"), href: `/${locale}` },
            {
              label: t("guides"),
              href: resolvePublicLink(locale, "/guides"),
            },
            { label: data.category },
          ]}
        />

        <article className="seo-article">
          <header className="seo-article-header">
            <div className="seo-meta-pills">
              <span>{data.category}</span>
              <span>{t("readMinutes", { minutes: data.readingMinutes })}</span>
              <span>{t("updatedAt", { date: entry.updatedAt })}</span>
              <Link
                href={resolvePublicLink(locale, "/about")}
                className="seo-author-link"
              >
                {t("authorLabel")}
              </Link>
            </div>
            <h1>{data.title}</h1>
            <p className="seo-lead">{data.summary}</p>
          </header>

          <div className="seo-article-body">
            {data.sections.map((section) => (
              <section key={section.heading} className="seo-prose">
                <h2>{section.heading}</h2>
                {section.paragraphs.map((p) => (
                  <p key={p}>{p}</p>
                ))}
                {section.bullets && (
                  <ul className="seo-bullet-list">
                    {section.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {(locale === "zh" || locale === "en" || locale === "ja") &&
            entry.slug === "resume-pdf-export-tips" && (
              <SeoWalkthrough slug={entry.slug} locale={locale} />
            )}

          {entry.slug === "ats-resume-guide" &&
            (locale === "zh" || locale === "en" || locale === "ja") && (
              <TemplateComparisonTable locale={locale} />
            )}

          <aside className="seo-inline-cta">
            <div>
              <h2>{t("guideCtaTitle")}</h2>
              <p>{t("guideCtaDesc")}</p>
            </div>
            <Link
              href="/app/dashboard/resumes?action=create"
              className="landing-button"
            >
              {t("guideCtaButton")}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </aside>
        </article>

        <section className="seo-section">
          <div className="seo-section-bar">
            <h2>{t("recommendedTemplates")}</h2>
            <Link
              href={resolvePublicLink(locale, "/templates")}
              className="seo-secondary-inline"
            >
              {t("allTemplatesLink")}
              <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="seo-mini-template-grid seo-mini-template-grid-3">
            {templates.map((item) => {
              const itemData = item.locales[locale] ?? item.locales[seoCore];
              return (
                <Link
                  key={item.id}
                  href={resolvePublicLink(locale, `/templates/${item.id}`)}
                  className="seo-mini-template-card"
                >
                  <img
                    src={getTemplatePreviewThumb(locale, item.id)}
                    srcSet={getTemplatePreviewSrcSet(locale, item.id)}
                    sizes="(max-width: 767px) 46vw, 260px"
                    alt={itemData.name}
                    width={400}
                    height={566}
                    loading="lazy"
                    decoding="async"
                    style={getTemplatePlaceholderStyle(locale, item.id)}
                  />
                  <strong>{itemData.name}</strong>
                  <span>{itemData.layoutLabel}</span>
                </Link>
              );
            })}
          </div>
        </section>

        <SeoFaqList locale={locale} items={data.faq} />

        <section className="seo-section">
          <h2>{t("moreGuides")}</h2>
          <div className="seo-link-cards">
            {otherGuides.map((guide) => {
              const guideData = guide.locales[locale] ?? guide.locales[seoCore];
              return (
                <Link
                  key={guide.slug}
                  href={resolvePublicLink(locale, `/guides/${guide.slug}`)}
                  className="seo-link-card"
                >
                  <span className="seo-card-eyebrow">{guideData.category}</span>
                  <strong>{guideData.title}</strong>
                  <span>{guideData.summary}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </SeoPageShell>
  );
}
