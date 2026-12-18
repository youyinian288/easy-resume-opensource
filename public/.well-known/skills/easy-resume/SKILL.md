---
name: easy-resume
description: Build, tailor, audit ATS/JD keyword gaps, anonymize, and import/export multilingual resumes (EN/ZH/JA/DE/FR across 17 templates including US-ATS, Japan JIS, Germany DIN, and France CV) via EasyResume MCP (https://cv.oncebench.com/mcp). Use when a user asks to create a resume from a repo or conversation, optimize bullets for a job description, run an ATS check, redact PII for peer review, or generate a clickable EasyResume editor link.
license: MIT
compatibility: Compatible with Claude Code, Cursor, Codex, Antigravity, ChatGPT Connectors, Windsurf, and any Agent Skills or MCP client.
metadata:
  version: "2.0.12"
  website: "https://cv.oncebench.com"
  mcp: "https://cv.oncebench.com/mcp"
  repository: "https://github.com/youyinian288/easy-resume-opensource"
---

# EasyResume Agent Skill

Use this skill to create, patch, audit, anonymize, import, and export structured multilingual resumes with EasyResume and return a clickable `editorUrl` so the user can preview, switch among 17 templates, and export watermark-free PDF / DOCX / PNG / Markdown / JSON locally in their browser.

## When to use this skill

- Creating a new resume from user background, conversation context, or a workspace/git repository.
- Tailoring an existing resume (`draftToken`, `editorUrl`, Markdown, or Web/iOS JSON) to match a target Job Description (JD).
- Auditing ATS compatibility, keyword gaps, De-AI cliché warnings, and recruiter scan heuristics.
- Redacting personal info, companies, schools, and photos for anonymous peer review (e.g., `r/resumes`).
- Converting Markdown resumes or iOS EasyResume JSON into a ready-to-edit Web Workbench draft.

## Quick MCP Connection

- **Remote MCP (Streamable HTTP, no authentication required)**:
  `https://cv.oncebench.com/mcp`
- **Discovery Server Card**:
  `https://cv.oncebench.com/.well-known/mcp.json`
- **Local `stdio` MCP** (inside the `lucky-resume` repo):
  `pnpm mcp:stdio`

If the client does not have the MCP server pre-registered, you can either register it:
- Claude Code: `claude mcp add --transport http easy-resume https://cv.oncebench.com/mcp`
- Fallback HTTP JSON-RPC: send `POST https://cv.oncebench.com/mcp` with `Content-Type: application/json` and JSON-RPC 2.0 `tools/call` payloads.

## Core Workflows

### 1. Build a resume from scratch or workspace/git repository
1. Optionally call `list_templates` (e.g. `atsOnly: true` or `region: "jp" | "de" | "fr"`) and `get_resume_schema` to confirm fields and `complianceMode`.
2. Gather authentic facts from the user or repository (`README`, `package.json`/manifests, architecture, git history).
3. Call `create_resume` with structured `basic`, `skills`, `experience`, `projects`, `education`, `locale`, `templateId`, and `complianceMode`.
4. Return the clickable `editorUrl` (`https://cv.oncebench.com/app/import#draft=...`) prominently, along with a brief summary and optional `draftToken` for follow-up edits.

### 2. Tailor & optimize for a Job Description (JD)
1. If the user provides an existing resume (`draftToken`, `editorUrl`, or JSON), call `audit_resume_ats` with `jobDescription` to inspect `overallScore`, `structuralScore`, `keywordScore`, `missingKeywords`, `synonymAlerts`, `aiCliches`, and `parserDiagnostics`.
2. Rewrite or reorder truthful experience/project bullets and skills to address genuine JD gaps and replace flagged AI clichés without inventing facts.
3. Call `update_resume` (with `draftToken` / `editorUrl` / `resume`, `mode: "replace"` or `"append"`) to produce the updated draft.
4. Re-run `audit_resume_ats` on the updated draft to verify score improvement, then return the new clickable `editorUrl` and a before/after summary.

### 3. Anonymize for peer review (`r/resumes`, forums)
1. Call `anonymize_resume` with the user's `draftToken`, `editorUrl`, or `resume` JSON (all redaction flags `maskPersonalInfo`, `maskCompanies`, `maskSchools`, `hidePhoto` default to `true`).
2. Return the anonymized `editorUrl` so the user can export an anonymized PDF locally.

### 4. Import Markdown or Web/iOS JSON
1. Call `import_resume_markdown` for raw Markdown resumes (auto-detects or applies `locale` and `templateId`).
2. Call `export_resume` to validate, normalize (including iOS native JSON), and convert between JSON, Markdown, and `editorUrl`.

## Non-Negotiable Guardrails

- **Zero hallucination**: Never invent metrics, percentages, employers, job titles, dates, schools, or degrees. Only polish or restructure facts directly grounded in the user's input or codebase. If metrics are missing, suggest placeholders or ask the user.
- **Always return `editorUrl`**: Every creation, update, import, or anonymization response produces a clickable `editorUrl`. Always present it to the user so they can preview, tweak layout, and export locally.
- **Match regional compliance**:
  - US / Canada (`us-ats`, `ca-resume`): single-column ATS template (`classic`, `jakes-latex`, `minimalist`), `LETTER` paper, no photo, no sensitive personal fields.
  - UK / Australia / Singapore (`uk-cv`, `au-resume`, `sg-resume`): `A4` paper, no photo by default.
  - Japan (`jp-jis`): `jp-rirekisho` or `jp-shokumukeirekisho`.
  - Germany (`de-din`): `de-lebenslauf` or `de-anschreiben`.
  - France (`fr-cv`): `fr-cv` or `fr-lettre-motivation`.
- **Respect ATS single-column rules**: Default to `atsFriendly: true` templates unless the user explicitly asks for a two-column or regional layout.

## References

- See [Templates & Regional Compliance Reference](references/templates-and-compliance.md) for all 17 built-in template IDs and regional compliance rules.
