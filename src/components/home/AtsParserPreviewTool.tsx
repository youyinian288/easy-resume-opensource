import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Copy,
  FileSearch,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { useRouter } from "@/lib/navigation";
import { parseRawResumeTextToResume } from "@/utils/docxImport";
import {
  inspectPdfForAts,
  type PdfAtsInspectionResult,
} from "@/utils/pdfTextExtract";

interface AtsParserPreviewToolProps {
  mode?: "parser" | "canva";
}

const ISSUE_LABELS: Record<
  PdfAtsInspectionResult["issues"][number]["id"],
  { title: string; advice: string }
> = {
  scannedOrImagePdf: {
    title: "Image-only or non-selectable text detected",
    advice:
      "ATS parsers read almost zero characters from this file. Export a real vector PDF with selectable text.",
  },
  multiColumnRisk: {
    title: "Multi-column or design-tool layout risk",
    advice:
      "Text boxes and sidebars can interleave left/right columns during Workday or Greenhouse parsing.",
  },
  oversizedForJapan: {
    title: "File exceeds 2 MB portal limit",
    advice:
      "Japanese and many enterprise ATS portals reject uploads over 2 MB. Rebuilding as vector PDF keeps it under 500 KB.",
  },
  oversizedForWeb: {
    title: "File exceeds 500 KB recommended size",
    advice:
      "Heavy raster graphics bloat file size. A clean single-column vector PDF typically stays under 200 KB.",
  },
  missingEmail: {
    title: "No email address extracted",
    advice:
      "If your email is inside a graphic header or icon box, ATS systems may drop your contact info.",
  },
  missingPhone: {
    title: "No phone number extracted",
    advice:
      "Keep phone numbers in plain text near the top header without decorative icons.",
  },
  garbledSpacing: {
    title: "Broken character kerning detected",
    advice:
      "Spaced-out letters (e.g. 'E x p e r i e n c e') break keyword matching in ATS search.",
  },
  aiMetadataFootprint: {
    title: "Builder / AI tool footprint found in PDF metadata",
    advice:
      "Recruiters inspect Author/Creator fields for 'React' or SaaS builder tags. Clean your PDF metadata before submitting.",
  },
  ligatureCorruption: {
    title: "Unicode font ligatures (fi/fl/ffi) detected",
    advice:
      "Legacy ATS extractors drop ligature characters in words like 'efficient' or 'workflow'. Export with ligatures disabled.",
  },
  emDashHazard: {
    title: "Em-dash (—) characters detected",
    advice:
      "Long em-dashes can split tokens in older ATS parsers and often read like AI-generated prose. Replace with hyphens or commas.",
  },
};

export const AtsParserPreviewTool: React.FC<AtsParserPreviewToolProps> = ({
  mode = "parser",
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isReconstructing, setIsReconstructing] = useState(false);
  const [result, setResult] = useState<PdfAtsInspectionResult | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setErrorText("Please upload a PDF file (.pdf).");
      setStatusNotice(null);
      return;
    }
    setIsAnalyzing(true);
    setErrorText(null);
    setStatusNotice(null);
    try {
      const inspected = await inspectPdfForAts(file, {
        renderPreviews: true,
        maxPreviewPages: 3,
      });
      setResult(inspected);
    } catch (error) {
      console.error("ATS PDF inspection failed:", error);
      setErrorText(
        "Could not parse this PDF locally. Check that the file is not password-protected."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void handleFile(file);
  };

  const handleReconstruct = async () => {
    if (!result) return;
    setIsReconstructing(true);
    setErrorText(null);
    setStatusNotice(null);
    try {
      const baseTitle = result.fileName.replace(/\.pdf$/i, "");
      const resume = parseRawResumeTextToResume(result.rawText, {
        locale: "en",
        templateId: "classic",
        title: `${baseTitle} (ATS Clean)`,
      });
      const { useResumeStore } = await import("@/store/useResumeStore");
      const { addResume, setActiveResume } = useResumeStore.getState();
      const newId = addResume(resume);
      setActiveResume(newId);
      setStatusNotice("Reconstructed as a clean single-column ATS resume. Opening editor...");
      router.push({ to: "/app/workbench/$id", params: { id: newId } });
    } catch (error) {
      console.error("ATS resume reconstruction failed:", error);
      setErrorText("Could not open the reconstructed resume in the editor. Please try again.");
    } finally {
      setIsReconstructing(false);
    }
  };

  const handleCopyText = async () => {
    if (!result?.rawText) return;
    setErrorText(null);
    try {
      await navigator.clipboard.writeText(result.rawText);
      setStatusNotice("Extracted raw ATS text copied to clipboard.");
    } catch {
      setErrorText("Could not copy to clipboard. Check browser clipboard permissions.");
      setStatusNotice(null);
    }
  };

  return (
    <div className="seo-tool-card">
      <input
        ref={inputRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={handleFileChange}
      />

      <div className="seo-tool-header">
        <div className="seo-tool-header-copy">
          <div className="seo-tool-badge-pill">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>100% Local Browser Parsing · Zero Server Upload</span>
          </div>
          <h2>
            {mode === "canva"
              ? "Drop Your Canva or Design PDF to Test & Rebuild for ATS"
              : "Upload Any Resume PDF to See What ATS Actually Extracts"}
          </h2>
          <p>
            Compare your visual PDF on the left with the exact linear text stream ATS systems read on the right — no sign-up required.
          </p>
        </div>

        <button
          type="button"
          disabled={isAnalyzing}
          onClick={() => inputRef.current?.click()}
          className="seo-tool-btn seo-tool-btn-primary"
        >
          {isAnalyzing ? (
            <>
              <Loader2 size={16} className="seo-spin" aria-hidden="true" />
              <span>Inspecting PDF...</span>
            </>
          ) : (
            <>
              <Upload size={16} aria-hidden="true" />
              <span>Select Resume PDF</span>
            </>
          )}
        </button>
      </div>

      {statusNotice && (
        <div role="status" className="seo-tool-alert seo-tool-alert-success">
          <CheckCircle2 size={16} aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      {errorText && (
        <div role="alert" className="seo-tool-alert seo-tool-alert-error">
          <ShieldAlert size={16} aria-hidden="true" />
          <span>{errorText}</span>
        </div>
      )}

      {!result && !isAnalyzing && (
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const file = e.dataTransfer.files?.[0];
            if (file) void handleFile(file);
          }}
          onClick={() => inputRef.current?.click()}
          className="seo-tool-dropzone"
        >
          <FileSearch size={36} className="seo-tool-dropzone-icon" aria-hidden="true" />
          <p className="seo-tool-dropzone-title">
            Drag &amp; drop a PDF resume here, or click to choose a file
          </p>
          <p className="seo-tool-dropzone-hint">
            Detects Canva text boxes, multi-column interleaving, image-only scans, kerning breaks, and files over 500 KB / 2 MB.
          </p>
        </div>
      )}

      {result && (
        <>
          <div className="seo-tool-stat-grid">
            <div className="seo-tool-stat-card">
              <div className="seo-tool-stat-label">File Size</div>
              <div className="seo-tool-stat-value">
                {result.fileSizeBytes < 1024 * 1024
                  ? `${Math.max(1, Math.round(result.fileSizeBytes / 1024))} KB`
                  : `${(result.fileSizeBytes / (1024 * 1024)).toFixed(2)} MB`}
              </div>
            </div>
            <div className="seo-tool-stat-card">
              <div className="seo-tool-stat-label">Pages</div>
              <div className="seo-tool-stat-value">{result.pageCount}</div>
            </div>
            <div className="seo-tool-stat-card">
              <div className="seo-tool-stat-label">Extracted Chars</div>
              <div className="seo-tool-stat-value">
                {result.totalCharacters.toLocaleString()}
              </div>
            </div>
            <div className="seo-tool-stat-card">
              <div className="seo-tool-stat-label">Layout Risk</div>
              <div className="seo-tool-stat-value">
                {result.issues.length === 0
                  ? "Clean"
                  : `${result.issues.length} Flag(s)`}
              </div>
            </div>
          </div>

          {result.issues.length === 0 ? (
            <div className="seo-tool-alert seo-tool-alert-success">
              <CheckCircle2 size={18} aria-hidden="true" />
              <span>
                Clean linear text stream detected with zero major ATS parsing flags.
              </span>
            </div>
          ) : (
            <div className="seo-tool-issue-list">
              {result.issues.map((issue) => {
                const copy = ISSUE_LABELS[issue.id];
                return (
                  <div
                    key={issue.id}
                    className={`seo-tool-alert ${
                      issue.severity === "fail"
                        ? "seo-tool-alert-error"
                        : "seo-tool-alert-warn"
                    }`}
                  >
                    {issue.severity === "fail" ? (
                      <ShieldAlert size={16} className="seo-icon-danger" aria-hidden="true" />
                    ) : (
                      <AlertTriangle size={16} className="seo-icon-warn" aria-hidden="true" />
                    )}
                    <div>
                      <div className="seo-tool-alert-title">
                        {copy.title}
                        {issue.detail ? ` (${issue.detail})` : ""}
                      </div>
                      <p className="seo-tool-alert-sub">{copy.advice}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="seo-tool-split">
            <div className="seo-tool-pane">
              <div className="seo-tool-pane-header">
                <span className="seo-tool-pane-label">
                  Left: Visual PDF ({result.fileName})
                </span>
              </div>
              <div className="seo-tool-preview-scroll">
                {result.pagePreviews.map((src, idx) => (
                  <img
                    key={idx}
                    src={src}
                    alt={`Uploaded resume page ${idx + 1}`}
                  />
                ))}
              </div>
            </div>

            <div className="seo-tool-pane">
              <div className="seo-tool-pane-header">
                <span className="seo-tool-pane-label">
                  Right: Raw ATS Extracted Text
                </span>
                <button
                  type="button"
                  onClick={() => void handleCopyText()}
                  className="seo-tool-btn seo-tool-btn-sm"
                >
                  <Copy size={14} aria-hidden="true" />
                  <span>Copy Raw Text</span>
                </button>
              </div>
              <pre className="seo-tool-code">
                {result.rawText ||
                  "[Empty text stream — this PDF appears to be an image or flattened graphic.]"}
              </pre>
            </div>
          </div>

          <div className="seo-tool-cta-banner">
            <div>
              <strong>
                Rebuild as a Clean, Single-Column ATS Vector PDF + Editable DOCX
              </strong>
              <p>
                Imports your extracted text directly into EasyResume&apos;s free local editor — zero sign-up, zero watermark.
              </p>
            </div>
            <button
              type="button"
              disabled={isReconstructing}
              onClick={() => void handleReconstruct()}
              className="seo-tool-btn seo-tool-btn-primary"
            >
              <span>
                {isReconstructing
                  ? "Opening Editor..."
                  : "Reconstruct Clean ATS Resume"}
              </span>
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
};
