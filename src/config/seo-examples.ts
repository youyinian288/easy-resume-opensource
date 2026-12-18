import type { Locale, SeoCoreLocale } from "@/i18n/config";
import type { GuideSlug, SeoFaqItem, TemplateSlug } from "./seo-catalog";
import seoRoutes from "./seo-routes.json";
import { ROLE_EXAMPLE_SEO_JA } from "./seo-examples-ja";

export type ExampleRoleSlug = (typeof seoRoutes.examples)[number];

export interface RoleAtsKeywordGroup {
  category: string;
  items: string[];
}

export interface RoleBulletRewrite {
  context: string;
  before: string;
  after: string;
}

export interface RoleSampleExperience {
  companyOrContext: string;
  roleTitle: string;
  period: string;
  bullets: string[];
}

export interface RoleSampleProfile {
  headline: string;
  summary: string;
  sectionOrder: string[];
  experiences: RoleSampleExperience[];
  skillsLine: string;
}

export interface RoleExampleSeoContent {
  badge: string;
  roleName: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  lead: string;
  atsKeywords: RoleAtsKeywordGroup[];
  bulletRewrites: RoleBulletRewrite[];
  sampleProfile: RoleSampleProfile;
  writingChecklist: string[];
  faq: SeoFaqItem[];
}

export interface RoleExampleSeoEntry {
  slug: ExampleRoleSlug;
  updatedAt: string;
  recommendedTemplate: TemplateSlug;
  relatedTemplates: TemplateSlug[];
  relatedGuides: GuideSlug[];
  relatedRoles: ExampleRoleSlug[];
  locales: Record<SeoCoreLocale, RoleExampleSeoContent>;
}

type RawRoleExampleSeoEntry = Omit<RoleExampleSeoEntry, "locales"> & {
  locales: Record<Locale, RoleExampleSeoContent>;
};

const RAW_ROLE_EXAMPLE_SEO_CATALOG: RawRoleExampleSeoEntry[] = [
  {
    slug: "software-engineer",
    updatedAt: "2026-12-06",
    recommendedTemplate: "classic",
    relatedTemplates: ["classic", "minimalist", "swiss"],
    relatedGuides: ["tech-developer-resume", "ats-resume-guide"],
    relatedRoles: ["frontend-developer", "backend-developer", "product-manager"],
    locales: {
      zh: {
        badge: "技术研发 · 通用",
        roleName: "软件工程师",
        title: "软件工程师简历范例：项目拆解、ATS 关键词与量化改写",
        seoTitle: "软件工程师简历范例与模板：ATS 关键词及项目写法 | EasyResume",
        seoDescription:
          "提供可直接对照改写的软件工程师简历范例：高频 ATS 技术关键词、流水账改 STAR 量化对比、完整双段经历模板与避坑清单，免登录导出无水印 PDF。",
        keywords: [
          "软件工程师简历范例",
          "程序员简历模板",
          "研发工程师简历写法",
          "技术岗ATS关键词",
        ],
        lead:
          "软件工程师简历的核心不是罗列会用多少框架，而是说清你在什么规模的系统里解决了什么工程瓶颈，以及结果如何被指标验证。",
        atsKeywords: [
          {
            category: "工程核心",
            items: ["TypeScript", "Go", "Java", "Python", "REST / gRPC", "PostgreSQL", "Redis"],
          },
          {
            category: "架构与质量",
            items: ["CI/CD", "Docker", "Kubernetes", "可观测性", "单元测试", "性能优化", "高可用"],
          },
          {
            category: "协作与交付",
            items: ["技术方案评审", "Code Review", "跨团队联调", "灰度发布", "故障复盘"],
          },
        ],
        bulletRewrites: [
          {
            context: "日常业务开发 → 性能优化成果",
            before: "负责公司核心订单模块的日常开发和维护，优化了部分接口性能。",
            after: "重构订单列表与详情查询链路，引入 Redis 多级缓存与游标分页，接口 P99 耗时从 740ms 降至 115ms，支撑日均 260 万次请求零超时。",
          },
          {
            context: "工具脚本 → 工程效率量化",
            before: "搭建了项目的自动化部署脚本，提高了团队发布效率。",
            after: "基于 GitHub Actions 与 Docker 构建零停机灰度发布流水线，将单次上线人工核验时间从 35 分钟缩短至 4 分钟，线上回滚率下降 60%。",
          },
          {
            context: "模块负责 → 稳定性与降本",
            before: "参与支付回调系统维护，处理线上报警和 bug。",
            after: "设计幂等消费与死信补偿机制解决支付回调重复入账隐患，消除连续 9 个月资损风险，并将告警误报量降低 72%。",
          },
        ],
        sampleProfile: {
          headline: "全栈 / 软件工程师 · 3 年大型 Web 与分布式服务研发经验",
          summary:
            "聚焦高并发接口治理、工程效率基建与端到端产品交付。主导过日均百万级请求链路重构与全链路压测，习惯用 P99 耗时、错误率与交付周期衡量技术投入产出。",
          sectionOrder: [
            "基本信息（GitHub / 技术博客可点击链接）",
            "核心技术栈（按语言、存储、基础设施 3 行分组）",
            "工作经历（倒序，每段 3–4 条量化成果）",
            "代表项目或开源贡献",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某 SaaS 协同办公平台 · 基础研发团队",
              roleTitle: "软件工程师",
              period: "2024.03 – 至今",
              bullets: [
                "主导文档实时协同网关升级，用增量 CRDT 同步替代全量快照广播，单房间带宽开销下降 64%，支持 300 人同时在线编辑。",
                "引入 OpenTelemetry 分布式追踪并梳理慢查询索引，将工作日高峰期 API P95 延迟压低 48%，数据库 CPU 峰值降至 45% 以下。",
                "建立前后端契约测试与 PR 自动预览环境，把联调返工次数减少 40%，新成员首次上线周期缩短至 2 天。",
              ],
            },
            {
              companyOrContext: "某电商供应链公司 · 交易中台",
              roleTitle: "初级软件工程师",
              period: "2022.07 – 2024.02",
              bullets: [
                "负责库存扣减与异步对账服务开发，使用本地事务表 + 延迟队列确保最终一致，大促峰值 4,500 QPS 零超卖。",
                "将老旧单体定时任务拆分为可重入 Worker，单日百万级账单处理耗时由 3.5 小时压缩至 28 分钟。",
              ],
            },
          ],
          skillsLine:
            "语言：TypeScript / Go / Python｜数据与缓存：PostgreSQL / Redis / Kafka｜基建：Docker / Kubernetes / GitHub Actions / OpenTelemetry",
        },
        writingChecklist: [
          "技术栈控制在 10–14 个真实熟练项，避免把“听说过”的词汇写进技能栏引发面试扣分。",
          "每条工作要点尽量包含“具体技术动作 + 业务规模 + 可验证结果（耗时/错误率/成本）”。",
          "保留标准单栏与可选中文本层，确保大厂招聘系统和海外 ATS 准确提取公司与技术关键词。",
          "GitHub、个人网站使用真实完整 URL 超链接，方便技术面试官直接点击查看代码质量。",
        ],
        faq: [
          {
            question: "软件工程师简历写一页还是两页？",
            answer:
              "工作 0–5 年强烈建议浓缩在一页 A4，把高含金量项目放在前半页；5 年以上且跨多个大型系统时可扩展至两页，但第二页应满 70% 以上。",
          },
          {
            question: "没有百万级高并发项目怎么量化？",
            answer:
              "可以从“构建耗时缩短、测试覆盖率提升、Bug 返工率下降、自动化节省的人天工时、页面 LCP/首屏提速百分比”切入。",
          },
          {
            question: "用 EasyResume 修改软件工程师简历要收费吗？",
            answer:
              "免费且免登录。可直接套用经典单栏或极简模板，本地导出文字可选中的无水印矢量 PDF，也支持导入已有 PDF 或 Markdown 简历重排。",
          },
        ],
      },
      en: {
        badge: "Engineering · General",
        roleName: "Software Engineer",
        title: "Software Engineer Resume Example: Quantified Bullets & ATS Keywords",
        seoTitle: "Software Engineer Resume Example (Free PDF) | EasyResume",
        seoDescription:
          "Copy-ready software engineer resume example with ATS keywords, before-and-after bullet rewrites, and a free Classic ATS template. Export watermark-free PDF.",
        keywords: [
          "software engineer resume example",
          "software developer resume ATS keywords",
          "SWE resume bullets",
          "free software engineer resume template",
        ],
        lead:
          "Hiring managers scan engineering resumes for system scale, technical trade-offs, and measurable reliability or latency gains—not a wall of framework acronyms.",
        atsKeywords: [
          {
            category: "Languages & Runtimes",
            items: ["TypeScript", "Go", "Python", "Java", "Node.js", "PostgreSQL", "Redis"],
          },
          {
            category: "Architecture & Delivery",
            items: ["Distributed Systems", "REST / gRPC", "CI/CD", "Docker", "Kubernetes", "Observability"],
          },
          {
            category: "Engineering Impact",
            items: ["Latency Optimization", "Fault Tolerance", "Automated Testing", "Incident Response", "Code Review"],
          },
        ],
        bulletRewrites: [
          {
            context: "API maintenance → Latency & throughput proof",
            before: "Maintained core order APIs and improved database query performance.",
            after: "Re-architected order lookup queries with Redis read-through caching and keyset pagination, cutting P99 latency from 740ms to 115ms across 2.6M daily requests.",
          },
          {
            context: "Deployment scripts → Velocity metrics",
            before: "Set up automated CI/CD scripts to help the team deploy faster.",
            after: "Built zero-downtime canary pipelines on GitHub Actions and Docker, shrinking release verification from 35 minutes to 4 minutes and cutting rollback incidents by 60%.",
          },
          {
            context: "On-call support → Reliability ownership",
            before: "Handled production bugs and alerts for the billing webhook service.",
            after: "Implemented idempotent webhook ingestion and dead-letter replay queues, eliminating duplicate-charge incidents for 9+ months and reducing noisy alerts by 72%.",
          },
        ],
        sampleProfile: {
          headline: "Software Engineer · 3+ Years Building Reliable Web & Distributed Backends",
          summary:
            "Full-lifecycle engineer focused on low-latency APIs, pragmatic observability, and developer productivity. Comfortable owning ambiguous systems from RFC design through production rollout.",
          sectionOrder: [
            "Header with clickable GitHub & LinkedIn links",
            "Technical Skills (grouped into 3 clean lines)",
            "Work Experience (reverse-chronological, 3–4 bullets per role)",
            "Selected Open-Source / Side Projects",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Collaborative SaaS Platform · Core Infrastructure",
              roleTitle: "Software Engineer",
              period: "2024 – Present",
              bullets: [
                "Replaced full-document broadcast sync with delta CRDT messaging, cutting websocket bandwidth by 64% while supporting 300 concurrent editors per workspace.",
                "Rolled out OpenTelemetry tracing and removed N+1 ORM queries, reducing peak API P95 latency by 48% and keeping primary DB CPU under 45%.",
                "Introduced contract tests and ephemeral PR preview environments, cutting cross-team integration rework by 40%.",
              ],
            },
            {
              companyOrContext: "Supply-Chain Commerce Startup",
              roleTitle: "Associate Software Engineer",
              period: "2022 – 2024",
              bullets: [
                "Built transactional outbox inventory reservation service handling 4,500 peak QPS during seasonal spikes with zero oversell incidents.",
                "Decomposed a 3.5-hour nightly billing batch into idempotent queue workers, completing reconciliation in 28 minutes.",
              ],
            },
          ],
          skillsLine:
            "Languages: TypeScript, Go, Python | Data: PostgreSQL, Redis, Kafka | Infra: Docker, Kubernetes, GitHub Actions, OpenTelemetry",
        },
        writingChecklist: [
          "Stick to a single-column ATS layout so parsers in Greenhouse, Lever, and Workday read dates and titles cleanly.",
          "Lead every bullet with a strong action verb followed by architecture choice and concrete metric.",
          "Keep your skills section scannable and honest—only list tools you can defend in a whiteboard interview.",
          "Include clickable links to GitHub repositories or architecture write-ups where applicable.",
        ],
        faq: [
          {
            question: "Should a software engineer resume be one page?",
            answer:
              "Yes for 0–5 years of experience. Senior and staff engineers with 6+ years of broad system ownership can use two full pages.",
          },
          {
            question: "Do I need a summary at the top?",
            answer:
              "Keep it to 2 concise lines highlighting your core domain (e.g., backend scale, frontend performance, or full-stack delivery) and skip generic buzzwords.",
          },
          {
            question: "Does EasyResume preserve selectable text for ATS parsers?",
            answer:
              "Yes. Every template exports a clean vector PDF with a real text layer and active hyperlinks—with no sign-up or watermark.",
          },
        ],
      },
    },
  },
  {
    slug: "frontend-developer",
    updatedAt: "2026-12-06",
    recommendedTemplate: "minimalist",
    relatedTemplates: ["minimalist", "classic", "swiss"],
    relatedGuides: ["tech-developer-resume", "ats-resume-guide"],
    relatedRoles: ["software-engineer", "ui-ux-designer", "backend-developer"],
    locales: {
      zh: {
        badge: "研发 · 大前端",
        roleName: "前端开发工程师",
        title: "前端开发工程师简历范例：性能优化、工程化与组件架构写法",
        seoTitle: "前端开发简历范例：React/Vue 性能与工程化要点 | EasyResume",
        seoDescription:
          "前端开发工程师简历怎么写才能突出技术深度？拆解 Core Web Vitals 优化、组件库沉淀、构建提速等量化改写范例与技能词库，免登录套用极简模板导出 PDF。",
        keywords: [
          "前端开发简历范例",
          "React前端简历模板",
          "Vue前端工程师简历",
          "前端性能优化简历写法",
        ],
        lead:
          "前端简历最忌写成“用 React/Vue 画页面”。招聘方想看到你对首屏加载（LCP/INP）、复杂交互状态、设计系统工程化与跨端兼容的把控力。",
        atsKeywords: [
          {
            category: "框架与语言",
            items: ["TypeScript", "React", "Next.js", "Vue 3", "Tailwind CSS", "Vite"],
          },
          {
            category: "性能与体验",
            items: ["Core Web Vitals", "LCP / CLS", "虚拟列表", "Web Worker", "PWA / Service Worker", "无障碍 a11y"],
          },
          {
            category: "工程化",
            items: ["Monorepo", "Design System", "Playwright / Vitest", "Tree-Shaking", "Bundle 分析"],
          },
        ],
        bulletRewrites: [
          {
            context: "写后台页面 → 首屏与包体积优化",
            before: "负责用 React 开发企业后台管理系统前端页面。",
            after: "主导工作台首屏渲染与代码拆包改造，将核心 JS 体积压缩 52%，LCP 从 3.4s 降至 1.2s，弱网环境下首屏可交互时间缩短 60%。",
          },
          {
            context: "封装组件 → 团队复用与提效",
            before: "封装了表单、表格等公共组件供团队使用。",
            after: "从 0 到 1 搭建基于 Radix UI 与 Storybook 的 28 个业务组件库并覆盖 Vitest 单测，新业务页面前端开发工期缩短 35%。",
          },
          {
            context: "复杂编辑器 → 交互流畅度量化",
            before: "开发了在线画布/表格编辑功能，修复了一些卡顿问题。",
            after: "引入增量渲染与虚拟滚动重构千行级在线编辑表格，把长列表滚动帧率从 22 FPS 稳定提升至 58–60 FPS。",
          },
        ],
        sampleProfile: {
          headline: "资深前端开发工程师 · React / TypeScript / Web 性能与富文本编辑器方向",
          summary:
            "专注复杂 Web 应用交互性能与工程体系建设。擅长把设计稿高效沉淀为可访问、可测试的组件规范，并有离线 PWA 与本地 PDF/Canvas 渲染实战经验。",
          sectionOrder: [
            "基本信息（附带在线 Demo / GitHub / 作品链接）",
            "核心技术栈（框架、构建工具、测试与性能工具）",
            "工作经历（突出性能、组件化、工程质量指标）",
            "开源 / 个人代表项目",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某创作者工具 SaaS 公司 · Web 编辑器组",
              roleTitle: "前端开发工程师",
              period: "2023.08 – 至今",
              bullets: [
                "重构可视化排版工作台状态流（Zustand + 局部订阅），消除高频输入时的整页重渲染，输入延迟（INP）降至 45ms 以内。",
                "落地构建期资源预缓存与字体按需子集化方案，首屏字体下载流量减少 78%，并实现离线 PWA 刷新可用。",
                "接入 Playwright 关键路径 E2E 回归（导出/预览/移动端适配），上线前回归问题拦截率提升至 92%。",
              ],
            },
            {
              companyOrContext: "某 B2B 数据服务商 · 控制台团队",
              roleTitle: "前端开发",
              period: "2021.07 – 2023.07",
              bullets: [
                "将多仓库后台迁移至 pnpm Monorepo，统一 ESLint / TypeScript 配置，CI 构建时长从 11 分钟缩短到 3.5 分钟。",
                "优化 ECharts 大数据量渲染卡顿，通过 Web Worker 预处理数据与采样策略支持 10 万点秒级交互。",
              ],
            },
          ],
          skillsLine:
            "核心：TypeScript / React 18 / Next.js / Vue 3｜工程与测试：Vite / Tailwind CSS / Vitest / Playwright｜专项：Core Web Vitals / PWA / SVG & Canvas",
        },
        writingChecklist: [
          "如果有线上可访问的作品或开源组件，一定要在顶部放可点击链接，比 10 句形容词更有说服力。",
          "写性能优化务必带上前后具体数值（如 LCP 3.4s → 1.2s、Bundle -52%、FPS 22 → 60）。",
          "强调你对语义化 HTML、键盘导航（a11y）、跨端适配与端到端测试的工程意识。",
          "优先使用极简留白或经典单栏模板，版面干净克制本身就是前端审美与排版功底的体现。",
        ],
        faq: [
          {
            question: "前端简历可以做得很花哨、加很多技能进度条吗？",
            answer:
              "不建议。花哨图标和“React 90%”进度条没有信息量，还会影响 ATS 解析。用极简单栏或瑞士网格模板把文字层级排干净更专业。",
          },
          {
            question: "只做过业务 CRUD 页面怎么写出亮点？",
            answer:
              "从“表单校验抽象复用、列表分页/缓存提速、错误边界与监控埋点、移动端自适应重构”4 个角度提炼工程价值。",
          },
          {
            question: "前端岗位投外企要注意什么？",
            answer:
              "英文简历突出 Accessibility (WCAG)、Core Web Vitals、Testing Coverage 与 Design System 经验，外企非常看重这几项。",
          },
        ],
      },
      en: {
        badge: "Engineering · Frontend",
        roleName: "Frontend Developer",
        title: "Frontend Developer Resume Example: Performance, UI Systems & ATS Tips",
        seoTitle: "Frontend Developer Resume Example & Skills | EasyResume",
        seoDescription:
          "Frontend developer resume example with Core Web Vitals metrics, design system bullets, ATS keywords, and a free Minimalist template with instant PDF export.",
        keywords: [
          "frontend developer resume example",
          "react developer resume",
          "web performance resume bullets",
          "frontend engineer CV template",
        ],
        lead:
          "Strong frontend resumes go beyond listing React or Vue—they prove you can ship fast Core Web Vitals, resilient UI state, and maintainable component architecture.",
        atsKeywords: [
          {
            category: "Core Stack",
            items: ["TypeScript", "React", "Next.js", "Vue 3", "HTML5 / CSS3", "Tailwind CSS"],
          },
          {
            category: "Performance & UX",
            items: ["Core Web Vitals", "LCP / INP / CLS", "Code Splitting", "Accessibility (WCAG)", "PWA"],
          },
          {
            category: "Tooling & Testing",
            items: ["Vite", "Design Systems", "Storybook", "Vitest / Jest", "Playwright"],
          },
        ],
        bulletRewrites: [
          {
            context: "Built admin pages → Web performance impact",
            before: "Built dashboard pages using React and TypeScript.",
            after: "Led bundle splitting and image optimization on the main workspace, shrinking initial JS by 52% and improving LCP from 3.4s to 1.2s.",
          },
          {
            context: "Reusable components → Team velocity",
            before: "Created shared buttons, forms, and table components.",
            after: "Built a 28-component accessible UI library with Radix UI, Storybook, and Vitest coverage, accelerating new feature delivery by 35%.",
          },
          {
            context: "Rich editor UI → Frame rate & latency",
            before: "Fixed lag issues in a large data grid editor.",
            after: "Implemented virtualized row rendering and fine-grained Zustand selectors, lifting scroll performance from 22 FPS to 60 FPS and cutting INP under 45ms.",
          },
        ],
        sampleProfile: {
          headline: "Frontend Engineer · React, TypeScript, Design Systems & Web Performance",
          summary:
            "Product-minded frontend engineer focused on sub-second page loads, accessible component APIs, and offline-capable web apps. Experienced in full-stack TypeScript and E2E automation.",
          sectionOrder: [
            "Header with Portfolio / GitHub / Live Demo links",
            "Technical Skills",
            "Professional Experience",
            "Open-Source or Live Projects",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Document & Creator SaaS · Editor Team",
              roleTitle: "Frontend Developer",
              period: "2023 – Present",
              bullets: [
                "Eliminated unnecessary canvas re-renders via atomic store subscriptions, keeping keystroke-to-paint INP below 45ms on 1,000+ node documents.",
                "Architected build-time Service Worker precaching and on-demand font subsetting, cutting initial font payload by 78% and enabling offline editing.",
                "Added Playwright visual & mobile regression checks across export flows, catching 92% of layout regressions pre-release.",
              ],
            },
            {
              companyOrContext: "B2B Analytics Platform",
              roleTitle: "Junior Frontend Engineer",
              period: "2021 – 2023",
              bullets: [
                "Migrated 4 legacy apps into a unified pnpm monorepo with shared ESLint and TypeScript rules, cutting CI build time from 11m to 3.5m.",
                "Moved heavy CSV aggregation into Web Workers, enabling smooth charting across 100k-row datasets.",
              ],
            },
          ],
          skillsLine:
            "Core: TypeScript, React 18, Next.js, Vue 3 | Tooling: Vite, Tailwind CSS, Storybook, Playwright | Focus: Core Web Vitals, WCAG a11y, PWA",
        },
        writingChecklist: [
          "Link directly to a live portfolio or GitHub project—reviewers love clicking real UI work.",
          "Include before/after numbers for bundle size, LCP, INP, test coverage, or delivery speed.",
          "Skip arbitrary 'skill percentage bars'—they break ATS parsing and add zero signal.",
          "Keep layout crisp and readable; clean typography signals strong UI craft on its own.",
        ],
        faq: [
          {
            question: "Should frontend engineers include a portfolio link?",
            answer:
              "Yes. Put a clean, clickable URL to your live site or GitHub in the header right next to your email and LinkedIn.",
          },
          {
            question: "Which template works best for frontend roles?",
            answer:
              "Minimalist or Classic for US/EU ATS portals; Swiss Grid works well when applying directly to design-forward engineering teams.",
          },
          {
            question: "Can I tailor one resume for multiple frontend roles?",
            answer:
              "Yes—duplicate your resume locally in EasyResume and reorder bullets to emphasize either UI craft or performance/architecture depending on the JD.",
          },
        ],
      },
    },
  },
  {
    slug: "backend-developer",
    updatedAt: "2026-12-06",
    recommendedTemplate: "classic",
    relatedTemplates: ["classic", "left-right", "swiss"],
    relatedGuides: ["tech-developer-resume", "star-method-resume"],
    relatedRoles: ["software-engineer", "data-analyst", "frontend-developer"],
    locales: {
      zh: {
        badge: "研发 · 服务端",
        roleName: "后端开发工程师",
        title: "后端开发工程师简历范例：高并发、数据库调优与架构落地",
        seoTitle: "后端开发简历范例：Java/Go 高并发与调优写法 | EasyResume",
        seoDescription:
          "后端开发工程师简历范例：涵盖 Go/Java 微服务、SQL 调优、缓存穿透治理、消息队列削峰等实战写法与 ATS 关键词，免费导出无水印 PDF。",
        keywords: [
          "后端开发简历范例",
          "Java后端简历模板",
          "Go后端简历写法",
          "服务端工程师简历",
        ],
        lead:
          "后端简历的含金量在于“边界条件与取舍”：为什么这样拆库、用什么方案兜底数据一致性、压测峰值和故障恢复时间改善了多少。",
        atsKeywords: [
          {
            category: "语言与框架",
            items: ["Java / Spring Boot", "Go", "Python", "MySQL", "PostgreSQL", "Redis"],
          },
          {
            category: "中间件与并发",
            items: ["Kafka / RabbitMQ", "gRPC", "分库分表", "分布式锁", "限流熔断", "幂等性"],
          },
          {
            category: "运维与稳定性",
            items: ["Docker", "Kubernetes", "Prometheus", "Grafana", "慢查询治理", "SLA 99.99%"],
          },
        ],
        bulletRewrites: [
          {
            context: "写接口 → 数据库调优量化",
            before: "负责订单系统的接口开发和 SQL 优化。",
            after: "排查并重构订单中心 6 条核心慢查询，调整联合索引与冷热数据归档策略，数据库 QPS 峰值降低 55%，CPU 使用率从 88% 回落至 34%。",
          },
          {
            context: "用过消息队列 → 削峰与一致性",
            before: "使用 Kafka 处理异步任务，保证系统稳定。",
            after: "引入 Kafka 分区异步削峰 + 本地消息表补偿，将秒杀活动下单接口吞吐从 800 TPS 提升至 6,200 TPS，零丢单漏账。",
          },
          {
            context: "做过微服务 → 稳定性与排障",
            before: "参与微服务拆分和日常线上维护。",
            after: "落地接口级超时传递、熔断降级与 Prometheus 告警大盘，核心交易链路可用性从 99.9% 提升至 99.98%，MTTR 缩短至 8 分钟。",
          },
        ],
        sampleProfile: {
          headline: "后端开发工程师（Go / Java）· 4 年高并发交易与数据中台经验",
          summary:
            "深耕分布式后端架构、数据库性能治理与高可用保障。主导过核心交易服务从单体向微服务的平滑演进及大促全链路压测。",
          sectionOrder: [
            "基本信息与核心技术定位",
            "专业技能（语言、存储、中间件、云原生）",
            "工作经历（按业务核心度与系统规模展开）",
            "重点架构 / 专项项目",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某新零售平台 · 核心交易后端",
              roleTitle: "高级后端开发工程师",
              period: "2023.04 – 至今",
              bullets: [
                "主导订单主表分库分表改造（按用户维度哈希 16 库 64 表），平稳迁移 3.8 亿存量数据，核心查询耗时下降 84%。",
                "设计基于 Redis + Lua 的分布式限流与多级防刷规则，拦截大促期间 98% 恶意脚本流量，保障正常用户下单成功率 99.96%。",
                "推动服务平滑容器化迁移至 Kubernetes，结合 HPA 自动扩缩容，大促闲时服务器资源成本下降 28%。",
              ],
            },
            {
              companyOrContext: "某金融科技公司 · 账务中心",
              roleTitle: "后端开发工程师",
              period: "2021.06 – 2023.03",
              bullets: [
                "负责清算对账核心链路研发，通过分段锁 + 状态机校验解决并发回调乱序问题，对账准确率达 100%。",
                "重构批量报表导出服务，采用流式游标读取与异步文件落盘，消除 OOM 故障并提速 4 倍。",
              ],
            },
          ],
          skillsLine:
            "语言与框架：Go / Java (Spring Cloud)｜存储与队列：MySQL / PostgreSQL / Redis / Kafka｜运维与监控：Docker / K8s / Prometheus / Jaeger",
        },
        writingChecklist: [
          "避免只写“熟悉微服务、高并发”，必须落地到具体场景（如秒杀 TPS、分库数量、数据规模）。",
          "把稳定性指标（SLA、MTTR、资损为零、成本下降比例）放在每段经历的显眼位置。",
          "使用单栏结构呈现，确保长段技术描述不因窄栏换行而显得拥挤。",
          "如经历涉及多语言，明确区分主力生产语言与辅助脚本语言。",
        ],
        faq: [
          {
            question: "后端简历需要画架构图放进去吗？",
            answer:
              "不建议放图片架构图，既占版面又无法被 ATS 解析。用清晰的分点文字讲清数据流向和关键组件即可。",
          },
          {
            question: "校招后端没有真实高并发项目怎么办？",
            answer:
              "可以展示课程设计/个人项目中的压测数据（如 JMeter 压测 QPS、缓存命中率优化、锁粒度对比），体现工程思维。",
          },
          {
            question: "如何快速把以前冗长的 Java/Go 经历精简？",
            answer:
              "在 EasyResume 工作台选中经历要点，可使用内置 DeepSeek AI 润色按 STAR 结构一键压缩并保留关键数据。",
          },
        ],
      },
      en: {
        badge: "Engineering · Backend",
        roleName: "Backend Developer",
        title: "Backend Developer Resume Example: Scale, Databases & Reliability",
        seoTitle: "Backend Developer Resume Example & ATS Guide | EasyResume",
        seoDescription:
          "Backend developer resume example with database tuning, distributed systems bullets, Go/Java ATS keywords, and free single-column PDF export.",
        keywords: [
          "backend developer resume example",
          "java go backend resume",
          "distributed systems resume bullets",
          "backend engineer CV template",
        ],
        lead:
          "Backend reviewers look for how you handle scale, data consistency, failure modes, and infrastructure cost—not just that you built REST endpoints.",
        atsKeywords: [
          {
            category: "Languages & Data",
            items: ["Go", "Java / Spring Boot", "Python", "PostgreSQL", "MySQL", "Redis"],
          },
          {
            category: "Distributed Systems",
            items: ["Kafka", "gRPC", "Sharding", "Idempotency", "Rate Limiting", "Event-Driven"],
          },
          {
            category: "Cloud & SRE",
            items: ["Docker", "Kubernetes", "AWS / GCP", "Prometheus", "Query Tuning", "99.99% SLA"],
          },
        ],
        bulletRewrites: [
          {
            context: "Wrote SQL → Measurable DB relief",
            before: "Developed order APIs and optimized slow SQL queries.",
            after: "Rewrote 6 hot order queries with composite covering indexes and cold-data archiving, cutting peak DB QPS by 55% and CPU from 88% to 34%.",
          },
          {
            context: "Used Kafka → Peak load resilience",
            before: "Used Kafka queues to process checkout tasks asynchronously.",
            after: "Designed partitioned Kafka checkout consumers with transactional outbox guarantees, lifting flash-sale throughput from 800 to 6,200 TPS with zero lost orders.",
          },
          {
            context: "Microservices → Availability & MTTR",
            before: "Helped migrate monolith features into microservices.",
            after: "Implemented deadline propagation, circuit breakers, and Prometheus SLO alerts, raising checkout SLA from 99.9% to 99.98% and cutting MTTR to 8 minutes.",
          },
        ],
        sampleProfile: {
          headline: "Backend Engineer (Go / Java) · Distributed Transactions & High-Throughput APIs",
          summary:
            "Backend engineer with 4 years of experience scaling payment, order, and data pipelines. Focused on predictable latency, clean schema migrations, and cost-efficient cloud infrastructure.",
          sectionOrder: [
            "Contact & GitHub / Technical Links",
            "Technical Skills",
            "Work Experience",
            "Key Architecture Projects",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Retail Commerce Platform · Core Orders",
              roleTitle: "Senior Backend Developer",
              period: "2023 – Present",
              bullets: [
                "Partitioned a 380M-row order table across 16 shards with zero-downtime dual-write migration, cutting p95 lookup latency by 84%.",
                "Built Redis + Lua token-bucket rate limiters that blocked 98% of abusive bot spikes while keeping checkout success at 99.96%.",
                "Containerized core services on Kubernetes with HPA autoscaling, cutting off-peak compute spend by 28%.",
              ],
            },
            {
              companyOrContext: "FinTech Ledger Systems",
              roleTitle: "Backend Developer",
              period: "2021 – 2023",
              bullets: [
                "Built idempotent settlement state machines handling out-of-order bank webhooks with 100% daily reconciliation accuracy.",
                "Replaced in-memory report exports with streaming SQL cursors, eliminating OOM crashes and speeding batch runs 4x.",
              ],
            },
          ],
          skillsLine:
            "Languages: Go, Java (Spring Boot), Python | Data & Messaging: PostgreSQL, MySQL, Redis, Kafka | Infra: Docker, Kubernetes, Prometheus, AWS",
        },
        writingChecklist: [
          "Quantify data volume, throughput (QPS/TPS), latency percentiles (p95/p99), and reliability (SLA/MTTR).",
          "Highlight data consistency trade-offs (idempotency, outbox pattern, retries, locking).",
          "Avoid embedded architecture diagrams—describe system boundaries clearly in text for ATS parsing.",
          "Stick to a crisp single-column layout so multi-line technical descriptions read smoothly.",
        ],
        faq: [
          {
            question: "Should I list every framework I tried once?",
            answer:
              "No. Group production-ready tools clearly and omit tutorials or legacy frameworks you cannot discuss in depth.",
          },
          {
            question: "How do junior backend developers show scale?",
            answer:
              "Benchmark your own projects (e.g., k6/JMeter load tests before and after caching or indexing) to demonstrate quantitative thinking.",
          },
          {
            question: "Is Classic better than a two-column layout for backend roles?",
            answer:
              "Yes, Classic single-column keeps technical bullets uncramped and gives the highest ATS parsing reliability.",
          },
        ],
      },
    },
  },
  {
    slug: "product-manager",
    updatedAt: "2026-12-06",
    recommendedTemplate: "left-right",
    relatedTemplates: ["left-right", "classic", "modern"],
    relatedGuides: ["star-method-resume", "ats-resume-guide"],
    relatedRoles: ["operations-specialist", "data-analyst", "project-manager"],
    locales: {
      zh: {
        badge: "产品 · 商业化 / B端 / C端",
        roleName: "产品经理",
        title: "产品经理简历范例：业务增长、需求闭环与指标归因写法",
        seoTitle: "产品经理简历范例与模板：商业化/增长/B端写法 | EasyResume",
        seoDescription:
          "产品经理简历怎么写才不像“画原型的工具人”？拆解用户调研、转化漏斗、留存与营收指标改写对比、完整范例及 ATS 关键词，免费无水印导出。",
        keywords: [
          "产品经理简历范例",
          "PM简历模板",
          "增长产品经理简历",
          "B端产品经理简历怎么写",
        ],
        lead:
          "优秀产品经理的简历不是“画了多少 PRD”，而是你如何洞察问题、定义优先级、协调研发设计上线，并推动核心北极星指标增长。",
        atsKeywords: [
          {
            category: "产品方法论",
            items: ["用户调研", "PRD / 原型设计", "漏斗分析", "A/B 测试", "MVP 验证", "产品路线图"],
          },
          {
            category: "指标与商业化",
            items: ["激活率", "次日/30日留存", "付费转化率", "LTV / CAC", "GMV", "NPS"],
          },
          {
            category: "工具与协同",
            items: ["Figma", "SQL", "埋点体系", "跨部门推进", "竞品分析", "敏捷迭代"],
          },
        ],
        bulletRewrites: [
          {
            context: "画原型写文档 → 转化率突破",
            before: "负责 App 注册与新手引导流程的产品设计和 PRD 编写。",
            after: "重构新用户首日引导路径，通过延迟注册壁垒并前置核心价值体验（Aha Moment），将新客次日留存从 24% 提升至 39%，注册转化率 +18%。",
          },
          {
            context: "做商业化 → 客单价与营收量化",
            before: "负责会员体系改版，上线了几个付费套餐。",
            after: "基于用户分层调研设计“免费核心功能 + 买断/订阅增值包”定价策略并跑通 3 轮 A/B 实验，付费率由 2.1% 升至 4.6%，ARPU 提升 27%。",
          },
          {
            context: "B 端后台 → 客户效率与续费",
            before: "对接企业客户需求，迭代供应链审批系统。",
            after: "梳理 14 家头部客户高频审批卡点，推动规则引擎与批量审批上线，客户单笔审批耗时缩短 62%，季度大客户续费率提升至 94%。",
          },
        ],
        sampleProfile: {
          headline: "产品经理（SaaS / 商业化增长）· 4 年从 0 到 1 与指标增长经验",
          summary:
            "兼具数据分析（SQL / 漏斗拆解）与端到端交付能力。擅长识别用户决策卡点，通过小步快跑 MVP 验证商业假设，推动产品留存与营收同步增长。",
          sectionOrder: [
            "个人核心标签与业务亮点一句话总结",
            "工作经历（按业务线写清“问题 → 方案 → 指标结果”）",
            "代表项目（高含金量 0–1 或增长战役）",
            "核心能力与工具",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某在线效率 SaaS · 增长与商业化团队",
              roleTitle: "高级产品经理",
              period: "2023.06 – 至今",
              bullets: [
                "主导核心工作台免登录试用到付费解锁路径改造，结合导出关键节点触达，月度新增付费转化人数提升 85%。",
                "建立全链路行为埋点与周度漏斗看板（SQL + Mixpanel），定位并修复移动端支付页 3 处流失卡点，支付完成率提升 14 个百分点。",
                "统筹 8 人研发/设计团队完成国际多语言（日/英/德）合规能力上线，海外自然流量注册占比从 12% 增至 38%。",
              ],
            },
            {
              companyOrContext: "某企业服务平台 · 协同产品部",
              roleTitle: "产品经理",
              period: "2021.05 – 2023.05",
              bullets: [
                "负责客户工单与自动化流转模块，通过标准模板库将新客户实施上线周期从 3 周压缩到 5 天。",
                "推进 AI 智能摘要功能试点上线，累计服务 420+ 企业客户，工单人工处理时长平均下降 31%。",
              ],
            },
          ],
          skillsLine:
            "产品能力：需求分析 / 商业化定价 / A/B 实验 / B 端工作流｜数据与工具：SQL / Mixpanel / Figma / Axure / Notion",
        },
        writingChecklist: [
          "每一段经历开头可用 1 句话交代产品形态与用户规模（如“日活 15 万的效率工具”），帮面试官快速建立坐标系。",
          "绝对避免只写“跟进上线、协调沟通”，要写出你否定了什么、取舍了什么、最终指标涨了多少。",
          "B 端产品经理突出“人效提升、交付周期缩短、客户留存/续费率”；C 端/增长突出“转化、留存、GMV/营收”。",
          "左右分栏或经典单栏最适合产品经理，既显得有逻辑审美，又能一眼看到业务数字。",
        ],
        faq: [
          {
            question: "产品经理简历需要附带作品集链接吗？",
            answer:
              "若做过 0–1 创新产品或深度调研报告，放一个脱敏的 Notion/PDF 作品集链接是很好的加分项；注意不要泄露在职公司机密数据。",
          },
          {
            question: "如何写清楚没有直接变现的内部平台产品经历？",
            answer:
              "把“省钱”和“提效”量化出来：例如覆盖多少内部员工、每天减少多少次人工工单、每年节约多少外包/算力成本。",
          },
          {
            question: "转岗产品经理简历模块怎么排？",
            answer:
              "把过往工作中最贴近用户洞察、数据分析、跨团队项目推进的经历置顶重写，并用产品语言重新表述。",
          },
        ],
      },
      en: {
        badge: "Product · Growth / B2B / SaaS",
        roleName: "Product Manager",
        title: "Product Manager Resume Example: Outcomes, Metrics & Roadmap Strategy",
        seoTitle: "Product Manager Resume Example (Metrics & ATS) | EasyResume",
        seoDescription:
          "Product manager resume example showing business outcomes, funnel metrics, A/B testing rewrites, and free Left-Right split PDF export with zero sign-up.",
        keywords: [
          "product manager resume example",
          "PM resume metrics",
          "SaaS product manager CV",
          "growth PM resume template",
        ],
        lead:
          "Great PM resumes don't read like a list of Jira tickets—they show how you diagnosed user friction, prioritized bets, and moved revenue, retention, or adoption.",
        atsKeywords: [
          {
            category: "Product Strategy",
            items: ["Product Roadmap", "User Research", "PRDs", "MVP Scoping", "Go-To-Market", "Prioritization"],
          },
          {
            category: "Growth & Analytics",
            items: ["A/B Testing", "Funnel Conversion", "Retention", "SQL", "Mixpanel / Amplitude", "ARR / LTV"],
          },
          {
            category: "Execution",
            items: ["Cross-Functional Leadership", "Agile / Scrum", "Figma", "Stakeholder Alignment", "Pricing & Packaging"],
          },
        ],
        bulletRewrites: [
          {
            context: "Wrote onboarding PRDs → Activation lift",
            before: "Owned user onboarding flows and wrote PRDs for engineering.",
            after: "Redesigned first-run onboarding to defer sign-up until after core value creation, lifting Day-1 activation from 24% to 39% and sign-up conversion by 18%.",
          },
          {
            context: "Launched pricing tiers → Monetization proof",
            before: "Updated subscription pricing plans and worked with design.",
            after: "Launched tiered packaging validated across 3 A/B experiments, growing free-to-paid conversion from 2.1% to 4.6% and increasing ARPU by 27%.",
          },
          {
            context: "Internal/B2B workflow → Customer retention",
            before: "Gathered enterprise client feedback and shipped approval features.",
            after: "Synthesized pain points across 14 enterprise accounts to ship rule-based batch approvals, cutting review time by 62% and lifting renewal rate to 94%.",
          },
        ],
        sampleProfile: {
          headline: "Product Manager · SaaS Growth, Monetization & Workflow Automation",
          summary:
            "Data-fluent PM with 4 years of experience owning activation funnels, B2B workflow tools, and international expansion. Pairs hands-on SQL analysis with tight engineering execution.",
          sectionOrder: [
            "Concise Executive Summary (2 lines)",
            "Work Experience (Context + Action + Business Metric)",
            "Core Competencies & Tools",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Productivity SaaS Platform · Growth Group",
              roleTitle: "Senior Product Manager",
              period: "2023 – Present",
              bullets: [
                "Removed mandatory pre-edit sign-up and introduced contextual upgrade prompts at export, increasing monthly paid conversions by 85%.",
                "Instrumented end-to-end funnel analytics in SQL and Mixpanel, resolving 3 mobile checkout drop-offs to lift payment completion by 14 pts.",
                "Led an 8-person pod to launch localized JP/EN/DE compliance workflows, growing international organic sign-ups from 12% to 38% of total.",
              ],
            },
            {
              companyOrContext: "B2B Workflow Suite",
              roleTitle: "Product Manager",
              period: "2021 – 2023",
              bullets: [
                "Launched self-serve onboarding templates that compressed average enterprise implementation from 3 weeks to 5 days.",
                "Shipped AI ticket summarization across 420+ customer teams, reducing manual agent handle time by 31%.",
              ],
            },
          ],
          skillsLine:
            "Product: Roadmapping, Pricing & Packaging, A/B Testing, B2B Workflows | Analytics & Design: SQL, Mixpanel, Figma, Jira",
        },
        writingChecklist: [
          "Open each role with a 1-line product scope (user base, B2B/B2C, revenue stage) to anchor your metrics.",
          "Replace 'responsible for' with decisions made, trade-offs navigated, and KPI delta.",
          "Demonstrate customer proximity—mention interviews, usability tests, or support ticket synthesis.",
          "Left-Right or Classic layouts keep narrative bullets clean and executive-friendly.",
        ],
        faq: [
          {
            question: "Should PM resumes be metrics-heavy even for early-stage products?",
            answer:
              "Yes. If revenue isn't big yet, highlight activation rate, weekly active retention, pilot customer count, or time-saved benchmarks.",
          },
          {
            question: "Do product managers need to list coding skills?",
            answer:
              "Include SQL or API literacy if you actually query data or write technical specs—it's a strong differentiator for technical PM roles.",
          },
          {
            question: "How can I tighten wordy PM bullets?",
            answer:
              "Stick to 1–2 lines per bullet: Action verb + shipped capability + measurable business outcome.",
          },
        ],
      },
    },
  },
  {
    slug: "data-analyst",
    updatedAt: "2026-12-06",
    recommendedTemplate: "swiss",
    relatedTemplates: ["swiss", "classic", "left-right"],
    relatedGuides: ["star-method-resume", "ats-resume-guide"],
    relatedRoles: ["product-manager", "backend-developer", "finance-accountant"],
    locales: {
      zh: {
        badge: "数据 · 分析 / BI / 商业分析",
        roleName: "数据分析师",
        title: "数据分析师简历范例：SQL/Python 建模、归因与业务决策影响",
        seoTitle: "数据分析师简历范例：SQL/BI 指标与业务影响写法 | EasyResume",
        seoDescription:
          "数据分析师简历怎么写才能摆脱“只会拉数的取数机”？附 SQL/Python/BI 关键词、业务归因改写对比、两段完整范例，免登录导出瑞士网格 PDF。",
        keywords: [
          "数据分析师简历范例",
          "商业分析简历模板",
          "BI工程师简历写法",
          "SQL数据分析简历",
        ],
        lead:
          "好数据的价值不在 SQL 写了多少行，而在你用什么分析框架发现了业务盲区、改变了什么决策，以及给公司带来了多少新增收益或成本节约。",
        atsKeywords: [
          {
            category: "取数与编程",
            items: ["SQL (Hive / Presto / Postgres)", "Python (Pandas / NumPy)", "R", "dbt", "ETL"],
          },
          {
            category: "分析与统计",
            items: ["A/B 测试", "假设检验", "归因分析", "同期群 Cohort", "用户分群 RFM", "预测建模"],
          },
          {
            category: "可视化与业务",
            items: ["Tableau", "Power BI", "Looker", "指标体系", "异动排查", "经营复盘"],
          },
        ],
        bulletRewrites: [
          {
            context: "日常取数做报表 → 减少重复人力 + 口径统一",
            before: "负责每天给运营和业务部门拉数、制作数据报表。",
            after: "梳理并统一 24 项核心营收与留存指标口径，基于 dbt + Tableau 搭建自动化经营看板，将业务周报取数耗时从每周 12 人天降至 0。",
          },
          {
            context: "做过用户分析 → 挽回流失与增收",
            before: "用 Python 分析了用户流失原因，输出分析报告。",
            after: "构建基于消费频次与功能使用深度的流失预警模型（AUC 0.84），联合运营定向触达高风险客群，季度复购率提升 9.5%，挽回营收约 180 万。",
          },
          {
            context: "支持实验 → 科学止损",
            before: "配合产品经理查看 A/B 实验数据结果。",
            after: "规范实验分流校验（SRM）与样本量计算流程，及时识别 2 项虚假正向实验并调整补贴策略，全年避免无效补贴支出约 95 万元。",
          },
        ],
        sampleProfile: {
          headline: "资深数据分析师 / 商业分析（BA）· 增长归因与经营指标体系建设",
          summary:
            "3 年互联网与消费品数据分析经验。熟练运用 SQL、Python 与 Tableau 把杂乱行为日志转化为可执行决策建议，擅长实验评估、定价测算与自动化 BI 建设。",
          sectionOrder: [
            "核心信息与作品链接",
            "技术栈与分析方法（工具 + 统计方法 + 业务领域）",
            "工作经历（强调“分析结论 → 业务动作 → 财务/增长结果”）",
            "专题分析项目",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某新消费品牌 · 商业智能部",
              roleTitle: "高级数据分析师",
              period: "2023.09 – 至今",
              bullets: [
                "主导全渠道 ROI 归因模型重构，拆解投放渠道边际递减拐点并重配预算，在不增加总投放前提下使新客获客成本（CAC）下降 19%。",
                "针对高退货率品类开展多维下钻分析，定位尺码描述偏差与物流时效两大主因，推动详情页改版后退货率下降 4.2 个百分点。",
                "开发 Python 自动化异常监控脚本，核心 GMV/转化波动 15 分钟内自动定位到具体省份与渠道维度。",
              ],
            },
            {
              companyOrContext: "某互联网教育公司 · 增长数据组",
              roleTitle: "数据分析师",
              period: "2021.07 – 2023.08",
              bullets: [
                "搭建“拉新-完课-转介绍”全周期 Cohort 留存分析表，识别第 3 天完课率为续费关键阈值并推动教研干预，续费率提升 6.8%。",
                "优化 Hive SQL 清洗任务分区与 Join 逻辑，核心宽表每日调度时间由 2.5 小时缩短至 32 分钟。",
              ],
            },
          ],
          skillsLine:
            "编程与查询：SQL (PostgreSQL / Hive) / Python (Pandas, Scikit-learn)｜BI 工具：Tableau / Power BI / Looker｜方法：A/B Testing / Cohort / 归因建模",
        },
        writingChecklist: [
          "每条分析成果必须闭环到“业务采纳了什么建议”以及“采纳后指标变化了多少”。",
          "同时体现硬技能（SQL 窗口函数、Python 清洗、统计检验）和软技能（向非技术管理层讲清结论）。",
          "瑞士网格（Swiss Grid）或经典单栏非常适合数据岗，版面秩序感强。",
          "切忌泄露真实公司机密营收绝对值，可用百分比提升、相对倍数或脱敏量级表达。",
        ],
        faq: [
          {
            question: "数据分析师简历需要放 Kaggle 或个人分析项目吗？",
            answer:
              "转行或应届生强烈建议放 1–2 个带 GitHub/可视化链接的完整项目（从清洗到结论），有成熟工作经历的社招则以业务成果为主。",
          },
          {
            question: "商业分析（BA）和数据分析（DA）关键词有什么区别？",
            answer:
              "DA 偏重 SQL、ETL、埋点、BI 看板与实验统计；BA 更强调市场测算、财务模型、定价策略与跨部门经营复盘。根据目标岗位微调比例即可。",
          },
          {
            question: "如何避免简历看起来像“只会跑模板报表”？",
            answer:
              "减少写“按时完成日报周报”，多写“发现了一个此前未知的异常/机会，并推动了具体的策略调整”。",
          },
        ],
      },
      en: {
        badge: "Data · Analytics / BI",
        roleName: "Data Analyst",
        title: "Data Analyst Resume Example: SQL, BI Dashboards & Business Impact",
        seoTitle: "Data Analyst Resume Example & ATS Keywords | EasyResume",
        seoDescription:
          "Data analyst resume example featuring SQL, Python, Tableau bullets tied to revenue and cost savings. Free Swiss Grid PDF export with no sign-up.",
        keywords: [
          "data analyst resume example",
          "business intelligence resume",
          "SQL Python data analyst CV",
          "data analytics resume bullets",
        ],
        lead:
          "Hiring teams don't hire analysts just to pull CSVs—they hire analysts who define trustworthy metrics, run rigorous experiments, and change business decisions.",
        atsKeywords: [
          {
            category: "Querying & Code",
            items: ["SQL", "Python (Pandas / NumPy)", "dbt", "BigQuery / Snowflake", "ETL"],
          },
          {
            category: "Statistics & Modeling",
            items: ["A/B Testing", "Cohort Analysis", "Attribution", "Forecasting", "Segmentation"],
          },
          {
            category: "BI & Stakeholder Impact",
            items: ["Tableau", "Power BI", "Looker", "KPI Governance", "Executive Reporting"],
          },
        ],
        bulletRewrites: [
          {
            context: "Pulled weekly reports → Self-serve automation",
            before: "Created weekly Excel reports for marketing and operations teams.",
            after: "Standardized 24 core KPI definitions in dbt and automated self-serve Tableau dashboards, saving 12 analyst-hours weekly across 4 departments.",
          },
          {
            context: "Analyzed churn → Retention revenue saved",
            before: "Used Python to study why customers were churning.",
            after: "Built a churn-propensity model (0.84 AUC) in Python and launched targeted retention offers, raising quarterly repeat purchase rate by 9.5%.",
          },
          {
            context: "Checked A/B tests → Prevented bad spend",
            before: "Monitored A/B experiment results for product launches.",
            after: "Enforced sample-ratio mismatch (SRM) checks and power calculations across 40+ experiments, catching 2 false-positive rollouts and saving \$130K in promo spend.",
          },
        ],
        sampleProfile: {
          headline: "Data Analyst · SQL, Python, Experimentation & Self-Serve BI",
          summary:
            "Analytical problem-solver with 3+ years turning messy event telemetry and billing data into clear executive decisions. Experienced in attribution modeling, dbt pipelines, and experiment governance.",
          sectionOrder: [
            "Contact & Portfolio / GitHub Links",
            "Technical Stack & Analytical Methods",
            "Experience (Insight → Decision → Measurable Impact)",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Direct-to-Consumer Brand · BI Team",
              roleTitle: "Senior Data Analyst",
              period: "2023 – Present",
              bullets: [
                "Rebuilt multi-touch channel attribution in BigQuery, shifting budget away from saturated ad sets to cut blended CAC by 19% at flat spend.",
                "Diagnosed return-rate spikes by SKU and warehouse, uncovering sizing drift that reduced product returns by 4.2 percentage points after PDP updates.",
                "Automated Python anomaly alerts surfacing regional conversion drops within 15 minutes.",
              ],
            },
            {
              companyOrContext: "EdTech Growth Analytics",
              roleTitle: "Data Analyst",
              period: "2021 – 2023",
              bullets: [
                "Mapped Day-3 lesson completion as the leading predictor of renewal via cohort analysis, driving curriculum nudges that lifted renewals by 6.8%.",
                "Optimized partitioned SQL ETL models, cutting daily warehouse refresh time from 2.5 hours to 32 minutes.",
              ],
            },
          ],
          skillsLine:
            "Data & Code: SQL (BigQuery / Postgres), Python (Pandas, Scikit-learn), dbt | BI: Tableau, Looker, Power BI | Methods: A/B Testing, Cohort, Attribution",
        },
        writingChecklist: [
          "Tie every analysis to what the stakeholder actually changed—and what happened to the KPI afterward.",
          "Specify exact SQL dialects, BI tools, and statistical methods to pass ATS keyword filters.",
          "Use Swiss Grid or Classic layouts to showcase clean visual hierarchy.",
          "Include links to public notebooks or Tableau Public dashboards if you are early-career.",
        ],
        faq: [
          {
            question: "Should I put Excel on a data analyst resume?",
            answer:
              "Yes if you use advanced modeling (PivotTables, Power Query, financial scenarios), especially for Business Analyst or Finance-adjacent roles.",
          },
          {
            question: "How many projects should an entry-level analyst include?",
            answer:
              "Two end-to-end projects that start with a real question, clean messy public data, and end with clear recommendations.",
          },
          {
            question: "Does Swiss Grid parse well in ATS?",
            answer:
              "Yes—EasyResume's Swiss Grid template maintains a single linear text flow in the exported PDF while looking structured.",
          },
        ],
      },
    },
  },
  {
    slug: "ui-ux-designer",
    updatedAt: "2026-12-06",
    recommendedTemplate: "editorial",
    relatedTemplates: ["editorial", "minimalist", "creative"],
    relatedGuides: ["ats-resume-guide", "resume-pdf-export-tips"],
    relatedRoles: ["frontend-developer", "product-manager", "marketing-manager"],
    locales: {
      zh: {
        badge: "设计 · 体验 / 交互 / 视觉",
        roleName: "UI/UX 设计师",
        title: "UI/UX 设计师简历范例：设计系统、体验改版与转化数据表达",
        seoTitle: "UI/UX 设计师简历范例：作品集引导与体验指标写法 | EasyResume",
        seoDescription:
          "UI/UX 设计师简历不用做得像海报！看清为什么极简文字简历更容易过 ATS 与设计总监初筛：作品集链接写法、改版前后转化数据与免费 PDF 模板。",
        keywords: [
          "UI UX设计师简历范例",
          "交互设计师简历模板",
          "体验设计师简历写法",
          "设计师求职简历PDF",
        ],
        lead:
          "设计总监看你的审美在作品集里看，看简历只确认三件事：作品集链接能不能秒开、你参与过什么复杂度的项目、改版带来了多少体验或商业提升。",
        atsKeywords: [
          {
            category: "设计工具",
            items: ["Figma", "Sketch", "Tokens Studio", "Principle / ProtoPie", "Adobe CC"],
          },
          {
            category: "专业能力",
            items: ["Design System", "信息架构 IA", "可用性测试", "用户旅程图", "无障碍规范", "响应式设计"],
          },
          {
            category: "业务与协作",
            items: ["设计走查", "组件交付", "转化率优化", "跨端一致性", "B 端复杂表格"],
          },
        ],
        bulletRewrites: [
          {
            context: "画界面改稿 → 业务漏斗提效",
            before: "负责 App 首页和下单流程的 UI 改版设计。",
            after: "主导下单结算流程信息降噪与异常态重设计（经 12 位用户可用性测试验证），结账跳出率下降 21%，移动端首单完成时间缩短 38%。",
          },
          {
            context: "做规范 → 研发交付提速",
            before: "整理了公司的 UI 设计规范文档。",
            after: "基于 Figma Variables 搭建跨 Web/iOS 双端 Design System（覆盖 45+ 基础组件与深浅色 Token），设计稿评审与前端还原返工率下降 50%。",
          },
          {
            context: "B 端系统 → 任务完成率",
            before: "承担数据后台多页面的视觉与交互设计。",
            after: "重构复杂筛选器与多维表格交互模式，通过 3 轮内部客服/运营跟测优化，新员工上手独立操作平均耗时从 4 天减至 1 天。",
          },
        ],
        sampleProfile: {
          headline: "资深 UI/UX 产品设计师 · B2B SaaS 工作台 & 跨端设计系统",
          summary:
            "4 年互联网体验设计经验，擅长在复杂业务约束下梳理清晰的信息架构。能独立完成从竞品走查、可用性测试到 Figma Token 落地的全链路交付。",
          sectionOrder: [
            "基本信息（务必放可点击作品集 URL 与密码提示）",
            "核心经历（突出设计决策理由与改版效果）",
            "代表案例摘要（2 个核心项目一句话讲清背景与结果）",
            "专业技能与设计工具",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某全球化效率工具 · 设计团队",
              roleTitle: "高级 UI/UX 设计师",
              period: "2023.05 – 至今",
              bullets: [
                "负责文档编辑器与导出工作台改版，重构双栏编辑动线与模板预览交互，新访客首次导出完成率提升 29%。",
                "建立多语言（中文/英文/日文/德文）弹性排版 Token，消除德文长词与日文竖横混排造成的 30+ 处截断溢出。",
                "每月主导一次跨端视觉走查与无障碍对比度审计（WCAG AA），关键按钮点击热区达标率提升至 100%。",
              ],
            },
            {
              companyOrContext: "某 SaaS 客服系统 · 体验设计部",
              roleTitle: "交互设计师",
              period: "2021.04 – 2023.04",
              bullets: [
                "通过 16 场客户一线坐席访谈重构工单分派工作台，高频操作步数从 7 步减少到 3 步，客服日均处理量提升 18%。",
                "沉淀 Figma 图标与空状态插画规范，支持产品团队 6 条业务线并行迭代。",
              ],
            },
          ],
          skillsLine:
            "工具：Figma (Auto Layout / Variables) / ProtoPie / Illustrator｜方法：Design System / 可用性测试 / 用户旅程 / WCAG 无障碍 / 设计走查",
        },
        writingChecklist: [
          "千万别用整张图片拼成简历！否则 HR 和 ATS 系统无法选中复制你的邮箱与作品集链接。",
          "作品集链接尽量缩短并做成真实可点击的超链接；如有访问密码请直接写在链接旁。",
          "版式推荐画报（Editorial）或极简留白（Minimalist），留白足、对齐严密本身就代表高级审美。",
          "用业务指标（完成率、误触率、耗时、还原返工率）证明设计价值，而非只写“视觉美观、体验好”。",
        ],
        faq: [
          {
            question: "设计师简历放很多图片或技能雷达图好吗？",
            answer:
              "不推荐。雷达图没有客观标准且占空间；所有视觉展示交给作品集（Portfolio），简历本身追求极致清晰的排版和可读性即可。",
          },
          {
            question: "简历里要放作品集二维码还是 URL？",
            answer:
              "首选可点击的短 URL！因为 90% 的筛选是在电脑端直接点开 PDF，手机扫码反而多了一步障碍。",
          },
          {
            question: "导出 PDF 后字体变粗或者链接点不了怎么办？",
            answer:
              "EasyResume 导出矢量 PDF 会内置规范字体子集并保留真实 URL 超链接，导出后建议按 Cmd/Ctrl+F 测一下文本层。",
          },
        ],
      },
      en: {
        badge: "Design · Product / UX / UI",
        roleName: "UI/UX Designer",
        title: "UI/UX Designer Resume Example: Case Impact, Design Systems & ATS",
        seoTitle: "UI/UX Designer Resume Example (ATS-Safe PDF) | EasyResume",
        seoDescription:
          "UI/UX designer resume example with portfolio link tips, Design System & usability metrics, and clean Editorial template PDF export without broken links.",
        keywords: [
          "UI UX designer resume example",
          "product designer resume template",
          "design system resume bullets",
          "ATS friendly designer resume",
        ],
        lead:
          "Your portfolio proves your visual craft; your resume proves you can navigate product constraints, run research, partner with engineers, and move UX metrics.",
        atsKeywords: [
          {
            category: "Tools & Prototyping",
            items: ["Figma", "Auto Layout & Variables", "ProtoPie", "Design Tokens", "Adobe CC"],
          },
          {
            category: "UX Craft",
            items: ["Design Systems", "Information Architecture", "Usability Testing", "User Flows", "WCAG Accessibility"],
          },
          {
            category: "Collaboration",
            items: ["Design QA", "Developer Handoff", "Conversion Optimization", "Responsive Web & iOS"],
          },
        ],
        bulletRewrites: [
          {
            context: "Redesigned screens → Checkout conversion",
            before: "Redesigned the mobile checkout screens in Figma.",
            after: "Streamlined mobile checkout to 2 steps based on 12 moderated usability tests, cutting cart abandonment by 21% and checkout time by 38%.",
          },
          {
            context: "Made style guide → Engineering speed",
            before: "Created UI guidelines and shared components for the team.",
            after: "Architected a multi-brand Figma Design System (45+ components with semantic light/dark tokens), reducing front-end UI QA defects by 50%.",
          },
          {
            context: "Enterprise UX → Task efficiency",
            before: "Designed dashboards and tables for B2B operations staff.",
            after: "Overhauled dense filter and bulk-action workflows after shadowing 16 support agents, cutting new-hire onboarding time from 4 days to 1 day.",
          },
        ],
        sampleProfile: {
          headline: "Senior Product Designer (UI/UX) · B2B Workflows & Cross-Platform Design Systems",
          summary:
            "Product designer with 4 years of experience simplifying complex SaaS workflows across web and iOS. Bridges qualitative user research, tokenized Figma systems, and tight engineering handoff.",
          sectionOrder: [
            "Header with Clickable Portfolio URL (+ password if gated)",
            "Product Design Experience",
            "Skills & Tooling",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Global Creator Workspace · Design Team",
              roleTitle: "Senior UI/UX Designer",
              period: "2023 – Present",
              bullets: [
                "Redesigned the split-screen editor and live template switcher, lifting first-visit export completion by 29%.",
                "Created localization-resilient layout tokens for EN/ZH/JA/DE, eliminating 30+ text-truncation defects across international releases.",
                "Led monthly accessibility audits (WCAG 2.1 AA contrast & keyboard focus), achieving 100% compliance across core conversion flows.",
              ],
            },
            {
              companyOrContext: "SaaS Support Platform",
              roleTitle: "UX Designer",
              period: "2021 – 2023",
              bullets: [
                "Conducted 16 agent contextual inquiries to consolidate ticket routing from 7 clicks to 3, lifting daily ticket throughput by 18%.",
                "Maintained shared Figma iconography and empty-state patterns used across 6 product pods.",
              ],
            },
          ],
          skillsLine:
            "Design: Figma (Variables, Auto Layout), ProtoPie, Illustrator | Methods: Design Systems, Usability Testing, Information Architecture, WCAG AA",
        },
        writingChecklist: [
          "Never export your resume as a flat image from Figma—ATS parsers drop it and recruiters can't click your portfolio URL.",
          "Put a clean, clickable portfolio link in the header (and include the password right next to it if locked).",
          "Choose Editorial or Minimalist templates: refined typography shows design taste without sacrificing ATS parsing.",
          "Pair every redesign bullet with task completion, usability findings, or conversion delta.",
        ],
        faq: [
          {
            question: "Can designers use two-column or creative templates?",
            answer:
              "For startups and agencies, Editorial or Minimalist works great. For large tech companies using strict ATS portals, stick to Minimalist or Classic.",
          },
          {
            question: "Should I export my designer resume from Figma?",
            answer:
              "Figma PDFs often have fragmented text layers or huge file sizes. Using EasyResume guarantees selectable text, clickable links, and a crisp <300KB PDF.",
          },
          {
            question: "How long should a UX designer resume be?",
            answer:
              "Always 1 page unless you have 8+ years of leadership experience—save the deep case studies for your portfolio.",
          },
        ],
      },
    },
  },
  {
    slug: "marketing-manager",
    updatedAt: "2026-12-06",
    recommendedTemplate: "modern",
    relatedTemplates: ["modern", "left-right", "classic"],
    relatedGuides: ["star-method-resume", "ats-resume-guide"],
    relatedRoles: ["operations-specialist", "product-manager", "data-analyst"],
    locales: {
      zh: {
        badge: "市场 · 增长 / 品牌 / 投放",
        roleName: "市场营销经理",
        title: "市场营销经理简历范例：获客 ROI、内容增长与全渠道转化写法",
        seoTitle: "市场营销简历范例：增长投放与品牌转化写法 | EasyResume",
        seoDescription:
          "市场营销经理简历怎么写才不空洞？包含 SEO/社媒获客、广告投放 ROI、线索转化与品宣活动量化范例及免费两栏模板，免登录无水印导出 PDF。",
        keywords: [
          "市场营销简历范例",
          "市场经理简历模板",
          "数字营销简历写法",
          "品牌增长简历关键词",
        ],
        lead:
          "市场岗最忌讳“负责公众号运营、筹办线下活动”这类无结果描述。用曝光、线索量（MQL/SQL）、获客成本（CAC）和 ROI 把市场预算的每一分产出讲明白。",
        atsKeywords: [
          {
            category: "数字获客",
            items: ["SEO / SEM", "内容营销", "社媒矩阵（小红书/B站/TikTok）", "信息流投放", "Landing Page 优化"],
          },
          {
            category: "效果与漏斗",
            items: ["ROI / ROAS", "CAC / LTV", "MQL / SQL 转化", "私域留存", "EDM 邮件营销", "A/B 测试"],
          },
          {
            category: "品牌与合作",
            items: ["KOL/KOC 合作", "PR 公关", "行业峰会", "联合营销", "GTM 上市策略"],
          },
        ],
        bulletRewrites: [
          {
            context: "运营社媒账号 → 自然流量与获客转化",
            before: "负责小红书和知乎账号的内容发布与粉丝维护。",
            after: "搭建小红书 + 搜索 SEO 内容矩阵，输出 45 篇行业对比与实操干货，半年内自然粉丝增长 6.5 万，带来低成本注册线索 11,000+ 条（单线索成本下降 58%）。",
          },
          {
            context: "做投放 → ROAS 与预算控本",
            before: "管理公司每月的百度和信息流广告账户投放。",
            after: "重组千川与搜索引擎投放账户结构并迭代 8 版落地页，在月度预算持平下将有效线索量提升 47%，投放 ROI 从 1.8 提升至 3.1。",
          },
          {
            context: "办活动 → 商机转化闭环",
            before: "策划并执行了多次行业线上直播和线下沙龙。",
            after: "主导 6 场垂直行业线上峰会及联合直播，联动销售跟进 SOP 转化 320 名 SQL 高意向客户，直接贡献季度新签营收 28%。",
          },
        ],
        sampleProfile: {
          headline: "市场营销经理（数字增长 & 内容获客）· 5 年 B2B / SaaS 市场经验",
          summary:
            "擅长“自然搜索 SEO + 社媒种草 + 效果投放”双轮驱动获客体系。能独立完成 GTM 上市规划、创意内容拆解与全漏斗数据归因复盘。",
          sectionOrder: [
            "基本信息与核心营销战绩亮点",
            "工作经历（按渠道策略 + 预算体量 + ROI 结果展开）",
            "代表整合营销战役",
            "核心技能与营销工具",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某效率软件 SaaS · 市场增长部",
              roleTitle: "市场营销经理",
              period: "2023.03 – 至今",
              bullets: [
                "从 0 到 1 搭建程序化 SEO 专题体系（覆盖 80+ 高意图长尾词页面），6 个月内自然搜索访客增长 420%，占全站新增流量 54%。",
                "统筹小红书 KOC 矩阵与短视频实操教程内容，单月最高自然曝光 95 万，带动应用商店搜索下载量提升 65%。",
                "建立市场-销售线索评分（MQL → SQL）自动化流转，销售首日跟进率由 52% 提至 93%，线索成单周期缩短 9 天。",
              ],
            },
            {
              companyOrContext: "某跨境出海消费品牌 · 海外市场部",
              roleTitle: "数字营销专员",
              period: "2020.07 – 2023.02",
              bullets: [
                "操盘 Google Ads 与 TikTok 欧美/日本区投放，年管理预算 300 万元，通过素材周度迭代保持综合 ROAS 稳定在 3.4 以上。",
                "策划海外黑五邮件营销（EDM）分层唤醒序列，老客复购贡献当月总 GMV 的 26%。",
              ],
            },
          ],
          skillsLine:
            "获客渠道：SEO / SEM / 小红书 & 抖音矩阵 / Google & Meta Ads｜工具与分析：GA4 / Search Console / HubSpot / Figma / SQL 基础",
        },
        writingChecklist: [
          "尽量同时给出“绝对规模 + 相对增幅 + 效率指标（ROI/CAC/转化率）”，三者结合最可信。",
          "如涉及出海或外企市场岗，明确写出覆盖区域（如北美、日本、东南亚）及本土化渠道经验。",
          "使用现代两栏（Modern）或左右分栏模板，方便在侧边栏直观列出你掌握的渠道矩阵和工具。",
          "如有爆款文章、高转化落地页或活动案例链接，可在经历后附上脱敏链接。",
        ],
        faq: [
          {
            question: "偏品牌公关的市场人没有直接销售额怎么量化？",
            answer:
              "可以用“品牌声量增长（媒体转载数、百度/微信指数涨幅）、PR 覆盖核心媒体层级、活动报名与实际到场率、官网自然品牌词搜索增长”来衡量。",
          },
          {
            question: "市场简历需要区分 2B 和 2C 表达吗？",
            answer:
              "需要。2B 强调 MQL/SQL 线索质量、内容白皮书、活动获客与商机贡献；2C 强调 GMV、复购率、曝光爆款率与 ROI。",
          },
          {
            question: "用 EasyResume 可以一键做中英双语市场简历吗？",
            answer:
              "可以，支持中文和英文两套独立版本管理，并可随时导出无水印 PDF 投递本土或外企市场岗。",
          },
        ],
      },
      en: {
        badge: "Marketing · Growth / Demand Gen",
        roleName: "Marketing Manager",
        title: "Marketing Manager Resume Example: ROI, Pipeline & Growth Bullets",
        seoTitle: "Marketing Manager Resume Example & Metrics | EasyResume",
        seoDescription:
          "Marketing manager resume example highlighting CAC, ROAS, SEO traffic, and pipeline attribution. Edit free Modern template and export watermark-free PDF.",
        keywords: [
          "marketing manager resume example",
          "digital marketing resume metrics",
          "growth marketing CV template",
          "demand generation resume bullets",
        ],
        lead:
          "Marketing recruiters skip vague 'managed social channels' bullets. Show budget owned, acquisition channels mastered, CAC/ROAS efficiency, and qualified pipeline generated.",
        atsKeywords: [
          {
            category: "Acquisition & Content",
            items: ["SEO / SEM", "Content Marketing", "Paid Social", "Lifecycle / Email", "Product Launches (GTM)"],
          },
          {
            category: "Metrics & Attribution",
            items: ["CAC / LTV", "ROAS / ROI", "MQL / SQL Pipeline", "Conversion Rate Optimization", "GA4"],
          },
          {
            category: "Martech Stack",
            items: ["HubSpot", "Google Ads", "Ahrefs / Semrush", "Search Console", "CRM Integration"],
          },
        ],
        bulletRewrites: [
          {
            context: "Ran social & blog → Pipeline & CAC reduction",
            before: "Managed blog posts and social media accounts to grow brand awareness.",
            after: "Scaled programmatic SEO and comparison content to 80+ landing pages, lifting organic traffic by 420% in 6 months and cutting blended CAC by 41%.",
          },
          {
            context: "Managed ad spend → ROAS proof",
            before: "Handled monthly paid search and social ad campaigns.",
            after: "Restructured Google & Meta paid acquisition (\$450K/yr budget) and tested 8 landing page variants, improving ROAS from 1.8x to 3.1x.",
          },
          {
            context: "Hosted webinars → Revenue contribution",
            before: "Organized virtual webinars and partner events.",
            after: "Produced 6 co-marketed industry webinars integrated with HubSpot lead scoring, sourcing 320 SQLs and 28% of quarterly new ARR.",
          },
        ],
        sampleProfile: {
          headline: "Marketing Manager · Demand Generation, Programmatic SEO & Paid Acquisition",
          summary:
            "Full-funnel marketer with 5 years scaling B2B SaaS and consumer brands across North America and APAC. Combines organic SEO growth engines with disciplined paid ROAS and sales-aligned pipeline attribution.",
          sectionOrder: [
            "Summary (Channels + Budget Scale + Core Outcome)",
            "Work Experience",
            "Channel & Martech Stack",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Productivity SaaS · Growth Marketing",
              roleTitle: "Marketing Manager",
              period: "2023 – Present",
              bullets: [
                "Built programmatic SEO templates and high-intent use-case hubs that grew non-branded organic traffic by 420% and drove 54% of new sign-ups.",
                "Partnered with creator affiliates on short-form video tutorials generating 950K monthly organic views and lifting iOS App Store search installs by 65%.",
                "Aligned MQL-to-SQL scoring rules in HubSpot with SDR leadership, boosting 24-hour follow-up rate from 52% to 93%.",
              ],
            },
            {
              companyOrContext: "Cross-Border Consumer Brand",
              roleTitle: "Digital Marketing Specialist",
              period: "2020 – 2023",
              bullets: [
                "Managed \$400K+ annual Google Ads and TikTok spend across US and JP markets, maintaining 3.4x blended ROAS via weekly creative sprints.",
                "Launched segmented lifecycle email flows for Black Friday, driving 26% of monthly revenue from repeat buyers.",
              ],
            },
          ],
          skillsLine:
            "Channels: SEO, Google/Meta Ads, Lifecycle Email, Creator Partnerships | Tools: GA4, Google Search Console, HubSpot, Semrush, Figma",
        },
        writingChecklist: [
          "Anchor every campaign with budget scale, conversion rate, CAC/ROAS, or sourced revenue percentage.",
          "Include specific Martech tools (GA4, HubSpot, Marketo, Semrush) to match ATS filters.",
          "Modern two-column or Left-Right layouts help recruiters scan your channel stack alongside campaign wins.",
          "Avoid buzzwords like 'growth hacker'—let hard funnel numbers speak.",
        ],
        faq: [
          {
            question: "Should brand marketers still include numbers?",
            answer:
              "Yes—use share of voice, branded search volume lift, PR tier-1 placements, event attendance, or survey recall lift.",
          },
          {
            question: "How far back should marketing campaigns go?",
            answer:
              "Focus heavily on the last 3–5 years since ad platforms and SEO algorithms evolve quickly.",
          },
          {
            question: "Is Modern two-column safe for corporate ATS?",
            answer:
              "Yes, EasyResume exports selectable text cleanly. For very strict legacy enterprise portals, you can switch to Classic in one click.",
          },
        ],
      },
    },
  },
  {
    slug: "operations-specialist",
    updatedAt: "2026-12-06",
    recommendedTemplate: "modern",
    relatedTemplates: ["modern", "classic", "timeline"],
    relatedGuides: ["star-method-resume", "fresh-graduate-resume"],
    relatedRoles: ["marketing-manager", "product-manager", "project-manager"],
    locales: {
      zh: {
        badge: "运营 · 用户 / 活动 / 商家",
        roleName: "运营专员",
        title: "运营专员简历范例：拉新促活、私域转化与流程提效怎么写",
        seoTitle: "运营专员简历范例：用户/活动/新媒体运营写法 | EasyResume",
        seoDescription:
          "运营简历最怕写成“杂活清单”！看用户运营、活动运营、内容运营如何用数据拆解动作与复盘结果，附完整两段范例，免登录导出无水印 PDF。",
        keywords: [
          "运营专员简历范例",
          "用户运营简历模板",
          "活动运营简历怎么写",
          "新媒体运营简历模板",
        ],
        lead:
          "运营不是“打杂”，而是把拉新、留存、促活、转化链路变成可复制的 SOP。简历里每一条动作都要回答：你针对哪群人做了什么动作，带来了什么核心数据变化？",
        atsKeywords: [
          {
            category: "运营模块",
            items: ["用户运营", "活动策划", "新媒体运营", "私域社群", "商家运营", "内容冷启动"],
          },
          {
            category: "关键指标",
            items: ["DAU / MAU", "次日/7日留存", "核销转化率", "客单价", "裂变 K 值", "GMV"],
          },
          {
            category: "工具与技能",
            items: ["Excel 数据透视", "SQL 基础", "文案撰写", "SOP 沉淀", "A/B 测试", "跨团队统筹"],
          },
        ],
        bulletRewrites: [
          {
            context: "发社群消息 → 活跃与转化双升",
            before: "负责公司微信社群的日常维护、答疑和发优惠券。",
            after: "重构 18 个高净值用户社群分层触达 SOP（按首单/复购标签分群推送），社群周活跃率从 14% 提至 37%，活动券核销转化率达 22%。",
          },
          {
            context: "做大促活动 → 裂变拉新量化",
            before: "协助策划双十一线上裂变活动并跟踪执行。",
            after: "主导“老带新解锁会员天数”裂变活动规则与落地页文案优化，3 周吸引 14,500 名新用户参与，单个拉新成本较信息流投放低 74%。",
          },
          {
            context: "对接商家/达人 → 供给提效",
            before: "负责联系合作商家上传商品和处理售后问题。",
            after: "搭建新商家入驻自助指引与质检清单，把商家首月上架耗时从 9 天压缩至 2.5 天，高动销商家占比提升 19 个百分点。",
          },
        ],
        sampleProfile: {
          headline: "用户与活动运营 · 2 年互联网拉新裂变与精细化留存经验",
          summary:
            "结果导向型运营，擅长用数据排查用户流失环节并快速落地 SOP。有过从 0 到 1 起盘万级私域社群及大型节点营销全流程推进经验。",
          sectionOrder: [
            "基本信息与核心指标战绩",
            "工作经历（按“运营动作 + 覆盖人群 + 量化结果”分点）",
            "专题活动 / 冷启动案例",
            "核心技能（数据分析 + 文案 + 统筹工具）",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某本地生活 App · 用户增长运营组",
              roleTitle: "用户运营专员",
              period: "2024.01 – 至今",
              bullets: [
                "搭建新客 7 日生命周期唤醒机制（Push + 短信 + 企微），通过文案与权益 A/B 测试使新客 7 日留存率由 18% 提升至 27%。",
                "策划春季校园推广季与 KOC 打卡挑战，联动 25 所高校社团产出 400+ 条 UGC 内容，带来 8,200+ 有效下载。",
                "输出《异常客诉与活动应急 SOP》，将大促期间用户投诉响应平均时长缩短 55%。",
              ],
            },
            {
              companyOrContext: "某电商 SaaS 服务商 · 商家运营部",
              roleTitle: "运营助理",
              period: "2022.07 – 2023.12",
              bullets: [
                "运营 320 家腰部商家日常培跑，通过周度选品复盘会与投放诊断，助力重点商家季度 GMV 平均增长 34%。",
                "使用 Excel 与基础 SQL 完成活动期每日复盘简报，准时定位优惠券叠加漏洞避免损失。",
              ],
            },
          ],
          skillsLine:
            "运营专项：生命周期分层 / 裂变活动策划 / 私域 SOP / 商家陪跑｜数据与工具：Excel (透视/VLOOKUP) / 基础 SQL / 秀米 / 剪映 / Figma",
        },
        writingChecklist: [
          "别写“负责日常运营工作”，拆解成具体的模块：内容选题、人群分层、规则设计、数据复盘。",
          "应届生写运营简历可把校园社团招新、公众号运营、大赛宣传写成活动运营战绩（浏览量/报名率/赞助金额）。",
          "把沉淀出来的可复用文档（SOP、模板库、排错手册）写出来，这体现了你的方法论能力。",
          "一页纸足矣，重点把数字加粗突出，让运营主管 3 秒钟抓到核心业绩。",
        ],
        faq: [
          {
            question: "运营数据不够亮眼甚至没有直接 GMV 怎么办？",
            answer:
              "找过程漏斗指标：比如打开率、点击率（CTR）、完读率、活动参与人数、SOP 节省工时、客户满意度（CSAT）。",
          },
          {
            question: "想从传统行业转岗互联网运营，简历怎么改？",
            answer:
              "突出你的用户沟通力、线下活动统筹、数据报表整理与文案能力，尽量往“增长、转化、复盘”三个词上靠。",
          },
          {
            question: "可以用 AI 帮我把运营口水话改成简历专业表达吗？",
            answer:
              "可以，在 EasyResume 工作台选中你的工作经历，点击 AI 润色即可快速改成结构清晰的 STAR 要点。",
          },
        ],
      },
      en: {
        badge: "Operations · Growth & Lifecycle",
        roleName: "Operations Specialist",
        title: "Operations Specialist Resume Example: Process, Retention & SOPs",
        seoTitle: "Operations Specialist Resume Example & PDF | EasyResume",
        seoDescription:
          "Operations specialist resume example covering lifecycle retention, campaign execution, SOP automation, and seller onboarding. Free Modern template PDF.",
        keywords: [
          "operations specialist resume example",
          "growth operations resume",
          "business operations CV template",
          "community operations resume bullets",
        ],
        lead:
          "Operations resumes stand out when you show how you turned messy manual tasks into repeatable playbooks that lifted retention, throughput, or partner activation.",
        atsKeywords: [
          {
            category: "Operations Scope",
            items: ["User Lifecycle", "Campaign Execution", "Vendor Onboarding", "SOP Design", "Community Growth"],
          },
          {
            category: "Metrics",
            items: ["Retention Rate", "Activation", "SLA Compliance", "Cycle Time", "GMV", "Cost Reduction"],
          },
          {
            category: "Tools",
            items: ["Excel / PivotTables", "SQL (Basic)", "Notion", "CRM / Zendesk", "A/B Testing"],
          },
        ],
        bulletRewrites: [
          {
            context: "Managed community chats → Engagement & redemption",
            before: "Managed customer groups and posted promotional announcements.",
            after: "Segmented 18 customer communities by purchase recency and launched automated lifecycle playbooks, lifting weekly active rate from 14% to 37% and promo redemption to 22%.",
          },
          {
            context: "Supported referral campaign → Low-cost acquisition",
            before: "Helped execute referral campaigns and monitored user sign-ups.",
            after: "Owned end-to-end execution of a member-get-member referral campaign, acquiring 14,500 new users at 74% lower cost than paid social.",
          },
          {
            context: "Onboarded sellers → Faster time-to-live",
            before: "Helped merchants upload products and resolve account tickets.",
            after: "Built self-serve onboarding checklists and QA templates for new merchants, cutting time-to-first-listing from 9 days to 2.5 days.",
          },
        ],
        sampleProfile: {
          headline: "Operations Specialist · User Retention, Campaign Execution & Process SOPs",
          summary:
            "Hands-on operations specialist with 2+ years optimizing user onboarding, partner activation, and high-volume campaign execution. Known for turning recurring bottlenecks into documented SOPs.",
          sectionOrder: [
            "Summary",
            "Experience (Playbook + Scale + Measurable Outcome)",
            "Core Skills & Tools",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Consumer Local Services App · Growth Ops",
              roleTitle: "User Operations Specialist",
              period: "2024 – Present",
              bullets: [
                "Built a 7-day multi-channel onboarding sequence (push, email, SMS) with copy A/B tests, raising Day-7 retention from 18% to 27%.",
                "Coordinated 25 campus ambassador campaigns generating 400+ user-submitted guides and 8,200 new app installs.",
                "Authored incident-escalation SOPs for peak promos, reducing average ticket first-response time by 55%.",
              ],
            },
            {
              companyOrContext: "E-Commerce Enablement Platform",
              roleTitle: "Operations Associate",
              period: "2022 – 2023",
              bullets: [
                "Supported 320 mid-market merchants with weekly merchandising reviews, helping focus accounts grow quarterly GMV by 34%.",
                "Automated daily campaign reconciliation reports in Excel, catching coupon-stacking errors prior to payout.",
              ],
            },
          ],
          skillsLine:
            "Operations: Lifecycle Retention, Campaign Ops, Vendor Onboarding, SOPs | Tools: Excel (PivotTables), Basic SQL, Notion, Zendesk, Figma",
        },
        writingChecklist: [
          "Avoid vague phrases like 'handled daily tasks'—specify cohort size, campaign reach, or turnaround time.",
          "Highlight playbooks and SOPs you created from scratch to show scalable thinking.",
          "Bold key percentages or time reductions subtly inside clean bullet formatting.",
          "Keep everything to 1 tight page with Modern or Classic layout.",
        ],
        faq: [
          {
            question: "How do I quantify operations work without direct revenue ownership?",
            answer:
              "Measure SLA speed, error rate reduction, hours saved per week, onboarding turnaround days, or campaign participation rate.",
          },
          {
            question: "What tools do employers look for in operations roles?",
            answer:
              "Strong Excel/Google Sheets, basic SQL, CRM/ticketing tools (HubSpot, Zendesk), and documentation tools (Notion, Jira).",
          },
          {
            question: "Can I use EasyResume offline while editing my resume?",
            answer:
              "Yes—after one online load, EasyResume works offline as a PWA and saves everything locally in your browser.",
          },
        ],
      },
    },
  },
  {
    slug: "finance-accountant",
    updatedAt: "2026-12-06",
    recommendedTemplate: "elegant",
    relatedTemplates: ["elegant", "classic", "left-right"],
    relatedGuides: ["ats-resume-guide", "resume-pdf-export-tips"],
    relatedRoles: ["data-analyst", "project-manager", "operations-specialist"],
    locales: {
      zh: {
        badge: "财务 · 会计 / 审计 / FP&A",
        roleName: "财务会计",
        title: "财务会计简历范例：账务结转、税务合规与业财分析写法",
        seoTitle: "财务会计简历范例：总账/审计/FP&A 量化写法 | EasyResume",
        seoDescription:
          "财务会计、审计与 FP&A 简历范例：教你把每月重复的结账报税写成“结账周期缩短、税务零差错、现金流与成本优化”成果，免费导出优雅专业 PDF。",
        keywords: [
          "财务会计简历范例",
          "会计简历模板免费",
          "审计FP&A简历写法",
          "财务经理简历关键词",
        ],
        lead:
          "财务岗位最看重“严谨度、合规零差错、结账效率与业务赋能”。把你处理的账套规模、结账天数缩短和税务/成本节省写实，立刻拉开与普通会计的差距。",
        atsKeywords: [
          {
            category: "核算与准则",
            items: ["总账核算", "月度结账", "中国会计准则", "IFRS / US GAAP", "合并报表", "往来核对"],
          },
          {
            category: "税务与风控",
            items: ["全税种申报", "汇算清缴", "内控合规", "资金预测", "预算编审", "降本增效"],
          },
          {
            category: "系统与资质",
            items: ["SAP / Oracle", "用友 / 金蝶", "Excel 财务建模", "CPA / ACCA / 中级会计"],
          },
        ],
        bulletRewrites: [
          {
            context: "每月结账 → 效率与合并规模",
            before: "负责公司每月的总账核算、凭证审核与财务报表编制。",
            after: "独立负责 6 家分子公司月度全盘账务与合并报表，梳理跨主体关联交易对账模板，将月结关账周期从 8 个工作日缩短至 4 个工作日。",
          },
          {
            context: "报税工作 → 合规与税务筹划",
            before: "按时完成增值税、企业所得税等日常税务申报工作。",
            after: "主导高新技术企业研发费用加计扣除归集与年度汇算清缴，连续 3 年保持税务稽查零差错，合规享受税收减免约 120 万元/年。",
          },
          {
            context: "费用审核 → 预算控制与降本",
            before: "审核日常报销单据，协助各部门做年度预算。",
            after: "建立分部门月度预算预警机制及异常费用穿行抽检，推动供应链采购与差旅标准优化，年度非生产性运营费用压降 11%。",
          },
        ],
        sampleProfile: {
          headline: "总账会计 / 财务分析（FP&A）· 4 年多主体合并报表与业财预算经验",
          summary:
            "持有中级会计师职称（CPA 专业阶段已过 4 科）。精通金蝶云星空与 SAP 总账模块，擅长加速月结流程、税务风险前置管控及经营利润预测分析。",
          sectionOrder: [
            "基本信息与专业资格证书（CPA / ACCA / 中级置顶突出）",
            "核心财务能力与 ERP 系统",
            "工作经历（账套规模 + 结账效率 + 合规/降本成果）",
            "专项审计 / 系统上线项目",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某智能硬件科技公司 · 财务部",
              roleTitle: "主办会计 / 财务分析",
              period: "2023.04 – 至今",
              bullets: [
                "统筹华东、华南 4 个主体全盘总账及年度审计对接，一次性通过四大会计师事务所无保留意见审计。",
                "落地银行回单与 ERP 银企直连自动认领规则，月均 3,500+ 笔流水人工核销工作量减少 70%。",
                "每月输出分产品线毛利率与现金流滚动预测（13 周模型），辅助管理层优化高库存 SKU 备货，释放营运资金 480 万元。",
              ],
            },
            {
              companyOrContext: "某本土会计师事务所 · 审计部",
              roleTitle: "审计助理",
              period: "2021.07 – 2023.03",
              bullets: [
                "参与 9 家制造业及软件企业年报审计，独立负责货币资金、应收账款函证及存货监盘等核心底稿编制。",
                "梳理客户收入确认与跨期费用截止性漏洞 15 项，保障审计报告按期保质出具。",
              ],
            },
          ],
          skillsLine:
            "资质：中级会计师 / CPA 已过会计·税法·审计·财管｜系统：SAP / 金蝶云星空 / Excel (Power Query & 建模)｜准则：CAS / IFRS 基础",
        },
        writingChecklist: [
          "把专业资质（CPA、ACCA、CMA、中级会计、初级会计）放在最显眼的头部或技能首行。",
          "使用保守严谨的单栏或优雅衬线（Elegant / Classic）版式，切忌花哨配色。",
          "写清经手的公司主体数量、流水体量、合并报表经验、审计对接机构层级。",
          "绝对避免错别字或日期格式不统一——财务岗位对细节完美度要求极高。",
        ],
        faq: [
          {
            question: "CPA 只过了两科可以写在简历上吗？",
            answer:
              "完全可以！明确写出“CPA 专业阶段已通过《会计》《税法》等 X 科”，这能直接体现学习能力与专业底子。",
          },
          {
            question: "基础核算会计想转财务分析（FP&A），经历怎么改？",
            answer:
              "多突出你在核对账目时发现的业务毛利变化、费用异常波动、预算执行偏差分析，以及 Excel 自动化建模能力。",
          },
          {
            question: "财务简历最稳妥的模板是哪一套？",
            answer:
              "推荐 EasyResume 的优雅（Elegant）或经典单栏（Classic），稳重专业且文字层完美适配国企与外企网申系统。",
          },
        ],
      },
      en: {
        badge: "Finance · Accounting / FP&A",
        roleName: "Accountant & Finance Specialist",
        title: "Accountant & Finance Resume Example: Close Speed, GAAP & FP&A",
        seoTitle: "Accountant & Finance Resume Example (Free PDF) | EasyResume",
        seoDescription:
          "Finance and accountant resume example with month-end close speed, GAAP/IFRS compliance, ERP skills, and Elegant ATS-friendly PDF export.",
        keywords: [
          "accountant resume example",
          "finance analyst FP&A resume",
          "month end close resume bullets",
          "CPA accounting CV template",
        ],
        lead:
          "Finance hiring managers look for accuracy under tight deadlines, compliance track record, ERP automation, and commercial insight beyond basic bookkeeping.",
        atsKeywords: [
          {
            category: "Accounting & Standards",
            items: ["US GAAP", "IFRS", "Month-End Close", "General Ledger", "Reconciliations", "Audit Readiness"],
          },
          {
            category: "FP&A & Controls",
            items: ["Variance Analysis", "Budgeting & Forecasting", "13-Week Cash Flow", "SOX / Internal Controls", "Tax Compliance"],
          },
          {
            category: "Systems & Credentials",
            items: ["SAP", "NetSuite / Oracle", "QuickBooks", "Excel (VBA / Power Query)", "CPA / ACCA"],
          },
        ],
        bulletRewrites: [
          {
            context: "Monthly bookkeeping → Close speed & scale",
            before: "Handled monthly general ledger entries and financial statements.",
            after: "Managed full-cycle month-end close and intercompany eliminations across 6 entities, compressing close timeline from 8 business days to 4.",
          },
          {
            context: "Tax filings → Audit & tax savings",
            before: "Prepared quarterly tax filings and supported outside auditors.",
            after: "Compiled R&D tax credit documentation and led external audit PBC prep across 3 consecutive clean audits, capturing \$165K in annual tax credits.",
          },
          {
            context: "Expense review → Working capital relief",
            before: "Reviewed employee expense reports and tracked department budgets.",
            after: "Implemented department variance alerts and vendor spend audits, cutting non-COGS operating expenses by 11% year-over-year.",
          },
        ],
        sampleProfile: {
          headline: "Senior Accountant & FP&A Analyst · Multi-Entity Close, GAAP & Cash Forecasting",
          summary:
            "Detail-driven finance professional with 4+ years across Big-4 audit and SaaS/hardware corporate accounting. CPA candidate experienced in NetSuite/SAP automation and executive margin reporting.",
          sectionOrder: [
            "Credentials & Certifications (CPA / ACCA / CFA)",
            "ERP Systems & Technical Finance Skills",
            "Professional Experience",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Connected Hardware Co. · Corporate Finance",
              roleTitle: "Senior Accountant / FP&A",
              period: "2023 – Present",
              bullets: [
                "Owned month-end close for 4 regional subsidiaries and delivered clean PBC schedules for an unqualified annual Big-4 audit.",
                "Automated bank-feed reconciliation rules in NetSuite across 3,500+ monthly transactions, reducing manual matching effort by 70%.",
                "Built a rolling 13-week cash flow and SKU gross-margin model, freeing \$650K in working capital through inventory rebalancing.",
              ],
            },
            {
              companyOrContext: "Regional Assurance Firm · Audit Practice",
              roleTitle: "Audit Associate",
              period: "2021 – 2023",
              bullets: [
                "Executed cash, AR confirmations, and revenue cutoff testing for 9 manufacturing and software audit engagements.",
                "Identified 15 accrual and cutoff misstatements prior to filing, ensuring zero post-issuance restatements.",
              ],
            },
          ],
          skillsLine:
            "Credentials: CPA Candidate (3/4 sections passed) | Systems: NetSuite, SAP, Excel (Power Query, PivotTables) | Standards: US GAAP, IFRS, SOX Controls",
        },
        writingChecklist: [
          "Put CPA, ACCA, CFA, or active exam progress directly at the top where ATS scanners check first.",
          "Stick to conservative serif or clean single-column templates (Elegant or Classic) with zero visual clutter.",
          "State entity count, transaction volume, close-day improvements, and audit outcomes clearly.",
          "Double-check date alignment and punctuation—precision in formatting mirrors precision in ledgers.",
        ],
        faq: [
          {
            question: "Can I list CPA exams passed before getting the full license?",
            answer:
              "Yes! Write 'CPA Candidate (3 of 4 sections passed)' or list the specific passed parts—employers value exam momentum.",
          },
          {
            question: "Should finance resumes ever include photos?",
            answer:
              "Leave photos off for US, UK, and international multinational applications; only include one when applying in countries that expect it (like Germany DIN or Japan JIS).",
          },
          {
            question: "Which EasyResume template fits finance best?",
            answer:
              "Elegant or Classic single-column provides the restrained, authoritative look finance directors expect.",
          },
        ],
      },
    },
  },
  {
    slug: "project-manager",
    updatedAt: "2026-12-06",
    recommendedTemplate: "timeline",
    relatedTemplates: ["timeline", "left-right", "classic"],
    relatedGuides: ["star-method-resume", "ats-resume-guide"],
    relatedRoles: ["product-manager", "software-engineer", "operations-specialist"],
    locales: {
      zh: {
        badge: "管理 · 交付 / 敏捷 / PMO",
        roleName: "项目经理",
        title: "项目经理简历范例：里程碑管控、风险化解与准时交付率写法",
        seoTitle: "项目经理简历范例：PMP/敏捷交付与风险控制 | EasyResume",
        seoDescription:
          "项目经理（PM / PMO / Scrum Master）简历范例：展示跨团队体量、预算控制、延期风险预判与准时交付率量化写法，免费套用时间线模板导出 PDF。",
        keywords: [
          "项目经理简历范例",
          "PMO简历模板",
          "IT项目经理简历写法",
          "敏捷教练简历关键词",
        ],
        lead:
          "项目经理的核心价值是“在资源受限和跨部门扯皮下把事按期保质做成”。用团队规模、预算体量、准时交付率（OTD）和风险止损结果说话。",
        atsKeywords: [
          {
            category: "方法与认证",
            items: ["PMP", "Scrum / Agile", "瀑布模型", "PRINCE2", "WBS 拆解", "关键路径法"],
          },
          {
            category: "交付与风控",
            items: ["里程碑管理", "风险登记册", "变更控制", "跨部门协调", "客户验收", "准时交付率"],
          },
          {
            category: "工具平台",
            items: ["Jira", "Confluence", "MS Project", "飞书项目 / PingCode", "甘特图"],
          },
        ],
        bulletRewrites: [
          {
            context: "跟进项目进度 → 规模与准时率量化",
            before: "负责软件研发项目的排期跟进和日常站会组织。",
            after: "统筹 22 人跨研发/测试/客户成功团队的年度重点项目交付，通过 WBS 拆解与每周阻塞点清零机制，把核心版本准时交付率从 68% 提升至 96%。",
          },
          {
            context: "处理项目变更 → 范围与预算控制",
            before: "协助协调客户临时加的需求，控制项目成本。",
            after: "建立客户需求变更影响评估矩阵（CCB 评审），合理拦截或二期排期 35% 非核心变更，保障千万级政企项目毛利率达标且预算偏差率 <3%。",
          },
          {
            context: "推进流程改进 → 研发周期缩短",
            before: "推动团队引入敏捷开发流程，提高沟通效率。",
            after: "落地双周敏捷迭代与 Jira 燃尽图透明看板，识别测试环境阻塞瓶颈并推动自动化验收，版本平均交付周期由 6 周缩至 3 周。",
          },
        ],
        sampleProfile: {
          headline: "资深技术项目经理（TPM / PMP）· 跨部门大型交付与敏捷流程建设",
          summary:
            "持有 PMP 与 CSM 认证，5 年互联网与企业级软件交付管理经验。擅长管理 20+ 人跨职能团队，通过结构化风险预警与高效干系人对齐确保复杂项目如期验收。",
          sectionOrder: [
            "基本信息与 PMP / Scrum 专业认证",
            "核心项目管理方法与工具",
            "工作经历（团队规模 + 预算/合同额 + 交付指标）",
            "重大交付项目案例",
            "教育背景",
          ],
          experiences: [
            {
              companyOrContext: "某企业级云服务厂商 · 交付与 PMO 中心",
              roleTitle: "资深项目经理",
              period: "2023.02 – 至今",
              bullets: [
                "主导 3 个合同总额超 1,500 万的大型客户私有化部署项目，协同研发、架构与现场实施 25 人团队，100% 在合同期前完成 UAT 终验回款。",
                "搭建部门级风险登记册与红黄绿状态周报机制，提前 3 周预警第三方接口延期风险并切换备选方案，避免违约赔付。",
                "沉淀标准化《私有化交付实施手册》，将同类中型项目平均部署周期从 45 天缩短至 18 天。",
              ],
            },
            {
              companyOrContext: "某金融软件公司 · 研发管理部",
              roleTitle: "项目经理",
              period: "2020.06 – 2023.01",
              bullets: [
                "担任 2 个敏捷研发小组 Scrum Master，优化需求澄清会（Grooming）前置标准，Sprint 目标完成率稳定保持在 90%+。",
                "协调法务、安全与合规部门完成年度等保三级与外部渗透测试整改，无一例逾期项。",
              ],
            },
          ],
          skillsLine:
            "认证：PMP (Project Management Professional) / Certified ScrumMaster｜工具：Jira / Confluence / MS Project / 飞书项目｜能力：WBS / 风险管理 / CCB 变更控制",
        },
        writingChecklist: [
          "把 PMP、CSM、ACP、软考高项（信息系统项目管理师）等认证写在头部或技能首行。",
          "每段项目务必标注“团队人数、跨越部门数、项目周期或预算体量”，没有规模就无法衡量管理难度。",
          "重点写一个“项目差点延期或爆雷，你用什么预案救回来的”真实战绩。",
          "时间线（Timeline）模板天然契合项目经理清晰的阶段感与晋升履历。",
        ],
        faq: [
          {
            question: "项目经理（Project Manager）和产品经理（Product Manager）关键词不能混吗？",
            answer:
              "绝不能混！Project Manager 聚焦范围、进度、预算、风险、里程碑和交付；Product Manager 聚焦用户需求、功能定义与商业指标。",
          },
          {
            question: "没有 PMP 证书影响应聘项目经理吗？",
            answer:
              "在传统软件、政企、外企项目中 PMP 是极强的 ATS 敲门砖；互联网更看重实打实的跨团队复杂项目交付记录。",
          },
          {
            question: "多段类似交付项目怎么写才不重复？",
            answer:
              "挑最具代表性的 2–3 个大项目写具体挑战（如“多供应商并行”“高合规要求”“紧急止血救火”），其余合并概括即可。",
          },
        ],
      },
      en: {
        badge: "Delivery · Agile / PMO / TPM",
        roleName: "Project Manager",
        title: "Project Manager Resume Example: On-Time Delivery, Scope & Risk",
        seoTitle: "Project Manager Resume Example (PMP & Agile) | EasyResume",
        seoDescription:
          "Project manager resume example featuring team size, budget variance, risk mitigation, and PMP/Agile ATS keywords. Free Timeline template PDF export.",
        keywords: [
          "project manager resume example",
          "technical project manager resume",
          "PMP scrum master resume",
          "PMO resume template free",
        ],
        lead:
          "Project management recruiters want proof that you deliver complex, multi-team initiatives on schedule and within budget—especially when scope or vendors threaten to slip.",
        atsKeywords: [
          {
            category: "Methodologies & Certs",
            items: ["PMP", "Agile / Scrum", "Waterfall", "WBS", "Critical Path", "Risk Register"],
          },
          {
            category: "Delivery Metrics",
            items: ["On-Time Delivery (OTD)", "Budget Variance", "Scope Control", "UAT Sign-Off", "Stakeholder Alignment"],
          },
          {
            category: "Tooling",
            items: ["Jira", "Confluence", "MS Project", "Smartsheet", "Asana"],
          },
        ],
        bulletRewrites: [
          {
            context: "Tracked timelines → Delivery reliability",
            before: "Tracked project schedules and ran daily standup meetings.",
            after: "Directed a 22-person cross-functional pod using WBS milestones and blocker-clearing cadences, raising on-time release delivery from 68% to 96%.",
          },
          {
            context: "Handled scope creep → Budget protection",
            before: "Managed client change requests and monitored project costs.",
            after: "Instituted a formal Change Control Board (CCB) impact matrix that deferred 35% of out-of-scope asks to Phase 2, keeping a \$2M rollout within 3% of budget.",
          },
          {
            context: "Adopted Agile → Faster release cycle",
            before: "Helped engineering teams transition to Agile sprints.",
            after: "Rolled out 2-week Scrum sprints with Jira velocity dashboards and automated QA gates, compressing average release lead time from 6 weeks to 3 weeks.",
          },
        ],
        sampleProfile: {
          headline: "Technical Project Manager (PMP, CSM) · Enterprise Delivery & Cross-Team Execution",
          summary:
            "PMP- and CSM-certified project manager with 5 years leading 20+ person engineering, implementation, and vendor teams. Track record of rescuing at-risk timelines and shipping enterprise rollouts ahead of UAT deadlines.",
          sectionOrder: [
            "Certifications & Header (PMP, CSM)",
            "Methodologies & PM Tooling",
            "Work Experience (Scope, Team Size, Budget & Delivery Outcome)",
            "Education",
          ],
          experiences: [
            {
              companyOrContext: "Enterprise Cloud Provider · PMO",
              roleTitle: "Senior Project Manager",
              period: "2023 – Present",
              bullets: [
                "Delivered 3 private-cloud enterprise rollouts totaling \$2.2M across 25 engineers and field consultants, achieving 100% on-time UAT sign-off.",
                "Maintained a live RAID log and RAG executive reporting that flagged a third-party API slip 3 weeks early, activating a fallback connector with zero SLA penalty.",
                "Created a standardized deployment playbook that cut mid-market implementation timelines from 45 days to 18 days.",
              ],
            },
            {
              companyOrContext: "FinTech Software Solutions",
              roleTitle: "Project Manager / Scrum Master",
              period: "2020 – 2023",
              bullets: [
                "Facilitated Scrum ceremonies for 2 distributed engineering squads, improving sprint commitment reliability above 90%.",
                "Coordinated security, legal, and InfoSec teams to clear annual compliance and penetration-test milestones with zero overdue items.",
              ],
            },
          ],
          skillsLine:
            "Certifications: PMP, Certified ScrumMaster (CSM) | Tools: Jira, Confluence, MS Project, Smartsheet | Practice: RAID Logs, Change Control, Stakeholder Management",
        },
        writingChecklist: [
          "Display PMP, PRINCE2, or Scrum certifications clearly at the top for immediate ATS keyword matching.",
          "State headcount managed, budget size, and number of cross-functional departments in every role.",
          "Include at least one concrete example of mitigating a schedule, vendor, or compliance risk.",
          "EasyResume's Timeline template visually highlights career progression and milestone leadership.",
        ],
        faq: [
          {
            question: "How is a Project Manager resume different from a Product Manager resume?",
            answer:
              "Project managers emphasize execution predictability—schedule, budget, risk register, dependencies, and delivery—whereas product managers emphasize customer discovery and feature ROI.",
          },
          {
            question: "Should I mention both Agile and Waterfall?",
            answer:
              "Yes, especially for enterprise or hardware-adjacent roles where hybrid delivery (Agile engineering inside milestone-based client contracts) is common.",
          },
          {
            question: "Can I tailor the same resume for TPM vs. PMO roles?",
            answer:
              "Yes—duplicate your resume in EasyResume to emphasize architecture dependencies for TPM or portfolio governance for PMO.",
          },
        ],
      },
    },
  },
];

export const ROLE_EXAMPLE_SEO_CATALOG: RoleExampleSeoEntry[] =
  RAW_ROLE_EXAMPLE_SEO_CATALOG.map((entry) => ({
    ...entry,
    locales: {
      ...entry.locales,
      ja: ROLE_EXAMPLE_SEO_JA[entry.slug],
    },
  }));

export function getRoleExampleSeo(slug: string): RoleExampleSeoEntry | undefined {
  return ROLE_EXAMPLE_SEO_CATALOG.find((entry) => entry.slug === slug);
}
