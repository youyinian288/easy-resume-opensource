import type { SeoCoreLocale } from "@/i18n/config";
import type { GuideSlug, SeoFaqItem, TemplateSlug } from "./seo-catalog";
import seoRoutes from "./seo-routes.json";
import { SOLUTION_SEO_JA } from "./seo-solutions-ja";

export type SolutionSlug =
  | (typeof seoRoutes.solutions)[number]
  | (typeof seoRoutes.enSolutions)[number];

export interface SolutionExample {
  role: string;
  title: string;
  summary: string;
  /** Section order used by this example, in reading order. */
  structure: string[];
  /** Representative bullets, already quantified. */
  bullets: string[];
  templateId: TemplateSlug;
}

export interface SolutionSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface SolutionSeoContent {
  badge: string;
  /** Short label for navigation and footer links. */
  navLabel: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  lead: string;
  ctaLabel: string;
  secondaryCtaLabel: string;
  highlights: { title: string; detail: string }[];
  examples?: SolutionExample[];
  sections: SolutionSection[];
  steps: { title: string; detail: string }[];
  faq: SeoFaqItem[];
}

export interface SolutionSeoEntry {
  slug: SolutionSlug;
  updatedAt: string;
  /**
   * Locales where this page is published. Pages that target an English-only
   * keyword list ["en"], so hreflang and the sitemap never advertise a
   * translation that does not exist.
   */
  locales: SeoCoreLocale[];
  relatedTemplates: TemplateSlug[];
  relatedGuides: GuideSlug[];
  content: Partial<Record<SeoCoreLocale, SolutionSeoContent>>;
}

export const SOLUTION_SEO_CATALOG: SolutionSeoEntry[] = [
  {
    slug: "student-resume",
    updatedAt: "2026-11-28",
    relatedTemplates: ["classic", "minimalist", "timeline"],
    relatedGuides: ["fresh-graduate-resume", "ats-resume-guide"],
    locales: ["zh", "en"],
    content: {
      zh: {
        badge: "校招 / 应届生",
        navLabel: "应届生简历",
        title: "应届生简历制作：没有大厂实习，也能写满一页",
        seoTitle: "应届生简历制作：无实习也能写满一页的免费模板 | EasyResume",
        seoDescription:
          "应届生 / 校招简历怎么排版？给出可直接套用的模块顺序、用课程项目补满篇幅的写法与 3 个常见扣分点，配经典单栏、极简、时间线 3 套免费模板，免登录导出无水印 PDF。",
        keywords: [
          "应届生简历制作",
          "校招简历模板",
          "没有实习怎么写简历",
          "应届生简历模板免费",
          "校招简历一页",
        ],
        lead:
          "校招筛简历的 HR 平均只花 6–10 秒，所以应届生简历不是“经历越多越好”，而是“和这个岗位相关的证据越集中越好”。这一页把模块顺序、项目写法和常见扣分点拆开讲，选好模板就能直接往里填。",
        ctaLabel: "免费制作应届生简历",
        secondaryCtaLabel: "查看 17 套免费模板",
        highlights: [
          {
            title: "一页纸的固定模块顺序",
            detail:
              "教育背景置顶，项目与实习按含金量排序，校园经历与技能压到底部，招聘官不需要找信息。",
          },
          {
            title: "用课程项目补满篇幅",
            detail:
              "课程设计、竞赛、实验室课题、开源贡献都能按“背景 → 我的工作 → 结果”写成有分量的项目经历。",
          },
          {
            title: "关键词和岗位对齐",
            detail:
              "把 JD 里的技术、工具与领域词自然放进项目要点和技能栏，而不是照抄整句 JD。",
          },
          {
            title: "免费、免登录、无水印",
            detail:
              "在浏览器里直接导出矢量 PDF，投递系统能解析、HR 打印出来也清晰，不需要注册或付费。",
          },
        ],
        sections: [
          {
            heading: "校招简历只回答一个问题：为什么是你",
            paragraphs: [
              "大部分应届生简历的问题不是“经历太少”，而是“相关信息被无关内容稀释”。筛选者只确认三件事：你是不是这个专业或方向、你有没有做过类似的事、你能不能把事说清楚。",
              "同一份简历投 20 家公司是很常见的错误。正确做法是保留一份主档，再为 2–3 类目标岗位各做一份副本，只调整模块顺序、项目排序与技能栏。",
            ],
            bullets: [
              "一页 A4，模块顺序固定：教育背景 → 项目 / 实习 → 校园经历 → 技能与证书",
              "每段经历 3–4 条要点，每条都有动作、场景和结果",
              "结果尽量量化：人数、比例、耗时、排名、经费、增长",
              "技能栏只写面试里会被追问的内容",
            ],
          },
          {
            heading: "没有实习，用什么填满核心篇幅",
            paragraphs: [
              "课程设计、毕业设计、实验室课题、学科竞赛、开源项目、技术博客、校园组织的真实产出，都可以按“项目经历”来写。关键不是复述任务书，而是写清你的角色、你做的决策、最后的结果。",
              "一个可复用的三句式：背景（要解决什么问题）→ 我的工作（具体做了什么、为什么这样做）→ 结果（量化或可验证）。三句话就能撑起一条有分量的要点。",
            ],
            bullets: [
              "课程项目：写清技术栈、你负责的模块、最终评分或上线情况",
              "学科竞赛：写清赛制、队伍规模、你的分工、名次或晋级轮次",
              "实验室课题：写清课题方向、方法、数据规模、结论或论文进展",
              "校园经历：写清活动规模、你协调的资源、可量化的结果",
            ],
          },
          {
            heading: "3 个最常见的扣分点",
            paragraphs: [
              "第一是“自我评价”占掉半页：招聘方不看形容词，只看证据。第二是把 JD 原句抄进简历：面试官一问就露馅。第三是排版花哨，导致 PDF 文字提取错乱，机器初筛读不到你的学校与专业。",
              "前两点靠删改内容就能解决；第三点要靠版式。单栏、标准字号、正文用真实文本（不要用图片或文本框承载正文）就能规避，EasyResume 的通用单栏与多国模板都按真实文本层输出，不会把字变成图。",
            ],
            bullets: [
              "删掉“性格开朗、学习能力强”这类无法验证的描述",
              "不要照抄 JD，用自己的项目结果去对齐关键词",
              "导出后搜索一下学校名和专业名，确认 PDF 里能被选中",
            ],
          },
        ],
        steps: [
          {
            title: "选一套校招向模板",
            detail:
              "经典单栏最稳，几乎适配所有校招岗位；设计与经历连贯的同学可以用极简或时间线，版式更透气。",
          },
          {
            title: "填教育背景",
            detail:
              "学校、专业、学历、时间。GPA 排名靠前就写，课程只列与岗位相关的 3–5 门，不必把课表全抄上。",
          },
          {
            title: "用项目补满篇幅",
            detail:
              "按“背景 → 我的工作 → 结果”写 3–4 条，每条控制在一行半以内，重点项目放在最前面。",
          },
          {
            title: "导出并自检",
            detail:
              "导出 PDF 后搜索岗位关键词，检查是否有内容溢出到第二页，确认一页之内能读完核心信息。",
          },
        ],
        faq: [
          {
            question: "没有实习经历，简历会不会很空？",
            answer:
              "不会，前提是把课程项目、竞赛、实验室课题写成项目经历。招聘方看的是你做过什么、怎么做的、结果如何，而不是公司名多大。一份有两段扎实项目、每段三到四条量化要点的简历，不比一段水实习弱。",
          },
          {
            question: "应届生简历应该写几页？",
            answer:
              "一页。校招阶段经历有限，一页能保证 HR 在 10 秒内读完；只有博士或成果特别多（多篇论文、多个专利）时才考虑两页，且第一页必须独立成立。",
          },
          {
            question: "GPA 不高要不要写？",
            answer:
              "专业排名前 30% 或 GPA 3.5/4.0 以上就写，并注明排名口径；否则把空间留给项目。如果岗位明确要求成绩（如部分国企、外企管培），可以只写专业排名而不写总分。",
          },
          {
            question: "校招简历要不要放照片？",
            answer:
              "国内校招可以放，但不是必需项；海外、远程和技术岗不建议放，容易引入无关信息。EasyResume支持一键开关照片模块，同一份内容可以导出两种版本。",
          },
          {
            question: "简历里写“熟练掌握 Office”有用吗？",
            answer:
              "基本没用。技能栏只留会被追问的工具与方法，Office 属于默认能力；把位置让给 SQL、Python、Axure、Figma 这类岗位相关技能更划算。",
          },
        ],
      },
      en: {
        badge: "New Grad / Campus Recruiting",
        navLabel: "Student Resume",
        title: "Student Resume Builder: Fill One Page Without a Big-Name Internship",
        seoTitle: "Student Resume Builder: One-Page Template With No Internship",
        seoDescription:
          "How to structure a student or new-grad resume: the section order recruiters expect, how to turn coursework into project bullets, and three common mistakes.",
        keywords: [
          "student resume builder",
          "new grad resume template",
          "resume with no internship",
          "college resume template free",
          "one page student resume",
        ],
        lead:
          "Recruiters spend 6–10 seconds on a campus resume, so the goal is not more experience—it is denser evidence for this one role. This page breaks down the section order, how to write coursework as project experience, and the mistakes that cost you interviews.",
        ctaLabel: "Build My Student Resume",
        secondaryCtaLabel: "Browse 17 Free Templates",
        highlights: [
          {
            title: "A fixed one-page section order",
            detail:
              "Education first, projects and internships ranked by relevance, campus activities and skills at the bottom—nothing for the recruiter to hunt for.",
          },
          {
            title: "Coursework that reads like experience",
            detail:
              "Capstones, competitions, lab work, and open-source contributions become project bullets using context → your work → result.",
          },
          {
            title: "Keywords aligned to the job post",
            detail:
              "Place the tools and domain terms from the posting inside project bullets and the skills block—never paste the posting itself.",
          },
          {
            title: "Free, no sign-up, no watermark",
            detail:
              "Export a selectable-text PDF straight from the browser that both applicant tracking systems and human readers can parse.",
          },
        ],
        sections: [
          {
            heading: "A Campus Resume Answers One Question: Why You",
            paragraphs: [
              "Most student resumes do not lack experience—they dilute the relevant parts with filler. A screener only checks three things: are you in this field, have you done something similar, and can you explain it clearly.",
              "Sending one identical file to twenty companies is the usual mistake. Keep a master resume, then create two or three variants for different role families, adjusting only the section order, project ranking, and skills block.",
            ],
            bullets: [
              "Strictly one page: education → projects / internships → campus leadership → skills and certificates",
              "Three to four bullets per experience, each with an action, a context, and a result",
              "Quantify wherever possible: people, percentages, time saved, ranking, budget, growth",
              "Only list skills an interviewer could probe",
            ],
          },
          {
            heading: "Filling the Page Without an Internship",
            paragraphs: [
              "Capstone projects, thesis work, lab assignments, competitions, open-source contributions, technical write-ups, and student-organization output all count as project experience. What matters is your role and decisions, not a restatement of the assignment brief.",
              "Use a repeatable three-part sentence: context (what problem existed) → your work (what you did and why) → result (a number or something verifiable). Three sentences are enough for a strong bullet.",
            ],
            bullets: [
              "Coursework: name the stack, the module you owned, and the final grade or deployment outcome",
              "Competitions: state the format, team size, your share of the work, and the rank or round reached",
              "Lab work: describe the research question, method, data scale, and conclusion or paper status",
              "Campus activities: give the event scale, the resources you coordinated, and a measurable result",
            ],
          },
          {
            heading: "Three Mistakes That Cost You Interviews",
            paragraphs: [
              "First, a half-page objective statement full of adjectives. Second, sentences copied from the job posting that collapse under one follow-up question. Third, decorative layouts that break PDF text extraction so the parser cannot find your university or major.",
              "The first two are content fixes. The third is structural: single column, standard font sizes, and real text for body copy—never images or text frames. EasyResume templates output a clean selectable text layer.",
            ],
            bullets: [
              "Delete unverifiable claims such as hard-working or detail-oriented",
              "Never paste the job description; align keywords through your own results",
              "After exporting, search the PDF for your university and major to confirm the text is selectable",
            ],
          },
        ],
        steps: [
          {
            title: "Pick a campus-appropriate template",
            detail:
              "Classic single-column fits almost every campus role; minimalist or timeline works if your experience is coherent and you want more whitespace.",
          },
          {
            title: "Fill in education",
            detail:
              "School, degree, field, dates. Include GPA or rank when it is strong, and list only 3–5 role-relevant courses instead of your full transcript.",
          },
          {
            title: "Fill the page with projects",
            detail:
              "Three to four bullets per project in the context → work → result format, each under a line and a half, strongest project first.",
          },
          {
            title: "Export and self-check",
            detail:
              "Search the exported PDF for role keywords, confirm nothing spills onto page two, and verify the page reads end to end.",
          },
        ],
        faq: [
          {
            question: "Will my resume look empty without an internship?",
            answer:
              "No—provided you write coursework, competitions, and lab work as project experience. Recruiters evaluate what you did, how you did it, and what changed; two solid projects with three or four quantified bullets each are stronger than one shallow internship.",
          },
          {
            question: "How many pages should a student resume be?",
            answer:
              "One. Campus experience is limited, and a single page guarantees the reader finishes in ten seconds. Two pages only make sense for PhD candidates or unusually large output, and page one must stand alone.",
          },
          {
            question: "Should I include my GPA?",
            answer:
              "Include it when you rank in the top 30% or hold a 3.5/4.0 or better, and state the scale. Otherwise spend the space on projects. If a posting explicitly asks for grades, a major-specific rank is often enough.",
          },
          {
            question: "Should a campus resume include a photo?",
            answer:
              "Optional in mainland China, unnecessary elsewhere, and actively discouraged for remote or international roles. EasyResume lets you toggle the photo block, so one document can produce both versions.",
          },
          {
            question: "Does listing Microsoft Office help?",
            answer:
              "Rarely. Only list tools an interviewer might probe; Office is assumed. Spend those lines on role-relevant skills such as SQL, Python, Figma, or analytics tooling.",
          },
        ],
      },
    },
  },
  {
    slug: "developer-resume",
    updatedAt: "2026-11-28",
    relatedTemplates: ["left-right", "swiss", "modern"],
    relatedGuides: ["tech-developer-resume", "star-method-resume"],
    locales: ["zh", "en"],
    content: {
      zh: {
        badge: "技术岗 / 工程师",
        navLabel: "程序员简历",
        title: "程序员简历制作：技术栈、项目与量化指标怎么写",
        seoTitle: "程序员简历制作：技术栈与项目经历写法（附免费模板）| EasyResume",
        seoDescription:
          "面向前端、后端与全栈工程师的简历写法：技术栈怎么分层、项目经历怎么写清选型与难点、如何用指标证明影响力，附 3 套技术岗模板与免登录无水印 PDF 导出。",
        keywords: [
          "程序员简历制作",
          "软件工程师简历模板",
          "技术简历怎么写",
          "后端简历项目经历",
          "前端工程师简历",
        ],
        lead:
          "技术简历会被两类人读到：先被 HR 或招聘系统用关键词扫一遍，再被面试官逐行追问。这一页把两轮筛选的差异讲清楚，并给出能直接套用的项目条目写法。",
        ctaLabel: "免费制作程序员简历",
        secondaryCtaLabel: "浏览技术岗模板",
        highlights: [
          {
            title: "两轮筛选，两种写法",
            detail:
              "关键词决定你能不能进入流程，技术选型和取舍决定面试聊什么，两者要在同一份简历里同时满足。",
          },
          {
            title: "项目经历五要素",
            detail:
              "业务背景、你的职责、技术选型及原因、遇到的难点、上线后的结果，缺一项就等着被追问。",
          },
          {
            title: "技术栈分层呈现",
            detail:
              "语言、框架、存储、基础设施分开列，标注真实熟练度，把“精通”留给经得起深挖的技术。",
          },
          {
            title: "文本流可被解析",
            detail:
              "代码块、表格不用图片承载，导出的 PDF 里技术关键词可被搜索，ATS 和猎头系统都能读到。",
          },
        ],
        sections: [
          {
            heading: "第一轮是关键词，第二轮是细节",
            paragraphs: [
              "第一轮由 HR 或简历系统完成，只匹配关键词：语言、框架、中间件、云服务、领域词。这一轮只花几秒，所以关键词必须出现在显眼位置——技能栏，以及每条项目要点的前半句。",
              "第二轮是面试官逐行读。他们关心你做过什么规模的系统、遇到过什么瓶颈、为什么这样选型、结果如何。“参与 XX 系统开发”这种句子在第二轮等于没写。",
            ],
            bullets: [
              "技能栏按“语言 → 框架 → 存储 → 工具 / 基础设施”分层",
              "项目要点的前八个字就出现技术关键词",
              "每个项目至少一条带数量的结果：QPS、延迟、成本、覆盖率",
            ],
          },
          {
            heading: "项目经历怎么写才有信息量",
            paragraphs: [
              "一个高信息量的项目条目通常包含五件事：业务背景与规模、你负责的模块、关键技术选型及原因、遇到的难点、上线后的可量化结果。没有结果的描述，在技术简历里约等于没写。",
              "如果项目本身没有监控数据，用可验证的替代指标：接口数量、压测结论、故障恢复时间、评审通过率、上线周期缩短比例。数字不必宏大，但必须真实、能被追问。",
            ],
            bullets: [
              "反例：负责订单模块开发，使用 Spring Boot 与 MySQL。",
              "正例：重构订单查询链路，引入多级缓存与游标分页，P99 从 820ms 降到 130ms，日均 300 万次调用。",
              "反例：参与前端性能优化。",
              "正例：把首屏 LCP 从 3.4s 优化到 1.6s（拆包、图片懒加载、字体子集化），注册转化率提升 6%。",
            ],
          },
          {
            heading: "技术栈与“精通”的边界",
            paragraphs: [
              "技术栈不是越长越好。写满二十项等于邀请面试官随机抽查，而你只准备了其中三项。更稳的做法是分层写 8–12 项，把最熟的两三项放在最前。",
              "“精通”是承诺：写了就要能回答原理、边界条件和真实踩坑。多数候选人写“熟悉”更安全，把精通留给读过高版本源码或长期维护过的库。",
            ],
            bullets: [
              "语言：TypeScript / Go / Java，注明实际使用年限或代表项目",
              "框架与中间件：React、Node.js、Spring Boot、gRPC、Kafka、Redis",
              "存储：MySQL 分库分表、Elasticsearch、对象存储",
              "基础设施：Docker、Kubernetes、CI/CD、云厂商服务",
            ],
          },
        ],
        steps: [
          {
            title: "选一套技术岗版式",
            detail:
              "左右分栏适合技能密集的候选人，瑞士网格适合强调排版秩序，现代两栏适合复合型岗位。",
          },
          {
            title: "先写技能栏",
            detail:
              "8–12 项分层排列，按熟练度排序，删掉只在教程里见过的技术。",
          },
          {
            title: "逐条重写项目",
            detail:
              "按“背景 → 职责 → 选型 → 难点 → 结果”五要素补齐，每个项目至少一条可量化的结果。",
          },
          {
            title: "做一次 ATS 自检",
            detail:
              "导出 PDF 后搜索技术关键词，确认代码片段和表格没有变成图片，分页没有切断标题。",
          },
        ],
        faq: [
          {
            question: "程序员简历需要写 GitHub 吗？",
            answer:
              "有可展示的仓库就写，但只写你持续维护、能讲清设计取舍的项目。空仓库、只有 fork 或跟着教程敲完的项目反而减分，面试官点进去两秒就会关掉。",
          },
          {
            question: "技术简历应该一页还是两页？",
            answer:
              "五年以内一页；资深工程师、架构师或同时承担管理的岗位可以两页，但第一页必须独立成立——把技术栈、最强的两段项目和量化结果放在第一页。",
          },
          {
            question: "要不要写“精通”？",
            answer:
              "只有当你能回答原理、边界条件和真实踩坑时才写。否则用“熟悉”“使用过”更安全；面试官看到“精通 Java”就会往 JVM 内存模型和 GC 调优上问。",
          },
          {
            question: "项目没有监控数据，怎么量化？",
            answer:
              "用可验证的替代指标：接口数量、并发压测结果、故障恢复时间、代码评审通过率、上线周期缩短比例、自动化覆盖的用例数。数字不必宏大，但必须真实可追。",
          },
          {
            question: "前端和后端简历有什么不同？",
            answer:
              "前端强调性能指标（LCP、CLS、包体积）、交互复杂度与工程化；后端强调并发、数据一致性、稳定性与成本。两者的共同点是项目要点都必须落到可量化的结果。",
          },
        ],
      },
      en: {
        badge: "Engineering",
        navLabel: "Developer Resume",
        title: "Developer Resume Builder: Stacks, Projects, and Measurable Impact",
        seoTitle: "Developer Resume Builder: Stack & Project Bullets That Work",
        seoDescription:
          "A guide for frontend, backend and full-stack engineers: how to group your stack, write project bullets with trade-offs, and prove impact with metrics.",
        keywords: [
          "developer resume builder",
          "software engineer resume template",
          "technical resume writing",
          "backend engineer resume projects",
          "frontend resume template",
        ],
        lead:
          "A technical resume gets read twice: first by a recruiter or parser matching keywords, then line by line by an engineer. This page explains the difference and gives project bullets you can adapt directly.",
        ctaLabel: "Build My Developer Resume",
        secondaryCtaLabel: "Browse Technical Templates",
        highlights: [
          {
            title: "Two readers, two requirements",
            detail:
              "Keywords decide whether you enter the pipeline; trade-offs and constraints decide what gets discussed in the interview.",
          },
          {
            title: "Five parts of a project bullet",
            detail:
              "Business context, your ownership, the technical choice and why, the hard part, and the outcome—skip one and expect a follow-up.",
          },
          {
            title: "A stack that is grouped, not dumped",
            detail:
              "Languages, frameworks, storage, and infrastructure listed separately with honest proficiency levels.",
          },
          {
            title: "A parseable text layer",
            detail:
              "No code or tables rendered as images, so exported PDFs keep searchable keywords for ATS and sourcing tools.",
          },
        ],
        sections: [
          {
            heading: "Round One Is Keywords, Round Two Is Depth",
            paragraphs: [
              "Round one is a recruiter or an ATS matching terms: languages, frameworks, middleware, cloud services, domain vocabulary. It takes seconds, so keywords belong in obvious places—the skills block and the first clause of each project bullet.",
              "Round two is an engineer reading line by line. They want to know the scale of the systems you touched, the bottlenecks you hit, why you chose one approach over another, and what changed. Participants-in-a-project phrasing fails here.",
            ],
            bullets: [
              "Group the skills block: languages → frameworks → storage → tooling and infrastructure",
              "Put the technology keyword in the first eight words of a bullet",
              "Give every project at least one number: throughput, latency, cost, or coverage",
            ],
          },
          {
            heading: "Project Bullets That Carry Information",
            paragraphs: [
              "A high-signal project entry has five parts: business context and scale, the module you owned, the key technical choice and its reason, the hard part, and the measurable outcome. A bullet without an outcome reads as filler.",
              "When there is no monitoring data, use verifiable substitutes: endpoint counts, load-test results, recovery time, review pass rate, or the share of the release cycle you removed. The number does not need to be impressive—it needs to survive questioning.",
            ],
            bullets: [
              "Weak: Worked on the order module using Spring Boot and MySQL.",
              "Strong: Rebuilt the order lookup path with tiered caching and cursor pagination, cutting P99 from 820ms to 130ms across 3M daily calls.",
              "Weak: Participated in frontend performance work.",
              "Strong: Cut LCP from 3.4s to 1.6s with route-level splitting, lazy images, and font subsetting, lifting signup conversion 6%.",
            ],
          },
          {
            heading: "Where a Tech Stack Ends and Expertise Begins",
            paragraphs: [
              "Longer is not better. Twenty entries invite a random spot check you cannot pass. Use eight to twelve grouped items and put your two or three strongest first.",
              "Expertise is a commitment: claim it and you should be able to discuss internals, edge cases, and production incidents. Most candidates are better served by proficient, reserving expert for the library you maintain or the runtime you have read.",
            ],
            bullets: [
              "Languages: TypeScript, Go, Java—with years of use or a representative project",
              "Frameworks and middleware: React, Node.js, Spring Boot, gRPC, Kafka, Redis",
              "Storage: MySQL sharding, Elasticsearch, object storage",
              "Infrastructure: Docker, Kubernetes, CI/CD, cloud services",
            ],
          },
        ],
        steps: [
          {
            title: "Pick a technical layout",
            detail:
              "A left-right split suits skill-heavy profiles, Swiss grid emphasizes typographic order, and a two-column layout fits hybrid roles.",
          },
          {
            title: "Write the skills block first",
            detail:
              "Eight to twelve grouped items ordered by proficiency, with anything you only met in a tutorial removed.",
          },
          {
            title: "Rewrite each project",
            detail:
              "Fill in context, ownership, choice, hard part, and outcome; every project needs at least one metric.",
          },
          {
            title: "Run an ATS self-check",
            detail:
              "Search the exported PDF for your stack, confirm code and tables are real text, and check that page breaks do not split headings.",
          },
        ],
        faq: [
          {
            question: "Should a developer resume link to GitHub?",
            answer:
              "Link repositories you actively maintain and can explain the design trade-offs of. Empty repos, forks with no commits, or tutorial clones hurt more than help—a reviewer closes the tab in two seconds.",
          },
          {
            question: "One page or two for a technical resume?",
            answer:
              "One page up to about five years of experience. Senior, architect, or hybrid engineering-management roles can use two, but page one must stand alone with your stack, two strongest projects, and metrics.",
          },
          {
            question: "Should I write expert?",
            answer:
              "Only if you can discuss internals, edge cases, and real incidents. Otherwise proficient or familiar is safer—claiming expert in Java invites questions about the memory model and GC tuning.",
          },
          {
            question: "What if my project has no monitoring data?",
            answer:
              "Use verifiable substitutes: endpoint counts, load-test numbers, recovery time, review pass rate, release-cycle reduction, or automated test coverage. Small numbers are fine; invented ones are not.",
          },
          {
            question: "How do frontend and backend resumes differ?",
            answer:
              "Frontend emphasizes performance (LCP, CLS, bundle size), interaction complexity, and build tooling. Backend emphasizes concurrency, data consistency, reliability, and cost. Both need quantified outcomes.",
          },
        ],
      },
    },
  },
  {
    slug: "examples",
    updatedAt: "2026-11-28",
    relatedTemplates: ["classic", "left-right", "minimalist"],
    relatedGuides: ["ats-resume-guide", "star-method-resume"],
    locales: ["zh", "en"],
    content: {
      zh: {
        badge: "案例拆解",
        navLabel: "优秀简历案例",
        title: "优秀简历案例：3 份可以直接对照改写的结构",
        seoTitle: "优秀简历案例：应届生、后端工程师、转行求职 3 份范文拆解 | EasyResume",
        seoDescription:
          "用 3 份匿名化的真实结构拆解优秀简历：模块顺序、每条要点的句式、量化指标从哪来，以及如何对照自己的经历改写，附免费模板与无水印 PDF 导出。",
        keywords: [
          "优秀简历案例",
          "简历范文",
          "应届生简历案例",
          "程序员简历案例",
          "转行简历怎么写",
        ],
        lead:
          "案例的价值不在“照抄内容”，而在“照抄结构”。下面三份案例覆盖校招、技术岗与转行三种最常见场景，每条要点都标了它为什么这样写。",
        ctaLabel: "用模板开始改写",
        secondaryCtaLabel: "浏览全部 17 套模板",
        highlights: [
          {
            title: "只拆结构，不抄内容",
            detail:
              "模块顺序、要点句式、量化方式都可以复用，学校和公司信息必须换成你自己的。",
          },
          {
            title: "覆盖三类求职者",
            detail:
              "校招应届、三年经验的技术岗、跨行业转岗，各自有不同的筛选逻辑和信息密度要求。",
          },
          {
            title: "每条要点有注解",
            detail:
              "标出动作、场景、结果分别落在哪句话，方便你替换成自己的经历。",
          },
          {
            title: "一键套用版式",
            detail:
              "对照案例直接在 17 套免费模板里改写，导出无水印 PDF，无需注册登录。",
          },
        ],
        examples: [
          {
            role: "应届生 · 产品 / 运营方向",
            title: "校招一页简历",
            summary: "没有大厂实习，用课程项目与校园活动撑满核心篇幅",
            structure: [
              "教育背景（含排名与相关课程）",
              "课程项目 ×2（各 3 条要点）",
              "校园活动 ×1（量化规模与结果）",
              "技能与证书（只留岗位相关的）",
            ],
            bullets: [
              "主导课程项目「校园二手交易小程序」：访谈 18 位用户，落地收藏与议价功能，课程评分 95/100。",
              "在 200 人规模的校园市集负责招商与排期，协调 12 家社团，活动到场率 78%。",
              "技能：Axure、SQL、Excel 数据透视；证书：CET-6 578、计算机二级。",
            ],
            templateId: "classic",
          },
          {
            role: "后端工程师 · 3 年经验",
            title: "技术岗一页半简历",
            summary: "把 CRUD 流水账升级成可量化的系统改造",
            structure: [
              "个人信息与技术栈（分层 10 项以内）",
              "工作经历 ×2（每段 4 条要点）",
              "个人项目 ×1（开源或技术博客）",
              "教育背景（压到最后一行）",
            ],
            bullets: [
              "重构订单查询链路：引入多级缓存与游标分页，P99 从 820ms 降至 130ms，日均 300 万请求。",
              "搭建灰度发布流程：基于权重路由，把线上回滚时间从 40 分钟压缩到 5 分钟。",
              "主导订单库分库分表：按用户 ID 哈希拆 16 库，单表数据量从 4 亿降到 2500 万，慢查询下降 92%。",
            ],
            templateId: "left-right",
          },
          {
            role: "转行 · 传统零售 → 互联网运营",
            title: "转岗简历",
            summary: "把旧岗位的经历翻译成目标岗位听得懂的语言",
            structure: [
              "一句话定位 + 可迁移技能",
              "转化后的旧经历 ×2（用目标岗位的动词重写）",
              "自学项目 ×2（证明新方向的执行力）",
              "教育背景与证书",
            ],
            bullets: [
              "管理 1200 名会员的复购运营：设计分层触达策略，复购率从 21% 提升到 34%。",
              "自建 Excel + SQL 报表追踪活动 ROI，把单场活动获客成本从 68 元降到 41 元。",
              "自学并独立完成 2 个真实投放项目（小红书 + 公众号），累计带来 1.6 万次访问。",
            ],
            templateId: "minimalist",
          },
        ],
        sections: [
          {
            heading: "先选最接近的案例，而不是最厉害的那份",
            paragraphs: [
              "照抄一份“看起来最厉害”的简历，只会让你的短板更明显。正确的做法是找和自己筛选逻辑最接近的那一份：校招看潜力与基础，社招看结果与迁移能力。",
              "如果你是应届生，就看第一份；有三年左右工程经验，看第二份；跨行业转岗，看第三份里的“翻译”手法——它比任何模板都值钱。",
            ],
          },
          {
            heading: "只复用结构，内容必须换掉",
            paragraphs: [
              "可迁移的只有三样：模块顺序、要点句式、结果的量化方式。学校、公司、项目名、数字必须换成你自己的，否则面试第一轮就会露馅。",
              "改写时一次只动一个模块：先项目经历，再技能，最后教育背景。每改一处都问自己：这句话能不能经得住三层追问？",
            ],
            bullets: [
              "句式：动作 + 场景 + 结果，控制在两行以内",
              "量化：人数、比例、耗时、排名、成本、增长，至少占一样",
              "对齐：把目标岗位 JD 里的动词和名词嵌进你的句子里",
            ],
          },
          {
            heading: "改完怎么自检",
            paragraphs: [
              "把简历导成 PDF，用关键词搜索一遍，确认公司名、学校名、技术词都能被选中；再通读一遍，看看有没有连续两句都在描述职责而没有结果。",
              "最后和原简历并排看一眼：信息密度提高了，但页面没有变挤，说明这一版改对了。",
            ],
          },
        ],
        steps: [
          {
            title: "选最接近的案例",
            detail:
              "校招、技术岗、转行各对应不同的模块顺序，先选场景再看细节。",
          },
          {
            title: "一次改一个模块",
            detail:
              "先项目经历，再技能栏，最后教育背景，避免改到一半就失去对照标准。",
          },
          {
            title: "套用同一句式",
            detail:
              "动作 + 场景 + 结果，每条两行以内，能用数字的地方一定用数字。",
          },
          {
            title: "导出并排对比",
            detail:
              "用同一套模板导出 PDF，和原简历并排看信息密度，确认没有变挤。",
          },
        ],
        faq: [
          {
            question: "这些案例是真实简历吗？",
            answer:
              "结构来自真实投递并在面试中被验证过的简历，内容已匿名化与脱敏。学校和公司信息不可照抄，数字也需要换成你自己的真实结果。",
          },
          {
            question: "可以直接下载这些简历文件吗？",
            answer:
              "不提供原文下载，避免被直接冒用。你可以用EasyResume的免费模板照着结构改写，几分钟后导出属于自己的无水印 PDF。",
          },
          {
            question: "案例里的数字我编不出来怎么办？",
            answer:
              "用可验证的替代指标：规模（人数、接口数）、比例、耗时、排名、成本变化。如果确实没有任何数据，就写清方法与结论，不要编造。",
          },
          {
            question: "我的行业没有对应案例怎么办？",
            answer:
              "找“最接近的筛选逻辑”，而不是最接近的行业。校招看潜力与基础，社招看结果与迁移能力，管理岗看规模与决策，按这个逻辑套用对应案例的模块顺序。",
          },
          {
            question: "套用案例会不会和别人的简历千篇一律？",
            answer:
              "会，如果连句子都抄。只复用结构，内容全部换成你自己的项目与数据，同一套结构也会写出完全不同的简历。",
          },
        ],
      },
      en: {
        badge: "Case Studies",
        navLabel: "Resume Examples",
        title: "Resume Examples: Three Structures You Can Adapt in an Afternoon",
        seoTitle: "Resume Examples: New Grad, Engineer, Career Changer",
        seoDescription:
          "Three anonymized resume structures with section order, bullet patterns and how the numbers are produced, plus how to adapt each to your experience.",
        keywords: [
          "resume examples",
          "resume samples",
          "student resume example",
          "software engineer resume example",
          "career change resume",
        ],
        lead:
          "The value of an example is not the content you copy—it is the structure you reuse. These three cover campus recruiting, engineering, and career change, with notes on why each bullet works.",
        ctaLabel: "Adapt a Template Now",
        secondaryCtaLabel: "Browse All 17 Templates",
        highlights: [
          {
            title: "Structure, not content",
            detail:
              "Section order, bullet pattern, and quantification method transfer; schools, companies, and numbers must be yours.",
          },
          {
            title: "Three reader profiles",
            detail:
              "Campus recruiting, three years of engineering, and a cross-industry move each need a different information order.",
          },
          {
            title: "Annotated bullets",
            detail:
              "Each example marks where the action, the context, and the result sit, so substitution is mechanical.",
          },
          {
            title: "One-click layout",
            detail:
              "Rewrite against these structures in any of 17 free templates, then export a watermark-free PDF with no sign-up.",
          },
        ],
        examples: [
          {
            role: "New grad · Product / operations",
            title: "One-page campus resume",
            summary: "No big-name internship—coursework and campus work carry the page",
            structure: [
              "Education with rank and relevant courses",
              "Two course projects, three bullets each",
              "One campus activity with quantified scale",
              "Skills and certificates, role-relevant only",
            ],
            bullets: [
              "Led a campus marketplace capstone: interviewed 18 users, shipped saved items and offers, scored 95/100.",
              "Ran vendor sourcing and scheduling for a 200-person campus market, coordinating 12 student clubs and hitting 78% attendance.",
              "Skills: Axure, SQL, Excel modeling. Certificates: CET-6 578, national computer rank exam level 2.",
            ],
            templateId: "classic",
          },
          {
            role: "Backend engineer · 3 years",
            title: "Technical resume, one and a half pages",
            summary: "Turns CRUD descriptions into measurable system work",
            structure: [
              "Profile and grouped stack, under ten items",
              "Two roles, four bullets each",
              "One open-source or writing project",
              "Education compressed to the last line",
            ],
            bullets: [
              "Rebuilt the order lookup path with tiered caching and cursor pagination, cutting P99 from 820ms to 130ms across 3M daily requests.",
              "Introduced weighted-route canary releases, reducing production rollback time from 40 minutes to 5.",
              "Led sharding of the orders database into 16 hash partitions, dropping the largest table from 400M to 25M rows and slow queries by 92%.",
            ],
            templateId: "left-right",
          },
          {
            role: "Career changer · Retail to tech operations",
            title: "Transition resume",
            summary: "Translates the old job into the language of the target role",
            structure: [
              "One-line positioning plus transferable skills",
              "Two rewritten past roles using the target vocabulary",
              "Two self-directed projects as proof of execution",
              "Education and certificates",
            ],
            bullets: [
              "Owned retention for 1,200 members: built tiered outreach and lifted repeat purchase from 21% to 34%.",
              "Built Excel and SQL reporting on campaign ROI, cutting acquisition cost per event from 68 to 41 yuan.",
              "Completed two self-directed campaigns end to end, driving 16,000 visits across social and newsletter channels.",
            ],
            templateId: "minimalist",
          },
        ],
        sections: [
          {
            heading: "Pick the Closest Example, Not the Most Impressive One",
            paragraphs: [
              "Copying the flashiest resume only exposes your gaps faster. Choose the structure that matches how you will be screened: campus recruiting rewards potential and fundamentals, lateral hiring rewards outcomes and transferability.",
              "New grad, use the first. Around three years of engineering, use the second. Changing industries, study the translation technique in the third—it is worth more than any template.",
            ],
          },
          {
            heading: "Reuse the Structure, Replace the Content",
            paragraphs: [
              "Only three things transfer: section order, bullet pattern, and the way results are quantified. Schools, employers, project names, and numbers must be yours, or the first interview will expose the copy.",
              "Change one block at a time: projects first, then skills, then education. After each edit ask whether the sentence survives three follow-up questions.",
            ],
            bullets: [
              "Pattern: action, context, result—two lines maximum",
              "Quantify with at least one of people, percentage, time, ranking, cost, or growth",
              "Align to the posting by embedding its verbs and nouns in your own sentences",
            ],
          },
          {
            heading: "How to Check the Rewrite",
            paragraphs: [
              "Export to PDF, search for your employer, school, and stack to confirm the text layer is intact, then read top to bottom looking for two consecutive sentences that describe duties without an outcome.",
              "Finally, place the new version beside the old one: density should rise while the page stays readable. If it does, the rewrite worked.",
            ],
          },
        ],
        steps: [
          {
            title: "Pick the closest case",
            detail:
              "Campus, engineering, and career change each use a different section order—choose the scenario first, details second.",
          },
          {
            title: "Change one block at a time",
            detail:
              "Projects, then skills, then education, so you keep a reference standard throughout.",
          },
          {
            title: "Match the bullet pattern",
            detail:
              "Action, context, result, two lines or fewer, with a number wherever one honestly exists.",
          },
          {
            title: "Compare side by side",
            detail:
              "Export both versions in the same template and compare density—more information, same readable page.",
          },
        ],
        faq: [
          {
            question: "Are these real resumes?",
            answer:
              "The structures come from real applications that progressed to interviews; names, employers, and figures are anonymized. Do not copy the organizations, and replace every number with your own.",
          },
          {
            question: "Can I download the original files?",
            answer:
              "No—publishing the originals would let them be reused wholesale. Instead, rewrite against the structure in a free EasyResume template and export your own watermark-free PDF.",
          },
          {
            question: "What if I cannot produce those numbers?",
            answer:
              "Use verifiable substitutes: scale (people, endpoints), ratios, elapsed time, ranking, or cost change. If no data exists, state the method and the conclusion rather than inventing a metric.",
          },
          {
            question: "What if my industry has no example here?",
            answer:
              "Match the screening logic rather than the industry: campus looks for potential and fundamentals, lateral hiring for outcomes and transferability, management roles for scale and decisions.",
          },
          {
            question: "Will using an example make my resume generic?",
            answer:
              "Only if you copy the sentences. Reuse the structure and replace every project and metric, and the same skeleton produces a completely different document.",
          },
        ],
      },
    },
  },
  {
    slug: "resume-builder",
    updatedAt: "2026-11-28",
    locales: ["en"],
    relatedTemplates: ["classic", "modern", "minimalist"],
    relatedGuides: ["ats-resume-guide", "resume-pdf-export-tips"],
    content: {
      en: {
        badge: "Online Resume Builder",
        navLabel: "Resume Builder",
        title: "Online Resume Builder: Free, No Sign-Up, Watermark-Free PDF",
        seoTitle: "Free ATS Resume Builder & Checker (No Paywall, Local PDF)",
        seoDescription:
          "Build an ATS-friendly resume and run our free ATS Resume Checker in your browser—zero paywall, no sign-up, keyword match, 17 templates & selectable-text PDF.",
        keywords: [
          "free resume builder without paywall",
          "free ATS resume checker",
          "ATS score checker no login",
          "no sign up watermark free PDF resume",
          "offline local first resume builder",
          "ATS friendly resume builder no login",
        ],
        lead:
          "Most online resume builders are free until you export. This one is not: 17 general and regional templates, a built-in local ATS Resume Checker and job description keyword matcher, live A4/Letter preview, and a PDF rendered in your browser. No account, no watermark, no upload.",
        ctaLabel: "Open the Resume Builder",
        secondaryCtaLabel: "Browse 17 Templates",
        highlights: [
          {
            title: "No account, no paywall",
            detail:
              "Open the editor, pick a layout, export. There is no sign-up step, no email wall, and no watermark on the PDF.",
          },
          {
            title: "Live A4 preview",
            detail:
              "Every edit reflows the real page, so pagination problems show up while you type instead of after export.",
          },
          {
            title: "Built-in ATS Resume Checker & Keyword Match",
            detail:
              "Run a local ATS compatibility check for single-column parsing, US Letter / no-photo compliance, quantified impact, strong verbs, and job description keyword coverage—without uploading your file.",
          },
          {
            title: "Portable Web & iOS JSON",
            detail:
              "Drop in a resume JSON file from Web or EasyResume iOS, or sign in with Apple after iOS Pro unlock to sync across devices.",
          },
        ],
        sections: [
          {
            heading: "What a Free Resume Builder Should Actually Include",
            paragraphs: [
              "The editor is the easy part; the export is where most tools charge. Plenty of builders let you type for free and then ask for an email, add a watermark, or put the PDF behind a subscription. If the export is the product, the tool is not free.",
              "A builder worth using gives you the three things that decide whether a resume survives screening: a layout that parses, real text instead of an image of text, and control over pagination.",
            ],
            bullets: [
              "A real text layer: selectable, searchable, and parseable by applicant tracking systems",
              "Page control: margins, line height, and a check that nothing spills onto page two",
              "Local rendering: the document is laid out in your browser, not on a rendering farm",
            ],
          },
          {
            heading: "Why Local Rendering Matters for a Resume",
            paragraphs: [
              "A resume carries your phone number, email, employer history, and often a photo. Uploading it to a third-party server just to produce a PDF creates a copy you no longer control, on infrastructure you cannot audit.",
              "EasyResume renders the PDF in the browser and stores the document in local browser storage, with an optional folder sync where the File System Access API is available. AI features send only the text you explicitly select to the model provider you configure.",
            ],
            bullets: [
              "Documents stay in browser storage until you export or write a JSON backup",
              "No resume content is persisted on the server",
              "AI calls use your own provider key, and every suggestion is accepted manually",
            ],
          },
          {
            heading: "Choosing a Template That Survives the Parser",
            paragraphs: [
              "Two-column designs look good on screen and fail in parsing when the reading order becomes ambiguous. The safe default is a single column with clear headings, a consistent date format, and no decorative boxes around the text.",
              "If you want a sidebar, keep it to contact details, skills, and dates, and put every narrative sentence in the main column. Verify the result by searching the exported PDF for your university and one job title.",
            ],
            bullets: [
              "Single column for engineering, finance, operations, and any portal that only accepts PDF",
              "Left-right split when a human reads it first and the portal accepts text-based PDFs",
              "Avoid text boxes, tables, meaning-carrying icons, and headers or footers for essential facts",
            ],
          },
        ],
        steps: [
          {
            title: "Start from a template or import",
            detail:
              "Pick one of 15 layouts, or import a Web/iOS resume JSON file and switch templates in one click.",
          },
          {
            title: "Write inside the A4 preview",
            detail:
              "Edit on the left and watch the page on the right; the page count updates as you type, so you see overflow immediately.",
          },
          {
            title: "Run the ATS Resume Checker & check the text layer",
            detail:
              "Open the built-in ATS Checker to score structure, compliance, and job description keyword match locally, then verify the exported PDF text is selectable.",
          },
          {
            title: "Export and keep a backup",
            detail:
              "Download the watermark-free PDF, and export JSON if you want a portable copy that survives clearing browser storage.",
          },
        ],
        faq: [
          {
            question: "Is this resume builder really free?",
            answer:
              "Yes. All 17 templates, the editor, and the PDF, application packet, PNG, Markdown, and JSON exports are free, with no account and no watermark. Built-in Honest AI bullet polish is included as 20 shared cloud credits with EasyResume Pro via Sign in with Apple.",
          },
          {
            question: "Do I need to create an account?",
            answer:
              "No. There is no sign-up and no email is required to export. Because drafts live in browser storage, export a JSON backup if the document matters; clearing site data deletes it.",
          },
          {
            question: "Do you upload my resume to a server?",
            answer:
              "No for editing and PDF export—resumes are saved locally in your browser and PDFs are generated on your device. Optional cloud sync (via Sign in with Apple) stores synced resumes in Supabase, and optional AI features send only the selected snippet (for polish) or your contact-stripped resume sections (for translation).",
          },
          {
            question: "Is the exported PDF ATS-friendly?",
            answer:
              "Yes. Standard PDF exports include a real selectable text layer, and our Classic single-column template follows a clean reading order. You can also run our built-in ATS Resume Checker to review formatting, US Letter / no-photo defaults, quantified metrics, and job description keyword match before exporting.",
          },
          {
            question: "Can I build a resume on a phone?",
            answer:
              "The editor works in mobile browsers, though a larger screen makes margin and spacing adjustments easier. The exported PDF matches the A4 preview either way.",
          },
        ],
      },
    },
  },
  {
    slug: "cv-maker",
    updatedAt: "2026-11-28",
    locales: ["en"],
    relatedTemplates: ["classic", "swiss", "editorial"],
    relatedGuides: ["ats-resume-guide", "star-method-resume"],
    content: {
      en: {
        badge: "CV Maker",
        navLabel: "CV Maker",
        title: "CV Maker: Build an ATS-Friendly CV Online for Free",
        seoTitle: "Free UK & EU CV Maker & ATS CV Checker (A4 PDF, No Login)",
        seoDescription:
          "Build a clean A4 UK, European, or academic CV with our free ATS CV Checker—no sign-up, no export paywall, keyword matching, and selectable-text PDF.",
        keywords: [
          "free UK CV maker A4 PDF",
          "free ATS CV checker",
          "ATS CV scanner no login",
          "CV maker without paywall or sign up",
          "two page academic CV template PDF",
          "ATS friendly UK graduate CV builder",
        ],
        lead:
          "A CV is not a longer resume; it is a different document with different conventions. Build a UK, EU, or academic CV in your browser and verify parsing and job description keyword coverage with our free local ATS CV Checker.",
        ctaLabel: "Build My CV Free",
        secondaryCtaLabel: "Browse CV Layouts",
        highlights: [
          {
            title: "CV structure, not resume structure",
            detail:
              "Education, research, publications, grants, teaching, and service in the order a committee actually scans them.",
          },
          {
            title: "Two-page friendly layouts",
            detail:
              "A4 with tighter leading and section rules, so a two-page CV stays readable without shrinking the type.",
          },
          {
            title: "Publication-ready formatting",
            detail:
              "One citation style, hanging indents for long reference lists, and selectable text throughout.",
          },
          {
            title: "Built-in ATS CV Checker & local export",
            detail:
              "Score ATS compatibility and paste a job description to spot missing keywords locally—then export watermark-free A4 PDF, PNG, or Markdown with no sign-up.",
          },
        ],
        sections: [
          {
            heading: "CV or Resume? The Difference Changes the Structure",
            paragraphs: [
              "In the US and Canada, resume means a one-page summary tailored to a job. In the UK, Ireland, and much of Europe, CV means a fuller record of education, employment, and often publications. Academia uses the long form almost everywhere.",
              "If a posting asks for a CV and mentions publications, a one-page resume reads as unprepared. If it asks for a resume, a six-page academic CV reads as an inability to prioritize.",
            ],
            bullets: [
              "Resume: one page, tailored, outcomes per role",
              "Professional CV (UK and EU): two pages, chronological, with education detail and languages",
              "Academic CV: length follows the record; publications, grants, teaching, and service are expected",
            ],
          },
          {
            heading: "The Sections a CV Needs, in Order",
            paragraphs: [
              "Committees and recruiters scan a CV for evidence in a predictable order. A personal statement placed before the research record wastes the most valuable space on the page.",
              "Keep dates in one format, use the same heading style throughout, and let the most recent entry carry the most detail. Older entries can compress to a single line.",
            ],
            bullets: [
              "Education: degrees, institutions, dates, thesis title, supervisor, distinction",
              "Research or professional experience: role, scope, methods, outcomes",
              "Publications: numbered, one citation style, peer-reviewed status marked",
              "Grants, awards, teaching, service, languages, and references on request",
            ],
          },
          {
            heading: "Formatting That Survives Reader and Parser",
            paragraphs: [
              "Academic and public-sector portals still parse PDFs. Tables, multi-column bodies, and text boxes are the usual reasons a parser reads the document out of order and misses a degree or a journal name.",
              "Use real headings, real lists, and plain numbered paragraphs for publications rather than a table. Then test the export the way a parser would: search the PDF for a publication title.",
            ],
            bullets: [
              "One column for the body, with at most a narrow sidebar for contact details",
              "No images of text, no essential facts in tables, no headers or footers for dates",
              "Export PDF, then search for a publication title to confirm the text layer",
            ],
          },
        ],
        steps: [
          {
            title: "Choose a CV layout",
            detail:
              "Classic single-column for conservative committees, Swiss grid for dense records, editorial for a narrow header and long reference lists.",
          },
          {
            title: "Enter education and research",
            detail:
              "Most recent first, with thesis titles, supervisors, funding, and any distinction; compress older degrees to one line each.",
          },
          {
            title: "Add publications and grants",
            detail:
              "Numbered, one citation style, most recent first, with DOIs where available; keep them as text, never as a table.",
          },
          {
            title: "Export and check pagination",
            detail:
              "Confirm the page count, that no heading is orphaned at a page break, and that citations remain searchable in the PDF.",
          },
        ],
        faq: [
          {
            question: "What is the difference between a CV and a resume?",
            answer:
              "A resume is a one-page, tailored summary for one job. A CV is a fuller record of education, experience, and often publications, used in the UK, Ireland, Europe, and academia, and it is usually two pages or longer.",
          },
          {
            question: "How long should a CV be?",
            answer:
              "Two pages for professional roles in the UK and EU. Academic CVs run as long as the record requires, because publications, grants, and teaching are expected rather than padding.",
          },
          {
            question: "Should a CV include a photo?",
            answer:
              "Not for UK, US, or academic applications, and it is discouraged or prohibited in several countries. Leave it out unless the employer explicitly requests one.",
          },
          {
            question: "Do I need to list every publication?",
            answer:
              "For academic appointments, yes, most recent first. For industry CVs, a selected list with a note that the full list is available on request is usually enough.",
          },
          {
            question: "Can I use a resume template to make a CV?",
            answer:
              "The layout can be reused, but the sections cannot. A CV needs publication, grant, and teaching blocks that a resume template does not have, so add them as extra sections rather than squeezing them into a summary.",
          },
        ],
      },
    },
  },
  {
    slug: "free-ats-tools",
    updatedAt: "2026-12-14",
    relatedTemplates: ["classic", "minimalist", "swiss"],
    relatedGuides: ["ats-resume-guide", "resume-pdf-export-tips"],
    locales: ["en"],
    content: {
      en: {
        badge: "100% Browser-Local Tools",
        navLabel: "Free ATS & PDF Tools",
        title: "Free ATS Raw-Text X-Ray, PDF Metadata Cleaner & JD Checker",
        seoTitle: "Free ATS X-Ray & PDF Metadata Cleaner | EasyResume",
        seoDescription:
          "Inspect your resume PDF raw text, scrub React/AI metadata tags, and match job description keywords 100% locally in your browser—zero login, zero paywall.",
        keywords: [
          "free ats resume checker no paywall",
          "pdf metadata cleaner resume",
          "check if resume is ats friendly",
          "jobscan alternative free",
          "jake resume generator zero latex",
        ],
        lead:
          "Stop paying for made-up ATS percentage scores or uploading your personal contact details to data-mining servers. Inspect what parsers actually read, strip builder/AI fingerprints from your PDF properties, and compare against any job description right in your browser.",
        ctaLabel: "Open Free Resume Builder",
        secondaryCtaLabel: "Browse 17 Free Templates",
        highlights: [
          {
            title: "PDF Metadata & AI-Footprint Cleaner",
            detail:
              "Recruiters check PDF Author and Creator fields for React, Jobright, or builder fingerprints. Inspect and scrub them locally in one click.",
          },
          {
            title: "ATS Raw-Text Reading Order X-Ray",
            detail:
              "See the exact linear text extracted from your PDF—catching multi-column scrambles, fi/fl ligature bugs, and em-dash parsing hazards.",
          },
          {
            title: "Zero-Paywall JD Keyword & Acronym Matcher",
            detail:
              "Every missing keyword and acronym/full-term mismatch (like AWS vs Amazon Web Services) is shown free—never blurred behind a checkout screen.",
          },
          {
            title: "Zero-LaTeX Jake's & Harvard Starters",
            detail:
              "Launch a crisp, recruiter-proven single-column US Letter layout modeled on Jake's Resume or Harvard Standard without touching LaTeX syntax.",
          },
        ],
        sections: [
          {
            heading: "Why Real Recruiters Ignore Made-Up ATS Scores",
            paragraphs: [
              "There is no universal ATS score shared across Workday, Greenhouse, Lever, and Taleo. Commercial checkers routinely give the exact same resume a 31% on one site and an 82% on another just to push a monthly subscription.",
              "What actually causes resumes to fail online portals is mechanical: multi-column text boxes that scramble reading order, missing selectable text layers, inconsistent date ranges that miscalculate years of experience, or broken font ligatures.",
            ],
            bullets: [
              "Inspect your raw linear plain-text output before submitting anywhere",
              "Clean your PDF metadata so Author shows your own name, not React or a SaaS brand",
              "Keep both a crisp vector PDF (for human reviewers) and a table-free DOCX (for Workday & agency recruiters)",
            ],
          },
        ],
        steps: [
          {
            title: "Upload your PDF locally",
            detail: "Everything runs inside your browser tab via pdf.js—zero server upload.",
          },
          {
            title: "Check X-Ray & metadata",
            detail: "Verify reading order, ligatures, em-dashes, and Author/Creator tags.",
          },
          {
            title: "Match against your target JD",
            detail: "Spot missing keywords, acronym gaps, and robotic AI clichés for free.",
          },
          {
            title: "Export clean PDF + DOCX",
            detail: "Rebuild or polish in EasyResume and export watermark-free files with no account.",
          },
        ],
        faq: [
          {
            question: "Does this upload my resume to a server?",
            answer:
              "No. PDF text extraction, metadata scrubbing, and JD keyword matching execute 100% locally in your browser. Even if you disconnect your internet, the tools keep running.",
          },
          {
            question: "Why do recruiters check PDF metadata?",
            answer:
              "Some web resume builders leave 'React', 'react-pdf', or their brand name inside the PDF Author or Creator field, which recruiters increasingly associate with mass-generated AI applications.",
          },
        ],
      },
    },
  },
  {
    slug: "zety-alternative",
    updatedAt: "2026-12-14",
    relatedTemplates: ["classic", "minimalist", "elegant"],
    relatedGuides: ["ats-resume-guide", "resume-pdf-export-tips"],
    locales: ["en"],
    content: {
      en: {
        badge: "No Download Paywall",
        navLabel: "Zety Alternative",
        title: "Free Zety Alternative: Download Real PDF & DOCX, Never Just .TXT",
        seoTitle: "Free Zety Alternative: Real PDF, Zero Paywall | EasyResume",
        seoDescription:
          "Tired of spending an hour on Zety only to get a plain .txt file? Build locally with EasyResume and export clean, watermark-free PDF & DOCX free—no sign-up.",
        keywords: [
          "zety alternative free",
          "free resume builder no paywall at download",
          "zety free only txt",
          "resume builder without subscription",
        ],
        lead:
          "You should never spend an hour typing your career history only to hit a checkout wall or get handed an unformatted .txt file. EasyResume lets you edit locally with zero account and download real, watermark-free vector PDFs and clean table-free DOCX files for $0.",
        ctaLabel: "Build Free — Zero Paywall",
        secondaryCtaLabel: "Browse 17 Free Templates",
        highlights: [
          {
            title: "Real Vector PDF + Clean DOCX Free",
            detail:
              "Export selectable-text PDFs and table-free Word (.docx) files with zero watermarks, zero page limits, and zero checkout surprises.",
          },
          {
            title: "No Account, No Credit Card, No Auto-Renew",
            detail:
              "Open the editor and start writing immediately. We never ask for a card to unlock downloads or trap you in a hidden monthly plan.",
          },
          {
            title: "You Own Your Editable Source Files Forever",
            detail:
              "Download open JSON, Markdown, and clean DOCX backups anytime so your resume is never held hostage when you stop job hunting.",
          },
          {
            title: "Built-In Local ATS Checker & Master Resume",
            detail:
              "Toggle individual experience bullets per job description and check missing JD keywords 100% locally in your browser.",
          },
        ],
        sections: [
          {
            heading: "Why Job Seekers Leave Pay-to-Download Builders",
            paragraphs: [
              "Many well-known resume sites advertise themselves as free, let you spend 60 minutes formatting every bullet, and then lock PDF export behind a recurring subscription—offering only a broken plain-text .txt download for free.",
              "EasyResume runs entirely in your browser, which keeps our hosting cost near zero. That lets us keep all 17 templates, unlimited resumes, local ATS diagnostics, and PDF/DOCX exports genuinely free without an account.",
            ],
            bullets: [
              "Zero download paywall: test export with a single click in 5 seconds",
              "Clean candidate-owned PDF metadata (no React or builder watermarks)",
              "Import your existing PDF or DOCX locally in seconds without retyping",
            ],
          },
        ],
        steps: [
          {
            title: "Open EasyResume with zero sign-up",
            detail: "No email verification, no credit card, no onboarding upsells.",
          },
          {
            title: "Import or pick a single-column template",
            detail: "Start from Classic, Jake's Style, Harvard Standard, or import an existing PDF/DOCX.",
          },
          {
            title: "Tailor bullets locally",
            detail: "Toggle bullets on/off per role and check JD keywords without leaving your browser.",
          },
          {
            title: "Download PDF & DOCX free",
            detail: "Walk away with clean, watermark-free files you own forever.",
          },
        ],
        faq: [
          {
            question: "Will EasyResume ask for my credit card when I click Download?",
            answer:
              "Never. Editing, all 17 templates, local ATS checks, and PDF, DOCX, Markdown, and JSON exports are 100% free with no account and no card required.",
          },
          {
            question: "Can I migrate my existing resume from another builder?",
            answer:
              "Yes. Export or save your current PDF or DOCX and use EasyResume's local importer to extract your sections cleanly into an ATS-safe single-column template.",
          },
        ],
      },
    },
  },
  {
    slug: "resume-io-alternative",
    updatedAt: "2026-12-14",
    relatedTemplates: ["classic", "minimalist", "swiss"],
    relatedGuides: ["ats-resume-guide", "star-method-resume"],
    locales: ["en"],
    content: {
      en: {
        badge: "Zero Subscription Traps",
        navLabel: "Resume.io Alternative",
        title: "Free Resume.io Alternative: No $2.95 Trial That Auto-Renews",
        seoTitle: "Free Resume.io Alternative (No Trial Trap) | EasyResume",
        seoDescription:
          "Skip $2.95 trials that silently renew into $25+/month charges. Build ATS resumes locally in your browser with free PDF & clean DOCX exports—no card needed.",
        keywords: [
          "resume.io alternative free",
          "no subscription resume builder",
          "one time payment resume builder",
          "free cv maker no credit card",
        ],
        lead:
          "Job hunting is episodic—paying $25–$40 every single month just to keep editing your own resume makes no sense. EasyResume keeps core editing, all 17 ATS & international templates, and PDF/DOCX exports free forever, with zero recurring subscriptions.",
        ctaLabel: "Start Free — No Card Needed",
        secondaryCtaLabel: "Try Free ATS & PDF Tools",
        highlights: [
          {
            title: "Zero Recurring Monthly Fees",
            detail:
              "No 7-day or 14-day low-price trial hidden in fine print. Core Web editing and exports stay $0 forever; optional iOS Pro is a transparent one-time unlock.",
          },
          {
            title: "Local-First Privacy — Zero CV Mining",
            detail:
              "Drafts live in your browser's local storage by default. We never sell your phone number or email to recruiters or spam lists.",
          },
          {
            title: "Master Resume + Local Application Tracker",
            detail:
              "Toggle bullets per posting, archive JD snapshots locally before job links expire, and export an Unemployment Work-Search Log CSV.",
          },
          {
            title: "US-ATS, Japan JIS, German DIN & French CV",
            detail:
              "Switch regional compliance rules and photo visibility in one click without rebuilding your career history.",
          },
        ],
        sections: [
          {
            heading: "Stop Renting Your Own Resume",
            paragraphs: [
              "Subscription resume sites essentially rent your own career history back to you—the moment you cancel, you cannot fix a typo or update a phone number without resubscribing.",
              "With EasyResume, your editable JSON, Markdown, and clean DOCX source files always belong to you on your own device.",
            ],
            bullets: [
              "Export PDF, clean table-free DOCX, Markdown, and JSON anytime",
              "Pure Manual (Zero-AI) switch available if you want zero AI prompts in your workspace",
              "Works offline right in your desktop browser and syncs with iOS",
            ],
          },
        ],
        steps: [
          {
            title: "Launch without registering",
            detail: "Start immediately in your browser with local auto-save.",
          },
          {
            title: "Build or import your Master Resume",
            detail: "Store all achievements once and tag roles by skill stack.",
          },
          {
            title: "Toggle bullets per application",
            detail: "Tailor in minutes instead of maintaining 20 messy Word copies.",
          },
          {
            title: "Export & log locally",
            detail: "Download clean PDF + DOCX and save the JD snapshot on your own device.",
          },
        ],
        faq: [
          {
            question: "Is there any recurring subscription in EasyResume?",
            answer:
              "No. Core editing, all 17 templates, local ATS audits, and PDF/DOCX exports are completely free without an account. Optional Pro features on iOS use a single one-time unlock—never a monthly renewal.",
          },
        ],
      },
    },
  },
  {
    slug: "canva-resume-ats",
    updatedAt: "2026-12-14",
    relatedTemplates: ["classic", "minimalist", "swiss"],
    relatedGuides: ["ats-resume-guide", "resume-pdf-export-tips"],
    locales: ["en"],
    content: {
      en: {
        badge: "Canva PDF Rescue",
        navLabel: "Canva ATS Fix",
        title: "Canva Resume ATS Checker & Clean Single-Column Converter",
        seoTitle: "Canva Resume ATS Fix: Check & Convert Free | EasyResume",
        seoDescription:
          "Test how ATS parsers actually read your Canva PDF, spot multi-column or spacing bugs, and import it into a clean single-column vector PDF or DOCX for free.",
        keywords: [
          "are canva resumes ats friendly",
          "canva resume ats checker",
          "convert canva pdf to ats resume",
          "canva resume parsing issues",
        ],
        lead:
          "Canva resumes look sharp to the eye, but detached text boxes, multi-column sidebars, and custom vector spacing frequently scramble Workday and Taleo parsers—and every tiny text edit forces you to drag boxes around again. Inspect your Canva PDF locally below, then migrate it to a clean single-column layout in seconds.",
        ctaLabel: "Import Canva PDF Free",
        secondaryCtaLabel: "Browse ATS-Safe Templates",
        highlights: [
          {
            title: "Instant Local Canva X-Ray",
            detail:
              "Upload your Canva PDF above to see the exact linear reading order, split columns, and broken kerning ATS parsers extract.",
          },
          {
            title: "Edit Text Once — Auto-Reflow Cleanly",
            detail:
              "Unlike Canva's free-form canvas, EasyResume separates your structured career data from layout so adding a bullet never breaks the page.",
          },
          {
            title: "True Single-Column Vector PDF + Clean DOCX",
            detail:
              "Export selectable, ligature-safe PDFs for human recruiters and table-free DOCX files for Workday autofill from the exact same draft.",
          },
          {
            title: "No Accidental PNG/JPG Exports on iPhone",
            detail:
              "Always outputs standard ATS-accepted PDFs—never flattened raster screenshots that online portals reject.",
          },
        ],
        sections: [
          {
            heading: "Why Canva Resumes Fail Online Application Portals",
            paragraphs: [
              "Even when you design a single-column look inside Canva, Canva positions independent text boxes on a graphics canvas. When an ATS extracts raw text, dates, company names, and bullet lines can interleave out of order or drop spaces.",
              "Worse, tailoring a Canva resume for multiple jobs is exhausting because inserting two lines forces you to manually nudge every box below it.",
            ],
            bullets: [
              "Test your Canva PDF in the local X-Ray tool above before submitting more applications",
              "Import your PDF directly into EasyResume's local importer to extract text cleanly",
              "Switch to Classic, Minimalist, or Jake's Style single-column layout in one click",
            ],
          },
        ],
        steps: [
          {
            title: "Run the local X-Ray above",
            detail: "See whether your Canva PDF scrambles columns, loses contact fields, or breaks spacing.",
          },
          {
            title: "Import into EasyResume locally",
            detail: "Open Dashboard → Import → PDF to extract your content without retyping from scratch.",
          },
          {
            title: "Review & tighten to 1 page",
            detail: "Use the live decimal page meter and ≥10pt Safe Fit button to avoid awkward 1.07-page spillover.",
          },
          {
            title: "Export ATS-safe PDF & DOCX",
            detail: "Download both formats free with clean candidate metadata.",
          },
        ],
        faq: [
          {
            question: "Are Canva resumes always rejected by ATS?",
            answer:
              "ATS systems rarely auto-reject solely because a file came from Canva—instead, broken text order, missing dates, or flattened graphics cause parsers to misread your experience so recruiters never find you in search.",
          },
          {
            question: "Can I keep a modern, clean look without breaking ATS?",
            answer:
              "Yes. Clean typography, generous margins, and clear hierarchy in a single-column vector PDF look executive to human reviewers while parsing 100% cleanly in Workday, Greenhouse, and Lever.",
          },
        ],
      },
    },
  },
];

// `seo-routes.json` is the single source of truth for which solution pages are
// published in which locales: it already drives the sitemap and `_redirects`.
// Normalising here keeps the rendered hreflang, and the language switcher, in
// agreement with it instead of relying on a second hand-maintained copy.
const EN_ONLY_SOLUTIONS = new Set<string>(seoRoutes.enSolutions as string[]);
for (const entry of SOLUTION_SEO_CATALOG) {
  entry.locales = EN_ONLY_SOLUTIONS.has(entry.slug)
    ? ["en"]
    : (seoRoutes.locales as SeoCoreLocale[]);
  const jaContent = SOLUTION_SEO_JA[entry.slug];
  if (jaContent && !entry.content.ja) {
    entry.content.ja = jaContent;
  }
}

export function getSolutionSeo(slug: string): SolutionSeoEntry | undefined {
  return SOLUTION_SEO_CATALOG.find((entry) => entry.slug === slug);
}
