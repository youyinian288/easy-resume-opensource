import { useEffect, useMemo, useState } from "react";
import { Calculator, Copy, FileText, Printer } from "lucide-react";
import LandingHeader from "./LandingHeader";
import Footer from "./Footer";
import Link from "@/lib/link";
import IdPhotoCropper from "@/components/shared/IdPhotoCropper";
import {
  JP_MICRO_TOOLS,
  JP_TOOLS_UI_COPY,
  type JpMicroToolSlug,
} from "@/config/jp-pages-copy";
import {
  calculateJapaneseEducationTimeline,
  formatJapaneseFullDate,
  formatJapaneseYearLabel,
  type JpEducationLevel,
} from "@/lib/jpHelpers";
import {
  buildApplicationEmailTemplate,
  buildDefaultSofujoFromResume,
  printSofujoDocument,
  type SofujoInput,
} from "@/utils/sofujo";
import type { JpCalendarMode } from "@/types/resume";

function GakurekiCalculatorWidget() {
  const copy = JP_TOOLS_UI_COPY.gakureki;
  const [birthDate, setBirthDate] = useState("1998-04-15");
  const [finalLevel, setFinalLevel] = useState<JpEducationLevel>("university4");
  const [roninYears, setRoninYears] = useState(0);
  const [repeatYears, setRepeatYears] = useState(0);
  const [calendarMode, setCalendarMode] = useState<JpCalendarMode>("seireki");
  const [includeCompulsory, setIncludeCompulsory] = useState(false);
  const [copied, setCopied] = useState(false);

  const rows = useMemo(() => {
    const events = calculateJapaneseEducationTimeline(birthDate, {
      finalLevel,
      roninYears,
      repeatYears,
      includeCompulsory,
    });
    return events.flatMap((ev) => [
      {
        year: formatJapaneseYearLabel(ev.startYear, ev.startMonth, calendarMode),
        month: String(ev.startMonth),
        text: `${ev.label} ${ev.entryLabel}`,
      },
      {
        year: formatJapaneseYearLabel(ev.endYear, ev.endMonth, calendarMode),
        month: String(ev.endMonth),
        text: `${ev.label} ${ev.exitLabel}`,
      },
    ]);
  }, [birthDate, finalLevel, roninYears, repeatYears, calendarMode, includeCompulsory]);

  const handleCopy = async () => {
    const text = rows.map((r) => `${r.year}\t${r.month}\t${r.text}`).join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="seo-tool-card">
      <div className="seo-tool-grid-4">
        <label className="seo-tool-field">
          <span>{copy.birthDateLabel}</span>
          <input
            type="date"
            value={birthDate}
            onChange={(e) => setBirthDate(e.target.value)}
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.finalLevelLabel}</span>
          <select
            value={finalLevel}
            onChange={(e) => setFinalLevel(e.target.value as JpEducationLevel)}
            className="seo-tool-select"
          >
            {(
              [
                "highschool",
                "vocational2",
                "juniorCollege2",
                "university4",
                "master2",
              ] as const
            ).map((lv) => (
              <option key={lv} value={lv}>
                {copy.levels[lv]}
              </option>
            ))}
          </select>
        </label>
        <label className="seo-tool-field">
          <span>{copy.roninLabel}</span>
          <input
            type="number"
            min={0}
            max={5}
            value={roninYears}
            onChange={(e) => setRoninYears(Number(e.target.value) || 0)}
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.repeatLabel}</span>
          <input
            type="number"
            min={0}
            max={5}
            value={repeatYears}
            onChange={(e) => setRepeatYears(Number(e.target.value) || 0)}
            className="seo-tool-input"
          />
        </label>
      </div>

      <div className="seo-tool-bar">
        <div className="seo-tool-tabs">
          <span className="seo-updated-at">{copy.calendarLabel}</span>
          <button
            type="button"
            onClick={() => setCalendarMode("seireki")}
            data-active={calendarMode === "seireki" ? "true" : "false"}
            className="seo-tool-tab"
          >
            {copy.seireki}
          </button>
          <button
            type="button"
            onClick={() => setCalendarMode("wareki")}
            data-active={calendarMode === "wareki" ? "true" : "false"}
            className="seo-tool-tab"
          >
            {copy.wareki}
          </button>
        </div>

        <label className="seo-tool-checkbox">
          <input
            type="checkbox"
            checked={includeCompulsory}
            onChange={(e) => setIncludeCompulsory(e.target.checked)}
          />
          <span>{copy.includeCompulsory}</span>
        </label>
      </div>

      <div className="seo-table-wrap">
        <table className="seo-data-table">
          <thead>
            <tr>
              <th className="seo-col-center seo-col-year">{copy.colYear}</th>
              <th className="seo-col-center seo-col-month">{copy.colMonth}</th>
              <th>{copy.colEvent}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, idx) => (
              <tr key={idx}>
                <td className="seo-col-center">{r.year}</td>
                <td className="seo-col-center">{r.month}</td>
                <td>{r.text}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="seo-cta-row">
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="seo-tool-btn"
        >
          <Copy size={16} aria-hidden="true" />
          <span>{copied ? copy.copied : copy.copyTable}</span>
        </button>
        <Link href="/app/dashboard/resumes" className="landing-button">
          <Calculator size={16} aria-hidden="true" />
          <span>{copy.openEditor}</span>
        </Link>
      </div>
    </div>
  );
}

function SofujoGeneratorWidget() {
  const copy = JP_TOOLS_UI_COPY.sofujo;
  const [form, setForm] = useState<SofujoInput>(() => ({
    ...buildDefaultSofujoFromResume(null),
    dateText: "",
  }));
  const [enclosuresText, setEnclosuresText] = useState(
    () => buildDefaultSofujoFromResume(null).enclosures.join("\n")
  );
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Populate today's date only after client mount so SSR prerender stays deterministic
  // (avoids hydration mismatch and daily sitemap-lastmod churn).
  useEffect(() => {
    setForm((prev) =>
      prev.dateText
        ? prev
        : { ...prev, dateText: formatJapaneseFullDate(new Date(), "seireki") }
    );
  }, []);

  const currentInput: SofujoInput = useMemo(
    () => ({
      ...form,
      enclosures: enclosuresText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean),
    }),
    [form, enclosuresText]
  );

  const emailPreview = useMemo(
    () => buildApplicationEmailTemplate(currentInput),
    [currentInput]
  );

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(
        `${emailPreview.subject}\n\n${emailPreview.body}`
      );
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="seo-tool-card">
      <div className="seo-tool-grid-2">
        <label className="seo-tool-field">
          <span>{copy.dateLabel}</span>
          <input
            value={form.dateText}
            onChange={(e) => setForm({ ...form, dateText: e.target.value })}
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.companyLabel}</span>
          <input
            value={form.recipientCompany}
            onChange={(e) => setForm({ ...form, recipientCompany: e.target.value })}
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.deptLabel}</span>
          <input
            value={form.recipientDepartment}
            onChange={(e) =>
              setForm({ ...form, recipientDepartment: e.target.value })
            }
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.positionLabel}</span>
          <input
            value={form.positionTitle}
            onChange={(e) => setForm({ ...form, positionTitle: e.target.value })}
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.nameLabel}</span>
          <input
            value={form.senderName}
            onChange={(e) => setForm({ ...form, senderName: e.target.value })}
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.addressLabel}</span>
          <input
            value={form.senderPostalAndAddress}
            onChange={(e) =>
              setForm({ ...form, senderPostalAndAddress: e.target.value })
            }
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.phoneLabel}</span>
          <input
            value={form.senderPhone}
            onChange={(e) => setForm({ ...form, senderPhone: e.target.value })}
            className="seo-tool-input"
          />
        </label>
        <label className="seo-tool-field">
          <span>{copy.emailLabel}</span>
          <input
            value={form.senderEmail}
            onChange={(e) => setForm({ ...form, senderEmail: e.target.value })}
            className="seo-tool-input"
          />
        </label>
      </div>

      <label className="seo-tool-field">
        <span>{copy.highlightLabel}</span>
        <textarea
          rows={2}
          value={form.bodyHighlight}
          onChange={(e) => setForm({ ...form, bodyHighlight: e.target.value })}
          className="seo-tool-textarea"
        />
      </label>

      <label className="seo-tool-field">
        <span>{copy.enclosuresLabel}</span>
        <textarea
          rows={3}
          value={enclosuresText}
          onChange={(e) => setEnclosuresText(e.target.value)}
          className="seo-tool-textarea"
        />
      </label>

      <div className="seo-cta-row">
        <button
          type="button"
          onClick={() => printSofujoDocument(currentInput)}
          className="landing-button"
        >
          <Printer size={16} aria-hidden="true" />
          <span>{copy.printButton}</span>
        </button>
        <button
          type="button"
          onClick={() => void handleCopyEmail()}
          className="landing-button landing-button-secondary"
        >
          <FileText size={16} aria-hidden="true" />
          <span>{copiedEmail ? copy.emailCopied : copy.copyEmailButton}</span>
        </button>
      </div>

      <div className="seo-tool-subpanel">
        <div className="seo-tool-pane-label">{copy.emailPreviewTitle}</div>
        <div className="seo-tool-alert-title">
          {copy.subjectPrefix}
          {emailPreview.subject}
        </div>
        <pre className="seo-tool-code seo-tool-code-sans">
          {emailPreview.body}
        </pre>
      </div>
    </div>
  );
}

export default function JpMicroToolPage({ slug }: { slug: JpMicroToolSlug }) {
  const meta = JP_MICRO_TOOLS[slug];

  return (
    <div className="landing-page" lang="ja">
      <LandingHeader />
      <main id="main-content" className="landing-shell seo-container seo-article-container">
        <nav className="seo-breadcrumbs" aria-label="Breadcrumb">
          <ol>
            <li>
              <Link href="/ja">{JP_TOOLS_UI_COPY.homeCrumb}</Link>
            </li>
            <li aria-current="page">{meta.h1}</li>
          </ol>
        </nav>

        <article className="seo-article">
          <header className="seo-article-header">
            <span className="seo-badge">{meta.badge}</span>
            <h1>{meta.h1}</h1>
            <p className="seo-lead">{meta.lead}</p>
          </header>

          <section className="seo-section">
            {slug === "gakureki-calculator" && <GakurekiCalculatorWidget />}
            {slug === "photo-crop" && (
              <div className="seo-tool-photo-wrap">
                <IdPhotoCropper standalone />
              </div>
            )}
            {slug === "sofujo" && <SofujoGeneratorWidget />}
          </section>

          <section className="seo-section seo-faq-block">
            <h2>FAQ</h2>
            <div className="seo-faq-list">
              {meta.faq.map((item) => (
                <details key={item.question} className="seo-faq-item" open>
                  <summary>{item.question}</summary>
                  <p>{item.answer}</p>
                </details>
              ))}
            </div>
          </section>
        </article>
      </main>
      <Footer />
    </div>
  );
}
