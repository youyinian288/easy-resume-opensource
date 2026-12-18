import React, { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Download,
  FileSearch,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import {
  inspectPdfForAts,
  scrubPdfMetadataInPlace,
  type PdfAtsInspectionResult,
} from "@/utils/pdfTextExtract";
import { detectAiCliches } from "@/utils/aiDiff";

const QUICK_STOPWORDS = new Set([
  "the", "and", "for", "with", "that", "this", "from", "your", "you", "are",
  "our", "will", "have", "has", "was", "were", "been", "into", "across", "about",
  "more", "than", "also", "who", "what", "when", "where", "which", "while",
  "their", "them", "they", "can", "could", "should", "would", "must", "need",
  "work", "working", "team", "role", "position", "company", "experience",
  "years", "strong", "excellent", "good", "including", "using", "based", "build",
  "skills", "required", "preferred", "responsibilities", "requirements", "job",
  "description", "looking", "join", "seeking", "candidate", "ability", "well",
]);

const QUICK_SYNONYMS: string[][] = [
  ["aws", "amazon web services"],
  ["gcp", "google cloud", "google cloud platform"],
  ["k8s", "kubernetes"],
  ["ci/cd", "continuous integration", "continuous deployment"],
  ["ml", "machine learning"],
  ["ai", "artificial intelligence"],
  ["ts", "typescript"],
  ["js", "javascript"],
  ["postgres", "postgresql"],
  ["sql", "structured query language"],
  ["qa", "quality assurance"],
  ["pm", "product manager", "project manager"],
];

function extractTopJdTerms(jd: string): string[] {
  const cleaned = jd
    .replace(/\bci\s*\/\s*cd\b/gi, " ci_cd ")
    .replace(/c\+\+/gi, " cpp ")
    .replace(/c#/gi, " csharp ")
    .replace(/[()[\]{},;:"'“”‘’!?•·|/\\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  const map: Record<string, string> = { ci_cd: "CI/CD", cpp: "C++", csharp: "C#" };
  const counts = new Map<string, { label: string; count: number }>();
  for (const raw of cleaned.split(" ")) {
    const token = raw.replace(/^\.+|\.+$/g, "");
    const lower = token.toLowerCase();
    const isShortTech = /^(go|r|c|js|ts|ai|ml|ui|ux|qa|ci|cd|k8s|sql|aws|gcp|ios|api|pm)$/i.test(token);
    if (!(lower in map) && !isShortTech && lower.length < 3) continue;
    if (/^\d+$/.test(lower) || QUICK_STOPWORDS.has(lower)) continue;
    const label = map[lower] ?? token;
    const prev = counts.get(lower);
    if (prev) prev.count += 1;
    else counts.set(lower, { label, count: 1 });
  }
  return Array.from(counts.entries())
    .sort((a, b) => (b[1].count !== a[1].count ? b[1].count - a[1].count : b[0].length - a[0].length))
    .slice(0, 24)
    .map(([, v]) => v.label);
}

function hasTerm(haystackLower: string, term: string): boolean {
  const escaped = term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?<![a-z0-9+#.-])${escaped}(?![a-z0-9+#.-])`, "i").test(haystackLower);
}

type ActiveTool = "metadata" | "xray" | "jd";

export function FreeLocalToolsSection({
  defaultTool = "xray",
}: {
  defaultTool?: ActiveTool;
}) {
  const [activeTool, setActiveTool] = useState<ActiveTool>(defaultTool);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [inspection, setInspection] = useState<PdfAtsInspectionResult | null>(null);
  const [rawPdfBytes, setRawPdfBytes] = useState<Uint8Array | null>(null);
  const [cleanAuthor, setCleanAuthor] = useState("");
  const [cleanTitle, setCleanTitle] = useState("");
  const [scrubStatus, setScrubStatus] = useState<string | null>(null);

  const [resumeDraft, setResumeDraft] = useState("");
  const [jdDraft, setJdDraft] = useState("");

  const pdfInputRef = useRef<HTMLInputElement>(null);

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setBusy(true);
    setErrorMsg(null);
    setScrubStatus(null);
    try {
      const buffer = await file.arrayBuffer();
      const result = await inspectPdfForAts(file, { renderPreviews: false });
      setRawPdfBytes(new Uint8Array(buffer));
      setInspection(result);
      setResumeDraft(result.rawText);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not read this PDF locally."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleScrubAndDownload = () => {
    if (!rawPdfBytes || !inspection) return;
    const { bytes, scrubbedFields } = scrubPdfMetadataInPlace(rawPdfBytes, {
      author: cleanAuthor,
      title: cleanTitle,
    });
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const blob = new Blob([copy.buffer], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = inspection.fileName.replace(/\.pdf$/i, "") + "_clean.pdf";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    setScrubStatus(
      scrubbedFields.length > 0
        ? `Scrubbed metadata fields (${scrubbedFields.join(", ")}) locally and downloaded clean PDF.`
        : "Downloaded clean copy. No embedded literal tool tags were found in the Info dictionary."
    );
  };

  const jdAnalysis = useMemo(() => {
    const resumeLower = resumeDraft.toLowerCase();
    const terms = extractTopJdTerms(jdDraft);
    const matched: string[] = [];
    const missing: string[] = [];
    const acronymHints: Array<{ jdTerm: string; alias: string }> = [];

    for (const term of terms) {
      if (hasTerm(resumeLower, term)) {
        matched.push(term);
      } else {
        missing.push(term);
        const lower = term.toLowerCase();
        for (const group of QUICK_SYNONYMS) {
          if (!group.includes(lower)) continue;
          const found = group.find((cand) => cand !== lower && hasTerm(resumeLower, cand));
          if (found) {
            acronymHints.push({ jdTerm: term, alias: found });
            break;
          }
        }
      }
    }

    const cliches = detectAiCliches(resumeDraft);
    const emDashes = (resumeDraft.match(/—/g) ?? []).length;
    return { matched, missing, acronymHints, cliches, emDashes };
  }, [resumeDraft, jdDraft]);

  return (
    <section
      aria-label="Free Browser-Local ATS & PDF Tools"
      className="seo-tool-card"
    >
      <div className="seo-tool-header seo-tool-header-bordered">
        <div className="seo-tool-header-copy">
          <p className="seo-tool-eyebrow">
            100% Browser-Local · Zero Upload · Zero Paywall
          </p>
          <h2>Free Instant Resume Diagnostics &amp; PDF Scrubber</h2>
        </div>
        <div className="seo-tool-tabs">
          {(
            [
              ["xray", "ATS Raw-Text X-Ray"],
              ["metadata", "PDF Metadata Cleaner"],
              ["jd", "JD Keyword & AI Detox"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveTool(id)}
              data-active={activeTool === id ? "true" : "false"}
              className="seo-tool-tab"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        hidden
        onChange={handlePdfUpload}
      />

      {(activeTool === "xray" || activeTool === "metadata") && (
        <>
          <div className="seo-tool-upload-bar">
            <div className="seo-tool-upload-copy">
              <strong>
                {inspection
                  ? `Loaded: ${inspection.fileName} (${inspection.pageCount} page${inspection.pageCount > 1 ? "s" : ""})`
                  : "Select any Resume PDF (including Canva, Zety, Word, or LaTeX exports)"}
              </strong>
              <span>
                Runs completely offline in your browser via pdf.js. Your resume never leaves your device.
              </span>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => pdfInputRef.current?.click()}
              className="seo-tool-btn seo-tool-btn-primary"
            >
              <Upload size={15} aria-hidden="true" />
              <span>{busy ? "Inspecting..." : "Choose PDF Locally"}</span>
            </button>
          </div>

          {errorMsg && (
            <p role="alert" className="seo-tool-alert seo-tool-alert-error">
              {errorMsg}
            </p>
          )}

          {inspection && activeTool === "metadata" && (
            <div className="seo-tool-subpanel">
              <div className="seo-tool-alert">
                {inspection.hasAiOrToolFootprint ? (
                  <AlertTriangle size={16} className="seo-icon-warn" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={16} className="seo-icon-accent" aria-hidden="true" />
                )}
                <div>
                  <p className="seo-tool-alert-title">
                    {inspection.hasAiOrToolFootprint
                      ? "Builder / AI tool footprint detected in PDF properties"
                      : "No common builder tool footprint detected"}
                  </p>
                  <p className="seo-tool-alert-sub">
                    Author: <strong>{inspection.author || "(empty)"}</strong> · Creator:{" "}
                    <strong>{inspection.creator || "(empty)"}</strong> · Producer:{" "}
                    <strong>{inspection.producer || "(empty)"}</strong>
                  </p>
                </div>
              </div>

              <div className="seo-tool-grid-2">
                <input
                  type="text"
                  value={cleanAuthor}
                  onChange={(e) => setCleanAuthor(e.target.value)}
                  placeholder="Optional: Your Real Name for Author field"
                  className="seo-tool-input"
                />
                <input
                  type="text"
                  value={cleanTitle}
                  onChange={(e) => setCleanTitle(e.target.value)}
                  placeholder="Optional: Clean Document Title"
                  className="seo-tool-input"
                />
              </div>

              <div className="seo-tool-actions">
                <button
                  type="button"
                  onClick={handleScrubAndDownload}
                  className="seo-tool-btn seo-tool-btn-emerald"
                >
                  <Download size={15} aria-hidden="true" />
                  <span>Scrub Tool Tags &amp; Download Clean PDF</span>
                </button>
                <a
                  href="/app/dashboard/resumes?action=import"
                  className="seo-tool-link"
                >
                  <span>Rebuild in EasyResume (clean vector PDF + DOCX)</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </div>

              {scrubStatus && (
                <p role="status" className="seo-tool-alert seo-tool-alert-success">
                  {scrubStatus}
                </p>
              )}
            </div>
          )}

          {inspection && activeTool === "xray" && (
            <>
              <div className="seo-tool-stat-grid">
                <div className="seo-tool-stat-card">
                  <div className="seo-tool-stat-label">Layout Columns</div>
                  <div className="seo-tool-stat-value">
                    {inspection.estimatedColumns >= 2 ? "Multi-Column Risk" : "Single-Column Safe"}
                  </div>
                </div>
                <div className="seo-tool-stat-card">
                  <div className="seo-tool-stat-label">Extracted Chars</div>
                  <div className="seo-tool-stat-value">
                    {inspection.totalCharacters}
                  </div>
                </div>
                <div className="seo-tool-stat-card">
                  <div className="seo-tool-stat-label">Ligature Bugs (fi/fl)</div>
                  <div className="seo-tool-stat-value">
                    {inspection.ligatureCount}
                  </div>
                </div>
                <div className="seo-tool-stat-card">
                  <div className="seo-tool-stat-label">Em-Dash Hazards (—)</div>
                  <div className="seo-tool-stat-value">
                    {inspection.emDashCount}
                  </div>
                </div>
              </div>

              {inspection.issues.length > 0 && (
                <ul className="seo-tool-issue-list">
                  {inspection.issues.map((issue) => (
                    <li
                      key={issue.id}
                      className="seo-tool-alert seo-tool-alert-warn"
                    >
                      <AlertTriangle size={15} className="seo-icon-warn" aria-hidden="true" />
                      <span>
                        <strong>{issue.id}</strong>
                        {issue.detail ? ` — ${issue.detail}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="seo-tool-pane">
                <div className="seo-tool-pane-header">
                  <span className="seo-tool-pane-label landing-inline-flex">
                    <FileSearch size={14} aria-hidden="true" />
                    <span>Exact Plain-Text Reading Order (What ATS Scrapers See)</span>
                  </span>
                  <a
                    href="/app/dashboard/resumes?action=import"
                    className="seo-tool-link"
                  >
                    <span>Convert to Clean Single-Column Resume</span>
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </a>
                </div>
                <pre className="seo-tool-code seo-tool-code-dark">
                  {inspection.rawText || "(No selectable text found — this PDF appears to be a flattened image.)"}
                </pre>
              </div>
            </>
          )}
        </>
      )}

      {activeTool === "jd" && (
        <>
          <div className="seo-tool-grid-2">
            <label className="seo-tool-field">
              <span>Your Resume Text (paste or upload PDF in X-Ray tab)</span>
              <textarea
                rows={6}
                value={resumeDraft}
                onChange={(e) => setResumeDraft(e.target.value)}
                placeholder="Paste your resume text here..."
                className="seo-tool-textarea"
              />
            </label>
            <label className="seo-tool-field">
              <span>Target Job Description (JD)</span>
              <textarea
                rows={6}
                value={jdDraft}
                onChange={(e) => setJdDraft(e.target.value)}
                placeholder="Paste the job posting here to see every missing keyword for free..."
                className="seo-tool-textarea"
              />
            </label>
          </div>

          {(jdDraft.trim() || resumeDraft.trim()) && (
            <div className="seo-tool-subpanel">
              {jdAnalysis.missing.length > 0 && (
                <div className="seo-tool-pane">
                  <div className="seo-tool-alert-title">
                    Missing JD Keywords ({jdAnalysis.missing.length}) — Shown 100% Free
                  </div>
                  <div className="seo-tool-tags">
                    {jdAnalysis.missing.map((kw) => (
                      <span key={kw} className="seo-tool-tag-warn">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {jdAnalysis.acronymHints.length > 0 && (
                <div className="seo-tool-alert seo-tool-alert-info">
                  <div>
                    <strong>Acronym / Full-Term Tip:</strong>{" "}
                    {jdAnalysis.acronymHints
                      .map((h) => `JD says "${h.jdTerm}", resume says "${h.alias}" — include both once`)
                      .join(" · ")}
                  </div>
                </div>
              )}

              {jdAnalysis.matched.length > 0 && (
                <div className="seo-tool-pane">
                  <div className="seo-tool-alert-title">
                    Matched Keywords ({jdAnalysis.matched.length})
                  </div>
                  <div className="seo-tool-tags">
                    {jdAnalysis.matched.map((kw) => (
                      <span key={kw} className="seo-tool-tag-ok">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="seo-tool-footer-bar">
                <span className="landing-inline-flex seo-tool-alert-title">
                  <Sparkles size={14} aria-hidden="true" />
                  <span>AI-Slop &amp; Buzzword Detox:</span>
                </span>
                {jdAnalysis.cliches.length === 0 && jdAnalysis.emDashes === 0 ? (
                  <span className="seo-table-cell-accent">
                    Clean human voice (0 clichés, 0 em-dashes)
                  </span>
                ) : (
                  <span>
                    {jdAnalysis.cliches.length} cliché(s)
                    {jdAnalysis.cliches.length > 0
                      ? ` (${jdAnalysis.cliches.slice(0, 4).map((c) => c.phrase).join(", ")})`
                      : ""}
                    {jdAnalysis.emDashes > 0 ? ` · ${jdAnalysis.emDashes} em-dash(es) "—"` : ""}
                  </span>
                )}
              </div>
            </div>
          )}
        </>
      )}

      <div className="seo-tool-footer-bar">
        <span className="landing-inline-flex">
          <ShieldCheck size={16} className="seo-icon-accent" aria-hidden="true" />
          <span>Zero-LaTeX 1-Click Single-Column Starters:</span>
        </span>
        <div className="seo-tool-actions">
          <a
            href="/app/dashboard/resumes?preset=jake"
            className="seo-tool-btn seo-tool-btn-sm"
          >
            <span>Start Jake&apos;s Resume Style (Zero-LaTeX)</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
          <a
            href="/app/dashboard/resumes?preset=harvard"
            className="seo-tool-btn seo-tool-btn-sm"
          >
            <span>Start Harvard Standard Template</span>
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
