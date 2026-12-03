import { memo, type CSSProperties } from "react";
import type { ResumeData, MenuSection } from "@/types/resume";
import type { ResumeTemplate } from "@/types/template";
import Section from "./Section";
import "./document.css";

function ResumeDocument({ data, template }: { data: ResumeData; template: ResumeTemplate }) {
  const { layout, colorScheme } = template;
  const s = data.globalSettings ?? {};
  const pageHeight = s.pageSize === "LETTER" ? "279.4mm" : "297mm";
  const style = {
    backgroundColor: colorScheme.background,
    color: colorScheme.text,
    "--ink": s.themeColor ?? colorScheme.primary,
    "--section-gap": `${s.sectionSpacing ?? 24}px`,
    "--row-gap": `${s.paragraphSpacing ?? 12}px`,
    "--heading": `${s.headerSize ?? 18}px`,
    "--subheading": `${s.subheaderSize ?? 16}px`,
    "--body-size": `${s.baseFontSize ?? 14}px`,
    "--leading": s.lineHeight ?? 1.6,
    "--page-height": pageHeight,
    "--page-inset": `${s.pagePadding ?? 32}px`,
  } as CSSProperties;
  const ordered = data.menuSections.filter(section => section.enabled).sort((a, b) => a.order - b.order);
  const render = (section: MenuSection) => <Section key={section.id} section={section} data={data} layout={layout} />;

  if (layout === "modern") {
    const inSidebar = (section: MenuSection) => section.id === "basic" || section.id === "education";
    return (
      <table className="resume-sheet" data-layout={layout} style={style}>
        <tbody><tr>
          <td className="resume-sidebar">{["basic", "education"].map(id => ordered.find(s => s.id === id)).map(section => section && render(section))}</td>
          <td className="align-top px-4 pb-4">{ordered.filter(section => !inSidebar(section)).map(render)}</td>
        </tr></tbody>
      </table>
    );
  }

  const banner = layout === "creative" && ordered.find(section => section.id === "basic");
  return (
    <div className={layout === "editorial" ? "resume-sheet editorial-print-container" : "resume-sheet"} data-layout={layout} style={style}>
      {banner && <div className="resume-banner">{render(banner)}</div>}
      {ordered.filter(section => section !== banner).map(render)}
    </div>
  );
}

export default memo(ResumeDocument);
