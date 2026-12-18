import { useState } from "react";
import { Check, Copy, ExternalLink, Terminal } from "lucide-react";
import { BRAND, GITHUB_REPO_URL } from "@/config/brand";
import { MCP_SETUP_COPY } from "@/config/mcp-setup-copy";
import { toSeoCoreLocale, type PublicLocale } from "@/i18n/config";

const SITE_URL = BRAND.siteUrl.replace(/\/+$/, "");
const MCP_URL = `${SITE_URL}/mcp`;
const CURSOR_DEEPLINK =
  "cursor://anysphere.cursor-deeplink/mcp/install?name=easy-resume&config=eyJ1cmwiOiJodHRwczovL2N2Lm9uY2ViZW5jaC5jb20vbWNwIn0=";
const CLAUDE_CMD = `claude mcp add --transport http easy-resume ${MCP_URL}`;
const SKILL_REPO = BRAND.githubRepo || "youyinian288/easy-resume-opensource";
const SKILL_CMD = `npx skills add ${SKILL_REPO}`;
const JSON_CONFIG = JSON.stringify(
  {
    mcpServers: {
      "easy-resume": {
        url: MCP_URL,
      },
    },
  },
  null,
  2
);

function CopyableCodeBox({
  label,
  value,
  copyLabel,
  copiedLabel,
  extraLink,
}: {
  label: string;
  value: string;
  copyLabel: string;
  copiedLabel: string;
  extraLink?: { label: string; href: string };
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div className="seo-feature-card" style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", flexWrap: "wrap" }}>
        <strong style={{ fontSize: "0.95rem", display: "inline-flex", alignItems: "center", gap: "6px" }}>
          <Terminal size={15} aria-hidden="true" />
          {label}
        </strong>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px" }}>
          {extraLink && (
            <a
              href={extraLink.href}
              target="_blank"
              rel="noopener noreferrer"
              className="seo-secondary-inline"
              style={{ fontSize: "0.85rem" }}
            >
              {extraLink.label}
              <ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="landing-button landing-button-secondary"
            style={{ padding: "5px 12px", fontSize: "0.82rem", minHeight: "auto" }}
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span>{copied ? copiedLabel : copyLabel}</span>
          </button>
        </div>
      </div>
      <pre
        style={{
          margin: 0,
          padding: "12px 14px",
          borderRadius: "10px",
          background: "rgba(15, 23, 42, 0.05)",
          border: "1px solid rgba(15, 23, 42, 0.08)",
          overflowX: "auto",
          fontSize: "0.84rem",
          lineHeight: 1.5,
          fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
        }}
      >
        <code>{value}</code>
      </pre>
    </div>
  );
}

export default function McpSetupCard({ locale }: { locale: PublicLocale }) {
  const core = toSeoCoreLocale(locale);
  const copy = MCP_SETUP_COPY[core];

  return (
    <>
      <section className="seo-section">
        <h2>{copy.setupHeading}</h2>
        <p className="seo-lead" style={{ marginBottom: "20px" }}>
          {copy.setupLead}
        </p>

        <div style={{ display: "grid", gap: "16px" }}>
          <CopyableCodeBox
            label={copy.endpointLabel}
            value={MCP_URL}
            copyLabel={copy.copyBtn}
            copiedLabel={copy.copiedBtn}
            extraLink={{ label: copy.cursorBtn, href: CURSOR_DEEPLINK }}
          />
          <CopyableCodeBox
            label={copy.claudeLabel}
            value={CLAUDE_CMD}
            copyLabel={copy.copyBtn}
            copiedLabel={copy.copiedBtn}
          />
          <CopyableCodeBox
            label={copy.skillLabel}
            value={SKILL_CMD}
            copyLabel={copy.copyBtn}
            copiedLabel={copy.copiedBtn}
            extraLink={{ label: copy.skillDocLabel, href: `${SITE_URL}/skill.md` }}
          />
          <CopyableCodeBox
            label={copy.jsonLabel}
            value={JSON_CONFIG}
            copyLabel={copy.copyBtn}
            copiedLabel={copy.copiedBtn}
            extraLink={
              GITHUB_REPO_URL
                ? { label: "GitHub", href: `${GITHUB_REPO_URL}/blob/main/docs/mcp.md` }
                : undefined
            }
          />
        </div>
      </section>

      <section className="seo-section">
        <h2>{copy.toolsHeading}</h2>
        <div className="seo-table-wrap">
          <table className="seo-table">
            <thead>
              <tr>
                <th>{copy.toolCol}</th>
                <th>{copy.descCol}</th>
              </tr>
            </thead>
            <tbody>
              {copy.tools.map((tool) => (
                <tr key={tool.name}>
                  <td>
                    <code>{tool.name}</code>
                  </td>
                  <td>{tool.desc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="seo-section">
        <h2>{copy.discoveryHeading}</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginBottom: "16px", alignItems: "center" }}>
          <a
            href="https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src="https://glama.ai/mcp/connectors/io.github.youyinian288/easy-resume/badges/score.svg"
              alt="EasyResume MCP connector"
              height={36}
            />
          </a>
          <a
            href="https://glama.ai/mcp/servers/youyinian288/easy-resume-opensource"
            target="_blank"
            rel="noopener noreferrer"
          >
            <img
              src="https://glama.ai/mcp/servers/youyinian288/easy-resume-opensource/badges/card.svg"
              alt="EasyResume MCP server"
              height={36}
            />
          </a>
        </div>
        <div className="seo-feature-grid">
          {copy.discovery.map((item) => (
            <article key={item.href} className="seo-feature-card">
              <h3>
                <a
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}
                >
                  {item.label}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
              </h3>
              <p>{item.note}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
