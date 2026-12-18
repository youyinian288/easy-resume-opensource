# EasyResume - Resume Builder

> Free, no-signup multilingual resume builder with 17 ATS & regional compliance templates (US-ATS, Japan JIS, Germany DIN, France CV), local watermark-free PDF & DOCX export, Honest AI bullet polish, and native MCP / Agent Skill support.

- **Website**: https://cv.oncebench.com/en
- **Templates Gallery**: https://cv.oncebench.com/en/templates
- **MCP Endpoint (Streamable HTTP, no auth)**: https://cv.oncebench.com/mcp
- **MCP Discovery Card**: https://cv.oncebench.com/.well-known/mcp.json
- **Agent Skill (SKILL.md)**: https://cv.oncebench.com/skill.md
- **A2A Agent Card**: https://cv.oncebench.com/.well-known/agent-card.json
- **Full LLM Context**: https://cv.oncebench.com/llms-full.txt
- **Source Repository**: https://github.com/youyinian288/easy-resume-opensource

## Core Capabilities

1. **17 Built-In Templates**: 11 general & ATS layouts (`classic`, `jakes-latex`, `career-hybrid`, `minimalist`, `timeline`, `editorial`, `swiss`, `modern`, `left-right`, `elegant`, `creative`) plus 6 regional compliance layouts (`jp-rirekisho`, `jp-shokumukeirekisho`, `de-lebenslauf`, `de-anschreiben`, `fr-cv`, `fr-lettre-motivation`).
2. **Browser-Local Privacy & Exports**: Zero account required. Data stays in browser `localStorage` with optional folder backup and watermark-free PDF, Word (.docx), PNG, Markdown, and JSON exports.
3. **Free Local ATS Checker & Anonymizer**: Check single-column parsing, quantified impact, De-AI clichés, JD keyword gaps, and redact PII for peer review.
4. **AI Agent Integration**: Connect ChatGPT, Claude Code, Cursor, Codex, or Antigravity via `https://cv.oncebench.com/mcp` or install the skill with `npx skills add youyinian288/easy-resume-opensource`.

## MCP Tools

- `list_templates`: Filter all 17 templates by region, documentKind, or ATS support.
- `get_resume_schema`: Inspect ResumeData schema, compliance modes, and runnable examples.
- `create_resume`: Build a structured resume and return a clickable `editorUrl`.
- `update_resume`: Patch or append sections on an existing draftToken / editorUrl / JSON.
- `import_resume_markdown`: Parse Markdown into ResumeData JSON and `editorUrl`.
- `export_resume`: Normalize Web/iOS resume JSON into Markdown, JSON, and `editorUrl`.
- `audit_resume_ats`: Run ATS compatibility, De-AI cliché, and JD keyword gap analysis.
- `anonymize_resume`: Redact personal info, employers, schools, and photos for safe sharing.
