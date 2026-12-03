import {
  ArrowDown,
  ArrowRight,
  Check,
  FileText,
  FolderClosed,
  HardDrive,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "@/i18n/LocaleProvider";

export type DemoKind = "polish" | "grammar" | "local" | "export";

function Connector({ extraClass = "" }: { extraClass?: string }) {
  return (
    <div className={`demo-connector ${extraClass}`}>
      <span className="demo-flow-line" />
      <span className="demo-flow-arrow">
        <ArrowDown size={15} strokeWidth={1.6} />
      </span>
    </div>
  );
}

export default function FeatureDemo({ kind }: { kind: DemoKind }) {
  const t = useTranslations("home.redesign.illustrations");

  const renderStage = () => {
    switch (kind) {
      case "polish":
        return (
          <>
            <div className="demo-draft">
              <span className="demo-eyebrow">{t("draft")}</span>
              <p>{t("before")}</p>
            </div>
            <Connector />
            <div className="demo-paper demo-polished">
              <div className="demo-paper-heading">
                <span>
                  <Sparkles size={16} />
                  {t("polished")}
                </span>
                <Check size={16} />
              </div>
              <p>{t("after")}</p>
              <div className="demo-paper-footer">
                <span>{t("clear")}</span> <span>{t("yourVoice")}</span>
              </div>
            </div>
          </>
        );

      case "grammar":
        return (
          <div className="demo-paper demo-proofreading">
            <div className="demo-paper-heading">
              <span>
                <FileText size={16} />
                {t("experience")}
              </span>
            </div>
            <div className="demo-proof-lines">
              <span />
              <span />
            </div>
            <p className="demo-proof-sentence">
              {t("grammarStart")}
              <span className="demo-correction">
                <del>{t("grammarError")}</del>
                <ins>{t("grammarCorrect")}</ins>
              </span>
              {t("grammarEnd")}
            </p>
            <div className="demo-proof-lines">
              <span />
              <span />
            </div>
            <div className="demo-correction-note">
              <span className="demo-check">
                <Check size={15} />
              </span>
              <span>{t("corrected")}</span>
              <span className="demo-correction-pair">
                {t("grammarError")}
                <ArrowRight size={13} />
                {t("grammarCorrect")}
              </span>
            </div>
          </div>
        );

      case "local":
        return (
          <>
            <div className="demo-device-label">
              <HardDrive size={17} />
              {t("yourDevice")}
            </div>
            <div className="demo-archive">
              <div className="demo-archive-heading">
                <FolderClosed size={19} />
                <span>{t("yourResume")}</span>
                <LockKeyhole size={14} />
              </div>
              {[
                { file: "resume.json", badgeKey: "backup" },
                { file: "resume.pdf", badgeKey: "apply" },
              ].map(({ file, badgeKey }, idx) => (
                <div
                  key={file}
                  className="demo-archive-file"
                  style={{ animationDelay: `${idx * 140}ms` }}
                >
                  <span className="demo-file-icon">
                    <FileText size={20} strokeWidth={1.3} />
                  </span>
                  <span>
                    <strong>{file}</strong>
                    <small>{t(badgeKey)}</small>
                  </span>
                  <Check size={15} />
                </div>
              ))}
              <div className="demo-archive-status">
                <span />
                {t("localTitle")}
              </div>
            </div>
          </>
        );

      case "export":
        return (
          <>
            <div className="demo-export-source">
              <FileText size={25} strokeWidth={1.2} />
              <span>{t("yourResume")}</span>
            </div>
            <Connector extraClass="demo-export-connector" />
            <div className="demo-format-grid">
              {[
                { ext: "PDF", desc: t("apply") },
                { ext: "PNG", desc: t("share") },
                { ext: "JSON", desc: t("backup") },
                { ext: "Markdown", desc: ".md" },
              ].map(({ ext, desc }, idx) => (
                <div
                  key={ext}
                  className="demo-format"
                  style={{ animationDelay: `${idx * 100 + 100}ms` }}
                >
                  <FileText size={20} strokeWidth={1.2} />
                  <strong>{ext}</strong>
                  <small>{desc}</small>
                </div>
              ))}
            </div>
          </>
        );
    }
  };

  return (
    <div className={`feature-demo feature-demo-${kind}`} aria-hidden="true">
      <span className="feature-demo-grid" />
      <span className="feature-demo-glow" />
      <div className="feature-demo-content" key={kind}>
        {renderStage()}
      </div>
    </div>
  );
}
