import React from "react";
import { Document, Page, Link, Text, View, Image, Svg, Path, Rect, Circle, Font, StyleSheet, pdf } from "@react-pdf/renderer";
import type { ResumeData, LogoConfig } from "@/types/resume";

import { getClassicContacts } from "@/lib/classicContacts";
import { getProjectLinkMeta } from "@/domain/resume/fieldHelpers";
import { normalizeLinkHref, normalizeRichTextContent } from "@/shared/utils/richTextHtml";
import { formatDateRange, formatDateString, normalizeDateFormat } from "@/shared/utils/formatters";
import { normalizePageSize } from "@/features/export/paperMetrics";
import { registerResumeFont } from "./font";

Font.registerHyphenationCallback((word) => /[\u3400-\u9fff]/.test(word) ? Array.from(word) : [word]);

const styles = StyleSheet.create({
  page: { color: "#212529" },
  header: { flexDirection: "row", alignItems: "center", gap: 18 },
  identity: { flexDirection: "row", alignItems: "center", gap: 18, maxWidth: "42%" },
  name: { fontSize: 22.5, fontWeight: 700, lineHeight: 1.3 },
  title: { fontSize: 13.5, lineHeight: 1.4 },
  fields: { flex: 1, flexDirection: "row", flexWrap: "wrap" },
  field: { width: "50%", flexDirection: "row", alignItems: "center", paddingVertical: 3, paddingRight: 8 },
  heading: { fontWeight: 700, borderBottomWidth: 0.75, paddingBottom: 6 },
  itemHead: { flexDirection: "row", alignItems: "center" },
  itemTitle: { flex: 1.5, fontWeight: 700 },
  itemSubtitle: { flex: 1 },
  itemDate: { flex: 1, textAlign: "right" },
  listRow: { flexDirection: "row", paddingLeft: 4 },
  bullet: { width: 15 },
  listText: { flex: 1 },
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
  if (node.nodeType === Node.TEXT_NODE) return node.textContent;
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

function RichText({ html }: { html?: string }) {
  if (!html) return null;
  const body = new DOMParser().parseFromString(normalizeRichTextContent(html), "text/html").body;
  function blocks(parent: HTMLElement): React.ReactNode[] {
    const result: React.ReactNode[] = [];
    const alignment = parent.style.textAlign;
    const textAlign = ["center", "right", "justify"].includes(alignment) ? alignment as "center" | "right" | "justify" : "left";
    let line: ChildNode[] = [];
    function flushLine() {
      if (line.some(node => node.nodeType !== Node.TEXT_NODE || node.textContent?.trim())) {
        result.push(<Text key={result.length} style={{ textAlign }}>
          {line.map((node, index) => inline(node, String(index)))}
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
          result.push(<View key={result.length} style={styles.listRow}>
            <Text style={styles.bullet}>{node.tagName === "OL" ? `${start + index}.` : "•"}</Text>
            <View style={styles.listText}>{blocks(li)}</View>
          </View>);
        });
      } else if (node instanceof HTMLElement && ["P", "DIV", "SECTION"].includes(node.tagName)) {
        flushLine();
        result.push(<View key={result.length}>{blocks(node)}</View>);
      } else {
        line.push(node);
      }
    }
    flushLine();
    return result;
  }
  return <View>{blocks(body)}</View>;
}
const radius = (config?: LogoConfig) => config?.borderRadius === "full" ? 999 : config?.borderRadius === "medium" ? 6 : config?.borderRadius === "custom" ? (config.customBorderRadius || 0) * .75 : 0;

type DocumentProps = {
  resume: ResumeData;
  locale: string;
  translateLabel?: (key: string) => string;
  fontFamily: string;
};

function ClassicDocument({ resume, locale, translateLabel, fontFamily }: DocumentProps) {
  const { basic, globalSettings: g } = resume;
  const sections = [...resume.menuSections].filter((s) => s.enabled).sort((a, b) => a.order - b.order);
  const contacts = getClassicContacts(basic, locale, g.dateFormat, translateLabel);
  const date = (value: string) => formatDateString(value, locale, g.dateFormat);
  const showField = (key: string) => basic.fieldOrder?.find((f) => f.key === key)?.visible !== false;
  const header = <View style={[styles.header, basic.layout === "right" ? { flexDirection: "row-reverse" } : basic.layout === "center" ? { flexDirection: "column" } : {}]}>
    <View style={[styles.identity, basic.layout === "right" ? { flexDirection: "row-reverse" } : basic.layout === "center" ? { flexDirection: "column", maxWidth: "100%" } : {}]}>
      {basic.photo && basic.photoConfig?.visible !== false ? <Image src={basic.photo} style={{ width: (basic.photoConfig?.width || 100) * .75, height: (basic.photoConfig?.height || 100) * .75, objectFit: "cover", borderRadius: radius(basic.photoConfig) }} /> : null}
      <View>{showField("name") && basic.name ? <Text style={styles.name}>{basic.name}</Text> : null}{showField("title") && basic.title ? <Text style={styles.title}>{basic.title}</Text> : null}</View>
    </View>
    <View style={styles.fields}>
      {contacts.map(field => (
        <View key={field.key} style={styles.field}>
          {g.useIconMode ? <ContactIcon name={field.icon} /> : field.label && <Text>{field.label}: </Text>}
          <Text style={{ flexShrink: 1 }}>
            {field.href ? (
              <Link src={field.href} style={{ color: "#212529", textDecoration: field.key === "email" && !basic.emailUnderline ? "none" : "underline" }}>
                {field.value}
              </Link>
            ) : field.value}
          </Text>
        </View>
      ))}
    </View>
  </View>;
  const item = (
    key: string, title: string, subtitle: string, when: string, details?: string,
    { logo, logoConfig, link }: { logo?: string; logoConfig?: LogoConfig; link?: ReturnType<typeof getProjectLinkMeta> } = {},
  ) => (
    <View key={key} style={{ marginTop: (g.paragraphSpacing ?? 12) * .75 }}>
      <View style={styles.itemHead} minPresenceAhead={24}>
        {logo && logoConfig?.visible !== false && <Image src={logo} style={{ width: (logoConfig?.width || 20) * .75, height: (logoConfig?.height || 20) * .75, objectFit: "contain", borderRadius: radius(logoConfig), marginRight: 6 }} />}
        <Text style={[styles.itemTitle, { fontSize: (g.subheaderSize || 16) * .75 }]}>{title}</Text>
        {link && !g.centerSubtitle && <Text style={styles.itemSubtitle}><Link src={link.href}>{link.label}</Link></Text>}
        {g.centerSubtitle && subtitle && <Text style={styles.itemSubtitle}>{subtitle}</Text>}
        <Text style={styles.itemDate}>{when}</Text>
      </View>
      {!g.centerSubtitle && subtitle && <Text>{subtitle}</Text>}
      {link && g.centerSubtitle && <Text><Link src={link.href}>{link.label}</Link></Text>}
      {details && <View style={{ marginTop: 3 }}><RichText html={details}/></View>}
    </View>
  );
  const renderSection = (id: string) => {
    switch (id) {
      case "basic": return header;
      case "education": return resume.education.filter((x) => x.visible !== false).map((x) => item(x.id, x.school, [x.major, x.degree, x.gpa && `GPA ${x.gpa}`].filter(Boolean).join(" · "), formatDateRange(x.startDate, x.endDate, locale, g.dateFormat), x.description, { logo: x.logo, logoConfig: x.logoConfig }));
      case "experience": return resume.experience.filter((x) => x.visible !== false).map((x) => item(x.id, x.company, x.position, date(x.date), x.details, { logo: x.logo, logoConfig: x.logoConfig }));
      case "projects": return resume.projects.filter((x) => x.visible !== false).map((x) => item(x.id, x.name, x.role, date(x.date), x.description, { link: getProjectLinkMeta(x, { preferFullUrl: g.centerSubtitle }) }));
      case "publications": return (resume.publications ?? []).filter((x) => x.visible !== false).map((x) => item(x.id, x.title, x.venue, normalizeDateFormat(g.dateFormat) ? date(x.date) : x.date, [x.authors, x.status, x.description, x.link].filter(Boolean).join("<br/>")));
      case "skills": return <RichText html={resume.skillContent}/>;
      case "selfEvaluation": return <RichText html={resume.selfEvaluationContent}/>;
      case "certificates": return <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{resume.certificates.map((x) => <Image key={x.id} src={x.url} style={{ width: `${Math.max(1, Math.min(100, x.width))}%`, objectFit: "contain" }} />)}</View>;
      default: return (resume.customData[id] ?? []).filter((x) => x.visible !== false).map((x) => item(x.id, x.title, x.subtitle, date(x.dateRange), x.description));
    }
  };
  const pageSize = normalizePageSize(g.pageSize);
  return <Document><Page size={pageSize} style={[styles.page, { fontFamily, padding: (g.pagePadding ?? 32) * .75, fontSize: (g.baseFontSize || 14) * .75, lineHeight: g.lineHeight || 1.5 }]}>
    {sections.map((section) => section.id === "basic" ? <View key={section.id}>{renderSection(section.id)}</View> : <View key={section.id} style={{ marginTop: (g.sectionSpacing ?? 24) * .75 }}><Text style={[styles.heading, { fontSize: (g.headerSize || 18) * .75, color: g.themeColor || "#000", borderBottomColor: g.themeColor || "#000", marginBottom: (g.paragraphSpacing ?? 12) * .75 }]} minPresenceAhead={32}>{section.title}</Text>{renderSection(section.id)}</View>)}
  </Page></Document>;
}
export async function createClassicPdf(resume: ResumeData, locale = "zh", translateLabel?: (key: string) => string): Promise<Blob> {
  const fontFamily = registerResumeFont(resume.globalSettings.fontFamily);
  return pdf(<ClassicDocument resume={resume} locale={locale} translateLabel={translateLabel} fontFamily={fontFamily} />).toBlob();
}
