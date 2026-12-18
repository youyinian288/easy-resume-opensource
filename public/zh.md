# EasyResume 简历制作专家

> 免费、免登录的多语在线简历制作工具：17 套通用 ATS 与日/德/法地区合规模板、本地无水印 PDF / DOCX / 投递套包导出、零幻觉 AI 逐条精修，内置免鉴权 MCP Server 与标准 Agent Skill。

- **网站首页**：https://cv.oncebench.com/zh
- **全部模板**：https://cv.oncebench.com/zh/templates
- **Remote MCP 端点（Streamable HTTP，免鉴权）**：https://cv.oncebench.com/mcp
- **MCP 自动发现卡片**：https://cv.oncebench.com/.well-known/mcp.json
- **Agent Skill（SKILL.md）**：https://cv.oncebench.com/skill.md
- **A2A Agent Card**：https://cv.oncebench.com/.well-known/agent-card.json
- **完整上下文（llms-full.txt）**：https://cv.oncebench.com/llms-full.txt
- **开源仓库**：https://github.com/youyinian288/easy-resume-opensource

## 核心能力

1. **17 套专业与多国合规模板**：包含 11 套通用版式（`classic`、`jakes-latex`、`career-hybrid`、`minimalist`、`timeline`、`editorial`、`swiss`、`modern`、`left-right`、`elegant`、`creative`）及 6 套日/德/法地区合规模板（JIS 履歴書/職務経歴書、德国 DIN Lebenslauf/Anschreiben、法国 CV/Lettre de motivation）。
2. **纯本地隐私与无水印导出**：无需注册登录，简历保存在浏览器本地，支持本地文件夹备份与无水印矢量 PDF、Word (.docx)、PNG 长图、Markdown、JSON 导出。
3. **免费本地 ATS 体检与简历脱敏**：支持 JD 关键词匹配、De-AI 腔调检测，以及一键隐去姓名/公司/学校用于论坛匿名求职评审。
4. **AI Agent 生态直连**：支持 ChatGPT、Claude Code、Cursor、Codex、Antigravity 直接挂载 `https://cv.oncebench.com/mcp` 或通过 `npx skills add youyinian288/easy-resume-opensource` 安装 Skill。

## MCP 工具列表（8 个）

- `list_templates`：按地区、文档类型或 ATS 友好度筛选全部 17 套模板。
- `get_resume_schema`：获取 ResumeData 字段规范、地区合规模式与调用示例。
- `create_resume`：创建结构化简历并返回一键打开的 `editorUrl`。
- `update_resume`：基于 `draftToken`、`editorUrl` 或 JSON 局部更新/追加简历内容。
- `import_resume_markdown`：将 Markdown 简历解析为结构化 JSON 与 `editorUrl`。
- `export_resume`：校验并标准化 Web / iOS 原生简历 JSON。
- `audit_resume_ats`：执行 ATS 合规评分、De-AI 检测与 JD 关键词缺口分析。
- `anonymize_resume`：对个人联系方式、公司、学校与头像进行脱敏处理。
