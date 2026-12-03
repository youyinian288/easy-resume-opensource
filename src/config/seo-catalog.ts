import type { Locale } from "@/i18n/localeConfig";
import seoRoutes from "./seo-routes.json";

export type TemplateSlug = (typeof seoRoutes.templates)[number];
export type FeatureSlug = (typeof seoRoutes.features)[number];
export type GuideSlug = (typeof seoRoutes.guides)[number];

export interface SeoFaqItem {
  question: string;
  answer: string;
}

export interface TemplateSeoContent {
  name: string;
  tagline: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  layoutLabel: string;
  atsLabel: string;
  bestFor: string[];
  overview: string[];
  highlights: string[];
  writingTips: string[];
  faq: SeoFaqItem[];
}

export interface TemplateSeoEntry {
  id: TemplateSlug;
  locales: Record<Locale, TemplateSeoContent>;
}

export interface FeatureStep {
  title: string;
  detail: string;
}

export interface FeatureSeoContent {
  badge: string;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  lead: string;
  ctaLabel: string;
  secondaryCtaLabel: string;
  highlights: { title: string; detail: string }[];
  steps: FeatureStep[];
  faq: SeoFaqItem[];
}

export interface FeatureSeoEntry {
  slug: FeatureSlug;
  ctaHref: string;
  secondaryCtaHref: (locale: Locale) => string;
  relatedTemplates: TemplateSlug[];
  locales: Record<Locale, FeatureSeoContent>;
}

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface GuideSeoContent {
  category: string;
  readingMinutes: number;
  title: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  summary: string;
  sections: GuideSection[];
  faq: SeoFaqItem[];
}

export interface GuideSeoEntry {
  slug: GuideSlug;
  updatedAt: string;
  recommendedTemplates: TemplateSlug[];
  locales: Record<Locale, GuideSeoContent>;
}

export const TEMPLATE_SEO_CATALOG: TemplateSeoEntry[] = [
  {
    id: "classic",
    locales: {
      zh: {
        name: "经典单栏简历模板",
        tagline: "传统严谨、高 ATS 识别率的通用求职版式",
        seoTitle: "经典单栏简历模板免费下载 - 免登录无水印 PDF | EasyResume 简历制作专家",
        seoDescription:
          "免费使用经典单栏简历模板在线编辑并导出无水印 PDF。结构清晰、阅读动线自然，适配互联网、金融、国企、校招与社招简历筛选系统（ATS）。",
        keywords: [
          "经典简历模板",
          "单栏简历模板",
          "免费简历模板下载",
          "ATS简历模板",
          "无水印PDF简历",
        ],
        layoutLabel: "标准单栏结构",
        atsLabel: "ATS 识别率极高",
        bestFor: ["后端 / 全栈工程师", "金融与咨询", "国企 / 央企校招", "通用社招岗位"],
        overview: [
          "经典单栏模板遵循自上而下的标准阅读顺序，信息层级克制分明。招聘官和 HR 在 6 秒初筛中可以第一时间定位教育背景、工作经历与核心产出，没有任何多余装饰干扰视线。",
          "由于没有复杂分栏或嵌套文本框，导出的 PDF 文本流完全按自然顺序排列，无论是大厂自研简历解析系统还是海外 ATS 筛选工具，都能准确提取你的学校、公司、时间段和技能关键词。",
        ],
        highlights: [
          "严格单栏排版，机器解析与人工速览双友好",
          "支持自由调整字号、行距、页边距与主题色",
          "教育背景、工作经历、项目经历、论文与证书模块按需开关",
          "免登录免费导出高清矢量 PDF、PNG 长图、Markdown 与 JSON 备份",
        ],
        writingTips: [
          "应届生将“教育经历”放在最上方，有 2 年以上工作经验的社招候选人将“工作经历”置顶。",
          "每段经历控制在 3–4 条要点，用“动作 + 场景 + 量化结果”的方式写清产出。",
          "尽量将核心内容精简在一页 A4 内，必要时利用右侧排版面板微调段落间距。",
        ],
        faq: [
          {
            question: "经典单栏简历模板导出 PDF 收费或带水印吗？",
            answer: "完全免费且无任何水印，也不需要注册账号或绑定手机号，编辑完成后可直接在浏览器本地导出标准 A4 PDF。",
          },
          {
            question: "这款模板适合投递互联网大厂或外企吗？",
            answer: "非常适合。单栏结构是技术岗、金融岗和外企最稳妥的简历版式，ATS 解析准确率最高。",
          },
          {
            question: "写完后想换其他风格模板需要重新填内容吗？",
            answer: "不需要。在EasyResume工作台中可以一键切换到任意其他 8 套模板，已有内容会自动适配新排版。",
          },
        ],
      },
      en: {
        name: "Classic Single-Column Resume Template",
        tagline: "Clean, recruiter-trusted single-column layout built for ATS accuracy",
        seoTitle: "Free Classic Resume Template (ATS-Friendly PDF, No Sign-Up)",
        seoDescription:
          "Create a clean classic single-column resume online for free. No sign-up, no watermarks, privacy-first local storage, and instant ATS-friendly PDF export.",
        keywords: [
          "classic resume template",
          "ATS friendly resume template",
          "single column resume PDF",
          "free online resume builder no sign up",
        ],
        layoutLabel: "Single-Column",
        atsLabel: "Maximum ATS Compatibility",
        bestFor: ["Software Engineers", "Finance & Consulting", "New Graduates", "General Corporate Roles"],
        overview: [
          "The Classic layout follows a crisp top-to-bottom reading flow that hiring managers can scan in seconds. Clear section dividers, balanced typography, and generous contrast keep the focus strictly on your achievements.",
          "Because there are no nested columns or decorative graphics blocking text extraction, exported PDFs maintain a clean linear text order—ensuring high parsing accuracy across Greenhouse, Lever, Workday, and other ATS platforms.",
        ],
        highlights: [
          "Linear single-column flow optimized for both human recruiters and ATS parsers",
          "Fine-grained control over font family, margins, line height, and accent color",
          "Toggle and reorder sections including Experience, Projects, Education, Skills, and Publications",
          "Export clean vector PDF, PNG, Markdown, or JSON locally without creating an account",
        ],
        writingTips: [
          "Place Education first if you are a student or recent graduate; lead with Experience if you have 2+ years in industry.",
          "Keep bullet points concise (1–2 lines each) and start with strong action verbs backed by measurable metrics.",
          "Aim for a tight one-page A4 resume unless you have 8+ years of relevant experience or academic publications.",
        ],
        faq: [
          {
            question: "Is the Classic template really free to export as PDF?",
            answer: "Yes. EasyResume is 100% free with no paywall at export, no watermarks, and no account required.",
          },
          {
            question: "Will the exported PDF pass ATS resume scanners?",
            answer: "Yes. The Classic template exports selectable vector text in a clean single-column hierarchy that ATS parsers read reliably.",
          },
          {
            question: "Can I switch templates later without losing my resume text?",
            answer: "Yes. You can switch between all 9 layouts at any time inside the workbench and your content updates instantly.",
          },
        ],
      },
    },
  },
  {
    id: "minimalist",
    locales: {
      zh: {
        name: "极简留白简历模板",
        tagline: "克制留白、纯粹排版，突出内容质感",
        seoTitle: "极简简历模板免费在线制作 - 干净高级无水印 PDF | EasyResume 简历制作专家",
        seoDescription:
          "免费在线制作极简风格简历。大面积克制留白与干净排版，适合产品经理、前端开发、设计师与外企求职者，无需登录即可导出高清 PDF。",
        keywords: [
          "极简简历模板",
          "简约简历模板免费",
          "产品经理简历模板",
          "干净简历排版",
          "免费在线简历制作",
        ],
        layoutLabel: "居中抬头像 / 极简留白",
        atsLabel: "ATS 识别率极高",
        bestFor: ["产品经理", "前端 / 客户端开发", "交互与视觉设计师", "外企与远程岗位"],
        overview: [
          "极简模板舍弃一切多余色块与重线条，通过舒适的留白比例、精致字距和居中标题建立高级阅读节奏。它让简历看起来像一份精心校对的出版物，而不是密密麻麻的表格。",
          "当你拥有扎实的项目经历或代表作时，极简留白反而能放大信息本身的含金量，非常适合强调审美判断力与逻辑清晰度的产品、设计、研发和海外岗位。",
        ],
        highlights: [
          "宽裕页边距与呼吸感留白，阅读毫无压迫感",
          "居中头部信息排版，清爽干练且极易扫读",
          "无冗余图形干扰，导出 PDF 清晰锐利且文件小巧",
          "支持 AI 一键润色精简冗余句式，让文字和版式一样干净",
        ],
        writingTips: [
          "极简风格最怕大段堆砌文字，尽量将每条经历提炼在 1–2 行以内。",
          "善用加粗标出关键指标（如转化率提升 18%、日活 50 万），帮助面试官一眼抓重点。",
          "如果投递中英文双语岗位，可以直接复制一份简历并在工作台中一键切换英文界面排版。",
        ],
        faq: [
          {
            question: "极简简历模板会不会显得内容太少？",
            answer: "不会。通过调节全局间距与字号，极简模板既能容纳丰富的多段项目经历，又能保持整洁的留白秩序。",
          },
          {
            question: "可以不放证件照吗？",
            answer: "可以。基本信息栏支持一键隐藏头像，尤其推荐在投递海外或外企技术/产品岗位时关闭照片展示。",
          },
          {
            question: "简历数据会上传到服务器吗？",
            answer: "不会。你的所有编辑内容都保存在本地浏览器中，也支持绑定本地文件夹同步备份。",
          },
        ],
      },
      en: {
        name: "Minimalist Resume Template",
        tagline: "Generous whitespace and crisp typography that let your impact speak",
        seoTitle: "Free Minimalist Resume Template (Clean PDF, No Login)",
        seoDescription:
          "Build a modern minimalist resume online for free. Balanced whitespace, clean typography, instant PDF download with zero watermarks or registration.",
        keywords: [
          "minimalist resume template",
          "clean resume template free",
          "product manager resume template",
          "simple modern resume PDF",
        ],
        layoutLabel: "Centered Header / Minimal",
        atsLabel: "High ATS Compatibility",
        bestFor: ["Product Managers", "Frontend & Mobile Developers", "UX/UI Designers", "Remote & Startup Roles"],
        overview: [
          "The Minimalist template strips away heavy borders and visual clutter, relying on balanced whitespace, quiet hierarchy, and sharp alignment to make your experience feel effortless to read.",
          "Ideal for candidates who want a refined, modern look without risking ATS readability—especially in tech, product, design, and international applications.",
        ],
        highlights: [
          "Generous padding and airy line spacing that prevent visual fatigue",
          "Centered header structure with crisp typographic hierarchy",
          "Pairs seamlessly with optional AI writing polish to tighten verbose bullets",
          "Instant local PDF, PNG, Markdown, and JSON export with zero watermarks",
        ],
        writingTips: [
          "Keep bullets sharp and scannable—whitespace works best when every sentence carries real weight.",
          "Hide the profile photo toggle when applying to US, UK, or Canadian companies where photo-free resumes are standard.",
          "Highlight key metrics in bold sparingly so numbers stand out naturally on the page.",
        ],
        faq: [
          {
            question: "Can I hide the profile photo in the Minimalist template?",
            answer: "Yes. You can toggle the avatar on or off in one click inside the Basic Information panel.",
          },
          {
            question: "Does this template work well for 1-page resumes?",
            answer: "Yes. You can fine-tune page margins, section spacing, and font size with live A4 preview to fit neatly on one page.",
          },
          {
            question: "Do I need an account to save my minimalist resume?",
            answer: "No account is needed. Your resume stays privately in your browser and can be backed up as a JSON or Markdown file anytime.",
          },
        ],
      },
    },
  },
  {
    id: "modern",
    locales: {
      zh: {
        name: "现代两栏简历模板",
        tagline: "高信息密度双栏结构，个人标签与核心履历一目了然",
        seoTitle: "现代双栏简历模板免费制作 - 个人简历模板 PDF 导出 | EasyResume 简历制作专家",
        seoDescription:
          "免费使用现代两栏简历模板在线编辑。左侧突出个人信息与核心技能，右侧展示工作与项目经历，信息密度高，适合技术、运营、市场与多技能复合型人才。",
        keywords: [
          "双栏简历模板",
          "两栏简历模板",
          "现代简历模板免费",
          "互联网简历模板",
          "在线简历编辑器",
        ],
        layoutLabel: "经典双栏结构",
        atsLabel: "高（标准矢量文本导出）",
        bestFor: ["运营与增长", "市场与品牌", "全栈 / 复合型开发者", "多证书与多技能岗位"],
        overview: [
          "现代两栏模板通过清晰的左右分区，将个人信息、技能栈、联系方式与主体工作/项目经历自然分离。在同样的一页 A4 纸上，能更高效地呈现多维度能力而不显得拥挤。",
          "特别适合技能标签较多、证书或语言能力突出，或希望用一页纸浓缩多段经历的求职者；左侧主题色支持自由更换，既可沉稳黑白，也可柔和商务蓝、墨绿等风格。",
        ],
        highlights: [
          "左右双栏高效利用 A4 纸张空间，轻松实现一页简历",
          "左侧高亮个人信息与技能清单，面试官快速建立候选人画像",
          "内置多套商务与简约主题色，一键切换整体氛围",
          "所见即所得实时预览，本地矢量 PDF 导出保持精准还原",
        ],
        writingTips: [
          "将技能、语言证书、教育背景放在紧凑区域，把宽敞的主栏留给工作与项目成果。",
          "主题色建议选择低饱和度深色（如深炭灰、藏青、墨绿），打印和屏幕阅读都更专业。",
          "避免两栏长度严重失衡，利用模块排序功能让左右视觉底部尽量齐平。",
        ],
        faq: [
          {
            question: "双栏模板导出的 PDF 会出现错位或分页截断吗？",
            answer: "EasyResume内置实时 A4 分页参考与专用本地 PDF 渲染引擎，所见即所得，能够尽量还原浏览器中的双栏版面。",
          },
          {
            question: "可以自定义双栏的主题颜色吗？",
            answer: "可以。在工作台右侧样式面板中支持预设色卡和任意自定义颜色，实时生效。",
          },
          {
            question: "如果内容超过一页适合用双栏吗？",
            answer: "双栏模板最推荐控制在一页以内；如果内容较多需要两页，也可以一键切换为“经典单栏”或“时间线”模板。",
          },
        ],
      },
      en: {
        name: "Modern Two-Column Resume Template",
        tagline: "High-density two-column layout showcasing skills and experience side by side",
        seoTitle: "Free Modern Two-Column Resume Template (Online PDF Builder)",
        seoDescription:
          "Design a sleek two-column resume for free. Keep contact details and skills in the sidebar, give experience full focus, and export a clean PDF with no sign-up.",
        keywords: [
          "two column resume template",
          "modern resume template free",
          "sidebar resume PDF",
          "free online resume maker",
        ],
        layoutLabel: "Two-Column Sidebar",
        atsLabel: "Good (Selectable Vector PDF)",
        bestFor: ["Marketing & Growth", "Operations", "Full-Stack Developers", "Multi-Disciplinary Specialists"],
        overview: [
          "The Modern two-column template pairs a crisp sidebar for personal details and skills with a generous main column for work experience and projects. It fits more structured information cleanly onto a single A4 page.",
          "Customizable accent colors let you keep it monochrome for traditional companies or introduce a subtle slate or navy accent for tech, startup, and creative roles.",
        ],
        highlights: [
          "Smart two-column hierarchy maximizes one-page A4 space without crowding",
          "Dedicated column for skills, contact links, and core profile details",
          "Customizable theme colors with instant live preview",
          "Export clean vector PDF, PNG, Markdown, and JSON directly in your browser",
        ],
        writingTips: [
          "Use the narrower column for scannable facts—skills, links, certifications—and keep detailed storytelling in the main column.",
          "Stick to dark muted accent colors so your resume still prints crisply in black and white.",
          "Keep your content balanced to one page for the cleanest two-column visual harmony.",
        ],
        faq: [
          {
            question: "Can I change the sidebar accent color?",
            answer: "Yes. Pick from preset professional palettes or any custom hex color inside the styling panel.",
          },
          {
            question: "Is the Modern template free to download as PDF?",
            answer: "Completely free, with no account required and no watermarks on exported files.",
          },
          {
            question: "What if I want a simpler single-column version for strict ATS?",
            answer: "You can switch from Modern to Classic or Minimalist with a single click—your resume data stays intact.",
          },
        ],
      },
    },
  },
  {
    id: "left-right",
    locales: {
      zh: {
        name: "左右结构简历模板",
        tagline: "清爽对称分区，兼顾信息效率与沉稳商务感",
        seoTitle: "左右结构简历模板免费下载 - 简洁商务个人简历制作 | EasyResume 简历制作专家",
        seoDescription:
          "免费使用左右结构简历模板在线制作个人简历。区块划分清晰，信息重点突出，适合项目经理、数据分析、咨询顾问与技术开发岗位，支持无水印 PDF 导出。",
        keywords: [
          "左右结构简历模板",
          "商务简历模板免费",
          "数据分析师简历模板",
          "项目经理简历模板",
        ],
        layoutLabel: "左右对称分区",
        atsLabel: "ATS 识别率高",
        bestFor: ["项目经理 / PMO", "数据分析师", "商务与售前顾问", "资深开发工程师"],
        overview: [
          "左右结构模板通过清晰的栏位对照，把模块标题与正文内容、时间节点与职责成果自然区分，既拥有类似网格排版的秩序感，又避免了厚重侧边栏带来的局促感。",
          "在面对需要快速对比时间线、职责与成果的招聘场景时，这种结构能让 HR 以极低认知成本扫完全文。",
        ],
        highlights: [
          "清爽的左右视觉锚点，模块切换清晰利落",
          "留白与信息密度平衡，一页与两页简历都能自然延展",
          "支持自定义模块名称与顺序，适配不同行业履历习惯",
          "本地保存隐私安全，支持导入旧 PDF 或 Markdown 一键重排",
        ],
        writingTips: [
          "把核心岗位关键词自然融入技能与工作职责首句，提高匹配度。",
          "每项工作或项目经历建议同时写清“背景目标 + 关键动作 + 可量化结果”。",
          "导出前开启实时预览检查页尾折行，避免单行孤立出现在第二页。",
        ],
        faq: [
          {
            question: "左右结构模板和两栏布局模板有什么区别？",
            answer: "两栏布局带有明显的侧边信息栏，适合一页高密度展示；左右结构整体视觉更通透均衡，多页延展也同样自然。",
          },
          {
            question: "可以把已有的 PDF 简历导入这套模板吗？",
            answer: "可以。在“导入简历”中上传已有 PDF 或 Markdown，AI 会提取结构化内容，一键套用任意模板重新排版。",
          },
          {
            question: "支持导出 Word 吗？",
            answer: "正式投递最推荐直接导出高清 PDF（防止不同电脑打开 Word 字体错乱）；同时也支持导出 Markdown 和 JSON 方便随时归档和再次编辑。",
          },
        ],
      },
      en: {
        name: "Left-Right Split Resume Template",
        tagline: "Balanced structured layout combining executive clarity with clean scanning",
        seoTitle: "Free Left-Right Resume Template Online (Clean PDF Export)",
        seoDescription:
          "Create a structured left-right resume online for free. Clear section anchors and balanced readability for project managers, analysts and engineers. No login.",
        keywords: [
          "left right resume template",
          "structured resume template free",
          "project manager resume template",
          "business resume PDF builder",
        ],
        layoutLabel: "Left-Right Split",
        atsLabel: "High ATS Compatibility",
        bestFor: ["Project Managers", "Data Analysts", "Solutions Consultants", "Senior Engineers"],
        overview: [
          "The Left-Right template creates crisp visual anchors between headings, timelines, and detailed accomplishments. It offers structured polish without the visual heaviness of dark sidebars.",
          "It scales smoothly across both one-page and two-page resumes, making it a dependable choice for mid-to-senior professionals with rich project histories.",
        ],
        highlights: [
          "Crisp visual alignment makes dates, roles, and outcomes easy to compare",
          "Clean multi-page flow for candidates with extensive work histories",
          "Full control over module naming, ordering, typography, and spacing",
          "Free local PDF, PNG, Markdown, and JSON export with zero watermarks",
        ],
        writingTips: [
          "Lead each role with a one-line scope summary followed by 3–4 impact-driven bullets.",
          "Use consistent date formatting across education, experience, and project sections.",
          "Review the live A4 preview before exporting so section headers stay paired with their content.",
        ],
        faq: [
          {
            question: "How is Left-Right different from the Modern two-column template?",
            answer: "Modern uses a distinct colored sidebar for profile and skills, while Left-Right keeps a lighter, cleaner structure that flows naturally onto multiple pages.",
          },
          {
            question: "Can I import an existing PDF or Markdown resume into this layout?",
            answer: "Yes. Use the built-in AI PDF or Markdown importer to extract your content and reformat it into this template in minutes.",
          },
          {
            question: "Is my resume stored online?",
            answer: "No. Everything stays locally in your browser unless you choose to export or sync to a local folder.",
          },
        ],
      },
    },
  },
  {
    id: "timeline",
    locales: {
      zh: {
        name: "时间线简历模板",
        tagline: "以清晰时间轴串联成长轨迹，突出晋升与连续履历",
        seoTitle: "时间线简历模板免费制作 - 经历清晰直观无水印 PDF | EasyResume 简历制作专家",
        seoDescription:
          "免费在线制作时间线风格个人简历。用简洁垂直时间轴串联教育与工作经历，突出职业成长路径与晋升节奏，免登录即可导出高清 PDF。",
        keywords: [
          "时间线简历模板",
          "时间轴简历模板",
          "社招简历模板免费",
          "职业发展简历排版",
        ],
        layoutLabel: "垂直时间轴结构",
        atsLabel: "ATS 识别率高",
        bestFor: ["3–8 年社招晋升", "技术团队负责人", "产品与业务骨干", "履历连贯的跨岗候选人"],
        overview: [
          "时间线模板用克制的垂直轴线与节点串联起每一段教育、工作与项目经历。对于有清晰职业晋升阶梯或连续大厂/标杆项目经历的候选人，时间轴能直观传递稳定成长的信号。",
          "相比花哨的图标时间轴，这套版式保持了黑白极简基调，在增加视觉记忆点的同时，完全不牺牲专业度和可读性。",
        ],
        highlights: [
          "垂直时间轴直观呈现职业成长脉络与阶段跨越",
          "克制线条设计，兼顾视觉辨识度与正式求职礼仪",
          "支持按倒序灵活拖动调整经历顺序与增删节点",
          "免费导出高清矢量 PDF，线条与文字打印同样清晰",
        ],
        writingTips: [
          "务必遵循“时间倒序”（最近一段经历写在最前面），突出当下最高含金量的角色。",
          "如果在同一家公司有过职级晋升，可以清晰标出不同阶段的职责升级与成果对比。",
          "善用内置 AI 润色功能，把平铺直叙的岗位职责改写成结果导向的成就描述。",
        ],
        faq: [
          {
            question: "应届生适合用时间线简历模板吗？",
            answer: "如果你的大学期间有 2–3 段连贯的实习或核心项目经历，用时间线模板展示成长轨迹效果非常好。",
          },
          {
            question: "经历顺序可以拖拽调整吗？",
            answer: "可以。在工作台左侧表单中支持直接拖拽排序工作、项目和教育经历，右侧预览实时同步。",
          },
          {
            question: "时间轴颜色可以改吗？",
            answer: "可以，修改主题色后时间轴节点和重点强调色会同步更新。",
          },
        ],
      },
      en: {
        name: "Timeline Resume Template",
        tagline: "A clean vertical timeline highlighting career progression and milestones",
        seoTitle: "Free Timeline Resume Template (Career Progression PDF)",
        seoDescription:
          "Build a clean timeline resume for free. Show steady career growth, promotions and milestones on a refined vertical axis, then export a watermark-free PDF.",
        keywords: [
          "timeline resume template",
          "chronological resume template free",
          "career progression resume PDF",
          "free resume builder",
        ],
        layoutLabel: "Vertical Timeline",
        atsLabel: "High ATS Compatibility",
        bestFor: ["Mid-to-Senior Professionals", "Engineering Leads", "Candidates with Promotions", "Consistent Career Tracks"],
        overview: [
          "The Timeline template connects your roles, projects, and education along a clean vertical axis. When your career tells a strong story of upward momentum or consecutive milestones, this layout makes that trajectory unmistakable at a glance.",
          "Designed with restraint rather than heavy icons, it stands out subtly in a stack of resumes while remaining polished and business-ready.",
        ],
        highlights: [
          "Subtle vertical timeline draws attention to steady progression and tenure",
          "Drag-and-drop ordering makes reverse-chronological editing effortless",
          "Custom accent colors adapt timeline nodes and section accents automatically",
          "Free local PDF, PNG, Markdown, and JSON export with zero watermarks",
        ],
        writingTips: [
          "Always list experiences in reverse chronological order so your strongest recent role leads the page.",
          "Highlight promotions or scope expansion clearly when you advanced within the same organization.",
          "Keep dates formatted consistently (e.g., May 2023 – Present) along the entire timeline.",
        ],
        faq: [
          {
            question: "Is a timeline layout suitable for formal corporate roles?",
            answer: "Yes. Our timeline uses minimalist lines and clean typography rather than flashy graphics, keeping it professional across industries.",
          },
          {
            question: "Can I reorder timeline entries easily?",
            answer: "Yes, drag and drop any experience, project, or education entry inside the editor to update the order instantly.",
          },
          {
            question: "Does exporting to PDF keep the timeline lines crisp?",
            answer: "Yes, the local PDF exporter renders clean vector text and sharp layout geometry.",
          },
        ],
      },
    },
  },
  {
    id: "elegant",
    locales: {
      zh: {
        name: "优雅精致简历模板",
        tagline: "温润典雅的细节排版，适合管理、咨询、教育与人文岗位",
        seoTitle: "优雅精致简历模板免费制作 - 高级感个人简历 PDF 导出 | EasyResume 简历制作专家",
        seoDescription:
          "免费使用优雅风格简历模板在线编辑。温润克制的排版细节与舒展字距，适合管理者、咨询顾问、学术教育、人力资源与品牌公关求职者。",
        keywords: [
          "优雅简历模板",
          "高级感简历模板",
          "管理层简历模板",
          "人力资源简历模板",
          "免费在线简历",
        ],
        layoutLabel: "典雅精致单栏",
        atsLabel: "ATS 识别率极高",
        bestFor: ["人力资源 / HRBP", "管理与战略咨询", "公关、品牌与法务", "教育与学术研究"],
        overview: [
          "优雅模板在严谨单栏的基础上，打磨了标题层级、细线分隔与段落留白，呈现出温和、专业且具信任感的气质。它不像极客风格那样冷硬，也不会像创意海报那样轻浮。",
          "对于注重沟通素养、审美细节与专业背书的岗位（如 HR、品牌公关、咨询顾问、高校与科研机构），这套版式能精准传递你的从容与可靠。",
        ],
        highlights: [
          "精致的排版细节与柔和层次，传递沉稳可信赖的职业形象",
          "支持论文发表、荣誉证书、语言与专业技能完整模块",
          "单栏自然文本流，兼顾优雅视觉与高 ATS 通过率",
          "支持一键中英文切换，轻松准备双语投递版本",
        ],
        writingTips: [
          "适合搭配深墨灰、酒红或深海军蓝作为点缀色，提升整体高级感。",
          "学术、教育或法务类简历可开启“论文发表 / 资格证书”模块集中展示背书。",
          "使用内置语法检查功能，在投递前消除错别字、中英文标点混用等扣分细节。",
        ],
        faq: [
          {
            question: "优雅模板适合学术或硕士博士申请吗？",
            answer: "非常适合。EasyResume原生支持论文发表（Publications）、教育背景、科研项目与证书模块，排版简洁庄重。",
          },
          {
            question: "可以更换中文字体吗？",
            answer: "可以。工作台内置多套精选免费商用中英文字体，切换后本地 PDF 导出也会精准嵌入对应字体。",
          },
          {
            question: "需要注册会员才能保存多份简历吗？",
            answer: "不需要。你可以免费创建和管理多份不同岗位方向的简历，全部安全存储在本地。",
          },
        ],
      },
      en: {
        name: "Elegant Resume Template",
        tagline: "Refined, understated typography for leadership, consulting, and academia",
        seoTitle: "Free Elegant Resume Template (Refined PDF, No Sign-Up)",
        seoDescription:
          "Craft an elegant, polished resume online for free. Subtle dividers and refined typography tailored for consulting, HR, legal, education, and executive roles.",
        keywords: [
          "elegant resume template",
          "executive resume template free",
          "academic CV template PDF",
          "refined resume builder",
        ],
        layoutLabel: "Refined Single-Column",
        atsLabel: "Maximum ATS Compatibility",
        bestFor: ["HR & People Ops", "Strategy & Consulting", "Legal, PR & Communications", "Education & Academia"],
        overview: [
          "The Elegant template brings subtle typographic polish to a classic single-column structure. Delicate rules, balanced spacing, and calm hierarchy project confidence and seniority without distracting ornaments.",
          "It is an especially strong fit for communications, legal, consulting, leadership, and academic applications where precision and poise matter.",
        ],
        highlights: [
          "Understated dividers and poised spacing convey executive presence",
          "Includes dedicated Publications and Certifications modules for academic or licensed fields",
          "Single-column text order ensures reliable ATS scanning",
          "Free local PDF, PNG, Markdown, and JSON export with zero watermarks",
        ],
        writingTips: [
          "Pair with deep charcoal, navy, or burgundy accent colors for a timeless editorial tone.",
          "Run the built-in grammar checker before exporting to catch tense inconsistencies or typos.",
          "Keep your summary brief and focus on leadership scope, stakeholder alignment, and measurable impact.",
        ],
        faq: [
          {
            question: "Does the Elegant template support academic CVs with publications?",
            answer: "Yes. You can enable the Publications and Certifications sections directly in the module manager.",
          },
          {
            question: "Can I customize the font family?",
            answer: "Yes. Choose from curated serif and sans-serif font options that render consistently in both preview and exported PDFs.",
          },
          {
            question: "Is there any limit on how many resumes I can create?",
            answer: "No limit—create tailored versions for different roles and store them locally in your browser.",
          },
        ],
      },
    },
  },
  {
    id: "creative",
    locales: {
      zh: {
        name: "创意个性简历模板",
        tagline: "灵动错落布局，在众多千篇一律的简历中脱颖而出",
        seoTitle: "创意简历模板免费在线制作 - 设计师与新媒体无水印 PDF | EasyResume 简历制作专家",
        seoDescription:
          "免费使用创意风格个人简历模板在线制作。视觉错落有致、鲜活有记忆点，适合设计师、内容创作者、新媒体运营与创意策划，支持高清 PDF 导出。",
        keywords: [
          "创意简历模板",
          "设计师简历模板免费",
          "新媒体运营简历模板",
          "个性简历制作",
        ],
        layoutLabel: "视觉错落创意版式",
        atsLabel: "高（清晰文本导出）",
        bestFor: ["视觉 / 品牌设计师", "新媒体与内容运营", "创意策划与广告", "初创团队核心成员"],
        overview: [
          "创意模板打破刻板的传统表单样式，用更有节奏感的视觉错落和鲜明层次展现候选人的表达欲与审美品位。当 HR 一天浏览上百份雷同简历时，这套版式能自然抓住注意力。",
          "在保留个性的同时，它依然严格遵守 A4 打印边界和清晰阅读逻辑，确保“好看”与“好读”兼得。",
        ],
        highlights: [
          "错落有致的现代视觉节奏，第一眼即建立差异化记忆",
          "支持自定义主题色、头像展示与作品集链接突出展示",
          "适合同时导出 PDF 正式投递与 PNG 长图发微信/小红书求职",
          "所有编辑完全免费无水印，随时调整随时导出",
        ],
        writingTips: [
          "在基本信息栏直接放上作品集、Behance、Dribbble、GitHub 或个人主页链接。",
          "多写代表性案例的数据表现（如曝光量、转化率、落地项目数），让创意与商业结果结合。",
          "导出高清 PNG 长图功能非常适合直接通过微信或社交平台发给内推人预览。",
        ],
        faq: [
          {
            question: "创意模板可以导出高清长图吗？",
            answer: "可以。除了标准 PDF，EasyResume还支持一键导出高清 PNG 长图，方便在手机端或微信直接查看。",
          },
          {
            question: "可以在简历中插入作品集链接吗？",
            answer: "可以。基本信息栏和富文本项目描述均支持添加可点击链接，导出 PDF 后链接依然可点击。",
          },
          {
            question: "如果同时要投递大厂和创意工作室怎么办？",
            answer: "建议复制一份简历：投递大厂用经典/极简模板，投递设计或创意工作室直接一键切换为创意或画报模板。",
          },
        ],
      },
      en: {
        name: "Creative Resume Template",
        tagline: "Expressive, dynamic composition designed to stand out memorably",
        seoTitle: "Free Creative Resume Template Online (Designers & Creatives)",
        seoDescription:
          "Build a standout creative resume for free. Dynamic visual rhythm for designers, marketers, content creators and startups. Export PDF or PNG with no login.",
        keywords: [
          "creative resume template",
          "designer resume template free",
          "modern creative CV PDF",
          "free online resume maker",
        ],
        layoutLabel: "Dynamic Creative Layout",
        atsLabel: "Good (Clean Selectable Text)",
        bestFor: ["Brand & Visual Designers", "Content & Social Marketers", "Creative Strategists", "Startup Builders"],
        overview: [
          "The Creative template breaks away from rigid boilerplate formatting with lively visual pacing and distinct section emphasis—helping your resume stand out immediately in creative and startup hiring pipelines.",
          "Despite its expressive personality, every element remains anchored to clean A4 margins and readable typography so hiring teams can scan your work effortlessly.",
        ],
        highlights: [
          "Distinct visual rhythm that immediately differentiates your application",
          "Clickable portfolio, Dribbble, Behance, or personal website links preserved in PDF",
          "Export both crisp PDF for applications and PNG images for quick sharing",
          "100% free with zero watermarks and instant template switching",
        ],
        writingTips: [
          "Put your portfolio or personal website front and center in the header.",
          "Pair creative projects with tangible outcomes—campaign reach, conversion lifts, or design system adoption.",
          "Choose a deliberate accent color that echoes your personal brand without lowering contrast.",
        ],
        faq: [
          {
            question: "Are links in my Creative resume clickable in the exported PDF?",
            answer: "Yes. Portfolio URLs and links added in the editor remain clickable in exported PDF files.",
          },
          {
            question: "Can I export as an image as well as PDF?",
            answer: "Yes. EasyResume supports PDF, long PNG image, Markdown, and JSON exports.",
          },
          {
            question: "Is it free to customize colors and spacing?",
            answer: "Yes, every customization feature in EasyResume is completely free without sign-up.",
          },
        ],
      },
    },
  },
  {
    id: "editorial",
    locales: {
      zh: {
        name: "画报风 Editorial 简历模板",
        tagline: "杂志级衬线与无衬线混排，附带精致侧边时光轴",
        seoTitle: "画报风 Editorial 简历模板免费制作 - 杂志级排版 PDF | EasyResume 简历制作专家",
        seoDescription:
          "免费使用画报风 Editorial 简历模板在线编辑。杂志级大标题、衬线与无衬线精致对比与专属侧边时光轴，让你的履历像精选人物专访般出众。",
        keywords: [
          "画报风简历模板",
          "杂志风简历模板",
          "Editorial简历模板",
          "高颜值简历模板免费",
        ],
        layoutLabel: "画报杂志排版 + 侧边轴",
        atsLabel: "高（矢量文本导出）",
        bestFor: ["品牌与内容总监", "产品设计师 / UX", "媒体、出版与时尚", "独立创作者与资深专家"],
        overview: [
          "Editorial 画报风模板从经典印刷杂志与人物专访版面中汲取灵感：大字号标题定调气质，精巧的字重对比与侧边时间线索引导视线自然流动，整体呈现出极高的平面设计完成度。",
          "无论你身处设计、品牌、内容、建筑、时尚还是追求极致品位的科技团队，这套模板都能在打开 PDF 的第一秒传递出专业且独特的个人审美。",
        ],
        highlights: [
          "杂志级版面节奏与大标题气场，辨识度拉满",
          "专属侧边时间线与精致分隔细节，层次丰富而不凌乱",
          "专为高分辨率屏幕与 A4 纸质打印双重打磨",
          "无需懂排版软件（InDesign / Figma），填完内容即享画报级成稿",
        ],
        writingTips: [
          "画报风非常注重文字节奏，建议用简短有力的个人定位副标题概括核心专长。",
          "尽量保持每段描述字数均衡，避免某一个模块过长打破画报的呼吸感。",
          "黑白灰主调最能体现 Editorial 气质，也可微调主题色适配目标行业。",
        ],
        faq: [
          {
            question: "不会 Figma 或 InDesign 也能做出画报级简历吗？",
            answer: "完全可以。你只需要像填表一样输入文字，EasyResume会自动完成字号对比、对齐和留白计算，实时预览并一键导出 PDF。",
          },
          {
            question: "画报风模板导出 PDF 会丢失字体效果吗？",
            answer: "不会。本地 PDF 导出引擎会严格加载模板对应的字体样式，确保下载文件与页面预览高度一致。",
          },
          {
            question: "支持中英文两套版式吗？",
            answer: "支持。中英文环境下都会自动匹配更舒适的字距与行高，海外投递同样惊艳。",
          },
        ],
      },
      en: {
        name: "Editorial Magazine Resume Template",
        tagline: "Editorial serif display headings paired with a refined side timeline",
        seoTitle: "Free Editorial Resume Template Online (Magazine-Style PDF)",
        seoDescription:
          "Create a luxury editorial-style resume for free. Magazine-inspired serif and sans-serif contrast with a clean side timeline, and a crisp PDF export.",
        keywords: [
          "editorial resume template",
          "magazine style resume template",
          "luxury modern CV PDF",
          "design resume builder free",
        ],
        layoutLabel: "Editorial + Side Timeline",
        atsLabel: "Good (Vector Text PDF)",
        bestFor: ["Brand & Creative Directors", "Product / UX Designers", "Media, Fashion & Publishing", "Senior Specialists"],
        overview: [
          "Inspired by print magazines and editorial monographs, the Editorial template contrasts expressive display typography with crisp narrow body text and a clean side timeline.",
          "You get publication-grade graphic design without wrestling with InDesign or Figma—simply write your story and export a print-ready PDF.",
        ],
        highlights: [
          "Magazine-inspired hierarchy with striking serif/sans-serif pairing",
          "Integrated side timeline anchors experience chronologically",
          "Print-sharp A4 layout without needing design software",
          "Free local PDF, PNG, Markdown, and JSON export with zero watermarks",
        ],
        writingTips: [
          "Write a tight, confident title beneath your name to anchor the editorial masthead.",
          "Balance bullet lengths across roles so the editorial rhythm stays crisp.",
          "Monochrome black-and-white maximizes the editorial aesthetic, though subtle accents also work well.",
        ],
        faq: [
          {
            question: "Do I need design skills to use the Editorial template?",
            answer: "Not at all. Type your resume content in the structured editor and EasyResume handles all alignment, contrast, and spacing automatically.",
          },
          {
            question: "Will the fonts stay consistent in the exported PDF?",
            answer: "Yes. Our local PDF exporter embeds matching typography so your downloaded PDF looks just like the live preview.",
          },
          {
            question: "Is the Editorial template free?",
            answer: "Yes, all 9 templates—including Editorial—are 100% free with no watermarks or registration.",
          },
        ],
      },
    },
  },
  {
    id: "swiss",
    locales: {
      zh: {
        name: "瑞士美学 Swiss 简历模板",
        tagline: "包豪斯与瑞士国际主义网格，理性、锋利、极具现代感",
        seoTitle: "瑞士美学 Swiss 简历模板免费制作 - 国际主义网格排版 PDF | EasyResume 简历制作专家",
        seoDescription:
          "免费使用瑞士国际主义风格简历模板在线编辑。鲜明字重对比、严谨网格秩序与几何色块点缀，适合架构师、设计师、工程师与国际求职者。",
        keywords: [
          "瑞士风格简历模板",
          "包豪斯简历模板",
          "程序员高颜值简历",
          "网格排版简历模板",
        ],
        layoutLabel: "瑞士国际主义网格",
        atsLabel: "ATS 识别率高",
        bestFor: ["前端 / 架构工程师", "建筑与工业设计", "产品与设计系统", "欧洲及国际岗位"],
        overview: [
          "瑞士美学模板致敬瑞士国际主义平面设计风格（Swiss Style）：强字重对比、严谨网格对齐、克制的几何色块点缀，摒弃一切多余装饰，用绝对的理性秩序塑造极强专业气场。",
          "它深受工程师、设计师、建筑师和重视逻辑与工程美学的团队喜爱，既克制理性，又在视觉上让人过目难忘。",
        ],
        highlights: [
          "鲜明的字重对比与严格网格对齐，极具理性与高级感",
          "几何色块点缀支持一键自定义主题色，轻松控制风格温度",
          "清晰分区让技术栈、核心成果与教育经历一目了然",
          "免登录免费使用，导出矢量 PDF 清晰锐利无水印",
        ],
        writingTips: [
          "工程师可以将核心技术栈按熟练度或领域（前端 / 后端 / 基础设施）分组列出，与网格排版相得益彰。",
          "使用简练的动词开头和明确的数字结果，契合瑞士风格的干脆利落。",
          "可尝试搭配深靛蓝、瑞士红或纯黑作为几何点缀色。",
        ],
        faq: [
          {
            question: "瑞士美学模板适合程序员投递吗？",
            answer: "非常适合。很多前端、全栈、客户端与设计系统工程师都非常偏爱这种理性、克制且有品位的网格风格。",
          },
          {
            question: "如何调整页面边距让内容刚好占满一页？",
            answer: "在工作台右侧打开排版设置，可以实时微调页边距、模块间距、段落间距和正文字号。",
          },
          {
            question: "支持导入我的 Markdown 简历直接渲染成瑞士模板吗？",
            answer: "支持。导入 Markdown 后点击一键切换模板，几秒钟就能得到瑞士网格风格的 PDF 简历。",
          },
        ],
      },
      en: {
        name: "Swiss Grid Resume Template",
        tagline: "International Typographic Style with bold weight contrast and rational grid order",
        seoTitle: "Free Swiss Style Resume Template Online (Bauhaus Grid PDF)",
        seoDescription:
          "Build a sharp Swiss-style grid resume for free. Bold typographic contrast, structured geometry and crisp local PDF export with no sign-up or watermarks.",
        keywords: [
          "swiss style resume template",
          "bauhaus resume template",
          "grid resume template PDF",
          "developer modern resume free",
        ],
        layoutLabel: "Swiss International Grid",
        atsLabel: "High ATS Compatibility",
        bestFor: ["Frontend & Systems Engineers", "Industrial & Architectural Designers", "Design Systems & Product", "European & Global Roles"],
        overview: [
          "Rooted in the International Typographic Style, the Swiss template uses bold weight contrast, disciplined grid alignment, and crisp geometric accents to radiate precision and clarity.",
          "It is a favorite among engineers, architects, and product builders who appreciate rational structure and unmistakable modern polish.",
        ],
        highlights: [
          "Bold typographic hierarchy grounded in a disciplined grid",
          "Subtle geometric accent block adapts cleanly to your chosen theme color",
          "Effortless scanning for technical skills, projects, and impact metrics",
          "Free local PDF, PNG, Markdown, and JSON export with zero watermarks",
        ],
        writingTips: [
          "Group technical skills cleanly by category (Languages, Frameworks, Infrastructure) to echo the grid order.",
          "Keep copy punchy and direct—short, metric-backed lines look sharpest in Swiss typography.",
          "Try deep slate, pure black, or classic Swiss red as your accent color.",
        ],
        faq: [
          {
            question: "Is the Swiss template good for software engineering applications?",
            answer: "Yes. Engineers and technical leaders love its clean grid discipline and readable hierarchy.",
          },
          {
            question: "Can I import my existing Markdown resume into the Swiss template?",
            answer: "Yes. Paste or upload your Markdown resume, confirm the structured fields, and switch to Swiss in one click.",
          },
          {
            question: "Are there any watermarks or paywalls?",
            answer: "Never. Everything exports cleanly and locally for free.",
          },
        ],
      },
    },
  },
];

export const FEATURE_SEO_CATALOG: FeatureSeoEntry[] = [
  {
    slug: "markdown-to-resume",
    ctaHref: "/app/dashboard/resumes?action=import",
    secondaryCtaHref: (locale) => `/${locale}/templates`,
    relatedTemplates: ["classic", "minimalist", "swiss"],
    locales: {
      zh: {
        badge: "Markdown 工作流",
        title: "Markdown 在线转 PDF 简历",
        seoTitle: "Markdown 转简历工具免费在线版 - 一键生成高颜值 PDF 简历 | EasyResume 简历制作专家",
        seoDescription:
          "下载 Markdown 简历样例，配置 AI 模型后导入 .md 文件，核对工作和项目经历，切换简历模板并免费导出无水印 A4 PDF。",
        keywords: [
          "Markdown转简历",
          "Markdown写简历",
          "Markdown转PDF简历",
          "程序员简历工具",
          "免费在线简历制作",
        ],
        lead: "习惯用 Markdown 维护履历，却苦于 CSS 打印调分页、换模板麻烦？直接粘贴或上传你的 .md 文件，几秒钟变成排版考究、支持 9 套模板随时切换的正式 PDF 简历。",
        ctaLabel: "立即导入 Markdown",
        secondaryCtaLabel: "浏览 9 套简历模板",
        highlights: [
          {
            title: "直接上传 .md 或粘贴正文",
            detail: "支持 UTF-8 编码的 .md / .markdown 文件（最高 128 KB），无需把内容改成特定死板语法。",
          },
          {
            title: "AI 智能映射标准简历字段",
            detail: "自动拆分基本信息、教育背景、工作经历、项目经历、技能清单与论文发表，导入前可逐项核对确认。",
          },
          {
            title: "9 套版式一键切换，告别手调 CSS",
            detail: "从经典单栏、极简留白到画报风、瑞士网格，随时切换并实时调节字号与页边距。",
          },
          {
            title: "双向兼容，随时导回 Markdown",
            detail: "不仅支持导入，也支持将修改后的简历重新导出为结构清晰的 Markdown 或 JSON，方便放进 Git 仓库版本管理。",
          },
        ],
        steps: [
          {
            title: "打开导入弹窗，选择 Markdown 导入",
            detail: "点击上方“立即导入 Markdown”，直接拖入本地 .md 文件或粘贴你的简历正文。",
          },
          {
            title: "预览并核对 AI 识别的结构化字段",
            detail: "系统会将你的教育、工作、项目和技能自动归类，你可以先检查每一栏内容是否完整准确。",
          },
          {
            title: "自由切换 9 套模板与细节样式",
            detail: "进入工作台后即可一键切换不同排版风格，按需微调字体、主题色与段落间距。",
          },
          {
            title: "本地一键导出高清无水印 PDF",
            detail: "点击导出即可在浏览器本地生成可复制文本的矢量 PDF，也可同步导出 Markdown / JSON 备份。",
          },
        ],
        faq: [
          {
            question: "我的 Markdown 简历必须遵守固定模板语法吗？",
            answer: "不需要。只要是正常按标题和列表书写的 Markdown 简历，AI 会自动理解上下文并归类到对应简历模块中。",
          },
          {
            question: "导出后的简历还能转回 Markdown 吗？",
            answer: "可以。在工作台导出菜单中支持一键导出 Markdown、JSON、PNG 长图和 PDF，方便程序员持续用 Git 管理简历版本。",
          },
          {
            question: "Markdown 转 PDF 简历免费吗？",
            answer: "EasyResume编辑器和 PDF 导出完全免费且无需注册；AI 识别导入可使用你自己配置的任意兼容模型服务商。",
          },
        ],
      },
      en: {
        badge: "Markdown Workflow",
        title: "Markdown to PDF Resume Builder",
        seoTitle: "Free Markdown to Resume PDF Converter Online (9 Templates)",
        seoDescription:
          "Import your Markdown resume into EasyResume, structure sections automatically with AI, switch across 9 templates, and export watermark-free A4 PDFs.",
        keywords: [
          "markdown to resume",
          "markdown resume PDF converter",
          "developer resume builder",
          "free online resume maker",
        ],
        lead: "Love maintaining your resume in Markdown and Git, but tired of fighting print CSS and page breaks? Paste or upload your .md file and turn it into a polished, template-ready PDF in seconds.",
        ctaLabel: "Import Markdown Now",
        secondaryCtaLabel: "Browse 9 Templates",
        highlights: [
          {
            title: "Upload .md Files or Paste Directly",
            detail: "Supports UTF-8 .md / .markdown files up to 128 KB with no rigid proprietary syntax required.",
          },
          {
            title: "Structured AI Field Mapping",
            detail: "Automatically maps profile info, education, experience, projects, skills, and publications—with a full review step before creating.",
          },
          {
            title: "Instant Switching Across 9 Layouts",
            detail: "Switch between Classic, Minimalist, Editorial, Swiss, and more without rewriting a line of CSS.",
          },
          {
            title: "Round-Trip Markdown & JSON Export",
            detail: "Export your refined resume right back to clean Markdown or JSON anytime for Git version control.",
          },
        ],
        steps: [
          {
            title: "Open the Markdown Importer",
            detail: "Click Import Markdown Now and upload a .md file or paste your existing Markdown resume.",
          },
          {
            title: "Review Extracted Sections",
            detail: "Verify all recognized education, work history, projects, and skills before creating the resume.",
          },
          {
            title: "Choose a Template & Tune Typography",
            detail: "Pick from 9 layouts and adjust font size, line height, margins, and accent color with live A4 preview.",
          },
          {
            title: "Export Watermark-Free PDF",
            detail: "Download a crisp, selectable-text PDF locally—plus Markdown or JSON backups whenever you want.",
          },
        ],
        faq: [
          {
            question: "Does my Markdown file need to follow a strict schema?",
            answer: "No. Standard Markdown headings and bullet lists work out of the box—AI parses the structure and lets you review everything first.",
          },
          {
            question: "Can I export back to Markdown after editing?",
            answer: "Yes. EasyResume supports exporting to PDF, PNG, JSON, and clean Markdown.",
          },
          {
            question: "Is my Markdown content stored on external servers?",
            answer: "Your resumes are saved locally in your browser; when using AI import, content is sent only to the model provider you configure.",
          },
        ],
      },
    },
  },
  {
    slug: "pdf-resume-import",
    ctaHref: "/app/dashboard/resumes?action=import",
    secondaryCtaHref: (locale) => `/${locale}/templates`,
    relatedTemplates: ["classic", "editorial", "modern"],
    locales: {
      zh: {
        badge: "旧简历焕新",
        title: "导入已有 PDF 简历一键重新排版",
        seoTitle: "PDF 简历导入在线修改与重新排版 - 免费无水印导出 | EasyResume 简历制作专家",
        seoDescription:
          "用示例练习导入旧 PDF 简历，核对 AI 提取的经历、日期和技能，换成可编辑的单栏模板，再免费导出新版 PDF。",
        keywords: [
          "PDF简历导入",
          "PDF简历修改工具",
          "旧简历重新排版",
          "简历解析在线编辑",
          "免费简历制作",
        ],
        lead: "很多人的简历只剩下一份几年前导出的 PDF，改一行字都要从头复制粘贴。上传旧 PDF，快速还原成可编辑的结构化简历，马上换新排版、用 AI 润色再导出。",
        ctaLabel: "上传 PDF 开始导入",
        secondaryCtaLabel: "查看可切换的模板",
        highlights: [
          {
            title: "支持多页 PDF 视觉解析",
            detail: "最高支持 10 页、20 MB 以内的 PDF 文件，即便是复杂双栏或设计师排版也能提取核心文字。",
          },
          {
            title: "先核对再建档，修改过程透明可控",
            detail: "解析结果会先展示在确认预览页，确保姓名、公司、时间与成果无误后再生成简历。",
          },
          {
            title: "彻底告别乱码与格式错乱",
            detail: "丢掉旧文档里的奇怪缩进和不可控样式，直接用标准现代模板重新输出干净矢量 PDF。",
          },
          {
            title: "无缝衔接 AI 润色与语法检查",
            detail: "导入完成后可以立刻在工作台中逐段优化表达、修正语病并调整页边距。",
          },
        ],
        steps: [
          {
            title: "点击导入简历，选择导入 PDF",
            detail: "选择你电脑中已有的旧版 PDF 简历（无需转 Word）。",
          },
          {
            title: "视觉模型自动识别全文结构",
            detail: "系统按页读取文档，自动整理为个人信息、教育、工作经历、项目经历和技能。",
          },
          {
            title: "确认内容并套用新模板",
            detail: "核对无误后一键创建简历，在 9 套专业版式中挑选最适合目标岗位的一款。",
          },
          {
            title: "润色细节并导出新版无水印 PDF",
            detail: "更新最新一段经历，导出干净清爽的新版 PDF，同时保留 JSON 以便下次随时微调。",
          },
        ],
        faq: [
          {
            question: "扫描版或带复杂排版的 PDF 也能识别吗？",
            answer: "可以。EasyResume的 PDF 导入基于视觉模型按页解析，比传统纯文本提取更能适应复杂分栏和特殊字体。",
          },
          {
            question: "导入 PDF 会保留原来的排版和照片吗？",
            answer: "为了彻底解决旧排版错乱问题，导入只提取干净的结构化正文内容并套用新模板；如有需要可在编辑器中重新上传高清头像。",
          },
          {
            question: "导入功能安全吗？文件会被保存吗？",
            answer: "导入时，PDF 页面会发送给你配置的模型服务商处理。确认后创建的可编辑简历保存在当前浏览器。",
          },
        ],
      },
      en: {
        badge: "Refresh Existing Resumes",
        title: "Import Your Existing PDF Resume & Redesign Instantly",
        seoTitle: "Import PDF Resume & Reformat Online Free (No Sign-Up)",
        seoDescription:
          "Upload an old PDF resume instead of starting over. Extract work, education and project sections with AI, switch templates, and export a clean PDF for free.",
        keywords: [
          "import PDF resume",
          "reformat PDF resume online",
          "PDF resume parser editor",
          "edit PDF resume free",
        ],
        lead: "Only have an outdated PDF from two years ago and dread copying every line by hand? Upload your existing PDF, turn it into clean editable sections, switch templates, and export a fresh PDF in minutes.",
        ctaLabel: "Import PDF Resume",
        secondaryCtaLabel: "Explore 9 Templates",
        highlights: [
          {
            title: "Vision-Powered Multi-Page Extraction",
            detail: "Supports PDFs up to 10 pages and 20 MB—handling complex columns and custom layouts cleanly.",
          },
          {
            title: "Full Review Before Creation",
            detail: "Inspect extracted names, dates, roles, and bullets before generating your editable resume.",
          },
          {
            title: "Leave Broken Formatting Behind",
            detail: "Discard messy spacing and outdated styling by pouring your clean content into 9 crisp templates.",
          },
          {
            title: "Polish & Update in Place",
            detail: "Add your latest role, run AI polish or grammar checks, and download a brand-new watermark-free PDF.",
          },
        ],
        steps: [
          {
            title: "Open Import & Select PDF",
            detail: "Upload your existing PDF resume directly—no Word conversion needed.",
          },
          {
            title: "Extract Structured Content",
            detail: "Your configured vision model reads each page and maps details into clean resume sections.",
          },
          {
            title: "Confirm & Pick a New Layout",
            detail: "Review the parsed text, create the resume, and test different layouts with live preview.",
          },
          {
            title: "Export Fresh PDF & JSON Backup",
            detail: "Download your updated vector PDF and save a JSON backup so future edits take seconds.",
          },
        ],
        faq: [
          {
            question: "Can it parse two-column or heavily styled PDFs?",
            answer: "Yes. Because pages are analyzed visually with a vision model, multi-column layouts and custom fonts are extracted much more reliably than plain text scrapers.",
          },
          {
            question: "Will my uploaded PDF be stored on your server?",
            answer: "No. Resumes are stored locally in your browser and never persisted on our servers.",
          },
          {
            question: "What file size limits apply to PDF import?",
            answer: "You can import PDF resumes up to 10 pages and 20 MB.",
          },
        ],
      },
    },
  },
  {
    slug: "ai-resume-optimizer",
    ctaHref: "/app/dashboard/resumes?action=create",
    secondaryCtaHref: (locale) => `/${locale}/guides/star-method-resume`,
    relatedTemplates: ["classic", "minimalist", "timeline"],
    locales: {
      zh: {
        badge: "AI 辅助写作",
        title: "AI 简历润色与语法检查",
        seoTitle: "AI 简历润色与语法检查工具 - 免费在线优化工作经历表达 | EasyResume 简历制作专家",
        seoDescription:
          "用 AI 帮你的简历把“流水账”改写成高转化率的工作成果。支持逐段流式 AI 润色、全文语法纠错与自由配置 OpenAI / Gemini / Anthropic / DeepSeek 模型，每条建议由你亲自确认。",
        keywords: [
          "AI简历润色",
          "AI优化简历",
          "简历语法检查",
          "AI写简历工具",
          "简历项目经历润色",
        ],
        lead: "很多简历不是没实力，而是写成了“负责日常开发、协助推进项目”的流水账。EasyResume内置逐段 AI 润色与全文语法纠错，帮你提炼重点、增强专业表达，同时保留你的真实语气。",
        ctaLabel: "开始用 AI 优化简历",
        secondaryCtaLabel: "阅读 STAR 法则写作指南",
        highlights: [
          {
            title: "聚焦单条经历，告别胡编乱造",
            detail: "针对你选中的具体工作或项目段落进行润色，帮你提炼逻辑与动词表达，而不是凭空捏造虚构数据。",
          },
          {
            title: "全文语法与用词错别字检查",
            detail: "自动定位错别字（如“独力/独立”）、中英文标点混用、英文时态不统一等细节问题并一键定位。",
          },
          {
            title: "自由接入你偏好的大模型",
            detail: "支持 OpenAI 兼容接口、Gemini、Anthropic 等多种服务商，密钥仅保存在本地浏览器，不经过第三方留存。",
          },
          {
            title: "逐条审阅，修改权完全归你",
            detail: "AI 只给出对比建议，是否采纳由你一键确认，确保简历里的每一句话面试时你都能讲透。",
          },
        ],
        steps: [
          {
            title: "先写下真实初稿或导入旧简历",
            detail: "不用纠结措辞，先把自己做过的事和关键数据如实写进工作或项目经历。",
          },
          {
            title: "配置你喜欢的 AI 模型服务商",
            detail: "在 AI 设置中填入你的 API Key 或兼容服务地址，支持一键连通性测试。",
          },
          {
            title: "点击 AI 润色与全文语法检查",
            detail: "实时查看流式改写建议和逐句语法提醒，对比原文择优采纳。",
          },
          {
            title: "实时预览并导出投递版 PDF",
            detail: "确认一页版面整洁紧凑，免费导出无水印 PDF 立即投递。",
          },
        ],
        faq: [
          {
            question: "AI 润色会把我的经历改得太假或编造数据吗？",
            answer: "不会自动覆盖你的原文。每次润色都会以对照建议形式呈现，你可以只采纳表达更精准的部分，保持 100% 真实可信。",
          },
          {
            question: "支持哪些 AI 模型？",
            answer: "支持 OpenAI 协议（含 DeepSeek、中转服务等）、Google Gemini、Anthropic Claude 等主流接口，可按文本润色和 PDF 解析分别指定模型。",
          },
          {
            question: "我的 API Key 会泄露吗？",
            answer: "你的 API Key 仅存储在你自己的浏览器本地存储中，服务端不会持久化保存你的任何凭证。",
          },
        ],
      },
      en: {
        badge: "AI Writing Assistant",
        title: "AI Resume Polish & Grammar Checker",
        seoTitle: "AI Resume Polish & Grammar Checker (Bring Your Own Model)",
        seoDescription:
          "Turn vague resume bullets into crisp, impact-driven statements with AI polish and full-resume grammar checks. Bring your own model and stay in control.",
        keywords: [
          "AI resume optimizer",
          "AI resume bullet polish",
          "resume grammar checker",
          "AI resume editor free",
        ],
        lead: "Great candidates often undersell themselves with vague task lists. EasyResume combines focused AI bullet polishing with full-resume grammar checks—helping your writing read sharper while staying 100% true to your voice.",
        ctaLabel: "Optimize Your Resume Now",
        secondaryCtaLabel: "Read the STAR Method Guide",
        highlights: [
          {
            title: "Targeted Section Polish, Zero Fabrication",
            detail: "Stream crisp rewrites for the exact experience or project bullet you select—strengthening clarity and action verbs without inventing fake numbers.",
          },
          {
            title: "Full-Resume Grammar & Tense Check",
            detail: "Catch typos, mixed verb tenses, awkward phrasing, and punctuation inconsistencies across your entire resume before recruiters see them.",
          },
          {
            title: "Bring Your Own AI Provider",
            detail: "Works with OpenAI-compatible APIs, Google Gemini, and Anthropic Claude. Credentials stay only in your browser.",
          },
          {
            title: "Approve Every Change Yourself",
            detail: "Review every suggestion side by side and accept only what sounds authentically like you.",
          },
        ],
        steps: [
          {
            title: "Draft Your Real Experience First",
            detail: "Write down what you built, owned, and achieved—or import your existing PDF or Markdown resume.",
          },
          {
            title: "Connect Your Preferred AI Model",
            detail: "Choose your model provider in AI Settings and verify the connection with one click.",
          },
          {
            title: "Run AI Polish & Grammar Check",
            detail: "Tighten verbose bullets and fix grammar or tense issues directly inside the editor.",
          },
          {
            title: "Preview & Export Clean PDF",
            detail: "Verify A4 page fit and download your polished, watermark-free PDF.",
          },
        ],
        faq: [
          {
            question: "Which AI models are supported?",
            answer: "You can connect OpenAI-compatible endpoints, Google Gemini, and Anthropic Claude—and assign separate models for text polishing and PDF import.",
          },
          {
            question: "Does EasyResume store my API key on a server?",
            answer: "No. API keys are saved strictly in your browser storage and never stored server-side.",
          },
          {
            question: "Can I use EasyResume without AI?",
            answer: "Absolutely. All editing, templates, local backup, and PDF/PNG/Markdown/JSON exports work completely standalone without configuring any AI key.",
          },
        ],
      },
    },
  },
  {
    slug: "free-no-login-resume",
    ctaHref: "/app/dashboard/resumes?action=create",
    secondaryCtaHref: (locale) => `/${locale}/templates`,
    relatedTemplates: ["classic", "minimalist", "modern"],
    locales: {
      zh: {
        badge: "免费 · 免登录 · 隐私优先",
        title: "真正免费、免登录、无水印的在线简历制作工具",
        seoTitle: "免费在线简历制作工具 - 免登录不收费无水印 PDF 导出 | EasyResume 简历制作专家",
        seoDescription:
          "无需注册即可在浏览器本地制作简历并导出无水印 PDF。清理浏览器或换电脑前，可导出 JSON 备份，导入后继续编辑。",
        keywords: [
          "免费在线简历制作",
          "免登录简历网站",
          "无水印简历模板",
          "不收费的简历网站",
          "隐私安全简历编辑器",
        ],
        lead: "打开浏览器即可制作简历，草稿默认保存在本地。编辑和无水印 PDF 导出无需注册，也可以导出 JSON 备份，换电脑后继续编辑。",
        ctaLabel: "免登录立即开始制作",
        secondaryCtaLabel: "先逛逛 9 套免费模板",
        highlights: [
          {
            title: "打开即写，零注册零手机验证",
            detail: "不需要微信扫码、不需要绑定手机号，进入工作台第一秒就可以直接写简历。",
          },
          {
            title: "导出 PDF 零套路、零水印",
            detail: "全部 9 套模板均支持浏览器本地免费导出高清矢量 PDF、系统打印、PNG 长图、Markdown 和 JSON。",
          },
          {
            title: "本地优先存储 + 可选本地文件夹同步",
            detail: "简历默认存在当前浏览器中，避免个人隐私（电话、住址、履历）被上传滥用；还能一键同步到本机文件夹长期备份。",
          },
          {
            title: "数据随时带走，绝不锁死用户",
            detail: "支持随时导出完整 JSON 配置文件，换一台电脑导入即可无缝继续编辑。",
          },
        ],
        steps: [
          {
            title: "无需登录，直接点击开始制作",
            detail: "打开工作台即可新建空白简历，或从内置示例快速修改。",
          },
          {
            title: "边写边看实时 A4 排版预览",
            detail: "左侧填内容，右侧即时查看最终打印与投递效果，支持 9 套模板随时切换。",
          },
          {
            title: "可选配置本地备份文件夹",
            detail: "担心清理浏览器缓存？在设置里选一个本机文件夹，每次保存自动同步落盘。",
          },
          {
            title: "免费导出无水印 PDF 投递",
            detail: "一秒下载正式投递版 PDF，不弹付费框，不留任何推广水印。",
          },
        ],
        faq: [
          {
            question: "真的写完导出 PDF 不收费、不加水印吗？",
            answer: "是的。全部 9 套简历模板、字体调整、实时预览与本地 PDF / PNG / Markdown / JSON 导出完全免费且无任何水印。",
          },
          {
            question: "不登录的话，下次打开我写的简历还在吗？",
            answer: "在。只要使用同一台电脑的同一个浏览器且未清空站点数据，简历会自动保存在本地；更推荐同时导出 JSON 或配置本地文件夹同步以防误清缓存。",
          },
          {
            question: "换了电脑怎么继续编辑我的简历？",
            answer: "在旧电脑上导出 .json 备份文件，传到新电脑后点击“导入简历 → 导入 JSON”即可 100% 恢复所有内容和排版设置。",
          },
        ],
      },
      en: {
        badge: "Free · No Sign-Up · Privacy-First",
        title: "Truly Free, No-Sign-Up Online Resume Builder",
        seoTitle: "Free Online Resume Builder (No Sign-Up, No Watermark PDF)",
        seoDescription:
          "EasyResume is completely free, requires no account, stores data locally, and exports clean watermark-free PDFs. No paywall at download.",
        keywords: [
          "free online resume builder no sign up",
          "resume builder without paywall",
          "no watermark PDF resume maker",
          "privacy first resume builder",
        ],
        lead: "Too many resume websites call themselves free—until you spend an hour writing and hit a subscription paywall on export. EasyResume requires no sign-up, adds zero watermarks, and keeps your personal data strictly on your own device.",
        ctaLabel: "Start Building Without Login",
        secondaryCtaLabel: "Browse 9 Free Templates",
        highlights: [
          {
            title: "Zero Account, Zero Email Wall",
            detail: "Open the editor and start writing immediately—no registration, no verification emails, no spam.",
          },
          {
            title: "Watermark-Free PDF Export on All 9 Templates",
            detail: "Export crisp vector PDFs, browser print layouts, long PNG images, Markdown, and JSON completely free.",
          },
          {
            title: "Local-First Privacy & Folder Sync",
            detail: "Your personal contact details and career history stay in your browser—with optional sync to a local folder on your computer.",
          },
          {
            title: "Portable Data You Own Forever",
            detail: "Export a full JSON snapshot anytime and import it on another device without ever locking your data in the cloud.",
          },
        ],
        steps: [
          {
            title: "Launch Directly into the Workbench",
            detail: "No sign-up form—start from a clean template or import your existing PDF or Markdown resume.",
          },
          {
            title: "Edit with Live A4 Preview",
            detail: "See exact page breaks, typography, and spacing update as you type.",
          },
          {
            title: "Back Up Locally on Your Terms",
            detail: "Save automatically in your browser, sync to a local folder, or export a JSON backup file.",
          },
          {
            title: "Download Your Clean PDF",
            detail: "Export an application-ready, watermark-free PDF in one click.",
          },
        ],
        faq: [
          {
            question: "Is there any hidden paywall when downloading PDF?",
            answer: "None at all. Every template and every export format (PDF, PNG, Markdown, JSON) is completely free with zero watermarks.",
          },
          {
            question: "Will my resume still be there if I close the tab?",
            answer: "Yes. Your work is saved automatically in your browser's local storage. For long-term safety across devices, export a JSON backup or enable local folder sync.",
          },
          {
            question: "How do I move my resume to another computer?",
            answer: "Export your resume as JSON on the first computer, then use Import JSON on the second device to restore every word and style setting.",
          },
        ],
      },
    },
  },
];

export const GUIDE_SEO_CATALOG: GuideSeoEntry[] = [
  {
    slug: "ats-resume-guide",
    updatedAt: "2026-11-24",
    recommendedTemplates: ["classic", "minimalist", "elegant"],
    locales: {
      zh: {
        category: "简历避坑",
        readingMinutes: 5,
        title: "ATS 简历筛选系统避坑指南：怎么排版才不会被机器误杀？",
        seoTitle: "ATS 简历筛选避坑指南：简历排版与关键词优化全攻略 | EasyResume 简历制作专家",
        seoDescription:
          "为什么投了很多大厂和外企简历却石沉大海？深度拆解 ATS 简历解析系统的工作原理、版式避坑清单、PDF 文本流检查方法与高匹配度关键词写作技巧。",
        keywords: [
          "ATS简历指南",
          "ATS简历模板",
          "简历筛选系统",
          "简历不被刷技巧",
          "PDF简历解析",
        ],
        summary:
          "互联网大厂、外企和大型招聘平台普遍使用 ATS（候选人追踪系统）对 PDF 简历进行自动解析与关键词打分。掌握这 5 个核心原则，让你的简历同时讨好机器和 HR。",
        sections: [
          {
            heading: "一、什么是 ATS？为什么好看的简历反而容易被刷？",
            paragraphs: [
              "ATS（Applicant Tracking System）会在 HR 看到你的简历之前，先把 PDF 转换成纯文本，再抽取学校、公司、起止时间、技能和关键词。",
              "很多用 PS、Canva 或复杂表格拼出来的“海报型简历”，一旦导出成图片型 PDF 或多层嵌套文本框，解析后文字顺序会彻底错乱，甚至整页变成空白，导致优秀候选人直接倒在初筛阶段。",
            ],
          },
          {
            heading: "二、ATS 友好的 5 条黄金排版规则",
            paragraphs: [
              "想要同时兼顾美观与 100% 可解析，遵循以下版式规范最稳妥：",
            ],
            bullets: [
              "优先选择单栏结构（如EasyResume的“经典模板”或“极简模板”），阅读流严格从上到下。",
              "确保导出的是“可选中文字的矢量 PDF”，而不是整页截图拼成的图片 PDF。",
              "使用标准模块标题：教育经历、工作经历、项目经历、专业技能，避免使用晦涩的创意词代替。",
              "不要用进度条、星星或雷达图表示技能熟练度——机器读不懂四颗星代表什么，直接写清技术名词和熟练程度。",
              "日期格式全文统一（例如 2023.06 - 2026.05），便于系统准确计算工作年限。",
            ],
          },
          {
            heading: "三、如何 10 秒自测你的 PDF 简历是否 ATS 友好？",
            paragraphs: [
              "导出 PDF 后，用浏览器或系统预览打开它，按 Ctrl+A / Cmd+A 全选并复制，再粘贴到纯文本记事本里：如果文字完整、顺序自然、没有乱码和断词，就说明这份 PDF 的文本层非常健康。",
              "EasyResume的本地 PDF 导出引擎会保留真实可选中文字与可点击链接，避免“图片化 PDF”陷阱。",
            ],
          },
          {
            heading: "四、精准匹配 JD 关键词（不要盲目堆砌）",
            paragraphs: [
              "仔细阅读目标岗位 JD（职位描述），圈出反复出现的核心工具、业务领域和专业术语，将你确实具备的能力以相同术语自然写入“专业技能”和对应项目成果中。",
              "例如 JD 写的是“React / TypeScript / 性能优化”，就不要只笼统写“熟悉前端开发”，明确写出具体技术栈和解决过的性能指标。",
            ],
          },
        ],
        faq: [
          {
            question: "国内大厂也在用 ATS 吗？",
            answer: "是的。北森、Moka、飞书招聘、大厂自研校招系统都会对上传的 PDF 简历自动解析填充字段，并支持 HR 按关键词检索。",
          },
          {
            question: "双栏简历一定过不了 ATS 吗？",
            answer: "不一定。只要导出的是标准文本流 PDF 且结构干净，现代解析系统也能识别；但如果你投递外企、欧美岗位或严格的系统，单栏模板依然是最稳妥的选择。",
          },
        ],
      },
      en: {
        category: "ATS Strategy",
        readingMinutes: 5,
        title: "ATS Resume Guide: How to Format Your PDF So Scanners Read It Cleanly",
        seoTitle: "ATS Resume Guide: Formatting Rules & Keyword Tips for 2026",
        seoDescription:
          "Learn how applicant tracking systems parse PDF resumes, which formatting breaks text extraction, how to test your PDF in 10 seconds, and how to align keywords.",
        keywords: [
          "ATS resume guide",
          "ATS friendly resume formatting",
          "how to pass ATS resume",
          "PDF resume parser tips",
        ],
        summary:
          "Most mid-to-large employers rely on Applicant Tracking Systems (ATS) to parse resumes into searchable profiles. Follow these practical layout and keyword rules so both software and human recruiters read your story clearly.",
        sections: [
          {
            heading: "1. Why Pretty Resumes Sometimes Fail ATS Parsing",
            paragraphs: [
              "Before a recruiter opens your file, an ATS extracts raw text from your PDF to populate structured fields—school, employer, dates, titles, and skills.",
              "Resumes designed in graphic tools as flattened images, heavy multi-box tables, or icon-based skill bars often scramble text order or leave key sections unreadable.",
            ],
          },
          {
            heading: "2. Five Golden Rules for ATS-Friendly Formatting",
            paragraphs: [
              "You do not need an ugly plain-text document to pass ATS—just disciplined structure:",
            ],
            bullets: [
              "Favor a clean single-column layout (such as Classic, Minimalist, or Elegant) for strict corporate or US/EU hiring pipelines.",
              "Always export selectable vector text PDF—never a flattened screenshot image.",
              "Use standard section headings: Experience, Education, Projects, Skills, Certifications.",
              "Replace star ratings and progress bars with plain skill labels (e.g., Python, SQL, React).",
              "Keep date formats consistent throughout (e.g., May 2023 – Present) so tenure calculates accurately.",
            ],
          },
          {
            heading: "3. The 10-Second Copy-Paste Self-Test",
            paragraphs: [
              "Open your exported PDF, press Cmd/Ctrl+A to select all text, and paste it into a plain text editor. If every section appears in logical top-to-bottom order without garbled characters, your PDF text layer is healthy.",
            ],
          },
          {
            heading: "4. Mirror Job Description Keywords Authentically",
            paragraphs: [
              "Scan 3–5 target job postings for recurring technologies, domain concepts, and role-specific skills. Weave the ones you genuinely have into both your Skills list and your Experience bullets with concrete outcomes.",
            ],
          },
        ],
        faq: [
          {
            question: "Should I upload a PDF or DOCX for ATS?",
            answer: "Modern ATS platforms like Greenhouse, Lever, Ashby, and Workday handle clean text-based PDFs reliably while preserving your exact layout across devices.",
          },
          {
            question: "Does EasyResume export real selectable text in PDFs?",
            answer: "Yes. Our local PDF exporter outputs crisp selectable text and preserved hyperlinks rather than rasterized images.",
          },
        ],
      },
    },
  },
  {
    slug: "star-method-resume",
    updatedAt: "2026-11-24",
    recommendedTemplates: ["classic", "timeline", "left-right"],
    locales: {
      zh: {
        category: "写作方法",
        readingMinutes: 6,
        title: "STAR 法则写工作与项目经历：附真实前后改写范例",
        seoTitle: "STAR 法则写简历范例：如何把流水账改成高分项目经历 | EasyResume 简历制作专家",
        seoDescription:
          "彻底学会用 STAR 法则写简历工作经历与项目经历。包含研发、产品、运营与应届生 4 组真实改写前后对比、常用量化指标清单与高效动词表。",
        keywords: [
          "STAR法则写简历",
          "简历项目经历怎么写",
          "工作经历范例",
          "简历量化指标",
          "AI简历润色",
        ],
        summary:
          "HR 看简历只关心一件事：你过去解决过什么难题、带来了多少可验证的产出。用 STAR 法则把平淡的“职责描述”改写成有说服力的“成果证据”。",
        sections: [
          {
            heading: "一、STAR 法则的 4 个要素",
            paragraphs: [
              "STAR 并不是让你写一篇 500 字的小作文，而是在 1–2 句话里交代清楚因果逻辑：",
            ],
            bullets: [
              "S（Situation 情境）：业务背景、规模或痛点（如“面对大促期间接口超时率偏高”）。",
              "T（Task 目标）：你承担的核心任务或指标目标。",
              "A（Action 行动）：你具体采取的关键方案、技术选型或协同动作（核心篇幅放在这里）。",
              "R（Result 结果）：可量化的业务或效率产出（比例、耗时、营收、用户量、成本节省）。",
            ],
          },
          {
            heading: "二、4 组真实改写前后对比",
            paragraphs: [
              "对比一下“流水账”与“STAR 成果句”的差别：",
            ],
            bullets: [
              "【研发】原句：负责公司后台和前端页面开发，优化了系统性能。 → 改写：主导交易中心首屏加载优化，通过路由分包、图片 WebP 化与接口缓存，将 LCP 从 4.2s 降至 1.5s，移动端下单转化率提升 6.3%。",
              "【产品】原句：负责移动端支付流程改版，提升了用户体验。 → 改写：针对移动端结账跳出率高的问题，通过 12 场可用性测试重构支付链路，将操作步骤从 5 步精简至 3 步，支付成功率提升 11%。",
              "【运营】原句：运营公众号和小红书账号，写文章做活动。 → 改写：搭建小红书获客内容矩阵，聚焦求职痛点产出 28 篇系列教程，3 个月内实现自然阅读 45 万+，带动官网注册转化 3,200+。",
              "【应届生】原句：参加课程设计，做了一个校园二手交易小程序。 → 改写：作为 3 人小组负责人独立完成前端与数据库设计，上线校园二手交易平台，2 个月内服务校内 800+ 学生并促成 190 笔成交。",
            ],
          },
          {
            heading: "三、没有精确数据怎么办？4 个可量化的思路",
            paragraphs: [
              "即使你的岗位不直接背营收 KPI，依然可以从效率、规模、质量和复用度找到真实数字：",
            ],
            bullets: [
              "时间节省：把原本需要 2 小时的手动报表自动化，缩短至 5 分钟。",
              "覆盖规模：服务 5 个业务部门 / 日均处理 10 万条请求 / 维护 30+ 核心组件。",
              "稳定性与质量：线上故障率下降 40% / 自动化测试覆盖率从 20% 提升至 75%。",
              "范围与角色：主导跨 3 个团队的联合发布 / 带领 4 名实习生按期交付。",
            ],
          },
          {
            heading: "四、用EasyResume AI 润色快速打磨",
            paragraphs: [
              "在EasyResume工作台中，你可以先用最朴素的大白话把背景、动作和结果写下来，再点击段落旁的“AI 润色”，一键获得更凝练专业的 STAR 表达建议，并保留你对每一字句的最终确认权。",
            ],
          },
        ],
        faq: [
          {
            question: "每段工作经历写几条 STAR 要点最合适？",
            answer: "最近且最相关的一两段经历写 3–5 条最合适；较早或不相关的经历精简到 1–2 条即可，把篇幅留给含金量最高的部分。",
          },
          {
            question: "所有数字都必须是百分比吗？",
            answer: "不需要。绝对值（如“缩短至 1.2 秒”“服务 20 万用户”“节省 3 人天/周”）往往比脱离基数的百分比更有说服力。",
          },
        ],
      },
      en: {
        category: "Resume Writing",
        readingMinutes: 6,
        title: "How to Write STAR Method Resume Bullets (With Before & After Examples)",
        seoTitle: "STAR Method Resume Examples: Turn Duties Into Impact Bullets",
        seoDescription:
          "Master the STAR method with before-and-after resume examples for engineers, product managers, marketers and new grads—plus ways to quantify impact.",
        keywords: [
          "STAR method resume",
          "resume bullet point examples",
          "quantify resume achievements",
          "how to write work experience resume",
        ],
        summary:
          "Recruiters already know what a job title typically does—they want proof of what changed because you were there. Use a compact STAR structure to transform passive duties into compelling results.",
        sections: [
          {
            heading: "1. What STAR Means on a One-Page Resume",
            paragraphs: [
              "On a resume, STAR is not a long paragraph—it is a tight 1–2 line formula:",
            ],
            bullets: [
              "Situation & Task: Brief context or problem scale (only a few words).",
              "Action: The specific decision, technical approach, or collaboration you drove.",
              "Result: Measurable impact—speed, revenue, conversion, reliability, or hours saved.",
            ],
          },
          {
            heading: "2. Before & After Examples Across Roles",
            paragraphs: [
              "Notice how specificity and outcomes immediately elevate each line:",
            ],
            bullets: [
              "Engineering — Before: Worked on frontend performance and bug fixes. → After: Cut checkout page LCP from 4.2s to 1.5s via route code-splitting and image optimization, lifting mobile conversion by 6.3%.",
              "Product — Before: Redesigned mobile checkout flow to improve UX. → After: Simplified mobile checkout from 5 steps to 3 based on 12 usability sessions, raising completion rate by 11%.",
              "Marketing — Before: Managed social media content and campaigns. → After: Built a 28-post educational content series generating 450K organic views and 3,200 product sign-ups in 90 days.",
              "Student / New Grad — Before: Built a campus marketplace app for class. → After: Led a 3-person team to ship a campus marketplace web app used by 800+ students with 190 completed listings.",
            ],
          },
          {
            heading: "3. How to Quantify Impact When You Don't Own Revenue",
            paragraphs: [
              "You can still use honest, concrete numbers even outside sales or growth roles:",
            ],
            bullets: [
              "Time saved: Automated a weekly manual report from 2 hours down to 5 minutes.",
              "Scale handled: Supported 5 internal teams, 100K daily API calls, or 30+ reusable components.",
              "Quality improved: Reduced production incidents by 40% or raised test coverage from 20% to 75%.",
            ],
          },
        ],
        faq: [
          {
            question: "How many bullets should each role have?",
            answer: "Aim for 3–5 strong bullets for your most recent and relevant roles, and 1–2 concise bullets for older positions.",
          },
          {
            question: "Can AI help rewrite my bullets into STAR format?",
            answer: "Yes. Write your honest notes in EasyResume and click AI Polish to tighten phrasing while reviewing every change yourself.",
          },
        ],
      },
    },
  },
  {
    slug: "fresh-graduate-resume",
    updatedAt: "2026-11-24",
    recommendedTemplates: ["classic", "minimalist", "modern"],
    locales: {
      zh: {
        category: "校招攻略",
        readingMinutes: 5,
        title: "应届生 / 校招没大厂实习怎么写简历？一页高分结构示范",
        seoTitle: "应届生校招简历怎么写：没实习经历也能出彩的一页简历模板指南 | EasyResume 简历制作专家",
        seoDescription:
          "春招、秋招或实习投递时没有名企经历怎么办？手把手教你排布应届生简历模块顺序、把课程项目/竞赛/社团写出职场价值，并附适合校招的免费一页模板。",
        keywords: [
          "应届生简历怎么写",
          "校招简历模板",
          "大学生简历模板免费",
          "没实习经历怎么写简历",
          "秋招春招简历",
        ],
        summary:
          "校招面试官并不指望应届生拥有资深工作履历，他们最看重学习潜力、项目落地能力与基本功。选对模块顺序，把校园项目和竞赛讲出真实含金量，同样能拿到面试。",
        sections: [
          {
            heading: "一、应届生最稳妥的模块排列顺序",
            paragraphs: [
              "应届生简历务必严格控制在一页 A4 内，推荐按以下从高到低的优先级排布：",
            ],
            bullets: [
              "1. 基本信息（姓名、求职意向、电话、邮箱、GitHub/作品集链接；不必写政治面貌、身高体重等无关项，除非投递国企/选调生）。",
              "2. 教育经历（学校、专业、学历、时间、GPA/前 10% 排名、核心相关课程、奖学金）。",
              "3. 实习经历 / 校园项目经历（最核心版块，占整页 50% 以上篇幅）。",
              "4. 专业技能与资格证书（按熟练程度分点列清，切忌只写“熟悉 Office”）。",
              "5. 竞赛获奖 / 校园组织 / 开源贡献（挑 2–3 个最能证明潜力的亮点）。",
            ],
          },
          {
            heading: "二、没有实习经历，拿什么填满核心篇幅？",
            paragraphs: [
              "完全可以用“毕业设计、高分课程大作业、科研实验室课题、学科竞赛（互联网+、数学建模、ACM、挑战杯）、个人独立开发的网站/小程序/作品集”作为项目经历。",
              "关键在于把“我做了个作业”升级为“我像做真实产品一样解决了一个具体问题”：写清你负责的模块、选用的工具/框架、遇到的难点以及最终成果链接。",
            ],
          },
          {
            heading: "三、校招简历 4 个常见扣分雷区",
            paragraphs: [
              "避开这几个高频踩坑点，你的简历就已经超过一半竞争者：",
            ],
            bullets: [
              "把简历塞到两页且第二页只有三行——用排版间距微调，坚决压成饱满紧凑的一页。",
              "自我评价写满空话（“吃苦耐劳、抗压能力强、善于沟通”）——不如删掉或改成 2 句有事实支撑的个人标签。",
              "所有岗位投同一份简历——针对不同岗位（如研发、测试、产品）复制简历并微调技能顺序与项目侧重点。",
              "邮箱用非正式昵称或文件名叫“新建文档.pdf”——统一命名为“姓名-岗位-学校-电话.pdf”。",
            ],
          },
        ],
        faq: [
          {
            question: "GPA 不高要不要写在简历上？",
            answer: "一般建议排名在前 30% 或 GPA 3.5/4.0 以上再主动展示；如果整体 GPA 不占优势，可以突出专业核心课高分、竞赛获奖或项目产出。",
          },
          {
            question: "校招简历需要放照片吗？",
            answer: "国内校招（尤其国企、银行、管培生）通常习惯放一张干净得体的证件照或职业半身照；投递外企或部分互联网技术岗可不放。EasyResume支持一键开关头像。",
          },
        ],
      },
      en: {
        category: "New Grad & Internships",
        readingMinutes: 5,
        title: "New Grad Resume Guide: How to Stand Out With Limited Work Experience",
        seoTitle: "New Grad & Student Resume Guide (No Experience? Start Here)",
        seoDescription:
          "Applying for internships or entry-level jobs without big-name work history? Learn the ideal one-page student resume order and turn class projects into proof.",
        keywords: [
          "new grad resume guide",
          "student resume template free",
          "internship resume no experience",
          "entry level resume tips",
        ],
        summary:
          "Hiring managers for internships and entry-level roles look for potential, fundamentals, and initiative—not five years of corporate tenure. Structure your one-page resume around your strongest projects and coursework.",
        sections: [
          {
            heading: "1. The Ideal One-Page Section Order for Students",
            paragraphs: [
              "Keep your resume strictly to one A4/Letter page in this high-impact sequence:",
            ],
            bullets: [
              "Header: Name, target role, email, city, LinkedIn, and GitHub or portfolio link.",
              "Education: University, degree, expected graduation date, GPA (if 3.5+/4.0), honors, and 4–6 relevant courses.",
              "Internships & Academic Projects: The centerpiece of your page (50%+ of the space).",
              "Technical & Core Skills: Grouped cleanly by category so recruiters can scan in seconds.",
              "Leadership, Hackathons & Awards: Concise proof of initiative and teamwork.",
            ],
          },
          {
            heading: "2. Turning Class & Personal Projects Into Real Proof",
            paragraphs: [
              "Treat capstone projects, research labs, hackathon builds, and open-source contributions like real engineering or product work. Explain the problem you solved, the stack or methodology you chose, your individual contribution, and link to a live demo or repo whenever possible.",
            ],
          },
          {
            heading: "3. Four Common Student Resume Mistakes to Avoid",
            paragraphs: [
              "Fixing these quick details immediately elevates an entry-level application:",
            ],
            bullets: [
              "Spilling three lines onto a second page—tighten margins and wording to keep one crisp page.",
              "Generic objective statements filled with buzzwords instead of concrete skills and projects.",
              "Sending the exact same file to every role instead of duplicating and tailoring per track.",
              "Uploading a file named resume_final2.pdf instead of FirstName_LastName_Role.pdf.",
            ],
          },
        ],
        faq: [
          {
            question: "Should I include my GPA on a new grad resume?",
            answer: "Include your GPA if it strengthens your profile (commonly 3.5+ on a 4.0 scale or top 25%). Otherwise focus on projects, awards, and technical depth.",
          },
          {
            question: "Can I create tailored copies for different internships?",
            answer: "Yes. Duplicate your base resume in EasyResume in one click to customize skills and project emphasis for each role.",
          },
        ],
      },
    },
  },
  {
    slug: "tech-developer-resume",
    updatedAt: "2026-11-24",
    recommendedTemplates: ["classic", "swiss", "minimalist"],
    locales: {
      zh: {
        category: "技术求职",
        readingMinutes: 6,
        title: "程序员 / 软件工程师简历写作与排版实战指南",
        seoTitle: "程序员简历模板与写作指南：前端/后端/算法工程师高分简历 | EasyResume 简历制作专家",
        seoDescription:
          "专为程序员、前后端与全栈工程师整理的简历写作与排版指南：技术栈怎么分级、项目难点如何呈现、GitHub 与开源经历怎么加分，附免费单栏与瑞士风格模板。",
        keywords: [
          "程序员简历模板",
          "前端工程师简历",
          "后端开发简历怎么写",
          "软件工程师简历指南",
          "Markdown程序员简历",
        ],
        summary:
          "技术面试官看简历最反感两件事：罗列 30 个名词却看不出深度的“技能大杂烩”，以及只写“参与 CRUD 开发”的项目流水账。这份指南帮你把工程含金量清晰写出来。",
        sections: [
          {
            heading: "一、技术栈清单：分类 + 真实熟练度",
            paragraphs: [
              "不要把几十个技术名词堆成一整段。按维度清晰分组，并且只写面试时经得起追问的技术：",
            ],
            bullets: [
              "编程语言：TypeScript / JavaScript、Go、Python、Java（明确主攻语言）。",
              "框架与生态：React、Next.js / TanStack、Node.js、Spring Boot、Tailwind CSS。",
              "工程化与基础设施：Docker、Kubernetes、CI/CD、PostgreSQL、Redis、性能优化与监控。",
              "慎重使用“精通”二字：除非你读过源码或能应对底层原理深挖，否则用“熟练掌握 / 熟悉 / 了解”更显专业克制。",
            ],
          },
          {
            heading: "二、项目经历写出“架构思考 + 工程难点 + 量化结果”",
            paragraphs: [
              "研发岗位的核心价值在于用技术解决复杂度问题。每段重点项目建议涵盖三个层次：",
            ],
            bullets: [
              "系统规模与定位：一句话交代这是什么系统、服务多少用户或 QPS 规模。",
              "关键技术攻关：你主导了什么架构升级、并发治理、渲染优化、稳定性建设或自动化提效。",
              "硬核指标闭环：P99 延迟、首屏 LCP、包体积、构建时长、错误率、机器成本节省等。",
            ],
          },
          {
            heading: "三、GitHub、技术博客与开源贡献如何加分",
            paragraphs: [
              "如果你有持续维护的开源项目、给知名仓库提过 PR、或写过有深度的源码解析/架构文章，放在简历头部或项目模块中能极大提升面试官好感度。记得提前整理好 GitHub Pin 仓库和 README，确保点进去第一眼专业整洁。",
            ],
          },
          {
            heading: "四、为什么很多程序员偏爱EasyResume？",
            paragraphs: [
              "EasyResume支持直接导入和导出 Markdown / JSON，方便放进 Git 仓库管理不同版本；内置单栏经典、极简留白和瑞士网格三套工程师最爱的版式，打开浏览器免登录即可导出矢量无水印 PDF。",
            ],
          },
        ],
        faq: [
          {
            question: "程序员简历应该写一页还是两页？",
            answer: "0–5 年经验强烈建议精炼为饱满的 1 页；5 年以上资深架构师或经历非常丰富的候选人可以写 2 页，但切忌第二页只剩零星几行。",
          },
          {
            question: "代码仓库链接导出 PDF 后能直接点击吗？",
            answer: "可以。在基本信息栏或项目描述中插入的超链接，导出本地 PDF 后依然保持可点击状态。",
          },
        ],
      },
      en: {
        category: "Tech & Engineering",
        readingMinutes: 6,
        title: "Software Engineer Resume Guide: Architecture, Metrics & Clean Layout",
        seoTitle: "Software Engineer Resume Guide & Free Templates",
        seoDescription:
          "A resume guide for frontend, backend and full-stack engineers: group your stack, write project bullets with trade-offs, and prove impact with metrics.",
        keywords: [
          "software engineer resume guide",
          "developer resume template free",
          "frontend backend resume tips",
          "markdown developer resume",
        ],
        summary:
          "Engineering managers scan resumes for technical depth, ownership, and real-world trade-offs—not a wall of 40 buzzwords. Here is how to structure a crisp, high-signal developer resume.",
        sections: [
          {
            heading: "1. Group Technical Skills Cleanly (Avoid Buzzword Soup)",
            paragraphs: [
              "Organize skills into 3–4 scannable categories and list only tools you are comfortable discussing in an interview:",
            ],
            bullets: [
              "Languages: TypeScript, Go, Python, SQL.",
              "Frameworks & Libraries: React, Node.js, PostgreSQL, Redis, GraphQL.",
              "Infrastructure & Tooling: Docker, Kubernetes, AWS/Cloudflare, GitHub Actions, OpenTelemetry.",
            ],
          },
          {
            heading: "2. Showcase Technical Complexity, Not Just Ticket Completion",
            paragraphs: [
              "Strong engineering bullets connect an architectural decision directly to reliability, speed, or developer velocity:",
            ],
            bullets: [
              "Context & scale: Mention traffic, data volume, team size, or reliability requirements.",
              "Engineering decision: Highlight caching strategies, schema redesigns, CI speedups, or bundle reductions.",
              "Measurable result: P99 latency, LCP, build time, crash rate, or infrastructure cost saved.",
            ],
          },
          {
            heading: "3. Make GitHub & Open Source Easy to Verify",
            paragraphs: [
              "Include clickable links to your GitHub profile, live demos, or notable pull requests. Pin your cleanest repositories with crisp READMEs before sending applications.",
            ],
          },
        ],
        faq: [
          {
            question: "Should a software engineer resume be one page or two?",
            answer: "One page is the gold standard for 0–7 years of experience. Staff/Principal engineers with extensive systems history may use two full pages.",
          },
          {
            question: "Can developers version-control their resume in Git?",
            answer: "Yes. EasyResume supports importing and exporting clean Markdown and JSON so you can track every edit in Git.",
          },
        ],
      },
    },
  },
  {
    slug: "resume-pdf-export-tips",
    updatedAt: "2026-11-30",
    recommendedTemplates: ["classic", "minimalist", "editorial"],
    locales: {
      zh: {
        category: "导出与排版",
        readingMinutes: 4,
        title: "简历导出 PDF 排版错乱、字体模糊、文件过大怎么办？",
        seoTitle: "简历导出 PDF 排版错乱与字体模糊解决方法 - 投递前检查清单 | EasyResume 简历制作专家",
        seoDescription:
          "简历 PDF 第二页只有几行，或项目内容被切断？跟着 A4 示例调整模块间距和页边距，导出后检查页数、文字清晰度和文件大小。",
        keywords: [
          "简历导出PDF排版错乱",
          "PDF简历字体模糊",
          "简历PDF分页截断",
          "投递简历格式建议",
        ],
        summary:
          "一份内容满分的简历，如果导出后出现字体缺失、跨页截断文字或变成模糊图片，会瞬间拉低专业印象。投递前花 2 分钟核对这份 PDF 导出清单。",
        sections: [
          {
            heading: "一、为什么正式投递几乎一定要发 PDF，而不是 Word？",
            paragraphs: [
              "Word（.docx）在不同操作系统（Windows / macOS）、不同 Office/WPS 版本和缺失本地字体的电脑上打开时，极易发生行距变化、1 页变 2 页甚至图标移位。而标准 PDF 会锁定排版与字体外观，保证 HR 和面试官看到的画面与你完全一致。",
            ],
          },
          {
            heading: "二、解决三大常见 PDF 导出翻车问题",
            paragraphs: [
              "遇到以下问题时，按对应方式排查即可彻底解决：",
            ],
            bullets: [
              "文字发虚 / 放大有锯齿：通常是因为使用了“整页截图转 PDF”工具。请使用支持矢量文字渲染的导出方式（EasyResume默认提供全模板本地矢量 PDF 导出与原生打印）。",
              "内容刚好溢出第二页两三行：不要硬塞或强行缩放整页导致字太小，优先精简冗余副词，再微调页边距（24–32px）与模块间距。",
              "文件体积过大（超过 2MB–5MB 限制）：最常见原因是插入了未经压缩的几兆原图证件照。建议把证件照压缩到 200KB 以内再上传。",
            ],
          },
          {
            heading: "三、投递前 30 秒终极自检清单",
            paragraphs: [
              "点击发送邮件或上传招聘官网前，逐项勾选确认：",
            ],
            bullets: [
              "用浏览器打开导出的 PDF，测试所有链接（作品集、GitHub、邮箱）是否可点击。",
              "尝试鼠标划选文字，确认是清晰的矢量文本而非整张图片。",
              "检查文件名格式：推荐 `姓名-应聘岗位-工作年限/学校.pdf`，避免出现“副本”“最终版2”。",
              "顺手导出一份 JSON 备份留存，后续面试复盘或跳槽修改只需 10 秒恢复。",
            ],
          },
        ],
        faq: [
          {
            question: "EasyResume的“导出 PDF”和“系统打印”有什么区别？",
            answer: "“导出 PDF”通过内置矢量引擎直接下载标准 A4 PDF，不依赖浏览器打印设置；“系统打印”则调用浏览器原生打印对话框，方便在特定中文字体或自定义纸张需求下作为补充方案。",
          },
          {
            question: "什么时候适合导出 PNG 长图？",
            answer: "在微信里找朋友内推、请学长学姐帮忙看简历，或在小红书/社群交流排版时，发高清 PNG 长图在手机端预览最方便；正式网申和邮件投递仍首选 PDF。",
          },
        ],
      },
      en: {
        category: "Export & Formatting",
        readingMinutes: 4,
        title: "Fixing Resume PDF Export Issues: Blurry Text, Awkward Page Breaks & Large Files",
        seoTitle: "Fix Blurry Resume PDFs, Page Breaks & File Size",
        seoDescription:
          "Solve the most common resume PDF problems before you apply: blurry rasterized text, awkward two-line second pages, broken links, and oversized files.",
        keywords: [
          "resume PDF export tips",
          "fix blurry PDF resume",
          "resume page break fix",
          "best resume file format",
        ],
        summary:
          "A great resume loses impact fast when exported as a blurry image or split awkwardly across two pages. Run through this two-minute PDF quality checklist before submitting any application.",
        sections: [
          {
            heading: "1. Why PDF Beats DOCX for Almost Every Application",
            paragraphs: [
              "Word files reflow unpredictably across macOS, Windows, Google Docs, and different font libraries—turning a tight one-page resume into an awkward two-page document on the recruiter's screen. A proper text-based PDF locks your layout identically everywhere.",
            ],
          },
          {
            heading: "2. Three Common PDF Pitfalls and How to Fix Them",
            paragraphs: [
              "Check for these issues right after downloading:",
            ],
            bullets: [
              "Blurry text on zoom: Caused by screenshot-to-PDF exporters. Use vector PDF rendering (built into EasyResume for all 9 templates) so text stays razor sharp and selectable.",
              "A stray 3-line second page: Tighten wordy bullets first, then adjust page margins and section spacing inside the layout panel rather than shrinking body text below readable size.",
              "File exceeds upload limits (2–5 MB): Usually caused by an uncompressed multi-megabyte portrait photo. Resize photos before uploading or hide the photo when applying in photo-free regions.",
            ],
          },
          {
            heading: "3. Your 30-Second Pre-Send Checklist",
            paragraphs: [
              "Before hitting Submit:",
            ],
            bullets: [
              "Highlight text inside the PDF to confirm it is real selectable text.",
              "Click every portfolio, GitHub, and LinkedIn link to verify they work.",
              "Rename your file cleanly: FirstName_LastName_Role.pdf.",
              "Save a JSON backup so updating your resume next quarter takes seconds.",
            ],
          },
        ],
        faq: [
          {
            question: "When should I use PDF vs. PNG image export?",
            answer: "Always submit PDF for job portals and email applications. PNG long-image export is great for quick mobile previews or sharing with mentors for feedback.",
          },
          {
            question: "Does EasyResume add watermarks to exported PDFs?",
            answer: "Never. All exported PDFs and PNGs are completely clean and watermark-free.",
          },
        ],
      },
    },
  },
];

export function getTemplateSeo(id: string): TemplateSeoEntry | undefined {
  return TEMPLATE_SEO_CATALOG.find((entry) => entry.id === id);
}

export function getFeatureSeo(slug: string): FeatureSeoEntry | undefined {
  return FEATURE_SEO_CATALOG.find((entry) => entry.slug === slug);
}

export function getGuideSeo(slug: string): GuideSeoEntry | undefined {
  return GUIDE_SEO_CATALOG.find((entry) => entry.slug === slug);
}
