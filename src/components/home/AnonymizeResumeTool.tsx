import React, { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Download,
  EyeOff,
  Loader2,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { anonymizeResumeData } from "@/utils/anonymizeResume";
import { extractTextFromDocxBuffer, parseRawResumeTextToResume } from "@/utils/docxImport";
import { downloadBlob } from "@/utils/export";
import { generateResumeMarkdown } from "@/utils/markdown";
import { inspectPdfForAts } from "@/utils/pdfTextExtract";

export const AnonymizeResumeTool: React.FC = () => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [rawInput, setRawInput] = useState("");
  const [anonymizedOutput, setAnonymizedOutput] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);

  const processRawText = (text: string) => {
    setRawInput(text);
    const parsed = parseRawResumeTextToResume(text, {
      locale: "en",
      templateId: "classic",
      title: "Resume",
    });
    const safe = anonymizeResumeData(parsed, { locale: "en" });
    setAnonymizedOutput(generateResumeMarkdown(safe, { locale: "en" }));
    setErrorText(null);
    setStatusNotice("Personal info, companies, and schools anonymized locally.");
  };

  const handleFile = async (file: File) => {
    setIsBusy(true);
    setErrorText(null);
    setStatusNotice(null);
    try {
      if (file.name.toLowerCase().endsWith(".pdf")) {
        const res = await inspectPdfForAts(file, { renderPreviews: false });
        processRawText(res.rawText);
      } else if (file.name.toLowerCase().endsWith(".docx")) {
        const res = await extractTextFromDocxBuffer(await file.arrayBuffer());
        processRawText(res.rawText);
      } else {
        processRawText(await file.text());
      }
    } catch {
      setErrorText("Could not read this file locally. Check that it is not password-protected.");
      setStatusNotice(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleCopy = async () => {
    if (!anonymizedOutput) return;
    setErrorText(null);
    try {
      await navigator.clipboard.writeText(anonymizedOutput);
      setStatusNotice("Copied anonymized resume to clipboard.");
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
        accept=".pdf,.docx,.md,.txt"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void handleFile(f);
        }}
      />

      <div className="seo-tool-header">
        <div className="seo-tool-header-copy">
          <div className="seo-tool-badge-pill">
            <ShieldCheck size={14} aria-hidden="true" />
            <span>100% Client-Side Redaction · Safe for r/resumes</span>
          </div>
          <h2>
            One-Click Resume Anonymizer for Reddit &amp; Community Reviews
          </h2>
          <p>
            Automatically masks your name, email, phone, location, employers (Company A/B), and universities before posting for feedback.
          </p>
        </div>

        <button
          type="button"
          disabled={isBusy}
          onClick={() => inputRef.current?.click()}
          className="seo-tool-btn seo-tool-btn-primary"
        >
          {isBusy ? (
            <Loader2 size={16} className="seo-spin" aria-hidden="true" />
          ) : (
            <Upload size={16} aria-hidden="true" />
          )}
          <span>Upload PDF / DOCX</span>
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
          <AlertTriangle size={16} aria-hidden="true" />
          <span>{errorText}</span>
        </div>
      )}

      <div className="seo-tool-split">
        <div className="seo-tool-pane">
          <div className="seo-tool-pane-header">
            <span className="seo-tool-pane-label">Original Resume Text</span>
            <button
              type="button"
              className="seo-tool-btn seo-tool-btn-sm"
              onClick={() => processRawText(rawInput)}
              disabled={!rawInput.trim()}
            >
              <EyeOff size={14} aria-hidden="true" />
              <span>Anonymize Now</span>
            </button>
          </div>
          <textarea
            rows={12}
            value={rawInput}
            onChange={(e) => setRawInput(e.target.value)}
            placeholder="Paste resume text or upload a PDF/DOCX above..."
            className="seo-tool-textarea seo-tool-textarea-mono"
          />
        </div>

        <div className="seo-tool-pane">
          <div className="seo-tool-pane-header">
            <span className="seo-tool-pane-label">
              Anonymized Output (Ready to Share)
            </span>
            <div className="seo-tool-actions">
              <button
                type="button"
                className="seo-tool-btn seo-tool-btn-sm"
                disabled={!anonymizedOutput}
                onClick={() => void handleCopy()}
              >
                <Copy size={14} aria-hidden="true" />
                <span>Copy</span>
              </button>
              <button
                type="button"
                className="seo-tool-btn seo-tool-btn-sm"
                disabled={!anonymizedOutput}
                onClick={() => {
                  const blob = new Blob([anonymizedOutput], {
                    type: "text/markdown;charset=utf-8",
                  });
                  downloadBlob(blob, "resume-anonymized.md");
                }}
              >
                <Download size={14} aria-hidden="true" />
                <span>Download .md</span>
              </button>
            </div>
          </div>
          <textarea
            rows={12}
            readOnly
            value={anonymizedOutput}
            placeholder="Your redacted resume will appear here..."
            className="seo-tool-textarea seo-tool-textarea-mono seo-tool-textarea-readonly"
          />
        </div>
      </div>
    </div>
  );
};
