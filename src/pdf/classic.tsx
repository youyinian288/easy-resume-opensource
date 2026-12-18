import React from "react";
import { Document, Page, Link, Text, View, Image, Svg, Path, Rect, Circle, Font, StyleSheet, pdf } from "@react-pdf/renderer";
import type { ResumeData, LogoConfig } from "@/types/resume";

import { getClassicContacts } from "@/lib/classicContacts";
import { getPublicationStatusLabel } from "@/lib/publication";
import { resolveComplianceMode, formatCefrLevelLabel } from "@/lib/regionalCompliance";
import { getProjectLinkMeta } from "@/lib/projectLink";
import { normalizeLinkHref, normalizeRichTextContent } from "@/lib/richText";
import { formatDateRange, formatDateString, normalizeDateFormat } from "@/lib/utils";
import { getPaperDimensions } from "@/utils/resumeLayout";
import { ensurePdfCompatibleImage } from "@/utils/imageUtils";
import { prepareResumeFontAsync, splitCjkSyllablesWithoutHyphen } from "./font";
import { buildCleanPdfMetadata, normalizePdfText } from "./metadata";

Font.registerHyphenationCallback(splitCjkSyllablesWithoutHyphen);

const styles = StyleSheet.create({
  page: { color: "#212529" },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 16 },
  identity: { flexDirection: "row", alignItems: "center", gap: 14, maxWidth: "40%" },
  name: { fontSize: 22.5, fontWeight: 700, lineHeight: 1.3 },
  title: { fontSize: 13.5, lineHeight: 1.4 },
  fields: { flex: 1, minWidth: 0, flexDirection: "row", flexWrap: "wrap" },
  field: { width: "50%", minWidth: 0, flexDirection: "row", alignItems: "flex-start", paddingVertical: 2.5, paddingRight: 10 },
  fieldFull: { width: "100%", minWidth: 0, flexDirection: "row", alignItems: "flex-start", paddingVertical: 2.5 },
  heading: { fontWeight: 700, borderBottomWidth: 0.75, paddingBottom: 6 },
  itemHead: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  itemTitle: { flex: 1.4, minWidth: 0, fontWeight: 700 },
  itemSubtitle: { flex: 1.15, minWidth: 0 },
  itemDate: { flexShrink: 0, minWidth: 84, maxWidth: 145, textAlign: "right" },
  listRow: { flexDirection: "row", alignItems: "flex-start", paddingLeft: 4 },
  bullet: { minWidth: 22, paddingRight: 4, flexShrink: 0 },
  listText: { flex: 1, minWidth: 0 },
});

// These are the same common contact symbols used by the Classic preview.
function ContactIcon({ name }: { name?: string }) {
  const common = { stroke: "#212529", strokeWidth: 1.8, fill: "none" };
  const paths: Record<string, React.ReactNode> = {
    Mail: <><Rect x={3} y={5} width={18} height={14} rx={2} {...common}/><Path d="m3 7 9 6 9-6" {...common}/></>,
    Phone: <Path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7l.4 2.8a2 2 0 0 1-.6 1.7L7.6 9.5a16 16 0 0 0 6.9 6.9l1.3-1.3a2 2 0 0 1 1.7-.6l2.8.4a2 2 0 0 1 1.7 2Z" {...common}/>,
    MapPin: <><Path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" {...common}/><Circle cx={12} cy={10} r={2.5} {...common}/></>,
    CalendarRange: <><Rect x={3} y={5} width={18} height={16} rx={2} {...common}/><Path d="M7 2v6M17 2v6M3 10h18M8 14h3M13 14h3" {...common}/></>,
    Briefcase: <><Rect x={3} y={7} width={18} height={14} rx={2} {...common}/><Path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M8 7v14M16 7v14" {...common}/></>,
    Globe: <><Circle cx={12} cy={12} r={9} {...common}/><Path d="M3 12h18M12 3c3 3 4 6 4 9s-1 6-4 9c-3-3-4-6-4-9s1-6 4-9Z" {...common}/></>,
  };
  return <Svg width={12} height={12} viewBox="0 0 24 24" style={{ marginRight: 4, flexShrink: 0 }}>{paths[name ?? ""] ?? paths.Globe}</Svg>;
}

function inline(node: ChildNode, key: string): React.ReactNode {
  if (node.nodeType === Node.TEXT_NODE) return normalizePdfText(node.textContent);
  if (!(node instanceof HTMLElement)) return null;
  if (node.tagName === "BR") return "\n";
  const tag = node.tagName.toLowerCase();
  const style: any = {};
  if (tag === "strong" || tag === "b" || node.style.fontWeight === "bold" || Number(node.style.fontWeight) >= 600) style.fontWeight = 700;
  if (tag === "em" || tag === "i" || node.style.fontStyle === "italic") style.fontStyle = "italic";
  if (tag === "u" || node.style.textDecoration.includes("underline") || tag === "a") style.textDecoration = "underline";
  if (tag === "s" || tag === "del") style.textDecoration = "line-through";
  if (node.style.color) style.color = node.style.color;
  if (node.style.backgroundColor) style.backgroundColor = node.style.backgroundColor;
  const children = Array.from(node.childNodes).map((child, i) => inline(child, `${key}-${i}`));
  const href = tag === "a" && normalizeLinkHref(node.getAttribute("href") ?? "");
  return href ? <Link key={key} src={href} style={style}>{children}</Link> : <Text key={key} style={style}>{children}</Text>;
}

function buildRichTextBlocks(html?: string): React.ReactNode[] {
  if (!html) return [];
  const body = new DOMParser().parseFromString(normalizeRichTextContent(html), "text/html").body;
  function blocks(parent: HTMLElement, keyPrefix = "b"): React.ReactNode[] {
    const result: React.ReactNode[] = [];
    const alignment = parent.style.textAlign;
    const textAlign = ["center", "right", "justify"].includes(alignment) ? alignment as "center" | "right" | "justify" : "left";
    let line: ChildNode[] = [];
    function flushLine() {
      if (line.some(node => node.nodeType !== Node.TEXT_NODE || node.textContent?.trim())) {
        result.push(<Text key={`${keyPrefix}-${result.length}`} style={{ textAlign }}>
          {line.map((node, index) => inline(node, `${keyPrefix}-${result.length}-${index}`))}
        </Text>);
      }
      line = [];
    }
    for (const node of Array.from(parent.childNodes)) {
      if (node instanceof HTMLOListElement || node instanceof HTMLUListElement) {
        flushLine();
        const start = node instanceof HTMLOListElement ? node.start : 1;
        Array.from(node.children).forEach((li, index) => {
          if (!(li instanceof HTMLLIElement)) return;
          const rowKey = `${keyPrefix}-li-${result.length}`;
          result.push(<View key={rowKey} style={styles.listRow} wrap={false}>
            <Text style={styles.bullet}>{node.tagName === "OL" ? `${start + index}.` : "•"}</Text>
            <View style={styles.listText}>{blocks(li, rowKey)}</View>
          </View>);
        });
      } else if (node instanceof HTMLElement && ["P", "DIV", "SECTION"].includes(node.tagName)) {
        flushLine();
        const childBlocks = blocks(node, `${keyPrefix}-p-${result.length}`);
        if (childBlocks.length === 1) {
          result.push(<View key={`${keyPrefix}-v-${result.length}`} wrap={false}>{childBlocks}</View>);
        } else if (childBlocks.length > 1) {
          result.push(...childBlocks);
        }
      } else {
        line.push(node);
      }
    }
    flushLine();
    return result;
  }
  return blocks(body);
}

function RichText({ html }: { html?: string }) {
  const blocks = buildRichTextBlocks(html);
  if (blocks.length === 0) return null;
  return <View>{blocks}</View>;
}
const radius = (config?: LogoConfig) => config?.borderRadius === "full" ? 999 : config?.borderRadius === "medium" ? 6 : config?.borderRadius === "custom" ? (config.customBorderRadius || 0) * .75 : 0;

type DocumentProps = {
  resume: ResumeData;
  locale: string;
  translateLabel?: (key: string) => string;
  fontFamily: string | string[];
};

const LANGUAGES_FALLBACK_LABEL: Record<string, string> = {
  zh: "语言能力",
  "zh-hant": "語言能力",
  en: "Languages",
  ja: "語学・言語",
  de: "Sprachen",
  fr: "Langues",
};

function getLanguagesFallbackLabel(locale: string): string {
  const normalized = locale.trim().toLowerCase();
  return LANGUAGES_FALLBACK_LABEL[normalized] ?? "Languages";
}

function ClassicDocument({ resume, locale, translateLabel, fontFamily }: DocumentProps) {
  const { basic, globalSettings: g } = resume;
  const complianceMode = resolveComplianceMode(resume, locale);
  const sections = [...resume.menuSections].filter((s) => s.enabled).sort((a, b) => a.order - b.order);
  const contacts = getClassicContacts(basic, locale, g.dateFormat, translateLabel, complianceMode);
  const date = (value: string) => formatDateString(value, locale, g.dateFormat);
  const showField = (key: string) => basic.fieldOrder?.find((f) => f.key === key)?.visible !== false;
  const showPhoto = complianceMode !== "us-ats" && Boolean(basic.photo) && basic.photoConfig?.visible !== false;
  const isCompactPaper = getPaperDimensions(g.pageSize).widthPt < 560;
  const hasLongContacts = contacts.some((field) => {
    const rendered = g.useIconMode
      ? field.value
      : `${field.label ? `${field.label}: ` : ""}${field.value}`;
    // Unbroken ASCII tokens (email, URLs) need extra room in a 50% flex column
    return rendered.length > 22 || (g.useIconMode && /^[^\s]{18,}$/.test(rendered));
  });
  const stackContactFields =
    basic.layout !== "center" && (isCompactPaper || hasLongContacts);

  const header = <View style={[styles.header, basic.layout === "right" ? { flexDirection: "row-reverse" } : basic.layout === "center" ? { flexDirection: "column" } : {}]}>
    <View style={[styles.identity, basic.layout === "right" ? { flexDirection: "row-reverse" } : basic.layout === "center" ? { flexDirection: "column", maxWidth: "100%" } : {}]}>
      {showPhoto ? <Image src={basic.photo} style={{ width: (basic.photoConfig?.width || 100) * .75, height: (basic.photoConfig?.height || 100) * .75, objectFit: "cover", borderRadius: radius(basic.photoConfig) }} /> : null}
      <View style={{ minWidth: 0, flexShrink: 1 }}>{showField("name") && basic.name ? <Text style={styles.name}>{basic.name}</Text> : null}{showField("title") && basic.title ? <Text style={styles.title}>{basic.title}</Text> : null}</View>
    </View>
    <View style={styles.fields}>
      {contacts.map(field => (
        <View key={field.key} style={stackContactFields ? styles.fieldFull : styles.field}>
          {g.useIconMode ? <ContactIcon name={field.icon} /> : null}
          <Text style={{ flex: 1, minWidth: 0 }}>
            {!g.useIconMode && field.label ? `${field.label}: ` : ""}
            {field.href ? (
              <Link
                src={field.href}
                style={{
                  color: "#212529",
                  textDecoration:
                    field.key === "email"
                      ? basic.emailUnderline
                        ? "underline"
                        : "none"
                      : field.displayLabel
                        ? "underline"
                        : "none",
                }}
              >
                {field.value}
              </Link>
            ) : field.value}
          </Text>
        </View>
      ))}
    </View>
  </View>;
  type StructuredItem = {
    key: string;
    title: string;
    subtitle: string;
    when: string;
    details?: string;
    logo?: string;
    logoConfig?: LogoConfig;
    link?: ReturnType<typeof getProjectLinkMeta>;
  };

  const renderStructuredItem = (
    entry: StructuredItem,
    headingNode?: React.ReactNode,
    isFirstInSection = false
  ) => {
    const detailBlocks = buildRichTextBlocks(entry.details);
    const firstDetailBlock = detailBlocks[0] ?? null;
    const restDetailBlocks = detailBlocks.slice(1);
    const hasInlineSubtitle = Boolean(
      (entry.link && !g.centerSubtitle) || (g.centerSubtitle && entry.subtitle)
    );

    const itemHeaderAndFirstLine = (
      <View
        style={{
          marginTop: isFirstInSection ? 0 : (g.paragraphSpacing ?? 12) * 0.75,
        }}
      >
        <View style={styles.itemHead}>
          {entry.logo && entry.logoConfig?.visible !== false && (
            <Image
              src={entry.logo}
              style={{
                width: (entry.logoConfig?.width || 20) * 0.75,
                height: (entry.logoConfig?.height || 20) * 0.75,
                objectFit: "contain",
                borderRadius: radius(entry.logoConfig),
                marginRight: 2,
              }}
            />
          )}
          <Text
            style={[
              styles.itemTitle,
              {
                fontSize: (g.subheaderSize || 16) * 0.75,
                flex: hasInlineSubtitle ? 1.4 : 1,
              },
            ]}
          >
            {entry.title}
          </Text>
          {entry.link && !g.centerSubtitle && (
            <Text style={styles.itemSubtitle}>
              <Link src={entry.link.href}>{entry.link.label}</Link>
            </Text>
          )}
          {g.centerSubtitle && entry.subtitle && (
            <Text style={styles.itemSubtitle}>{entry.subtitle}</Text>
          )}
          {entry.when ? <Text style={styles.itemDate}>{entry.when}</Text> : null}
        </View>
        {!g.centerSubtitle && entry.subtitle && <Text>{entry.subtitle}</Text>}
        {entry.link && g.centerSubtitle && (
          <Text>
            <Link src={entry.link.href}>{entry.link.label}</Link>
          </Text>
        )}
        {firstDetailBlock && (
          <View style={{ marginTop: 3 }}>{firstDetailBlock}</View>
        )}
      </View>
    );

    return (
      <React.Fragment key={entry.key}>
        <View wrap={false}>
          {headingNode}
          {itemHeaderAndFirstLine}
        </View>
        {restDetailBlocks}
      </React.Fragment>
    );
  };

  const getSectionItems = (id: string): StructuredItem[] | null => {
    switch (id) {
      case "education":
        return resume.education
          .filter((x) => x.visible !== false)
          .map((x) => ({
            key: x.id,
            title: x.school,
            subtitle: [x.major, x.degree, x.gpa && `GPA ${x.gpa}`]
              .filter(Boolean)
              .join(" · "),
            when: formatDateRange(x.startDate, x.endDate, locale, g.dateFormat),
            details: x.description,
            logo: x.logo,
            logoConfig: x.logoConfig,
          }));
      case "experience":
        return resume.experience
          .filter((x) => x.visible !== false)
          .map((x) => ({
            key: x.id,
            title: x.company,
            subtitle: x.position,
            when: date(x.date),
            details: x.details,
            logo: x.logo,
            logoConfig: x.logoConfig,
          }));
      case "projects":
        return resume.projects
          .filter((x) => x.visible !== false)
          .map((x) => ({
            key: x.id,
            title: x.name,
            subtitle: x.role,
            when: date(x.date),
            details: x.description,
            link: getProjectLinkMeta(x, { preferFullUrl: g.centerSubtitle }),
          }));
      case "publications":
        return (resume.publications ?? [])
          .filter((x) => x.visible !== false)
          .map((x) => ({
            key: x.id,
            title: x.title,
            subtitle: x.venue,
            when: normalizeDateFormat(g.dateFormat) ? date(x.date) : x.date,
            details: [
              x.authors,
              x.status ? getPublicationStatusLabel(x.status, locale) || x.status : "",
              x.description,
              x.link && normalizeLinkHref(x.link)
                ? `<a href="${normalizeLinkHref(x.link)}">${x.link}</a>`
                : x.link,
            ]
              .filter(Boolean)
              .join("<br/>"),
          }));
      case "basic":
      case "skills":
      case "selfEvaluation":
      case "certificates":
        return null;
      default:
        return (resume.customData[id] ?? [])
          .filter((x) => x.visible !== false)
          .map((x) => ({
            key: x.id,
            title: x.title,
            subtitle: x.subtitle,
            when: date(x.dateRange),
            details: x.description,
          }));
    }
  };

  const renderSectionWithHeading = (section: { id: string; title: string }) => {
    const headingEl = (
      <Text
        style={[
          styles.heading,
          {
            fontSize: (g.headerSize || 18) * 0.75,
            color: g.themeColor || "#000",
            borderBottomColor: g.themeColor || "#000",
            marginBottom: (g.paragraphSpacing ?? 12) * 0.75,
          },
        ]}
      >
        {section.title}
      </Text>
    );

    const structuredItems = getSectionItems(section.id);
    if (structuredItems !== null) {
      if (structuredItems.length === 0) {
        return <View wrap={false}>{headingEl}</View>;
      }
      return (
        <>
          {renderStructuredItem(structuredItems[0], headingEl, true)}
          {structuredItems
            .slice(1)
            .map((entry) => renderStructuredItem(entry, undefined, false))}
        </>
      );
    }

    if (section.id === "skills") {
      const visibleLangs = (resume.languages ?? []).filter(
        (lang) => lang.visible !== false && lang.name.trim()
      );
      const langSummary = visibleLangs
        .map((lang) => {
          const level = formatCefrLevelLabel(lang.level, locale);
          const detail = [level, lang.note?.trim()].filter(Boolean).join(" – ");
          return detail ? `${lang.name} (${detail})` : lang.name;
        })
        .join(" · ");
      const skillBlocks = buildRichTextBlocks(resume.skillContent);
      const firstBlock = skillBlocks[0] ?? null;
      const restBlocks = skillBlocks.slice(1);
      const langNode = langSummary ? (
        <Text key="lang-summary" style={{ marginTop: 4 }}>
          {`${translateLabel?.("languagesLabel") ?? getLanguagesFallbackLabel(locale)}: ${langSummary}`}
        </Text>
      ) : null;

      return (
        <>
          <View wrap={false}>
            {headingEl}
            {firstBlock ?? langNode}
          </View>
          {restBlocks}
          {firstBlock ? langNode : null}
        </>
      );
    }

    if (section.id === "selfEvaluation") {
      const evalBlocks = buildRichTextBlocks(resume.selfEvaluationContent);
      return (
        <>
          <View wrap={false}>
            {headingEl}
            {evalBlocks[0] ?? null}
          </View>
          {evalBlocks.slice(1)}
        </>
      );
    }

    if (section.id === "certificates") {
      return (
        <View wrap={false}>
          {headingEl}
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {resume.certificates.map((x) => (
              <Image
                key={x.id}
                src={x.url}
                style={{
                  width: `${Math.max(1, Math.min(100, x.width))}%`,
                  objectFit: "contain",
                }}
              />
            ))}
          </View>
        </View>
      );
    }

    return headingEl;
  };
  const paper = getPaperDimensions(g.pageSize);
  const metadata = buildCleanPdfMetadata(resume);
  return <Document title={metadata.title} author={metadata.author} subject={metadata.subject} keywords={metadata.keywords} creator={metadata.creator} producer={metadata.producer}><Page size={{ width: paper.widthPt, height: paper.heightPt }} style={[styles.page, { fontFamily: fontFamily as unknown as string, padding: (g.pagePadding ?? 32) * .75, fontSize: (g.baseFontSize || 14) * .75, lineHeight: g.lineHeight || 1.5 }]}>
    {sections.map((section) => section.id === "basic" ? <View key={section.id}>{header}</View> : <View key={section.id} style={{ marginTop: (g.sectionSpacing ?? 24) * .75 }}>{renderSectionWithHeading(section)}</View>)}
  </Page></Document>;
}
function extractHtmlText(html?: string): string {
  if (!html) return "";
  if (typeof DOMParser !== "undefined") {
    return (
      new DOMParser().parseFromString(normalizeRichTextContent(html), "text/html").body
        .textContent ?? ""
    );
  }
  return html.replace(/<[^>]+>/g, " ");
}

function collectClassicResumeText(
  resume: ResumeData,
  locale: string,
  translateLabel?: (key: string) => string
): string {
  const parts: string[] = [];
  const push = (value?: string | null) => {
    if (value) parts.push(value);
  };
  const { basic, globalSettings: g } = resume;
  const complianceMode = resolveComplianceMode(resume, locale);
  const date = (value: string) => formatDateString(value, locale, g.dateFormat);
  const sections = [...resume.menuSections].filter((s) => s.enabled);

  push(basic.name);
  push(basic.title);
  for (const field of getClassicContacts(basic, locale, g.dateFormat, translateLabel, complianceMode)) {
    push(field.label);
    push(field.value);
  }

  for (const section of sections) {
    push(section.title);
    switch (section.id) {
      case "basic":
        break;
      case "education":
        for (const x of resume.education) {
          if (x.visible === false) continue;
          push(x.school);
          push(x.major);
          push(x.degree);
          push(x.gpa);
          push(formatDateRange(x.startDate, x.endDate, locale, g.dateFormat));
          push(extractHtmlText(x.description));
        }
        break;
      case "experience":
        for (const x of resume.experience) {
          if (x.visible === false) continue;
          push(x.company);
          push(x.position);
          push(date(x.date));
          push(extractHtmlText(x.details));
        }
        break;
      case "projects":
        for (const x of resume.projects) {
          if (x.visible === false) continue;
          push(x.name);
          push(x.role);
          push(date(x.date));
          push(getProjectLinkMeta(x, { preferFullUrl: g.centerSubtitle })?.label);
          push(extractHtmlText(x.description));
        }
        break;
      case "publications":
        for (const x of resume.publications ?? []) {
          if (x.visible === false) continue;
          push(x.title);
          push(x.venue);
          push(normalizeDateFormat(g.dateFormat) ? date(x.date) : x.date);
          push(x.authors);
          push(x.status ? getPublicationStatusLabel(x.status, locale) || x.status : "");
          push(extractHtmlText(x.description));
          push(x.link);
        }
        break;
      case "skills":
        push(extractHtmlText(resume.skillContent));
        push(translateLabel?.("languagesLabel") ?? getLanguagesFallbackLabel(locale));
        for (const lang of resume.languages ?? []) {
          if (lang.visible === false || !lang.name.trim()) continue;
          push(lang.name);
          push(formatCefrLevelLabel(lang.level, locale));
          push(lang.note);
        }
        break;
      case "selfEvaluation":
        push(extractHtmlText(resume.selfEvaluationContent));
        break;
      case "certificates":
        break;
      default:
        for (const x of resume.customData[section.id] ?? []) {
          if (x.visible === false) continue;
          push(x.title);
          push(x.subtitle);
          push(date(x.dateRange));
          push(extractHtmlText(x.description));
        }
        break;
    }
  }

  return parts.join(" ");
}

export async function createClassicPdf(resume: ResumeData, locale = "zh", translateLabel?: (key: string) => string): Promise<Blob> {
  const resumeText = collectClassicResumeText(resume, locale, translateLabel);
  const fontFamily = await prepareResumeFontAsync(resume.globalSettings.fontFamily, resumeText);
  const [photo, education, experience, certificates] = await Promise.all([
    ensurePdfCompatibleImage(resume.basic.photo),
    Promise.all(
      resume.education.map(async (item) =>
        item.logo
          ? { ...item, logo: await ensurePdfCompatibleImage(item.logo) }
          : item
      )
    ),
    Promise.all(
      resume.experience.map(async (item) =>
        item.logo
          ? { ...item, logo: await ensurePdfCompatibleImage(item.logo) }
          : item
      )
    ),
    Promise.all(
      (resume.certificates ?? []).map(async (cert) => ({
        ...cert,
        url: await ensurePdfCompatibleImage(cert.url),
      }))
    ),
  ]);
  const compatibleResume: ResumeData = {
    ...resume,
    basic: {
      ...resume.basic,
      ...(photo ? { photo } : {}),
    },
    education,
    experience,
    certificates: certificates.filter((cert) => Boolean(cert.url)),
  };
  return pdf(<ClassicDocument resume={compatibleResume} locale={locale} translateLabel={translateLabel} fontFamily={fontFamily} />).toBlob();
}
