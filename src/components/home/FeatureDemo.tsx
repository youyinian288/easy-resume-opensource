import {
  ArrowDown,
  Check,
  FileText,
  FolderClosed,
  Globe2,
  HardDrive,
  LockKeyhole,
  Sparkles,
} from "lucide-react";
import { useTranslations } from "@/i18n/compat/client";

export type DemoKind = "polish" | "compliance" | "local" | "export";

function FlowConnector({ className = "" }: { className?: string }) {
  return (
    <div className={`demo-connector ${className}`}>
      <span className="demo-flow-line" />
      <span className="demo-flow-arrow"><ArrowDown size={15} strokeWidth={1.6} /></span>
    </div>
  );
}

export default function FeatureDemo({ kind }: { kind: DemoKind }) {
  const t = useTranslations("home.redesign.illustrations");

  return (
    <div className={`feature-demo feature-demo-${kind}`} aria-hidden="true">
      <div className="feature-demo-content" key={kind}>
        {kind === "polish" && (
          <>
            <div className="demo-draft">
              <span className="demo-eyebrow">{t("draft")}</span>
              <p>{t("before")}</p>
            </div>
            <FlowConnector />
            <div className="demo-paper demo-polished">
              <div className="demo-paper-heading">
                <span><Sparkles size={16} />{t("polished")}</span>
                <Check size={16} />
              </div>
              <p>{t("after")}</p>
              <div className="demo-paper-footer">
                <span>{t("clear")}</span>{" "}
                <span>{t("yourVoice")}</span>
              </div>
            </div>
          </>
        )}
        {kind === "compliance" && (
          <div className="demo-paper demo-proofreading">
            <div className="demo-paper-heading">
              <span><Globe2 size={16} />{t("complianceHeading")}</span>
              <span>{t("complianceTag")}</span>
            </div>
            <div className="demo-compliance-list">
              <div className="demo-compliance-item">
                <Check size={14} />
                <span>{t("complianceLine1")}</span>
              </div>
              <div className="demo-compliance-item">
                <Check size={14} />
                <span>{t("complianceLine2")}</span>
              </div>
              <div className="demo-compliance-item">
                <Check size={14} />
                <span>{t("complianceLine3")}</span>
              </div>
            </div>
            <div className="demo-correction-note">
              <span className="demo-check"><Check size={15} /></span>
              <span>{t("complianceBadge")}</span>
            </div>
          </div>
        )}
        {kind === "local" && (
          <>
            <div className="demo-device-label"><HardDrive size={17} />{t("yourDevice")}</div>
            <div className="demo-archive">
              <div className="demo-archive-heading"><FolderClosed size={19} /><span>{t("yourResume")}</span><LockKeyhole size={14} /></div>
              {["resume.json", "resume.pdf"].map((file, index) => (
                <div className="demo-archive-file" style={{ animationDelay: `${index * 140}ms` }} key={file}>
                  <span className="demo-file-icon"><FileText size={20} strokeWidth={1.3} /></span>
                  <span><strong>{file}</strong><small>{t(index === 0 ? "backup" : "apply")}</small></span>
                  <Check size={15} />
                </div>
              ))}
              <div className="demo-archive-status"><span />{t("localTitle")}</div>
            </div>
          </>
        )}
        {kind === "export" && (
          <>
            <div className="demo-export-source"><FileText size={25} strokeWidth={1.2} /><span>{t("yourResume")}</span></div>
            <FlowConnector className="demo-export-connector" />
            <div className="demo-format-grid">
              {[
                { name: "PDF", label: t("apply") },
                { name: "PNG", label: t("share") },
                { name: "JSON", label: t("backup") },
                { name: "Markdown", label: ".md" },
              ].map((format, index) => (
                <div className="demo-format" key={format.name} style={{ animationDelay: `${index * 100 + 100}ms` }}>
                  <FileText size={20} strokeWidth={1.2} />
                  <strong>{format.name}</strong><small>{format.label}</small>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
