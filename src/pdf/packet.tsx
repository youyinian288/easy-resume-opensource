import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { Document, Image, Page, Text, View, pdf } from "@react-pdf/renderer";
import { prepareResumeFontAsync } from "./font";
import { DEFAULT_TEMPLATES } from "@/config";
import ResumeTemplateComponent from "@/components/templates";
import { preloadTemplateComponent } from "@/components/templates/loader";
import { resolveComplianceMode } from "@/lib/regionalCompliance";
import type { ResumeData, ResumePageSize } from "@/types/resume";
import {
  bakeObjectFitCoverImages,
  getSafeFileName,
  optimizeImages,
  prepareResumeCapture,
  waitForImages,
} from "@/utils/export";
import { ensurePdfCompatibleImage } from "@/utils/imageUtils";
import { getFontFaceCss, isFontFamilyDeclared, normalizeFontFamily, resolveResumeLang } from "@/utils/fonts";
import { getPaperDimensions, normalizePageSize } from "@/utils/resumeLayout";
import { renderElementToPdfPages } from "./template";
import { buildCleanPdfMetadata } from "./metadata";

async function renderOffscreenTemplatePages({
  resume,
  templateId,
  pagePadding,
  fontFamily,
  locale,
  pageSize,
  keyPrefix,
}: {
  resume: ResumeData;
  templateId: string;
  pagePadding: number;
  fontFamily?: string;
  locale?: string;
  pageSize?: ResumePageSize;
  keyPrefix: string;
}): Promise<React.ReactElement[]> {
  const template =
    DEFAULT_TEMPLATES.find((entry) => entry.id === templateId) ?? DEFAULT_TEMPLATES[0];
  await preloadTemplateComponent(template.layout);

  const resolvedPageSize = normalizePageSize(pageSize ?? resume.globalSettings?.pageSize);
  const paper = getPaperDimensions(resolvedPageSize);
  const effectivePadding =
    template.spacing.contentPadding !== undefined
      ? template.spacing.contentPadding
      : pagePadding;

  const container = document.createElement("div");
  container.style.position = "fixed";
  container.style.left = "-9999px";
  container.style.top = "0";
  container.style.width = `${paper.widthMm}mm`;
  container.style.backgroundColor = "#ffffff";
  container.style.zIndex = "-1";

  const resumeLang = resolveResumeLang({
    locale,
    templateId: template.id,
    complianceMode: resolveComplianceMode(resume, locale),
  });
  const resolvedFontFamily = normalizeFontFamily(fontFamily, resumeLang);

  const rootEl = document.createElement("div");
  rootEl.lang = resumeLang;
  rootEl.dataset.pageSize = paper.size;
  rootEl.style.width = `${paper.widthMm}mm`;
  rootEl.style.padding = `${effectivePadding}px`;
  rootEl.style.boxSizing = "border-box";
  rootEl.style.backgroundColor = "#ffffff";
  rootEl.style.fontFamily = resolvedFontFamily;

  if (!isFontFamilyDeclared(resolvedFontFamily)) {
    const styleEl = document.createElement("style");
    styleEl.textContent = await getFontFaceCss(resolvedFontFamily);
    rootEl.appendChild(styleEl);
  }

  const contentEl = document.createElement("div");
  contentEl.dataset.resumeContent = "true";
  rootEl.appendChild(contentEl);
  container.appendChild(rootEl);
  document.body.appendChild(container);

  const root = createRoot(contentEl);
  try {
    const templateData: ResumeData = {
      ...resume,
      templateId: template.id,
      globalSettings: {
        ...resume.globalSettings,
        pageSize: paper.size,
        pagePadding: effectivePadding,
        themeColor: resume.globalSettings?.themeColor || template.colorScheme.primary,
      },
    };
    flushSync(() => {
      root.render(<ResumeTemplateComponent data={templateData} template={template} />);
    });
    await optimizeImages(rootEl);
    await waitForImages(rootEl);
    await bakeObjectFitCoverImages(rootEl);
    await document.fonts.ready;
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const widthPx = rootEl.getBoundingClientRect().width || paper.widthPx;
    return await renderElementToPdfPages({
      clonedElement: rootEl,
      contentWidthPx: widthPx,
      pagePadding: effectivePadding,
      fontFamily,
      pageSize: paper.size,
      keyPrefix,
    });
  } finally {
    root.unmount();
    container.remove();
  }
}

async function buildGermanDeckblattPage(
  resume: ResumeData,
  fontFamily?: string,
  pageSize?: ResumePageSize
): Promise<React.ReactElement> {
  const paper = getPaperDimensions(pageSize ?? resume.globalSettings?.pageSize);
  const deckblattText = [
    "BEWERBUNG",
    resume.basic.title || "Bewerbungsunterlagen",
    resume.basic.targetCompany,
    resume.basic.name,
    resume.basic.location,
    resume.basic.phone,
    resume.basic.email,
    "·",
    "Anlagen",
    "• Anschreiben",
    "• Tabellarischer Lebenslauf",
    (resume.certificates?.length ?? 0) > 0
      ? `• Zeugnisse & Zertifikate (${resume.certificates.length})`
      : "",
  ]
    .filter(Boolean)
    .join(" ");
  const family = await prepareResumeFontAsync(fontFamily, deckblattText);
  const photoUrl =
    resume.basic.photo && resume.basic.photoConfig?.visible !== false
      ? await ensurePdfCompatibleImage(resume.basic.photo)
      : null;

  return (
    <Page
      key="de-deckblatt"
      size={{ width: paper.widthPt, height: paper.heightPt }}
      wrap={false}
      style={{
        padding: 56,
        backgroundColor: "#ffffff",
        fontFamily: family as unknown as string,
        justifyContent: "space-between",
      }}
    >
      <View style={{ marginTop: 28, alignItems: "center" }}>
        <Text
          style={{
            fontSize: 12,
            letterSpacing: 3,
            color: "#64748B",
            marginBottom: 10,
          }}
        >
          BEWERBUNG
        </Text>
        <Text
          style={{
            fontSize: 24,
            fontWeight: 700,
            color: "#0F172A",
            textAlign: "center",
            marginBottom: 8,
          }}
        >
          {resume.basic.title || "Bewerbungsunterlagen"}
        </Text>
        {resume.basic.targetCompany ? (
          <Text style={{ fontSize: 13, color: "#475569", marginBottom: 24 }}>
            {resume.basic.targetCompany}
          </Text>
        ) : null}

        {photoUrl ? (
          <View
            style={{
              width: 120,
              height: 160,
              marginTop: 18,
              marginBottom: 24,
              borderRadius: 4,
              overflow: "hidden",
              borderWidth: 1,
              borderColor: "#E2E8F0",
            }}
          >
            <Image
              src={photoUrl}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          </View>
        ) : null}

        <Text
          style={{
            fontSize: 18,
            fontWeight: 600,
            color: "#0F172A",
            marginTop: 8,
          }}
        >
          {resume.basic.name}
        </Text>
        <Text style={{ fontSize: 11, color: "#475569", marginTop: 8 }}>
          {[resume.basic.location, resume.basic.phone, resume.basic.email]
            .filter(Boolean)
            .join("  ·  ")}
        </Text>
      </View>

      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: "#CBD5E1",
          paddingTop: 18,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: 700,
            color: "#0F172A",
            marginBottom: 6,
          }}
        >
          Anlagen
        </Text>
        <Text style={{ fontSize: 10, color: "#475569", marginBottom: 3 }}>
          • Anschreiben
        </Text>
        <Text style={{ fontSize: 10, color: "#475569", marginBottom: 3 }}>
          • Tabellarischer Lebenslauf
        </Text>
        {(resume.certificates?.length ?? 0) > 0 ? (
          <Text style={{ fontSize: 10, color: "#475569" }}>
            • Zeugnisse & Zertifikate ({resume.certificates.length})
          </Text>
        ) : null}
      </View>
    </Page>
  );
}

export async function createApplicationPacketPdf(
  resume: ResumeData,
  fontFamily?: string,
  locale?: string
): Promise<{ blob: Blob; fileName: string }> {
  const mode = resolveComplianceMode(resume, locale);
  const pageSize = normalizePageSize(resume.globalSettings?.pageSize);
  const pagePadding = resume.globalSettings?.pagePadding || 0;
  const baseName = getSafeFileName(resume.title);
  const pages: React.ReactElement[] = [];

  if (mode === "de-din") {
    if (resume.globalSettings?.includeDeckblatt) {
      pages.push(await buildGermanDeckblattPage(resume, fontFamily, pageSize));
    }
    const coverPages = await renderOffscreenTemplatePages({
      resume,
      templateId: "de-anschreiben",
      pagePadding: 34,
      fontFamily,
      locale,
      pageSize,
      keyPrefix: "de-anschreiben",
    });
    const cvPages = await renderOffscreenTemplatePages({
      resume,
      templateId: "de-lebenslauf",
      pagePadding: 28,
      fontFamily,
      locale,
      pageSize,
      keyPrefix: "de-lebenslauf",
    });
    pages.push(...coverPages, ...cvPages);
  } else if (mode === "jp-jis") {
    // Single data source -> Linked JIS Rirekisho + Shokumukeirekisho dual-document PDF!
    const rirekishoPages = await renderOffscreenTemplatePages({
      resume,
      templateId: "jp-rirekisho",
      pagePadding: 24,
      fontFamily,
      locale: "ja",
      pageSize,
      keyPrefix: "jp-rirekisho",
    });
    const shokumuPages = await renderOffscreenTemplatePages({
      resume,
      templateId: "jp-shokumukeirekisho",
      pagePadding: 28,
      fontFamily,
      locale: "ja",
      pageSize,
      keyPrefix: "jp-shokumukeirekisho",
    });
    pages.push(...rirekishoPages, ...shokumuPages);
  } else if (mode === "fr-cv") {
    const coverPages = await renderOffscreenTemplatePages({
      resume,
      templateId: "fr-lettre-motivation",
      pagePadding: 34,
      fontFamily,
      locale,
      pageSize,
      keyPrefix: "fr-lettre",
    });
    const cvPages = await renderOffscreenTemplatePages({
      resume,
      templateId: "fr-cv",
      pagePadding: 0,
      fontFamily,
      locale,
      pageSize,
      keyPrefix: "fr-cv",
    });
    pages.push(...coverPages, ...cvPages);
  } else {
    const capture = await prepareResumeCapture({
      elementId: "resume-preview",
      pagePadding,
      fontFamily,
      pageSize,
    });
    try {
      const mainPages = await renderElementToPdfPages({
        clonedElement: capture.clonedElement,
        contentWidthPx: capture.contentWidthPx,
        pagePadding,
        fontFamily,
        pageSize,
        keyPrefix: "resume",
      });
      pages.push(...mainPages);
    } finally {
      capture.container.remove();
    }
  }

  const certPaper = getPaperDimensions(pageSize);
  const certs = resume.certificates ?? [];
  for (let index = 0; index < certs.length; index += 1) {
    const cert = certs[index];
    if (!cert.url) continue;
    const compatibleUrl = await ensurePdfCompatibleImage(cert.url);
    if (!compatibleUrl) continue;
    pages.push(
      <Page
        key={`cert-${cert.id}-${index}`}
        size={{ width: certPaper.widthPt, height: certPaper.heightPt }}
        wrap={false}
        style={{
          padding: 24,
          backgroundColor: "#ffffff",
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <View
          style={{
            width: "100%",
            height: "100%",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <Image
            src={compatibleUrl}
            style={{
              maxWidth: "100%",
              maxHeight: "100%",
              objectFit: "contain",
            }}
          />
        </View>
      </Page>
    );
  }

  const metadata = buildCleanPdfMetadata(resume);
  const blob = await pdf(
    <Document
      title={metadata.title}
      author={metadata.author}
      subject={metadata.subject}
      keywords={metadata.keywords}
      creator={metadata.creator}
      producer={metadata.producer}
    >
      {pages}
    </Document>
  ).toBlob();
  const suffix =
    mode === "de-din"
      ? "Bewerbungsmappe"
      : mode === "jp-jis"
        ? "Rirekisho_Shokumukeirekisho"
        : mode === "fr-cv"
          ? "Dossier_Candidature"
          : "Application_Packet";

  return {
    blob,
    fileName: `${baseName}_${suffix}.pdf`,
  };
}
