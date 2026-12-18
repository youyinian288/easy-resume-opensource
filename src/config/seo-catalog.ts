import type { Locale, PublicLocale, SeoCoreLocale } from "@/i18n/config";
import seoRoutes from "./seo-routes.json";
import { resolvePublicLink } from "./seo-route-map";
import {
  FEATURE_SEO_JA,
  GUIDE_SEO_JA,
  TEMPLATE_SEO_JA,
} from "./seo-catalog-ja";
import {
  FEATURE_SEO_DE,
  FEATURE_SEO_FR,
  FEATURE_SEO_ZH_HANT,
  TEMPLATE_SEO_DE,
  TEMPLATE_SEO_FR,
  TEMPLATE_SEO_ZH_HANT,
} from "./seo-catalog-intl";
import { JA_REGIONAL_GUIDES } from "./jp-pages-copy";

export type TemplateSlug = (typeof seoRoutes.templates)[number];
export type FeatureSlug = (typeof seoRoutes.features)[number];
export type GuideSlug = string;
export type TemplateRegionGroup = "general" | "jp" | "de" | "fr";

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
  region: TemplateRegionGroup;
  locales: Record<SeoCoreLocale, TemplateSeoContent> &
    Partial<Record<PublicLocale, TemplateSeoContent>>;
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
  secondaryCtaHref: (locale: PublicLocale) => string;
  relatedTemplates: TemplateSlug[];
  locales: Record<SeoCoreLocale, FeatureSeoContent> &
    Partial<Record<PublicLocale, FeatureSeoContent>>;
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
  locales: Record<SeoCoreLocale, GuideSeoContent> &
    Partial<Record<PublicLocale, GuideSeoContent>>;
}

type RawTemplateSeoEntry = Omit<TemplateSeoEntry, "locales"> & {
  locales: Record<Locale, TemplateSeoContent> &
    Partial<Record<PublicLocale, TemplateSeoContent>>;
};

type RawFeatureSeoEntry = Omit<FeatureSeoEntry, "locales"> & {
  locales: Record<Locale, FeatureSeoContent> &
    Partial<Record<PublicLocale, FeatureSeoContent>>;
};

type RawGuideSeoEntry = Omit<GuideSeoEntry, "locales"> & {
  locales: Record<Locale, GuideSeoContent> &
    Partial<Record<PublicLocale, GuideSeoContent>>;
};

const RAW_TEMPLATE_SEO_CATALOG: RawTemplateSeoEntry[] = [
  {
    id: "classic",
    region: "general",
    locales: {
      zh: {
        name: "经典单栏简历模板",
        tagline: "传统严谨、高 ATS 识别率的通用求职版式",
        seoTitle: "经典单栏简历模板免费下载 - 免登录无水印 PDF | EasyResume",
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
            answer: "不需要。在EasyResume工作台中可以一键切换到任意其他 16 套模板，已有内容会自动适配新排版。",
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
            answer: "Yes. You can switch between all 15 layouts at any time inside the workbench and your content updates instantly.",
          },
        ],
      },
      "zh-hant": {
        name: "經典單欄英文 ATS 履歷範本",
        tagline: "台灣外商、香港見工與科技金融求職最穩妥的高 ATS 解析單欄版式",
        seoTitle: "免費ATS英文履歷與單欄範本（免登入無浮水印PDF） | EasyResume",
        seoDescription:
          "免費套用經典單欄ATS履歷範本，適合台灣外商、香港見工與科技金融求職。免登入、無浮水印、本機離線編輯，一鍵匯出高解析可選取文字PDF。",
        keywords: [
          "英文履歷範本免費",
          "ATS單欄履歷模板",
          "香港見工CV範本PDF",
          "台灣外商履歷範本",
          "無浮水印PDF履歷",
        ],
        layoutLabel: "標準單欄結構",
        atsLabel: "ATS 識別率極高",
        bestFor: ["台灣外商 / 遠端職缺", "香港見工英文 CV", "軟體與產品工程師", "新鮮人與金融商管"],
        overview: [
          "投遞外商、跨國企業或香港金融與科技公司時，花俏的雙欄與圖表排版常導致 ATS（求職者追蹤系統）漏讀學校或職稱。經典單欄範本嚴格維持由上而下的線性閱讀流，6 秒內即可看清學經歷與量化成果。",
          "匯出時由瀏覽器本機產生可選取文字的向量 PDF，無任何浮水印或付費牆，也支援開啟 US-ATS 模式一鍵隱藏大頭照與生日。",
        ],
        highlights: [
          "線性單欄排版，Greenhouse、Workday 與各大外商系統精準解析",
          "支援繁體中文與英文雙語切換，一鍵匯出標準 A4 或 US Letter PDF",
          "本機離線優先儲存，不需註冊帳號也不上傳個人聯絡資料",
          "可隨時一鍵切換至其餘 14 套通用或日/德/法合規範本",
        ],
        writingTips: [
          "應屆畢業生將「學歷背景」置頂；有兩年以上資歷則把「工作經歷」放最前。",
          "投遞外商與香港職缺時建議關閉大頭照與出生年月日，並以英文動詞開頭寫出量化成果。",
          "精簡在一頁 A4 內，匯出後用搜尋功能測試學校名稱是否可選取。",
        ],
        faq: [
          {
            question: "匯出單欄英文履歷 PDF 需要付費或註冊嗎？",
            answer: "完全免費、免登入，也不會加上任何浮水印或試用限制。",
          },
          {
            question: "投遞香港見工或外商需要放照片嗎？",
            answer: "通常不建議放照片。可以在工作台側邊欄直接隱藏大頭照或開啟 US-ATS 合規模式。",
          },
          {
            question: "資料會被儲存到外部伺服器嗎？",
            answer: "預設僅保存在你的瀏覽器本機空間，也可以匯出 JSON 備份或與 EasyResume iOS App 互通。",
          },
        ],
      },
    },
  },
  {
    id: "jakes-latex",
    region: "general",
    locales: {
      zh: {
        name: "Jake 工程师 LaTeX 风格模板",
        tagline: "硅谷工程与计算机求职经典高密度单栏 LaTeX 排版",
        seoTitle: "Jake's Resume LaTeX 风格工程师简历模板免费在线制作 | EasyResume",
        seoDescription:
          "无需编写 LaTeX 代码即可在线使用 Jake's Resume 经典工程师单栏版式，高密度清晰呈现项目与技术栈，免费导出可选中文本无水印 PDF。",
        keywords: [
          "Jake's Resume 模板",
          "LaTeX 简历模板",
          "软件工程师简历模板",
          "CS 简历模板",
          "北美技术岗简历",
        ],
        layoutLabel: "高密度单栏 LaTeX 风格",
        atsLabel: "ATS 识别率极高",
        bestFor: ["软件工程师 / SWE", "计算机校招与实习", "海外科技大厂求职", "算法与系统工程"],
        overview: [
          "灵感源自海外技术圈广受认可的 Jake's Resume 单栏版式，以紧凑的衬线字体层级、全宽分割线与右对齐时间轴在一页内清晰展示最多技术产出。",
          "无需搭建 Overleaf 或本地 TeX 编译环境，在浏览器里所见即所得编辑，即可导出与 LaTeX 同样锐利、ATS 可完整解析的单栏矢量 PDF。",
        ],
        highlights: [
          "经典技术岗单栏高信息密度排版，天然适配一页纸简历规范",
          "无需写 LaTeX 源码，支持富文本与一键中英切换",
          "支持 US Letter 与 A4 切换，免费无水印导出 PDF / DOCX",
        ],
        writingTips: [
          "按 Experience → Projects → Technical Skills → Education 顺序组织，校招可将 Education 置顶。",
          "每条项目要点聚焦系统规模、吞吐、延迟或成本等可量化指标。",
          "技术栈按 Languages / Frameworks / Infrastructure 分类，便于招聘官快速扫描。",
        ],
        faq: [
          {
            question: "这款 LaTeX 风格模板需要懂 LaTeX 语法吗？",
            answer: "完全不需要。你可以直接在表单和富文本编辑器中填写内容，系统自动按经典 LaTeX 风格排版并导出高清 PDF。",
          },
          {
            question: "导出的 PDF 能通过北美大厂的 ATS 系统吗？",
            answer: "可以。该版式采用纯单栏线性文本流，支持开启 US ATS 模式（自动隐藏照片与敏感字段并切换 US Letter）。",
          },
        ],
      },
      en: {
        name: "Jake's Engineering (LaTeX Style) Resume Template",
        tagline: "High-density single-column LaTeX-inspired engineering layout—no TeX code required",
        seoTitle: "Free Jake's Resume Template Online (LaTeX Style ATS PDF)",
        seoDescription:
          "Use the iconic Jake's Resume single-column engineering layout right in your browser without writing LaTeX code. ATS-friendly, no sign-up, watermark-free PDF.",
        keywords: [
          "Jake's resume template",
          "LaTeX resume builder",
          "software engineer resume template",
          "ATS engineering resume PDF",
        ],
        layoutLabel: "Dense Single-Column (LaTeX Style)",
        atsLabel: "Maximum ATS Compatibility",
        bestFor: ["Software Engineers (SWE)", "CS New Grads & Interns", "Big Tech & Startups", "Systems & ML Engineers"],
        overview: [
          "Modeled after the widely loved Jake's Resume LaTeX structure, this template pairs crisp serif typography, full-width section rules, and right-aligned dates to fit deep technical impact cleanly onto one page.",
          "Edit visually in your browser with zero Overleaf compile errors or syntax tweaks, and export a sharp, selectable-text US Letter or A4 PDF in seconds.",
        ],
        highlights: [
          "Dense single-column structure tailored for one-page technical resumes",
          "Instant visual editing with zero LaTeX markup required",
          "Supports US Letter & A4 with free, watermark-free PDF and DOCX export",
        ],
        writingTips: [
          "Lead with quantified engineering impact (latency, throughput, reliability, revenue).",
          "Group Technical Skills into concise lines (Languages, Frameworks, Cloud/Infra).",
          "Keep every bullet to 1–2 lines and use US ATS mode for North American applications.",
        ],
        faq: [
          {
            question: "Do I need to know LaTeX to use Jake's Engineering template?",
            answer: "No. You edit in clean structured forms while EasyResume renders the exact single-column LaTeX-style layout and exports a crisp PDF.",
          },
          {
            question: "Is Jake's Engineering template ATS-friendly?",
            answer: "Yes. It uses a strict single-column linear reading flow with standard headings and selectable text, making it one of the highest-scoring ATS formats.",
          },
        ],
      },
    },
  },
  {
    id: "career-hybrid",
    region: "general",
    locales: {
      zh: {
        name: "转行技能优先混合简历模板",
        tagline: "核心能力与项目亮点置顶，专为转行与跨领域求职打造",
        seoTitle: "转行技能优先混合简历模板免费下载 - 跨行业求职 ATS PDF | EasyResume",
        seoDescription:
          "免费使用技能优先混合型（Hybrid）简历模板，突出核心技能、可迁移能力与代表项目，弱化过往行业标签，支持免登录无水印 PDF 导出。",
        keywords: [
          "转行简历模板",
          "技能优先简历",
          "混合型简历模板",
          "跨行业求职简历",
          "ATS 混合简历",
        ],
        layoutLabel: "单栏技能优先混合结构",
        atsLabel: "ATS 识别率极高",
        bestFor: ["转行与跨领域求职者", "空窗期回归职场", "项目制 / 自由职业者", "复合型产品与技术岗"],
        overview: [
          "转行混合型模板将核心技能矩阵与高相关度项目前置到工作经历之前，让招聘官在最初 10 秒内先看到你的可迁移能力与作品产出，而不是被过往头衔限制。",
          "同时保留规范的倒序工作经历与单栏线性排版，既兼顾转行叙事重点，又不会触碰 ATS 系统对纯功能型简历的解析痛点。",
        ],
        highlights: [
          "核心技能与代表项目置顶，强化目标岗位匹配度",
          "保留倒序经历时间线，兼顾 HR 与 ATS 机器筛选标准",
          "所有模块支持拖拽排序与自由开关，免费无水印导出 PDF / DOCX",
        ],
        writingTips: [
          "在顶部摘要与核心技能区直接对齐目标岗位 JD 的核心关键词。",
          "用代表项目（含可验证指标或链接）证明你具备目标岗位实战能力。",
          "过往经历聚焦可迁移成果（如数据分析、跨团队协作、流程提效）。",
        ],
        faq: [
          {
            question: "转行混合型简历能通过 ATS 筛选吗？",
            answer: "可以。与容易被 ATS 误判的纯功能型简历不同，混合型模板采用单栏结构并保留清晰的倒序工作经历，ATS 可正常解析全部日期与岗位。",
          },
          {
            question: "适合职场空窗期或返岗求职者吗？",
            answer: "非常适合。通过前置技能矩阵与近期项目成果，可以把面试官注意力聚焦在当下胜任力上。",
          },
        ],
      },
      en: {
        name: "Career Change Hybrid (Skills-First) Resume Template",
        tagline: "Skills-first single-column hybrid layout highlighting transferable strengths and projects",
        seoTitle: "Free Career Change Hybrid Resume Template (ATS PDF)",
        seoDescription:
          "Highlight transferable skills and relevant projects before reverse-chronological experience with our free ATS-friendly Career Change Hybrid resume template.",
        keywords: [
          "career change resume template",
          "hybrid resume template",
          "skills-first resume PDF",
          "combination resume ATS",
        ],
        layoutLabel: "Single-Column Skills-First Hybrid",
        atsLabel: "Maximum ATS Compatibility",
        bestFor: ["Career Changers", "Return-to-Work Candidates", "Cross-Functional Leads", "Bootcamp & Portfolio Grads"],
        overview: [
          "The Career Change Hybrid layout brings your core competencies and target-role projects to the top of the page so recruiters immediately see your readiness for the new role before reading past job titles.",
          "Unlike pure functional resumes that confuse ATS parsers, this single-column hybrid format retains clean reverse-chronological work history for reliable date and employer extraction.",
        ],
        highlights: [
          "Leads with core skills and relevant projects for instant role alignment",
          "Retains standard reverse-chronological work history for ATS compatibility",
          "Drag-and-drop section ordering with free, watermark-free PDF & DOCX export",
        ],
        writingTips: [
          "Mirror the target job description's core skill keywords in your top skills summary.",
          "Feature 2–3 relevant projects with live links or measurable outcomes right above work history.",
          "Frame past experience bullets around transferable impact (analytics, delivery, stakeholder leadership).",
        ],
        faq: [
          {
            question: "Is a hybrid resume better than a functional resume for ATS?",
            answer: "Yes. Pure functional resumes often fail ATS date parsing, whereas a single-column hybrid template puts skills first while keeping structured reverse-chronological experience.",
          },
          {
            question: "Can I reorder sections if I want Experience first later?",
            answer: "Yes—every section can be reordered or toggled in one click without re-typing any content.",
          },
        ],
      },
    },
  },
  {
    id: "minimalist",
    region: "general",
    locales: {
      zh: {
        name: "极简留白简历模板",
        tagline: "克制留白、纯粹排版，突出内容质感",
        seoTitle: "极简简历模板免费在线制作 - 干净高级无水印 PDF | EasyResume",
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
    region: "general",
    locales: {
      zh: {
        name: "现代两栏简历模板",
        tagline: "高信息密度双栏结构，个人标签与核心履历一目了然",
        seoTitle: "现代双栏简历模板免费制作 - 个人简历模板 PDF 导出 | EasyResume",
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
    region: "general",
    locales: {
      zh: {
        name: "左右结构简历模板",
        tagline: "清爽对称分区，兼顾信息效率与沉稳商务感",
        seoTitle: "左右结构简历模板免费下载 - 简洁商务个人简历制作 | EasyResume",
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
          "本地保存隐私安全，支持 Web/iOS JSON 互通与本机文件夹备份",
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
            question: "可以把已有的简历数据直接导入这套模板吗？",
            answer: "可以。在“导入简历”中选择 Web 版或 EasyResume iOS App 导出的 JSON 文件，即可一键载入并套用任意模板重新排版。",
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
            question: "Can I import an existing resume JSON into this layout?",
            answer: "Yes. Import resume JSON exported from EasyResume Web or the iOS app and switch to this layout in one click.",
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
    region: "general",
    locales: {
      zh: {
        name: "时间线简历模板",
        tagline: "以清晰时间轴串联成长轨迹，突出晋升与连续履历",
        seoTitle: "时间线简历模板免费制作 - 经历清晰直观无水印 PDF | EasyResume",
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
    region: "general",
    locales: {
      zh: {
        name: "优雅精致简历模板",
        tagline: "温润典雅的细节排版，适合管理、咨询、教育与人文岗位",
        seoTitle: "优雅精致简历模板免费制作 - 高级感个人简历 PDF 导出 | EasyResume",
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
          "使用内置 AI 零幻觉精修功能，把工作职责改写得更有量化说服力。",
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
          "Use Honest AI bullet polish inside the editor to tighten verbose bullets and highlight measurable results.",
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
    region: "general",
    locales: {
      zh: {
        name: "创意个性简历模板",
        tagline: "灵动错落布局，在众多千篇一律的简历中脱颖而出",
        seoTitle: "创意简历模板免费在线制作 - 设计师与新媒体无水印 PDF | EasyResume",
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
    region: "general",
    locales: {
      zh: {
        name: "画报风 Editorial 简历模板",
        tagline: "杂志级衬线与无衬线混排，附带精致侧边时光轴",
        seoTitle: "画报风 Editorial 简历模板免费制作 - 杂志级排版 PDF | EasyResume",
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
            answer: "Yes, all 17 templates—including Editorial—are 100% free with no watermarks or registration.",
          },
        ],
      },
    },
  },
  {
    id: "swiss",
    region: "general",
    locales: {
      zh: {
        name: "瑞士美学 Swiss 简历模板",
        tagline: "包豪斯与瑞士国际主义网格，理性、锋利、极具现代感",
        seoTitle: "瑞士美学 Swiss 简历模板免费制作 - 国际主义网格排版 PDF | EasyResume",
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
            question: "支持跨设备导出 JSON 再渲染成瑞士模板吗？",
            answer: "支持。从 iOS App 或 Web 版导入简历 JSON 后点击一键切换模板，几秒钟就能得到瑞士网格风格的 PDF 简历。",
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
            question: "Can I import my resume JSON into the Swiss template?",
            answer: "Yes. Import a resume JSON file from Web or EasyResume iOS, then switch to Swiss in one click.",
          },
          {
            question: "Are there any watermarks or paywalls?",
            answer: "Never. Everything exports cleanly and locally for free.",
          },
        ],
      },
    },
  },
  {
    id: "jp-rirekisho",
    region: "jp",
    locales: {
      zh: {
        name: "日本 JIS 履歴書模板",
        tagline: "符合日本 JIS 标准的求职履历书：和历/西历、3:4 证件照、最近车站与抚养栏",
        seoTitle: "日本 JIS 履历书模板免费制作 - 证件照与标准表格 PDF | EasyResume",
        seoDescription:
          "免费在线制作日本 JIS 规格履歴書（Rirekisho）。内置ふりがな、3:4 证件照框、最寄り駅、通勤时间与志望動機标准格子，免登录导出无水印 A4 PDF。",
        keywords: [
          "日本履历书模板",
          "JIS履歴書模板",
          "日本求职简历PDF",
          "Rirekisho在线制作",
          "赴日工作简历模板",
        ],
        layoutLabel: "日本 JIS 标准表格",
        atsLabel: "日企 HR 标准格式",
        bestFor: ["赴日 IT / 工程师求职", "日本新卒 / 留学生就活", "日企驻华分支投递", "日本兼职 / 派遣应聘"],
        overview: [
          "向日企投递简历时，传统欧美单栏或国内花哨模板往往无法通过初筛。EasyResume 的 JIS 履歴書严格对齐日本常见 A4 表格规范：包含ふりがな（假名注音）、3:4 证件照框、最近车站（最寄り駅）、通勤时间、抚养家族人数与配偶状态。",
          "配合编辑器内的 JP-JIS 合规模式，无需自己在 Word 里苦调表格边框和行高，填好内容即可直接生成打印与网申通用的无水印 PDF。",
        ],
        highlights: [
          "完整支持 JIS 标准表格布局、3:4 证件照裁剪与日本特色字段",
          "支持在编辑面板直接切换 JP-JIS 合规模式并实时预览分页",
          "保留可选中文本层，也可直接导出标准 A4 无水印 PDF",
          "可与「職務経歴書」及日本资格证书扫描件配套使用",
        ],
        writingTips: [
          "姓名上方务必填写准确的片假名或平假名注音（ふりがな），年份建议统一使用西历或和历。",
          "学歴・職歴按时间顺序列写，每条注明「入学 / 卒業」或「入社 / 退社」，结尾可注明「以上」。",
          "如果是转职社招，建议搭配「職務経歴書」一并提交，分别承担基本信息与项目成果说明。",
        ],
        faq: [
          {
            question: "做日本履历书一定要配合职务经历书吗？",
            answer: "应届生（新卒）和兼职通常只需 JIS 履歴書；赴日社招（中途採用）几乎都会同时要求「履歴書 + 職務経歴書」，EasyResume 已内置两套配套模板。",
          },
          {
            question: "支持 3:4 日式证件照自动裁剪吗？",
            answer: "支持。切换至 JP-JIS 合规模式或使用 jp-rirekisho 模板时，会自动启用 3:4 证件照框及日本求职专属字段。",
          },
          {
            question: "导出 PDF 会带水印或要求付费吗？",
            answer: "完全免费且没有任何水印，无需注册即可直接下载。",
          },
        ],
      },
      en: {
        name: "Japanese JIS Rirekisho Template",
        tagline: "Standard Japanese JIS Rirekisho layout with 3:4 photo, furigana, and commute fields",
        seoTitle: "Free Japanese Rirekisho Template (JIS Standard PDF)",
        seoDescription:
          "Create a standard Japanese JIS Rirekisho online for free. Includes furigana, 3:4 ID photo frame, nearest station, and watermark-free A4 PDF export.",
        keywords: [
          "japanese rirekisho template",
          "JIS rirekisho PDF free",
          "japanese resume builder",
          "rirekisho online maker",
        ],
        layoutLabel: "Japanese JIS Grid",
        atsLabel: "Japan HR Standard",
        bestFor: ["Japan Engineering Roles", "New Grad Shukatsu", "Bilingual Candidates in Tokyo", "Teaching & Corporate Roles in Japan"],
        overview: [
          "Applying to Japanese companies requires following strict JIS Rirekisho conventions rather than Western bullet-point resumes. EasyResume reproduces the authentic JIS table structure—including furigana phonetic fields, a 3:4 portrait slot, nearest station, commute time, and dependents.",
          "Enable JP-JIS compliance mode inside the workbench to unlock all regional fields and export a clean, print-ready A4 PDF without wrestling with spreadsheet borders.",
        ],
        highlights: [
          "Authentic JIS Rirekisho grid with 3:4 photo frame and regional fields",
          "One-click JP-JIS compliance preset in the sidebar",
          "Crisp A4 vector PDF export with selectable text and zero watermarks",
          "Pairs seamlessly with our Shokumukeirekisho template for mid-career hires",
        ],
        writingTips: [
          "Keep date conventions consistent (either Western YYYY/MM or Japanese Wareki eras throughout).",
          "Use clear formal Japanese (敬体) in the motivation (志望動機) and self-PR blocks.",
          "Pair with Shokumukeirekisho when applying for mid-career technical or specialist roles.",
        ],
        faq: [
          {
            question: "When do I need a Rirekisho vs. a Shokumukeirekisho?",
            answer: "Students and entry-level applicants primarily submit a Rirekisho, while mid-career job seekers in Japan typically submit both a Rirekisho and a detailed Shokumukeirekisho.",
          },
          {
            question: "Is the JIS Rirekisho template free to export?",
            answer: "Yes. Editing and exporting clean A4 PDFs is completely free with no account or watermarks.",
          },
          {
            question: "Can I switch language and edit in Japanese directly?",
            answer: "Yes. The workbench supports Japanese UI and native Japanese resume sample data.",
          },
        ],
      },
      ja: {
        name: "厚生労働省様式例 履歴書テンプレート",
        tagline: "性別任意・40×30mm証明写真・和暦西暦統一・学歴自動計算対応の最新日本標準フォーマット",
        seoTitle: "厚生労働省様式例 履歴書テンプレート無料作成（登録不要PDF）",
        seoDescription:
          "登録不要・営業電話なしで使える厚生労働省履歴書様式例テンプレート。性別任意・40×30mm証明写真・和暦西暦統一・学歴自動計算・A3見開きコンビニ印刷に対応。",
        keywords: [
          "履歴書 厚生労働省 様式",
          "履歴書 テンプレート 無料",
          "履歴書 作成 登録不要 営業電話なし",
          "履歴書 コンビニ印刷 A3 二つ折り",
        ],
        layoutLabel: "厚生労働省様式例（旧JIS互換切替可）",
        atsLabel: "2021年4月厚労省様式例準拠",
        bestFor: ["新卒採用（就活）", "中途転職・エンジニア", "アルバイト・パート", "在日外国人・外資系応募"],
        overview: [
          "2020年7月のJIS規格様式例廃止を受け、2021年4月に公表された「厚生労働省履歴書様式例」をブラウザ入力だけで美しく再現。性別任意記載・通勤時間や扶養家族欄の削除に加え、企業指定時向けの旧JIS互換・新卒・アルバイト・写真不要・在日外国人向けへもワンクリックで切り替えられます。",
          "生年月日からの学歴自動計算、西暦・和暦の一括統一、郵便番号からの住所ふりがな補完、3:4（40×30mm）証明写真トリミングを備え、A4単票2枚とA3見開き1枚のPDFを無料出力できます。",
        ],
        highlights: [
          "厚生労働省履歴書様式例準拠（性別任意記載・不要4項目削除・旧JIS互換切替可）",
          "学歴自動計算・和暦西暦一括統一・7桁郵便番号補完・40×30mm写真トリミング搭載",
          "個人情報はブラウザ内のみ保存・営業電話ゼロでA4/A3見開きPDF・Word(.docx)無料出力",
          "職務経歴書テンプレートと自動連動し、二重入力なしで両方を仕上げられる",
        ],
        writingTips: [
          "学歴・職歴欄の年号表記（西暦または和暦）は書類全体で必ず統一しましょう。",
          "証明写真は 3:4 比率・清潔感のある背景のものを用意すると見栄えが整います。",
          "中途採用に応募する場合は、姉妹テンプレートの「職務経歴書」もあわせて出力するのがおすすめです。",
        ],
        faq: [
          {
            question: "ダウンロードする PDF にロゴや透かしは入りますか？",
            answer: "いいえ、一切入りません。会員登録やログインなしですぐに正式提出用の A4 PDF を保存できます。",
          },
          {
            question: "作成した履歴書データはサーバーに保存されますか？",
            answer: "初期設定ではお使いのブラウザ内のみに保存されます。希望する場合のみ Apple でサインインしてクラウド同期を利用できます。",
          },
          {
            question: "スマートフォンや iPad からも編集できますか？",
            answer: "はい。Web ブラウザに加え、同じデータを EasyResume iOS アプリと JSON または Apple アカウントで連携できます。",
          },
        ],
      },
      "zh-hant": {
        name: "日本 JIS 履歷書範本（和曆・證件照）",
        tagline: "符合日本 JIS 規格的履歷書表單：ふりがな、和曆年份、3:4 證件照與最近車站",
        seoTitle: "日文JIS履歷表範本免費製作（和曆・證件照PDF） | EasyResume",
        seoDescription:
          "專為台灣與香港赴日求職、應徵日商打造的標準日本JIS履歷書範本：支援和曆年份、3:4證件照、自傳與志望動機排版，免登入匯出無浮水印PDF。",
        keywords: [
          "日文履歷表範本免費",
          "日本JIS履歷書PDF",
          "赴日求職日商履歷",
          "和曆履歴書線上製作",
          "台灣赴日工作履歷",
        ],
        layoutLabel: "日本 JIS 標準表格",
        atsLabel: "日商人事標準格式",
        bestFor: ["赴日 IT 與工程師轉職", "台灣 / 香港應徵在台日商", "日本留學生就職活動", "日本打工度假履歷"],
        overview: [
          "無論是申請在台日商、香港日資企業，或是準備赴日就職與打工度假，日本 HR 最重視的仍是格式工整的 JIS 規格履歴書。EasyResume 內建標準表格框線、姓名假名注音（ふりがな）、3:4 證件照框、最近車站與通勤時間欄位。",
          "開啟 JP-JIS 合規模式後，不需自己調整 Word 表格格線，填好學歷、職歷與志望動機即可直接匯出無浮水印 A4 PDF。",
        ],
        highlights: [
          "完整支援 JIS 表格版面、3:4 證件照裁切與日本專用欄位",
          "可搭配「職務経歴書」範本共用同一份經歷資料",
          "免登入、無浮水印直接匯出可列印的高解析 A4 PDF",
          "支援本機儲存與 Web / iOS 跨裝置 JSON 互通",
        ],
        writingTips: [
          "學歷與職歷請統一採用西曆或和曆（令和/平成），切勿混用。",
          "姓名上方的ふりがな可依企業習慣填入平假名或片假名讀音。",
          "中途轉職赴日建議同時匯出「職務経歴書」一併投遞。",
        ],
        faq: [
          {
            question: "赴日轉職需要同時準備履歴書和職務経歴書嗎？",
            answer: "是的，打工或新卒通常只需要 JIS 履歴書；社招轉職建議兩份一併提交，EasyResume 兩套範本皆免費提供。",
          },
          {
            question: "可以直接匯出無浮水印 PDF 列印嗎？",
            answer: "可以，免登入即可在瀏覽器本地匯出標準 A4 無浮水印 PDF。",
          },
        ],
      },
    },
  },
  {
    id: "jp-shokumukeirekisho",
    region: "jp",
    locales: {
      zh: {
        name: "日本職務経歴書模板",
        tagline: "日企中途转职与技术岗必备：按职务概要、在职经历、担当业务与技术栈展开",
        seoTitle: "日本职务经历书模板免费制作 - 赴日转职标准 PDF | EasyResume",
        seoDescription:
          "免费在线制作日本職務経歴書（Shokumukeirekisho）。清晰呈现职务要約、所属公司业务详情、项目成果与技术スキル，一键导出无水印 A4 PDF。",
        keywords: [
          "日本职务经历书模板",
          "職務経歴書模板",
          "赴日IT转职简历",
          "Shokumukeirekisho PDF",
        ],
        layoutLabel: "日本职务经历书",
        atsLabel: "日企中途采用标准",
        bestFor: ["赴日社招 / 中途采用", "在日软件 / iOS 工程师", "产品与咨询顾问", "技术管理岗位"],
        overview: [
          "与侧重个人基本信息的「履歴書」不同，日本社招最关键的文件是「職務経歴書」——招聘官与技术面试官主要通过它了解你的职务要約、历任公司规模、具体担当业务及可量化成果。",
          "EasyResume 的職務経歴書模板把职务概要、按公司分段的时间线与专业技能结构化呈现，支持 AI 协助润色日文或英文项目亮点。",
        ],
        highlights: [
          "清晰划分「職務要約」「職務経歴」「活かせるスキル・資格」核心板块",
          "支持在职时间、担任角色、使用技术与量化业绩要点排版",
          "与 JIS 履歴書共享同一份基础简历数据，切换即用免重复录入",
          "免登录免费导出标准 A4 矢量 PDF",
        ],
        writingTips: [
          "开头用 3–4 行写清「職務要約」，概括从业年限、主攻领域与核心擅长方向。",
          "每段在职经历按「担当业务 + 技术环境 + 成果指标」分条列出，便于日方人事快速扫读。",
          "整体篇幅建议控制在 1–2 页 A4，避免无重点的流水账。",
        ],
        faq: [
          {
            question: "我已经在 JIS 履歴書里填了工作经历，需要重填一遍吗？",
            answer: "不用。在工作台中直接复制简历或切换模板，即可把同一份经历数据切换到職務経歴書版式。",
          },
          {
            question: "支持导出后与资格证书一起提交吗？",
            answer: "支持。你可以在证书模块上传日语等级或技术认证截图，并合并导出为单个 A4 PDF。",
          },
          {
            question: "可以免费导出无水印 PDF 吗？",
            answer: "可以，编辑与导出全流程免费、无水印且无需注册。",
          },
        ],
      },
      en: {
        name: "Japanese Shokumukeirekisho Template",
        tagline: "Japanese work-history document built for mid-career engineering and corporate roles",
        seoTitle: "Free Japanese Shokumukeirekisho Template (PDF Builder)",
        seoDescription:
          "Build a structured Japanese Shokumukeirekisho (career summary & detailed work history) online for free. Switch from your Rirekisho data and export clean PDFs.",
        keywords: [
          "shokumukeirekisho template",
          "japanese work history resume",
          "mid career japan resume PDF",
          "japanese IT resume builder",
        ],
        layoutLabel: "Japanese Career History",
        atsLabel: "Japan Mid-Career Standard",
        bestFor: ["Mid-Career Hires in Japan", "Software & Mobile Engineers", "Product & Consulting Roles", "Bilingual Tech Specialists"],
        overview: [
          "For mid-career hiring in Japan, recruiters rely heavily on the Shokumukeirekisho to evaluate your actual scope, systems owned, tech stack, and measurable business impact.",
          "EasyResume structures your career summary, company-by-company work history, and technical skills into a crisp A4 layout that pairs directly with our JIS Rirekisho template.",
        ],
        highlights: [
          "Dedicated sections for career summary (職務要約), detailed roles, and skills",
          "Reuses your existing EasyResume data without retyping every job",
          "Optional Honest AI bullet polish to sharpen quantified achievements",
          "Free watermark-free A4 PDF export with selectable text",
        ],
        writingTips: [
          "Open with a concise 3-line summary highlighting years of experience and primary domain.",
          "Include team size, tools/frameworks, and measurable impact under each employer.",
          "Aim for 1–2 clean A4 pages so Japanese hiring managers can scan quickly.",
        ],
        faq: [
          {
            question: "Do I have to re-enter my jobs after filling out the Rirekisho?",
            answer: "No. Duplicate your resume or switch templates in the workbench to reuse the same underlying data.",
          },
          {
            question: "Can I attach certificates into the same PDF?",
            answer: "Yes. Upload certificate images in the Certificates panel and export a combined A4 packet PDF.",
          },
          {
            question: "Is there any fee or watermark?",
            answer: "Never. Both the template and PDF export are free with no sign-up.",
          },
        ],
      },
      ja: {
        name: "職務経歴書テンプレート",
        tagline: "職務要約・企業別経歴・技術スタックを整理する中途転職向けレイアウト",
        seoTitle: "職務経歴書テンプレート無料作成（登録不要・A4 PDF対応）",
        seoDescription:
          "転職・キャリア採用に欠かせない職務経歴書をブラウザで無料作成。職務要約、担当プロジェクト、スキル・資格をすっきり整理して透かしなしPDFで出力できます。",
        keywords: [
          "職務経歴書 テンプレート 無料",
          "職務経歴書 作成 登録不要 PDF",
          "エンジニア 職務経歴書 テンプレート",
          "職務経歴書 サブスクなし A4",
        ],
        layoutLabel: "日本式 職務経歴書",
        atsLabel: "中途採用・キャリア採用準拠",
        bestFor: ["IT・ソフトウェアエンジニア", "中途転職・キャリア採用", "プロダクトマネージャー", "コンサルタント・専門職"],
        overview: [
          "履歴書とあわせて提出が求められる職務経歴書を、見やすく読みやすい A4 レイアウトで作成できます。冒頭の職務要約、企業ごとの業務内容・実績、活かせるスキル・資格を論理的に整理できます。",
          "同じデータから JIS 履歴書と職務経歴書を簡単に使い分けられるため、転記の手間もかかりません。",
        ],
        highlights: [
          "職務要約・職務経歴・プロジェクト実績・スキルをすっきり配置",
          "JIS 履歴書とデータを共有し、複製やテンプレート切替ですぐ作成",
          "AI で成果の文章表現をブラッシュアップ可能",
          "登録不要・透かしなしの A4 PDF をそのまま出力",
        ],
        writingTips: [
          "職務要約は 3〜4 行程度で、経験年数・専門領域・強みを簡潔にまとめます。",
          "各職歴では担当フェーズ、開発環境・ツール、数値で示せる成果を箇条書きにしましょう。",
          "A4 で 1〜2 枚に収めると採用担当者が読みやすくなります。",
        ],
        faq: [
          {
            question: "履歴書と同じデータから職務経歴書を作れますか？",
            answer: "はい。ワークスペースで履歴書を複製し、テンプレートを「職務経歴書」に切り替えるだけで入力内容をそのまま活かせます。",
          },
          {
            question: "保有資格や証明書画像をまとめて PDF にできますか？",
            answer: "はい。証明書セクションに画像を登録すると、応募書類一式 PDF として結合して出力できます。",
          },
          {
            question: "本当に無料で利用できますか？",
            answer: "はい。テンプレート利用と PDF 書き出しはアカウント登録なしで完全無料です。",
          },
        ],
      },
    },
  },
  {
    id: "de-lebenslauf",
    region: "de",
    locales: {
      zh: {
        name: "德国 DIN 履历（Lebenslauf）模板",
        tagline: "遵循德国 / DACH 招聘标准的表格化履历：支持 3:4 职业照、出生地/国籍与签名日期",
        seoTitle: "德国求职简历 Lebenslauf 模板免费制作 - DIN 标准 PDF | EasyResume",
        seoDescription:
          "免费在线制作符合德国及 DACH 地区习惯的 Tabellarischer Lebenslauf。支持 3:4 证件照、出生地与国籍字段、日期签名落款及 Bewerbungsmappe 套包 PDF 导出。",
        keywords: [
          "德国简历模板",
          "Lebenslauf模板",
          "德国求职简历PDF",
          "DACH简历制作",
        ],
        layoutLabel: "德国表格式 Lebenslauf",
        atsLabel: "德国 / DACH 标准",
        bestFor: ["德国 / 瑞士 / 奥地利求职", "留德毕业生 / Werkstudent", "德国蓝卡技术岗位", "德企管培与工程岗位"],
        overview: [
          "在德国、奥地利与瑞士（DACH）求职时，HR 期待看到结构严谨、按时间倒序排列的「Tabellarischer Lebenslauf」：左栏清晰标注起止年月（MM/YYYY），右栏呈现公司、院校与核心职责，并在页尾附上地点、日期与签名栏。",
          "切换到 DE-DIN 合规模式后，编辑器还会自动显示出生地（Geburtsort）、国籍（Staatsangehörigkeit）与 3:4 证件照，并可与德国求职信（Anschreiben）及成绩单/证书合并为一份完整 Bewerbungsmappe PDF。",
        ],
        highlights: [
          "地道 DACH 双栏时间轴网格 + 3:4 职业照片框 + 底部签名日期落款",
          "一键开启 DE-DIN 合规字段（出生地、国籍、目标公司）",
          "支持与 DE Anschreiben 求职信、证书附件一键合并导出 Bewerbungsmappe PDF",
          "免登录免费导出，保留可选中文本与可点击链接",
        ],
        writingTips: [
          "德国简历日期习惯采用 MM/YYYY 格式，倒序排列最近经历。",
          "如果有德国成绩单、实习证明（Arbeitszeugnis）或语言证书，建议上传到证书模块一起合并导出。",
          "搭配「de-anschreiben」模板可基于同一份目标公司与履历数据生成标准 DIN 5008 求职信。",
        ],
        faq: [
          {
            question: "可以把求职信、Lebenslauf 和证书合并成一个 PDF 吗？",
            answer: "可以。在 DE-DIN 模式下，点击导出面板的「一键导出投递套包」，会自动按 Anschreiben → Lebenslauf → 证书顺序合并为单个 PDF。",
          },
          {
            question: "一定要放证件照吗？",
            answer: "虽然德国 AGG 法案不强制要求照片，但大多数德企仍习惯在 Lebenslauf 右上角看到专业得体的 3:4 职业照；你也可以在侧边栏随时一键隐藏。",
          },
          {
            question: "导出的 PDF 会收费或加水印吗？",
            answer: "不会，全部功能免登录免费且无任何水印。",
          },
        ],
      },
      en: {
        name: "German Lebenslauf Template (DACH)",
        tagline: "Tabular German resume with MM/YYYY dates, 3:4 photo, birthplace, and signature line",
        seoTitle: "Free German Lebenslauf Template (DACH Standard PDF)",
        seoDescription:
          "Create a tabular German Lebenslauf online for free. Supports 3:4 portrait photo, birthplace, nationality, signature block, and combined Bewerbungsmappe PDF.",
        keywords: [
          "german lebenslauf template",
          "tabellarischer lebenslauf PDF",
          "DACH resume builder free",
          "bewerbungsmappe PDF maker",
        ],
        layoutLabel: "German Tabular CV",
        atsLabel: "DACH Hiring Standard",
        bestFor: ["Germany / Austria / Switzerland Roles", "German University Graduates", "EU Blue Card Engineering Roles", "Corporate & Finance in DACH"],
        overview: [
          "Employers in Germany, Austria, and Switzerland expect a reverse-chronological Tabellarischer Lebenslauf—crisp MM/YYYY date columns on the left, structured roles on the right, and a clean place/date/signature block at the bottom.",
          "Enable DE-DIN compliance mode to surface optional birthplace and nationality fields, 3:4 portrait framing, and one-click Bewerbungsmappe export combining your Anschreiben, Lebenslauf, and certificates.",
        ],
        highlights: [
          "Authentic DACH tabular layout with 3:4 photo and closing signature block",
          "DE-DIN compliance toggle with birthplace, nationality, and target company",
          "Merge Anschreiben + Lebenslauf + certificates into one Bewerbungsmappe PDF",
          "Free, no sign-up, and watermark-free selectable text PDF",
        ],
        writingTips: [
          "Use consistent MM/YYYY date ranges across work experience and university degrees.",
          "Upload Arbeitszeugnisse or degree certificates in the Certificates panel to bundle everything into one PDF.",
          "Pair with our DIN 5008 Anschreiben template to share contact and target-company details automatically.",
        ],
        faq: [
          {
            question: "Can I bundle Anschreiben, Lebenslauf, and certificates into one PDF?",
            answer: "Yes. In DE-DIN mode, the Export dialog generates a complete Bewerbungsmappe PDF in the exact German application order.",
          },
          {
            question: "Can I hide the photo or birthplace if a German company prefers anonymous CVs?",
            answer: "Yes. Every personal field and photo can be toggled off non-destructively at any time.",
          },
          {
            question: "Is the German Lebenslauf template free?",
            answer: "Yes. Editing and exporting both individual PDFs and full packets is completely free.",
          },
        ],
      },
      de: {
        name: "Tabellarischer Lebenslauf (DACH)",
        tagline: "Deutscher Standard-Lebenslauf mit MM/JJJJ-Spalte, 3:4-Foto, Geburtsort und Unterschrift",
        seoTitle: "Tabellarischer Lebenslauf kostenlos (DIN-Vorlage PDF)",
        seoDescription:
          "Tabellarischen Lebenslauf für Deutschland, Österreich & die Schweiz kostenlos ohne Anmeldung erstellen. Mit 3:4-Foto, Unterschrift & kompletter Bewerbungsmappe.",
        keywords: [
          "lebenslauf erstellen kostenlos ohne anmeldung",
          "tabellarischer lebenslauf ausbildung werkstudent PDF",
          "lebenslauf ohne abo vorlage PDF",
          "bewerbungsmappe PDF erstellen",
        ],
        layoutLabel: "Tabellarischer Lebenslauf",
        atsLabel: "DACH-Standard (A4)",
        bestFor: ["Fach- & Führungskräfte", "Absolventen & Werkstudenten", "IT, Engineering & Consulting", "Bewerbungen in Deutschland, AT & CH"],
        overview: [
          "Ein klassischer tabellarischer Lebenslauf überzeugt im DACH-Raum durch klare Struktur: Datumsangaben im Format MM/JJJJ links, Stationen und Erfolge rechts sowie Ort, Datum und Unterschrift am Ende.",
          "Im DE-DIN-Modus stehen Ihnen direkt Felder für Geburtsort, Staatsangehörigkeit, ein 3:4-Bewerbungsfoto und das Zielunternehmen zur Verfügung – inklusive Export als komplette Bewerbungsmappe.",
        ],
        highlights: [
          "Saubere zweispaltige Tabellenstruktur nach deutschem Bewerbungsstandard",
          "Optionale Felder für Geburtsort, Staatsangehörigkeit und 3:4-Bewerbungsfoto",
          "Kombinierbar mit DIN 5008 Anschreiben & Zeugnissen als Bewerbungsmappe PDF",
          "Kostenlos, ohne Registrierung und ohne Wasserzeichen als PDF exportierbar",
        ],
        writingTips: [
          "Listen Sie berufliche Stationen und Studium antichronologisch (aktuellste zuerst) im Format MM/JJJJ auf.",
          "Ergänzen Sie Arbeitszeugnisse oder Zertifikate im Bereich „Zeugnisse“, um alles sauber in einer Datei zu versenden.",
          "Passen Sie mit einem Klick die Akzentfarbe an Ihr DIN 5008 Anschreiben an.",
        ],
        faq: [
          {
            question: "Kann ich Anschreiben, Lebenslauf und Zeugnisse in einer PDF-Datei bündeln?",
            answer: "Ja. Im Export-Menü können Sie automatisch eine vollständige Bewerbungsmappe (Anschreiben → Lebenslauf → Zeugnisse) als ein PDF generieren.",
          },
          {
            question: "Muss ich mich für den Download anmelden?",
            answer: "Nein. Sie können Ihren Lebenslauf sofort im Browser erstellen und ohne Konto oder Wasserzeichen herunterladen.",
          },
          {
            question: "Kann ich das Bewerbungsfoto bei Bedarf ausblenden?",
            answer: "Ja, Foto, Geburtsdatum und weitere persönliche Angaben lassen sich jederzeit mit einem Klick ausblenden.",
          },
        ],
      },
    },
  },
  {
    id: "de-anschreiben",
    region: "de",
    locales: {
      zh: {
        name: "德国 DIN 5008 求职信（Anschreiben）模板",
        tagline: "符合德国 DIN 5008 商务信函规范的求职信，自动读取履历联系人与目标公司",
        seoTitle: "德国求职信 Anschreiben 模板免费制作 - DIN 5008 | EasyResume",
        seoDescription:
          "免费在线制作符合德国 DIN 5008 规范的求职信（Anschreiben）。自动复用个人联系信息与目标公司，支持与 Lebenslauf 和证书合并导出为 Bewerbungsmappe PDF。",
        keywords: [
          "德国求职信模板",
          "Anschreiben模板",
          "DIN 5008求职信",
          "Bewerbungsmappe PDF",
        ],
        layoutLabel: "DIN 5008 商务信函",
        atsLabel: "德国求职信规范",
        bestFor: ["德国正式岗位投递", "实习 / Pflichtpraktikum", "双元制 / Werkstudent", "德国大学申请动机信"],
        overview: [
          "德国企业在收到简历时高度重视一封格式工整的「Anschreiben（求职信）」。EasyResume 依据 DIN 5008 信函规范排布发件人信息、目标公司地址栏、日期、加粗主题行（Betreff）与正文段落。",
          "它直接读取你同一份简历里的联系方式、目标企业名（Target Company）与经历亮点，无需重新排版信头，即可与 Lebenslauf 合并为标准套包 PDF。",
        ],
        highlights: [
          "严格遵循 DIN 5008 信头、收件方区块、日期与 Betreff 主题行布局",
          "自动复用个人联系信息与目标企业名称，配色与 Lebenslauf 保持一致",
          "支持在「套包 PDF」中自动排在第一页，后接 Lebenslauf 与证书附件",
          "免登录免费导出，无任何推广水印",
        ],
        writingTips: [
          "在基本信息面板填写「Target Company（目标公司）」，信头收件方与称呼会自动对齐。",
          "正文控制在 1 页以内，重点说明为何匹配该岗位及过往可量化成果。",
          "最终投递建议使用「Bewerbungsmappe 套包导出」，合并成一份整洁 PDF。",
        ],
        faq: [
          {
            question: "Anschreiben 可以直接和 Lebenslauf 合并成一个 PDF 吗？",
            answer: "可以。在 DE-DIN 合规模式下导出「投递套包 PDF」，系统会自动生成 Anschreiben → Lebenslauf → 证书附件的完整文件。",
          },
          {
            question: "在哪里修改信里的目标公司名称？",
            answer: "切换到 DE-DIN 合规模式后，在基本信息面板的地区专属字段中填写 targetCompany（目标公司）即可。",
          },
          {
            question: "使用该模板需要付费吗？",
            answer: "完全免费，免登录即可编辑与导出无水印 PDF。",
          },
        ],
      },
      en: {
        name: "German DIN 5008 Anschreiben Template",
        tagline: "DIN 5008 compliant German cover letter linked directly to your Lebenslauf data",
        seoTitle: "Free German Anschreiben Template (DIN 5008 Cover Letter)",
        seoDescription:
          "Write a DIN 5008 German cover letter (Anschreiben) online for free. Shares data with your Lebenslauf and merges into one Bewerbungsmappe PDF without watermarks.",
        keywords: [
          "german anschreiben template",
          "DIN 5008 cover letter PDF",
          "anschreiben vorlage free",
          "german job application packet",
        ],
        layoutLabel: "DIN 5008 Cover Letter",
        atsLabel: "German Business Standard",
        bestFor: ["Full-Time Roles in Germany", "Internships & Werkstudent", "DACH Corporate Applications", "Paired Bewerbungsmappe Submissions"],
        overview: [
          "German hiring managers expect an Anschreiben formatted to DIN 5008 business letter rules—sender block, recipient company address, right-aligned date, bold subject line (Betreff), and concise motivation.",
          "EasyResume automatically pulls your contact details and target company from your resume data so your cover letter and Lebenslauf share matching typography and accent colors.",
        ],
        highlights: [
          "Authentic DIN 5008 sender, recipient, date, and Betreff alignment",
          "Linked directly to your Lebenslauf contact and target company fields",
          "Auto-prepends as page 1 inside the Bewerbungsmappe packet PDF export",
          "Free, no sign-up, and watermark-free vector PDF",
        ],
        writingTips: [
          "Keep the Anschreiben strictly to one crisp A4 page.",
          "Connect two specific achievements from your Lebenslauf directly to the role requirements.",
          "Use the Packet PDF export to deliver Anschreiben, Lebenslauf, and certificates in a single file.",
        ],
        faq: [
          {
            question: "How do I set the recipient company on the Anschreiben?",
            answer: "Enable DE-DIN compliance mode in Basic Info and fill in the Target Company field—it updates the letter automatically.",
          },
          {
            question: "Does it export together with my Lebenslauf?",
            answer: "Yes. Choose the Application Packet PDF export option to combine Anschreiben, Lebenslauf, and certificates in one click.",
          },
          {
            question: "Is there any cost or account required?",
            answer: "No account and no fee—everything renders and exports locally in your browser.",
          },
        ],
      },
      de: {
        name: "DIN 5008 Anschreiben-Vorlage",
        tagline: "Professionelles Bewerbungsanschreiben nach DIN 5008 – automatisch mit Ihrem Lebenslauf verknüpft",
        seoTitle: "Anschreiben Vorlage DIN 5008 kostenlos als PDF erstellen",
        seoDescription:
          "DIN 5008 Anschreiben kostenlos online schreiben und als PDF ohne Wasserzeichen speichern. Direkt kombinierbar mit Ihrem Lebenslauf zur Bewerbungsmappe.",
        keywords: [
          "anschreiben vorlage PDF kostenlos",
          "DIN 5008 anschreiben deckblatt muster",
          "bewerbungsschreiben erstellen ohne abo",
          "anschreiben und lebenslauf PDF",
        ],
        layoutLabel: "DIN 5008 Briefstandard",
        atsLabel: "Deutscher Standard",
        bestFor: ["Festanstellung & Direkteinstieg", "Praktikum & Werkstudent", "Ausbildung & Duales Studium", "Komplette Bewerbungsmappe"],
        overview: [
          "Mit dieser DIN-5008-Vorlage erstellen Sie ein formgerechtes Bewerbungsanschreiben inklusive Absenderblock, Empfängeradresse, aktuellem Datum, prägnanter Betreffzeile und stimmiger Grußformel.",
          "Ihre Kontaktdaten und das Zielunternehmen werden direkt aus Ihren Lebenslauf-Daten übernommen – so passen Anschreiben und Lebenslauf optisch perfekt zusammen.",
        ],
        highlights: [
          "Sauberes DIN-5008-Layout mit Absender, Empfängerblock und Betreffzeile",
          "Automatische Übernahme Ihrer Kontaktdaten und des Zielunternehmens",
          "Nahtlose Bündelung mit Lebenslauf und Zeugnissen als Bewerbungsmappe PDF",
          "Ohne Anmeldung, kostenlos und frei von Wasserzeichen",
        ],
        writingTips: [
          "Halten Sie das Anschreiben unbedingt auf einer einzigen DIN-A4-Seite.",
          "Verknüpfen Sie zwei konkrete Erfolge aus Ihrem Lebenslauf direkt mit den Anforderungen der Stelle.",
          "Nutzen Sie den Export als „Komplette Bewerbungsmappe (PDF)“ für den Versand per E-Mail oder Portal.",
        ],
        faq: [
          {
            question: "Wo trage ich das Zielunternehmen für das Anschreiben ein?",
            answer: "Aktivieren Sie im Bereich „Persönliche Daten“ den Modus „Deutschland / DACH (DIN)“ und füllen Sie das Feld „Zielunternehmen“ aus.",
          },
          {
            question: "Kann ich das Anschreiben zusammen mit meinem Lebenslauf als ein PDF speichern?",
            answer: "Ja. Über „Komplette Bewerbungsmappe (PDF)“ werden Anschreiben, Lebenslauf und hochgeladene Zeugnisse automatisch zusammengefügt.",
          },
          {
            question: "Ist die Nutzung wirklich kostenlos?",
            answer: "Ja, die Vorlage sowie alle PDF-Exporte sind komplett kostenlos und ohne Konto nutzbar.",
          },
        ],
      },
    },
  },
  {
    id: "fr-cv",
    region: "fr",
    locales: {
      zh: {
        name: "法国标准 CV 模板",
        tagline: "贴合法语职场习惯的双栏 CV：支持 3:4 头像、驾照（Permis）与 Alternance 学徒制节奏",
        seoTitle: "法国求职简历 CV 模板免费制作 - 含驾照与 Alternance | EasyResume",
        seoDescription:
          "免费在线制作符合法国招聘习惯的现代 CV。支持 3:4 头像、Permis 驾照、Alternance 实习/学徒制节奏字段，可搭配动机信导出完整法语求职 PDF。",
        keywords: [
          "法国CV模板",
          "法语简历模板免费",
          "Alternance简历",
          "French CV maker",
        ],
        layoutLabel: "法国现代双栏 CV",
        atsLabel: "法国企业标准格式",
        bestFor: ["法国 CDI / CDD 求职", "法国留学 Stage / Alternance", "法语区科技与商科岗位", "工程师学校学生"],
        overview: [
          "法国求职简历（CV）强调一页紧凑呈现、清晰的语言与工具栏，以及法国特色的实用信息——例如是否持有驾照（Permis B）和学徒制学校/公司轮换节奏（Rythme d'alternance）。",
          "切换到 FR-CV 合规模式后，编辑器会自动启用这些法语专属字段与 3:4 照片比例，并可与「Lettre de motivation」法语动机信一键合并导出。",
        ],
        highlights: [
          "地道法语双栏布局：左侧个人优势与技能，右侧工作与教育经历",
          "内置 Permis 驾照与 Alternance 轮换节奏专用字段",
          "支持与法语动机信及文凭附件合并导出为 Dossier de candidature PDF",
          "免登录免费使用，浏览器本地导出无水印 PDF",
        ],
        writingTips: [
          "申请法国 Stage 或 Alternance 时，建议在头部明确写清可入职日期与学徒节奏。",
          "语言水平建议按 CEFR 标准（如 Anglais C1 / Français B2）标注。",
          "可搭配「fr-lettre-motivation」一并生成完整的法国求职套包 PDF。",
        ],
        faq: [
          {
            question: "在法国投简历支持不放照片吗？",
            answer: "支持。虽然部分法国企业习惯看到照片，但你随时可以在基本资料面板一键隐藏头像与敏感信息。",
          },
          {
            question: "支持导出法国动机信和 CV 合并成一个文件吗？",
            answer: "可以。在 FR-CV 模式下选择「导出投递套包 PDF」，即可按动机信 → CV → 证书顺序自动合并。",
          },
          {
            question: "有语言要求或付费限制吗？",
            answer: "工作台已完整支持法语界面与模板，所有编辑与导出免费无水印。",
          },
        ],
      },
      en: {
        name: "French CV Template (Modern France)",
        tagline: "Two-column French CV with 3:4 portrait, driving license (Permis), and Alternance rhythm",
        seoTitle: "Free French CV Template Online (Modern PDF Maker)",
        seoDescription:
          "Build a modern French CV online for free. Includes 3:4 photo framing, Permis B, Alternance rhythm fields, and combined Dossier de candidature PDF export.",
        keywords: [
          "french cv template",
          "french resume builder free",
          "alternance cv template PDF",
          "modele cv francais PDF",
        ],
        layoutLabel: "French Two-Column CV",
        atsLabel: "France Hiring Standard",
        bestFor: ["CDI / CDD Roles in France", "Stage & Alternance Applicants", "French Tech & Product Roles", "Grande École Graduates"],
        overview: [
          "Recruiters in France favor a tight one-page two-column CV highlighting core skills, languages, and French-specific logistics such as driving license (Permis B) and Alternance school/company schedules.",
          "Switch to FR-CV compliance mode to reveal these dedicated fields and combine your CV with a matching Lettre de motivation in one PDF packet.",
        ],
        highlights: [
          "Clean French two-column hierarchy tuned for one-page scannability",
          "Dedicated fields for Permis / mobility and Alternance schedule",
          "Merges with Lettre de motivation and diplomas into one Dossier PDF",
          "Free, no sign-up, and watermark-free selectable text PDF",
        ],
        writingTips: [
          "State your availability or Alternance rhythm prominently near the top for internships and work-study roles.",
          "Include CEFR levels for languages (e.g., Anglais C1, Espagnol B1).",
          "Pair with the French Lettre de motivation template when portals ask for a full dossier.",
        ],
        faq: [
          {
            question: "Does the French CV template support Alternance and Stage applications?",
            answer: "Yes. FR-CV mode includes a dedicated Alternance rhythm field that displays cleanly in the CV header.",
          },
          {
            question: "Can I merge my French CV and Lettre de motivation into one PDF?",
            answer: "Yes. Use the Application Packet PDF option in the Export dialog to combine them automatically.",
          },
          {
            question: "Is it free to export without an account?",
            answer: "Yes, completely free with zero watermarks.",
          },
        ],
      },
      fr: {
        name: "Modèle de CV Français Moderne",
        tagline: "CV bicolonne moderne avec photo 3:4, Permis B et mention Alternance / Stage",
        seoTitle: "Modèle de CV français gratuit sans inscription (PDF)",
        seoDescription:
          "Créez un CV français moderne gratuitement sans compte. Inclut photo 3:4, Permis, rythme d'alternance et export PDF sans filigrane ou dossier complet.",
        keywords: [
          "modèle cv français gratuit",
          "créer un cv gratuit sans inscription ni filigrane",
          "cv alternance modèle gratuit PDF",
          "cv reconversion stage sans abonnement",
        ],
        layoutLabel: "CV Bicolonne Français",
        atsLabel: "Adapté au recrutement en France",
        bestFor: ["CDI / CDD en France", "Recherche d'Alternance & Stage", "Profils Tech, Produit & Marketing", "Jeunes diplômés & Grandes Écoles"],
        overview: [
          "Conçu selon les attentes des recruteurs en France, ce modèle bicolonne met immédiatement en valeur votre intitulé de poste, vos compétences clés, vos langues ainsi que les informations pratiques attendues comme le Permis B ou le rythme d'alternance.",
          "En activant le mode FR-CV, vous accédez aux champs dédiés et pouvez assembler votre Lettre de motivation, votre CV et vos justificatifs dans un seul dossier PDF.",
        ],
        highlights: [
          "Mise en page bicolonne claire optimisée pour tenir sur une page A4",
          "Champs dédiés : Permis / Mobilité, rythme d'alternance et photo 3:4",
          "Combinable avec votre Lettre de motivation en un Dossier de candidature PDF",
          "Gratuit, sans inscription et export PDF vectoriel sans filigrane",
        ],
        writingTips: [
          "Indiquez clairement votre disponibilité ou votre rythme d'alternance dès l'en-tête pour capter l'attention.",
          "Précisez votre niveau de langue (ex. Anglais C1, TOEIC 920) et vos chiffres clés par expérience.",
          "Pensez à utiliser l'export « Dossier complet (PDF) » pour joindre lettre et diplômes en un fichier.",
        ],
        faq: [
          {
            question: "Puis-je créer un CV d'alternance ou de stage avec ce modèle ?",
            answer: "Oui. Le mode FR-CV inclut un champ dédié au rythme d'alternance et met en avant votre formation et vos projets.",
          },
          {
            question: "L'export PDF ajoute-t-il un filigrane ou demande-t-il un paiement ?",
            answer: "Jamais. Tous nos modèles et l'export PDF sont gratuits, sans compte et sans aucun filigrane.",
          },
          {
            question: "Puis-je masquer la photo sur mon CV ?",
            answer: "Oui, la photo de profil peut être masquée ou affichée à tout moment en un clic.",
          },
        ],
      },
    },
  },
  {
    id: "fr-lettre-motivation",
    region: "fr",
    locales: {
      zh: {
        name: "法国求职动机信（Lettre de motivation）模板",
        tagline: "符合法国 Objet / Madame, Monsieur 规范的动机信，自动匹配 CV 配色与投递对象",
        seoTitle: "法国求职动机信模板免费制作 - 一键合并 CV 导出 PDF | EasyResume",
        seoDescription:
          "免费在线制作标准法国求职动机信（Lettre de motivation）。包含发件人、收件企业、Objet 主题与标准法语信函格式，支持与法国 CV 一键合并导出 PDF。",
        keywords: [
          "法国动机信模板",
          "Lettre de motivation模板",
          "法语求职信PDF",
          "法国实习动机信",
        ],
        layoutLabel: "法国标准动机信",
        atsLabel: "法国招聘信函规范",
        bestFor: ["法国实习 / Alternance 申请", "法国 CDI / CDD 岗位", "法国高校及商学院申请", "法语区完整求职套包"],
        overview: [
          "无论是投递法国企业岗位、申请 Alternance 学徒制还是法国高校，规范的「Lettre de motivation」都是必备文件。EasyResume 按法国商务信函格式组织发件人、收件公司、地点日期、Objet 主题与三段式正文（Vous / Moi / Nous）。",
          "与你的法国 CV 共享基础信息，确保字体、页边距与主题色高度一致，还可一键合并成单个 Dossier de candidature PDF。",
        ],
        highlights: [
          "标准法语动机信结构：发件人、收件方、地点日期、Objet 与标准敬语",
          "与法国 CV 共用联系人与目标公司字段，排版风格统一",
          "支持在「套包 PDF」中排在首页并与法国 CV、文凭证书合并输出",
          "免登录免费在线编辑并导出无水印 A4 PDF",
        ],
        writingTips: [
          "在地区专属字段填写目标公司名称（targetCompany），信函收件方会自动同步。",
          "经典法语动机信遵循「Vous（贵司需求）→ Moi（我的匹配能力）→ Nous（合作价值）」结构，控制在一页内。",
          "投递时直接使用套包导出功能，把动机信、CV 与学历证明整合成单一 PDF。",
        ],
        faq: [
          {
            question: "法国动机信和法国 CV 能导出到同一个 PDF 里吗？",
            answer: "可以。切换到 FR-CV 模式后点击导出「投递套包 PDF」，即可自动生成完整求职文件包。",
          },
          {
            question: "需要另外付钱才能导出吗？",
            answer: "不需要，编辑与 PDF 导出全部免费且无水印。",
          },
          {
            question: "支持在手机或 iPad 上微调吗？",
            answer: "支持，Web 端自适应移动浏览器，也可与 EasyResume iOS App 互通数据。",
          },
        ],
      },
      en: {
        name: "French Lettre de motivation Template",
        tagline: "Structured French cover letter with Objet line, matched styling, and packet PDF merge",
        seoTitle: "Free French Cover Letter Template (Lettre de motivation)",
        seoDescription:
          "Write a French Lettre de motivation online for free. Includes Objet line, recipient block, shared CV styling, and combined Dossier de candidature PDF.",
        keywords: [
          "lettre de motivation template",
          "french cover letter builder free",
          "modele lettre de motivation PDF",
          "french internship cover letter",
        ],
        layoutLabel: "French Cover Letter",
        atsLabel: "France Application Standard",
        bestFor: ["France Internships & Alternance", "CDI / CDD Applications", "French University Admissions", "Combined Dossier Submissions"],
        overview: [
          "French employers and universities expect a structured Lettre de motivation featuring sender details, recipient company, city/date, a crisp Objet line, and formal opening/closing salutations.",
          "EasyResume pairs your Lettre de motivation directly with your French CV so colors, fonts, and contact details stay unified—and lets you merge both into a single Dossier de candidature PDF.",
        ],
        highlights: [
          "Follows traditional French Objet and Madame, Monsieur letter structure",
          "Shares contact info and Target Company automatically with your French CV",
          "Merges with French CV and certificates in one Dossier de candidature PDF",
          "Free, no sign-up, and watermark-free vector PDF export",
        ],
        writingTips: [
          "Structure your body concisely around Vous (the company), Moi (your relevant skills), and Nous (future value).",
          "Keep the letter to a single A4 page with generous margins.",
          "Use the Packet PDF exporter to bundle your Lettre de motivation, CV, and diplomas cleanly.",
        ],
        faq: [
          {
            question: "Can I export my Lettre de motivation and French CV as a single PDF?",
            answer: "Yes. Enable FR-CV mode and choose the Application Packet PDF option in the Export modal.",
          },
          {
            question: "Where do I enter the company name for the letter header?",
            answer: "Fill in the Target Company field under Regional Fields in Basic Info.",
          },
          {
            question: "Is there any watermark on the exported PDF?",
            answer: "Never. All exports are 100% clean and free.",
          },
        ],
      },
      fr: {
        name: "Modèle Lettre de motivation",
        tagline: "Lettre structurée (Objet, Madame, Monsieur) coordonnée avec votre CV français",
        seoTitle: "Modèle Lettre de motivation gratuit en PDF sans filigrane",
        seoDescription:
          "Rédigez votre lettre de motivation gratuitement en ligne : en-tête, Objet, formule de politesse et fusion automatique avec votre CV en un seul dossier PDF.",
        keywords: [
          "modèle lettre de motivation PDF gratuit",
          "lettre de motivation alternance gratuit",
          "créer lettre de motivation sans inscription ni filigrane",
          "dossier de candidature PDF",
        ],
        layoutLabel: "Courrier de candidature",
        atsLabel: "Norme française (A4)",
        bestFor: ["Candidature Alternance & Stage", "Postes CDI / CDD", "Admissions Écoles & Masters", "Dossier complet en PDF"],
        overview: [
          "Ce modèle suit les codes de la lettre de motivation en France : bloc coordonnées, entreprise destinataire, lieu et date, ligne Objet claire et mise en page aérée adaptée à la méthode Vous – Moi – Nous.",
          "Vos informations et votre entreprise cible sont partagées avec votre CV français pour un rendu visuel parfaitement homogène, prêt à être fusionné en un seul Dossier de candidature PDF.",
        ],
        highlights: [
          "Structure française conforme : coordonnées, Objet, Madame, Monsieur et signature",
          "Typographie et couleur harmonisées automatiquement avec votre CV Français",
          "Fusion automatique en Dossier complet PDF (Lettre + CV + diplômes)",
          "Gratuit, sans compte et export PDF vectoriel sans filigrane",
        ],
        writingTips: [
          "Renseignez le champ « Entreprise ciblée » dans vos coordonnées pour remplir l'en-tête.",
          "Restez sur une seule page A4 avec trois paragraphes nets : Vous, Moi, Nous.",
          "Utilisez « Dossier complet (PDF) » pour envoyer lettre, CV et justificatifs dans un document unique.",
        ],
        faq: [
          {
            question: "Comment fusionner ma lettre de motivation et mon CV en un seul PDF ?",
            answer: "Dans la fenêtre d'exportation en mode FR-CV, cliquez sur « Dossier complet (PDF) » pour tout assembler automatiquement.",
          },
          {
            question: "Le téléchargement est-il payant ou limité ?",
            answer: "Non. L'édition et l'exportation PDF sont illimitées, gratuites et sans inscription.",
          },
          {
            question: "Puis-je modifier mon dossier depuis mon iPhone ?",
            answer: "Oui, via l'export JSON compatible ou la synchronisation Apple avec l'application iOS EasyResume.",
          },
        ],
      },
    },
  },
];

const RAW_FEATURE_SEO_CATALOG: RawFeatureSeoEntry[] = [
  {
    slug: "ats-resume-checker",
    ctaHref: "/app/dashboard/resumes?action=create",
    secondaryCtaHref: (locale) => `/${locale}/guides/ats-resume-guide`,
    relatedTemplates: ["classic", "minimalist", "elegant"],
    locales: {
      zh: {
        badge: "免费本地 ATS 体检",
        title: "免费 ATS 简历体检与 JD 关键词匹配检测（免登录本地运行）",
        seoTitle: "免费 ATS 简历体检与 JD 关键词检测工具 | EasyResume",
        seoDescription:
          "免费免登录的本地 ATS 简历检测工具：一键评估单栏排版友好度、北美无照片与 US Letter 合规项、量化成果与强动词表达，粘贴招聘 JD 秒测关键词匹配率与缺失技能。",
        keywords: [
          "ATS简历检测",
          "免费ATS简历体检",
          "JD关键词匹配",
          "英文简历ATS评分",
          "外企简历ATS优化",
        ],
        lead: "很多简历在人工筛查前就因为多栏错位、遗漏岗位核心关键词或违反目标地区格式规范而被 ATS 系统降权。EasyResume 内置 100% 本地运行的 ATS 体检与 JD 关键词匹配工具，无需注册、无需上传简历，实时查看 ATS 评分并一键修复版式与合规问题。",
        ctaLabel: "免费运行 ATS 简历体检",
        secondaryCtaLabel: "阅读 ATS 简历避坑指南",
        highlights: [
          {
            title: "7 项结构与合规实时检查",
            detail: "自动核查单栏可解析布局、US Letter 纸张、反歧视无头像规范、敏感字段隐藏、核心联系方式、量化数据与强动词开头。",
          },
          {
            title: "粘贴招聘 JD，定位缺失关键词",
            detail: "支持粘贴英文、德文或法文职位描述，实时统计已命中关键词、缺失关键词与 JD 匹配分，针对性补全经历要点。",
          },
          {
            title: "一键修复模板与 US-ATS 合规模式",
            detail: "检测到双栏错位或地区合规风险时，支持一键切换单栏 Classic 模板或套用 US-ATS 模式，保留全部原始数据不丢失。",
          },
          {
            title: "100% 浏览器本地运行，零隐私上传",
            detail: "简历内容与招聘 JD 全程在本地浏览器中解析打分，无需注册登录，不向第三方服务器上传你的个人信息。",
          },
        ],
        steps: [
          {
            title: "在工作台编写简历或导入 JSON",
            detail: "新建简历或直接导入已有的 Web / iOS EasyResume JSON 文件，所有内容即时加载。",
          },
          {
            title: "打开顶部「ATS 体检」弹窗",
            detail: "即时查看综合 ATS 评分、结构与合规检查清单，定位排版或字段隐患。",
          },
          {
            title: "粘贴目标岗位的 Job Description",
            detail: "对比你的简历与目标 JD，直观查看已覆盖和待补充的技能与行业关键词。",
          },
          {
            title: "一键修正并导出可选中矢量 PDF",
            detail: "应用合规建议并微调表述后，免费导出无水印、文本完整可选中的矢量 PDF。",
          },
        ],
        faq: [
          {
            question: "ATS 简历检测工具需要登录或付费吗？",
            answer: "完全免费且免登录。你可以无限次运行 ATS 兼容度体检和 JD 关键词比对，并在调整后免费导出无水印 PDF。",
          },
          {
            question: "检测时会把我的简历或 JD 上传到服务器吗？",
            answer: "不会。EasyResume 的 ATS 检测与关键词匹配完全在你的浏览器本地计算，不会上传或保存你的简历原文。",
          },
          {
            question: "这个评分是模拟 Workday 或 Greenhouse 内部打分吗？",
            answer: "并非黑盒模拟。我们透明列出每一项可核查的 ATS 兼容规则（单栏文本流、无照片/无敏感字段、联系方式、量化成果、强动词）以及目标 JD 关键词覆盖率，帮你解决真正会影响机器解析与招聘官初筛的问题。",
          },
        ],
      },
      en: {
        badge: "Free Local ATS Resume Checker",
        title: "Free ATS Resume Checker & Job Description Keyword Matcher",
        seoTitle: "Free ATS Resume Checker & Keyword Matcher (No Sign-Up)",
        seoDescription:
          "Run a free, local ATS Resume Checker in your browser—score ATS compatibility, US Letter & no-photo norms, quantified impact, and job description keyword match.",
        keywords: [
          "free ATS resume checker",
          "ATS resume scanner no login",
          "ATS score checker",
          "ATS CV checker",
          "job description keyword matcher",
          "resume keyword checker",
        ],
        lead: "Before a recruiter reads your resume, Applicant Tracking Systems extract raw text and filter for role-specific keywords. EasyResume includes a free, 100% local ATS Resume Checker & Keyword Matcher right inside the editor—no sign-up, no paywall, and no server upload of your private resume.",
        ctaLabel: "Run Free ATS Resume Checker",
        secondaryCtaLabel: "Read the ATS Resume Guide",
        highlights: [
          {
            title: "7-Point ATS Compatibility & Readiness Score",
            detail: "Checks single-column parseability, US Letter sizing, US/CA/UK no-photo and anti-discrimination compliance, complete contact info, quantified metrics, and strong action-verb openers.",
          },
          {
            title: "Job Description Keyword Matcher",
            detail: "Paste any target job description (English, German, or French) to see your keyword match score, matched terms, and missing skills at a glance.",
          },
          {
            title: "One-Click Layout & US-ATS Compliance Fixes",
            detail: "Switch to a clean single-column ATS template or apply US-ATS compliance mode (hiding photo and birthdate without deleting data) directly from the checker.",
          },
          {
            title: "Runs 100% Locally—Never Uploads Your Resume",
            detail: "Unlike cloud ATS scanners that require an account and store your PDF, every check and keyword scan runs privately inside your browser.",
          },
        ],
        steps: [
          {
            title: "Open Your Resume or Import JSON",
            detail: "Draft in the live editor or import an EasyResume Web/iOS JSON file—no account required.",
          },
          {
            title: "Launch the Built-In ATS Checker",
            detail: "Click ATS Checker in the toolbar to view your ATS Readiness Score and compatibility checklist.",
          },
          {
            title: "Paste Your Target Job Description",
            detail: "Scan matched and missing keywords against the real posting and weave authentic skills into your bullets.",
          },
          {
            title: "Apply Fixes & Export Selectable Vector PDF",
            detail: "Fix structure or compliance warnings in one click and export a clean, watermark-free PDF with selectable text.",
          },
        ],
        faq: [
          {
            question: "Is the ATS Resume Checker really free with no sign-up?",
            answer: "Yes. You can run unlimited ATS compatibility checks, scan unlimited job descriptions for missing keywords, and export watermark-free PDFs without creating an account or hitting a paywall.",
          },
          {
            question: "Do you upload my resume or job description to a server?",
            answer: "No. Both the ATS compatibility checklist and job description keyword matching run completely locally in your browser so your personal details stay private.",
          },
          {
            question: "Does this fake a Workday or Greenhouse score?",
            answer: "No. Every employer configures ATS filters differently. Instead of an opaque score, EasyResume gives you a transparent breakdown of parseable single-column structure, regional compliance, measurable achievements, strong action verbs, and exact keyword overlap with your target job description.",
          },
          {
            question: "Does it also work as an ATS CV Checker for UK and EU roles?",
            answer: "Yes. You can keep A4 paper sizing for UK/EU CVs while still checking single-column parseability, no-photo norms, quantified impact, action verbs, and job description keyword coverage.",
          },
        ],
      },
    },
  },
  {
    slug: "regional-application-packet",
    ctaHref: "/app/dashboard/resumes?action=create",
    secondaryCtaHref: (locale) =>
      locale === "zh" || locale === "en" || locale === "ja"
        ? `/${locale}/templates`
        : `/${locale}`,
    relatedTemplates: ["de-lebenslauf", "jp-rirekisho", "fr-cv"],
    locales: {
      zh: {
        badge: "多国求职合规 · 套包导出",
        title: "美/日/德/法多国求职合规模式与一键投递套包 PDF",
        seoTitle: "多国求职合规与一键合并投递套包 PDF - US/JP/DE/FR | EasyResume",
        seoDescription:
          "一键切换 US-ATS（隐藏照片生日）、日本 JIS 履历书、德国 DIN 与法国 CV 合规字段，并将求职信、简历与证书附件合并导出为单个 A4 PDF 套包。",
        keywords: [
          "多国简历格式",
          "Bewerbungsmappe合成",
          "简历证书合并PDF",
          "US ATS无照片简历",
          "日本JIS简历工具",
        ],
        lead: "不同国家的招聘规范完全不同：北美忌讳放照片和生日，日本要求 JIS 表格和最近车站，德法习惯把求职信、简历与证书合并成一份文件。EasyResume 把多国合规字段与套包 PDF 合并直接做进工作台。",
        ctaLabel: "立即体验多国合规模式",
        secondaryCtaLabel: "浏览全部 17 套模板",
        highlights: [
          {
            title: "4 大求职地区合规模式一键切换",
            detail: "支持 US-ATS（非破坏性隐藏照片/生日并切 US Letter）、JP-JIS、DE-DIN 与 FR-CV，数据不丢失。",
          },
          {
            title: "求职信 + 简历 + 证书一键合并 PDF",
            detail: "德国模式下自动按 Anschreiben → Lebenslauf → 证书排布，法国模式下按动机信 → CV → 附件合并。",
          },
          {
            title: "内置 6 套本地化专用模板",
            detail: "包含日本 JIS 履歴書 / 職務経歴書、德国 Lebenslauf / Anschreiben、法国 CV / 动机信，开箱即用。",
          },
          {
            title: "支持粘贴与管理资质证书图片",
            detail: "在工作台证书面板直接上传或 Cmd/Ctrl+V 粘贴语言成绩、学历或职业资格扫描件并调节宽度。",
          },
        ],
        steps: [
          {
            title: "选择目标地区的模板或合规模式",
            detail: "在设置或侧边栏选择 US-ATS、JP-JIS、DE-DIN 或 FR-CV，界面会自动切换纸张与专用字段。",
          },
          {
            title: "填写地区专属求职信息",
            detail: "按需填写ふりがな/最寄り駅（日本）、出生地/目标公司（德国）或 Permis/Alternance（法国）。",
          },
          {
            title: "可选上传或粘贴证书附件",
            detail: "在证书面板添加成绩单、工作证明或语言证书截图，用于多页投递文件包。",
          },
          {
            title: "导出标准 PDF 或一键投递套包 PDF",
            detail: "打开导出面板即可免费下载单份简历 PDF 或已按顺序合订的完整投递套包 PDF。",
          },
        ],
        faq: [
          {
            question: "切换到 US-ATS 模式会删掉我的照片和生日吗？",
            answer: "不会。合规模式是非破坏性切换，隐藏的字段与照片数据仍保留在本地，切回标准模式或日本/德法模式时立即恢复。",
          },
          {
            question: "套包合并 PDF 支持哪些语言/地区？",
            answer: "德国（Bewerbungsmappe）、法国（Dossier de candidature）会自动把对应求职信放在首页并拼接简历与证书；其他模板也可将当前简历与证书合并导出。",
          },
          {
            question: "合并后的 PDF 有页数限制或水印吗？",
            answer: "完全在浏览器本地合成，无水印、免登录且不收费。",
          },
        ],
      },
      en: {
        badge: "Global Hiring Standards",
        title: "Regional Compliance Modes & One-Click Application Packet PDF",
        seoTitle: "Regional Resume Compliance & Application Packet PDF Maker",
        seoDescription:
          "Switch US-ATS, Japan JIS, Germany DIN, and France CV compliance fields without losing data, and merge cover letter, resume, and certificates into one PDF.",
        keywords: [
          "US ATS no photo mode",
          "bewerbungsmappe PDF builder",
          "japanese JIS rirekisho online",
          "combine resume cover letter certificates PDF",
        ],
        lead: "Every hiring region plays by different rules—US/UK ATS portals penalize photos and birthdates, Japan expects JIS tables, and Germany/France often ask for a single combined PDF packet. EasyResume handles all four natively.",
        ctaLabel: "Try Regional Modes Free",
        secondaryCtaLabel: "Browse All 17 Templates",
        highlights: [
          {
            title: "Non-Destructive Regional Presets",
            detail: "Switch between Standard, US-ATS, JP-JIS, DE-DIN, and FR-CV without deleting your underlying fields or photo.",
          },
          {
            title: "Merged Application Packet PDF",
            detail: "Combine DIN 5008 Anschreiben or French Lettre de motivation, your CV, and certificate images into one ordered PDF.",
          },
          {
            title: "6 Purpose-Built Regional Layouts",
            detail: "Includes Japanese Rirekisho & Shokumukeirekisho, German Lebenslauf & Anschreiben, and French CV & Lettre de motivation.",
          },
          {
            title: "Built-In Certificate Attachment Manager",
            detail: "Upload or paste diplomas, language scores, and reference letters directly into your browser workspace.",
          },
        ],
        steps: [
          {
            title: "Pick a Region or Compliance Mode",
            detail: "Select US-ATS, JP-JIS, DE-DIN, or FR-CV in Basic Info or Mode settings to unlock regional fields and paper sizes.",
          },
          {
            title: "Fill Regional Details Once",
            detail: "Add furigana/commute station (JP), birthplace/target company (DE), or Permis/Alternance rhythm (FR) alongside your core history.",
          },
          {
            title: "Attach Certificates (Optional)",
            detail: "Upload or paste supporting document images in the Certificates panel and adjust display width.",
          },
          {
            title: "Export Single PDF or Combined Packet",
            detail: "Download a crisp local vector PDF or a merged multi-document application packet with zero watermarks.",
          },
        ],
        faq: [
          {
            question: "Does US-ATS mode delete my photo or birthdate?",
            answer: "No. It only hides photo, birthdate, and employment status non-destructively and switches paper size to US Letter.",
          },
          {
            question: "How does the Application Packet PDF order documents?",
            answer: "In DE-DIN mode it orders DIN 5008 Anschreiben → Lebenslauf → Certificates; in FR-CV mode it orders Lettre de motivation → French CV → Certificates.",
          },
          {
            question: "Are packet exports processed on a server?",
            answer: "No. Merging and rendering happen completely locally inside your browser.",
          },
        ],
      },
      de: {
        badge: "DACH-Standard & Bewerbungsmappe",
        title: "Regionale Normen & komplette Bewerbungsmappe als ein PDF",
        seoTitle: "Bewerbungsmappe mit Zeugnissen als ein PDF (DIN 5008)",
        seoDescription:
          "DIN 5008 Anschreiben, tabellarischen Lebenslauf und Zeugnisse kostenlos ohne Anmeldung zu einer Bewerbungsmappe-PDF ohne Wasserzeichen zusammenfügen.",
        keywords: [
          "bewerbungsmappe mit zeugnissen als ein PDF",
          "anschreiben lebenslauf zeugnisse zusammenfügen kostenlos",
          "DIN 5008 bewerbungsmappe ohne anmeldung",
          "lebenslauf ohne abo PDF",
        ],
        lead: "Im DACH-Raum erwarten viele Unternehmen alle Unterlagen sauber geordnet in einer einzigen PDF-Datei. EasyResume verknüpft Ihren Lebenslauf direkt mit dem DIN-5008-Anschreiben und Ihren Zeugnissen.",
        ctaLabel: "Bewerbungsmappe starten",
        secondaryCtaLabel: "Zur Startseite",
        highlights: [
          {
            title: "Automatische Reihenfolge nach deutschem Standard",
            detail: "Exportiert DIN 5008 Anschreiben → Tabellarischer Lebenslauf → Zeugnisse & Zertifikate in einer Datei.",
          },
          {
            title: "Einheitliches Design & gemeinsame Datenbasis",
            detail: "Kontaktdaten, Zielunternehmen und Akzentfarbe werden nahtlos zwischen Anschreiben und Lebenslauf geteilt.",
          },
          {
            title: "Zeugnisse direkt im Editor anhängen",
            detail: "Laden Sie Arbeitszeugnisse oder Urkunden per Upload oder Zwischenablage (Cmd/Ctrl+V) in Ihren Entwurf.",
          },
          {
            title: "100 % lokal im Browser & ohne Wasserzeichen",
            detail: "Keine Anmeldung nötig – Ihre Bewerbungsdaten werden direkt auf Ihrem Gerät verarbeitet.",
          },
        ],
        steps: [
          {
            title: "DE-DIN-Modus im Editor wählen",
            detail: "Aktivieren Sie „Deutschland / DACH (DIN)“ in den persönlichen Daten oder wählen Sie die Lebenslauf-Vorlage.",
          },
          {
            title: "Lebenslauf & Zielunternehmen ausfüllen",
            detail: "Tragen Sie Stationen im Format MM/JJJJ sowie das Zielunternehmen für das Anschreiben ein.",
          },
          {
            title: "Zeugnisse & Zertifikate hochladen",
            detail: "Fügen Sie relevante Nachweise im Bereich „Zeugnisse & Zertifikate“ hinzu.",
          },
          {
            title: "Komplette Bewerbungsmappe (PDF) exportieren",
            detail: "Wählen Sie im Export-Dialog „Komplette Bewerbungsmappe (PDF)“ für ein fertiges Dokument.",
          },
        ],
        faq: [
          {
            question: "In welcher Reihenfolge werden die Dokumente zusammengefügt?",
            answer: "Im DE-DIN-Modus erstellt EasyResume automatisch die Reihenfolge: DIN 5008 Anschreiben → Lebenslauf → hochgeladene Zeugnisse.",
          },
          {
            question: "Kann ich zwischen US-ATS und DE-DIN wechseln, ohne Daten zu verlieren?",
            answer: "Ja. Felder wie Foto oder Geburtsort werden beim Wechsel nicht gelöscht, sondern nur je nach Norm ein- oder ausgeblendet.",
          },
          {
            question: "Fallen für den Mappe-Export Gebühren an?",
            answer: "Nein, der Export der kompletten Bewerbungsmappe ist komplett kostenlos und ohne Wasserzeichen.",
          },
        ],
      },
      fr: {
        badge: "Norme FR & Dossier complet",
        title: "Normes régionales et Dossier de candidature PDF en un clic",
        seoTitle: "Fusionner CV, Lettre & Diplômes en un PDF gratuit",
        seoDescription:
          "Assemblez votre CV français (Alternance, stage), lettre de motivation et diplômes en un seul dossier de candidature PDF gratuit, sans inscription ni filigrane.",
        keywords: [
          "fusionner CV lettre de motivation diplômes PDF",
          "dossier de candidature PDF gratuit sans inscription",
          "CV Alternance et lettre ensemble PDF",
          "CV gratuit sans filigrane",
        ],
        lead: "En France, joindre votre lettre de motivation, votre CV et vos attestations dans un seul PDF bien ordonné simplifie la lecture pour le recruteur. EasyResume automatise tout l'assemblage localement.",
        ctaLabel: "Créer mon dossier PDF",
        secondaryCtaLabel: "Retour à l'accueil",
        highlights: [
          {
            title: "Ordre officiel Lettre → CV → Justificatifs",
            detail: "Le générateur assemble automatiquement votre lettre de motivation, votre CV français et vos certificats.",
          },
          {
            title: "Champs français intégrés (Permis & Alternance)",
            detail: "Activez le mode FR-CV pour afficher Permis B, rythme d'alternance et photo 3:4.",
          },
          {
            title: "Pièces jointes intégrées dans l'éditeur",
            detail: "Importez ou collez vos diplômes et attestations (Cmd/Ctrl+V) et ajustez leur mise en page.",
          },
          {
            title: "Traitement 100 % local sans filigrane",
            detail: "Aucune création de compte requise et aucun téléversement vers un serveur tiers.",
          },
        ],
        steps: [
          {
            title: "Activer le mode France (FR-CV)",
            detail: "Choisissez le modèle CV Français ou activez la norme FR-CV dans les coordonnées.",
          },
          {
            title: "Compléter vos rubriques et l'entreprise ciblée",
            detail: "Renseignez vos expériences, votre Permis/Alternance et le nom de l'entreprise pour la lettre.",
          },
          {
            title: "Ajouter vos diplômes ou justificatifs",
            detail: "Importez vos attestations dans la section Certificats si le poste les demande.",
          },
          {
            title: "Exporter le Dossier complet (PDF)",
            detail: "Téléchargez en un clic votre dossier de candidature assemblé et prêt à envoyer.",
          },
        ],
        faq: [
          {
            question: "Quel est l'ordre des pages dans le dossier PDF ?",
            answer: "En mode FR-CV, EasyResume place d'abord la Lettre de motivation, puis le CV Français, puis vos justificatifs.",
          },
          {
            question: "Puis-je passer d'un CV français à un format ATS US sans tout retaper ?",
            answer: "Oui. Le changement de norme masque ou affiche les champs requis sans supprimer vos données.",
          },
          {
            question: "Ce service est-il gratuit ?",
            answer: "Oui, la création et l'exportation du dossier complet en PDF sont gratuits et sans filigrane.",
          },
        ],
      },
    },
  },
  {
    slug: "ios-web-sync",
    ctaHref: "/app/dashboard/settings",
    secondaryCtaHref: (locale) => `/${locale}/features/free-no-login-resume`,
    relatedTemplates: ["classic", "minimalist", "jp-rirekisho"],
    locales: {
      zh: {
        badge: "Web + iOS 跨端互通",
        title: "Web 浏览器与 iPhone App 跨端同步（JSON 互通 & Apple 登录）",
        seoTitle: "Web与iOS跨端同步简历工具 - 买断制无订阅与JSON互通 | EasyResume",
        seoDescription:
          "电脑网页端与EasyResume iPhone版无缝互通：支持本地JSON互导与可选Apple云端同步，一次性买断Pro无自动续费订阅，共享AI润色额度。",
        keywords: [
          "Web iOS跨端简历同步",
          "一次性买断无订阅简历App",
          "Apple登录简历云同步",
          "简历JSON导入导出互通",
        ],
        lead: "电脑大屏排版更顺手，通勤路上想用 iPhone 改两行字或扫描证书？EasyResume 打通了 Web 端与 iOS 原生 App 的全部数据结构：零登录可以用 JSON 文件互通，Pro 用户通过 Sign in with Apple 自动云端同步。",
        ctaLabel: "打开同步与通用设置",
        secondaryCtaLabel: "了解免登录本地隐私方案",
        highlights: [
          {
            title: "免登录 JSON 双端无缝互导",
            detail: "支持直接导入 EasyResume Web 版 JSON 与 iOS App 导出的原生简历 JSON，所有字段与样式完整保留。",
          },
          {
            title: "Sign in with Apple 云端加密同步",
            detail: "若在 iOS App 购买过 Pro 永久买断，Web 端使用同一 Apple ID 登录即可自动拉取与同步云端简历。",
          },
          {
            title: "共享 20 次免 Key AI 精修额度",
            detail: "iOS 永久买断附带的 20 次共享 AI 零幻觉精修额度，在 Web 工作台登录 Apple 账号也能直接使用。",
          },
          {
            title: "一次性买断，无按月订阅扣费",
            detail: "基础编辑、17 套模板与导出完全免费；即使选择 iOS Pro 也是永久买断，彻底告别月付套路。",
          },
        ],
        steps: [
          {
            title: "免登录方案：通过 JSON 文件互传",
            detail: "在 Web「导出 JSON」或 iOS「导出 Web 版 JSON」，在另一端点击「导入简历」选择该 .json 文件即可继续编辑。",
          },
          {
            title: "可选云同步：在 iOS 购买 Pro 并登录 Apple",
            detail: "在 EasyResume iOS App 完成永久买断后，通过 Sign in with Apple 绑定权益。",
          },
          {
            title: "Web 端使用同一 Apple ID 登录",
            detail: "在 Web 侧边栏或设置页点击「Apple 登录同步」，即可看到 Pro 永久标识与剩余 AI 润色次数。",
          },
          {
            title: "双端实时继续编辑与导出",
            detail: "电脑端做精细排版与投递套包导出，iPhone 端做语音填表、证书拍照扫描与投递进度追踪。",
          },
        ],
        faq: [
          {
            question: "不买 Pro 或不登录 Apple，能免费跨设备迁移吗？",
            answer: "完全可以。Web 和 iOS 均免费支持导入/导出标准简历 JSON（Web 桌面端还可绑定本机文件夹做同步备份）。",
          },
          {
            question: "20 次共享 AI 额度用完之后，云端同步还能用吗？",
            answer: "可以。云端简历同步、iOS 语音填表、证书扫描与投递看板等全部 Pro 永久功能均永久可用，不受 AI 额度消耗影响。",
          },
          {
            question: "如果未登录，我的简历会上传到服务器吗？",
            answer: "不会。未登录状态下所有草稿仅保存在你的浏览器 localStorage 中。",
          },
        ],
      },
      en: {
        badge: "Web + iOS Continuity",
        title: "Cross-Device Resume Sync Between Browser and iOS",
        seoTitle: "iOS & Web Synced Resume Builder (One-Time Pro, JSON Sync)",
        seoDescription:
          "Edit your resume in the browser and on iPhone seamlessly. Sync via local JSON or Sign in with Apple, with one-time Pro purchase and zero subscriptions.",
        keywords: [
          "iOS and web synced resume builder",
          "resume app one time purchase no subscription",
          "sign in with apple resume sync",
          "JSON resume import export",
        ],
        lead: "Fine-tune margins on a desktop screen, then scan certificates or make quick edits from your iPhone. EasyResume connects Web and iOS with both account-free JSON interop and optional Sign in with Apple cloud sync.",
        ctaLabel: "Open Sync & Settings",
        secondaryCtaLabel: "Read About Local-First Privacy",
        highlights: [
          {
            title: "Account-Free Web & iOS JSON Interop",
            detail: "Import resume JSON exported from either EasyResume Web or the native iOS app—preserving regional fields and layout settings.",
          },
          {
            title: "Optional Sign in with Apple Cloud Sync",
            detail: "If you unlocked Lifetime Pro in the iOS app, sign in with the same Apple ID on Web to sync cloud resumes automatically.",
          },
          {
            title: "20 Shared AI Credits",
            detail: "Pro users get 20 built-in Honest AI bullet polish credits shared across iOS and Web with zero API key setup.",
          },
          {
            title: "One-Time Unlock, Zero Subscription Traps",
            detail: "Core editing and all 17 templates are free forever; Pro is a single lifetime unlock with no recurring monthly bills.",
          },
        ],
        steps: [
          {
            title: "Account-Free Path: Export & Import JSON",
            detail: "Export a .json file from Web or iOS and drop it into Import Resume on the other device anytime.",
          },
          {
            title: "Cloud Path: Unlock Pro on iOS",
            detail: "Unlock Lifetime Pro once in the EasyResume iOS app and sign in with Apple.",
          },
          {
            title: "Sign in with Apple on Web",
            detail: "Click Sign in with Apple in the Web sidebar or Settings to activate Pro status and shared credits.",
          },
          {
            title: "Edit Anywhere, Export Clean PDFs",
            detail: "Use iOS for voice entry and certificate scanning, and Web for widescreen layout polish and packet exports.",
          },
        ],
        faq: [
          {
            question: "Can I transfer resumes between Web and iOS without paying or signing in?",
            answer: "Yes. Both Web and iOS import and export compatible resume JSON files completely free with no account.",
          },
          {
            question: "What happens after the 20 included AI credits are used?",
            answer: "Cloud sync, Voice Fill, Certificate Scanner, Application Tracker, and all permanent Pro features keep working forever.",
          },
          {
            question: "Does EasyResume upload my resumes if I stay signed out?",
            answer: "No. Signed-out drafts remain strictly in your browser's localStorage (with optional local folder backup).",
          },
        ],
      },
      ja: {
        badge: "Web + iOS クロスデバイス連携",
        title: "iPhoneアプリとPCブラウザの履歴書同期（買い切りPro対応）",
        seoTitle: "iPhoneとPCで同期できる履歴書作成ツール（買い切り・サブスクなし）",
        seoDescription:
          "WebブラウザとiOS版EasyResumeで履歴書・職務経歴書をシームレス連携。JSON入出力・Appleサインイン同期対応、サブスクなしの買い切りPro。",
        keywords: [
          "履歴書 アプリ 買い切り サブスクなし",
          "履歴書 iPhone PC 同期",
          "履歴書 JSON 引き継ぎ",
          "JIS 履歴書 iOS Web 連携",
          "買い切り 職務経歴書 アプリ",
        ],
        lead: "PCの広い画面でJIS履歴書や職務経歴書のレイアウトを整え、移動中はiPhoneで志望動機を微調整したり資格証をスキャンしたり。EasyResumeはログイン不要のJSON連携と、買い切りPro向けのAppleサインイン同期の両方に対応しています。",
        ctaLabel: "同期・設定画面を開く",
        secondaryCtaLabel: "登録不要・ローカル保存について",
        highlights: [
          {
            title: "ログイン不要のJSON双方向データ移行",
            detail: "Web版とiOS版の間でネイティブJSONファイルをそのままやり取りでき、JIS項目や余白設定も保持されます。",
          },
          {
            title: "Appleでサインインによるクラウド同期",
            detail: "iOSアプリで買い切りProを解放済みの場合、同じApple IDでWebにログインするだけで下書きが自動同期されます。",
          },
          {
            title: "APIキー不要のAI添削クレジット20回共有",
            detail: "iOS買い切りProに付属するAI添削枠（20回）をPCブラウザ上でもそのまま利用できます。",
          },
          {
            title: "月額サブスクなしの完全買い切りモデル",
            detail: "基本編集・17種テンプレート・透かしなしPDF出力は無料。iOS Proも一度購入すればずっと使える買い切り制です。",
          },
        ],
        steps: [
          {
            title: "無料・登録なし：JSONファイルで受け渡し",
            detail: "WebまたはiOSからJSON書き出しを行い、もう一方の端末で読み込むだけで作業を続行できます。",
          },
          {
            title: "iOSで買い切りProをアンロック",
            detail: "EasyResume iOSアプリ内でProを一度購入し、Appleでサインインを連携します。",
          },
          {
            title: "Web版でも同じApple IDでログイン",
            detail: "設定またはサイドバーからログインすると、Pro権限と共有AIクレジットが即座に反映されます。",
          },
          {
            title: "PCで清書し、透かしなしPDFで出力",
            detail: "音声入力や資格スキャンはiPhone、最終調整とA4 PDF書き出しはPCといった使い分けが可能です。",
          },
        ],
        faq: [
          {
            question: "Proを買わなくてもWebとiPhoneでデータを移せますか？",
            answer: "はい。両方のアプリで標準JSONの書き出し・読み込みを完全無料で利用できます。",
          },
          {
            question: "20回の共有AIクレジットを使い切った後はどうなりますか？",
            answer: "クラウド同期や音声入力・資格スキャンなどのPro機能は引き続き永久にご利用いただけます。",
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
        badge: "AI 零幻觉精修",
        title: "零幻觉 AI 简历精修（Pro 会员共享额度）",
        seoTitle: "零幻觉 AI 简历精修工具 - 逐段优化工作经历 | EasyResume",
        seoDescription:
          "用 AI 把简历流水账改写成高转化率的工作成果。iOS Pro 买断会员通过 Apple 登录即可在双端共享 20 次云端 AI 零幻觉精修额度，逐段流式润色并由你亲自确认每处改动。",
        keywords: [
          "AI简历精修",
          "AI简历润色",
          "AI优化简历",
          "简历项目经历润色",
          "EasyResume Pro AI",
        ],
        lead: "很多简历不是没实力，而是写成了“负责日常开发、协助推进项目”的流水账。EasyResume Pro 内置 零幻觉 AI 逐条精修，开箱即用，帮你提炼动作动词与量化视角，同时每条改写都由你逐条确认。",
        ctaLabel: "开始用 AI 优化简历",
        secondaryCtaLabel: "阅读 STAR 法则写作指南",
        highlights: [
          {
            title: "聚焦单条经历，告别胡编乱造",
            detail: "针对你选中的具体工作或项目段落进行流式润色，强化表达结构而非凭空捏造虚构数据。",
          },
          {
            title: "支持英文翻译适配北美 ATS 表达",
            detail: "可一键将中文简历润色并翻译为符合英文职场习惯的简历表述。",
          },
          {
            title: "Pro 跨端共享 20 次云端 AI 额度",
            detail: "在 iOS 买断 Pro 后，登录同一 Apple 账号即可在 Web 与 iPhone 共享 20 次内置 AI 零幻觉精修与翻译额度，开箱即用。",
          },
          {
            title: "逐条审阅，修改权完全归你",
            detail: "AI 只给出对比建议，是否采纳由你一键确认，确保简历里的每一句话面试时你都能讲透。",
          },
        ],
        steps: [
          {
            title: "先写下真实初稿或导入已有 JSON",
            detail: "不用纠结措辞，先把自己做过的事和关键数据如实写进工作或项目经历。",
          },
          {
            title: "使用已开通 Pro 的 Apple 账号登录",
            detail: "在 Web 侧边栏或设置页点击「Apple 登录同步」，即可激活跨端共享的 20 次云端 AI 额度。",
          },
          {
            title: "点击段落旁的 AI 润色",
            detail: "实时查看流式改写建议，对比原文择优采纳。",
          },
          {
            title: "实时预览并导出无水印 PDF",
            detail: "确认一页版面整洁紧凑，免费导出无水印 PDF 立即投递。",
          },
        ],
        faq: [
          {
            question: "AI 润色会把我的经历改得太假或编造数据吗？",
            answer: "不会自动覆盖你的原文。每次润色都会以对照建议形式呈现，你可以只采纳表达更精准的部分，保持 100% 真实可信。",
          },
          {
            question: "AI 润色使用什么模型？需要自己配置服务吗？",
            answer: "内置服务端托管的 云端 AI 模型以保证中英日德法多语简历润色稳定性；iOS Pro 永久买断会员通过 Apple 登录后即可直接共享 20 次云端 AI 额度，无需任何额外配置。",
          },
          {
            question: "不使用 AI 可以免费制作和导出简历吗？",
            answer: "完全可以。全部 17 套模板、多国合规模式、本地文件夹备份以及无水印 PDF / 投递套包 / PNG / Markdown / JSON 导出均永久免费且无需登录。",
          },
        ],
      },
      en: {
        badge: "Honest AI Polish",
        title: "Honest AI Bullet Polish (Included with Pro)",
        seoTitle: "Honest AI Bullet Polish (Included with Pro)",
        seoDescription:
          "Turn vague resume bullets into sharp, impact-driven statements with built-in Honest AI bullet polish—use 20 shared Pro cloud AI credits across iOS and Web.",
        keywords: [
          "honest AI resume polish",
          "AI resume optimizer",
          "AI resume bullet polish",
          "EasyResume Pro AI",
        ],
        lead: "Great candidates often undersell themselves with vague task lists. EasyResume Pro pairs zero-setup AI bullet polishing with side-by-side manual approval—so your resume reads sharper while staying 100% true to your voice.",
        ctaLabel: "Optimize Your Resume Now",
        secondaryCtaLabel: "Read the STAR Method Guide",
        highlights: [
          {
            title: "Targeted Section Polish, Zero Fabrication",
            detail: "Stream crisp rewrites for the exact experience or project bullet you select—strengthening clarity and action verbs without inventing fake numbers.",
          },
          {
            title: "AI Translation for US / Global Applications",
            detail: "Translate your resume cleanly into US English ATS phrasing inside the preview dock.",
          },
          {
            title: "20 Shared Pro Cloud AI Credits",
            detail: "Unlock Lifetime Pro on iOS and sign in with Apple to spend 20 built-in AI polish credits seamlessly across iOS and Web with zero setup.",
          },
          {
            title: "Approve Every Change Yourself",
            detail: "Review every suggestion side by side and accept only what sounds authentically like you.",
          },
        ],
        steps: [
          {
            title: "Draft Your Real Experience First",
            detail: "Write down what you built, owned, and achieved—or import your existing EasyResume JSON.",
          },
          {
            title: "Sign in with Your Pro Apple ID",
            detail: "Click Sign in with Apple in the Web sidebar or Settings to activate your 20 shared Pro cloud AI credits.",
          },
          {
            title: "Run Streaming Bullet Polish",
            detail: "Tighten verbose descriptions directly inside the editor and accept only what fits.",
          },
          {
            title: "Preview & Export Clean PDF",
            detail: "Verify A4 or Letter page fit and download your polished, watermark-free PDF.",
          },
        ],
        faq: [
          {
            question: "Which AI model powers resume polishing?",
            answer: "EasyResume Pro provides managed cloud AI for focused bullet polishing, cover letters, and resume translation—included with 20 shared iOS & Web Pro credits.",
          },
          {
            question: "How do I unlock AI on Web?",
            answer: "Unlock Lifetime Pro once in the EasyResume iOS app and sign in with the same Apple ID on Web to sync your Pro entitlement and 20 shared cloud AI credits.",
          },
          {
            question: "Can I use EasyResume completely without AI?",
            answer: "Absolutely. All 17 templates, regional compliance modes, local backup, and PDF/packet/PNG/Markdown/JSON exports work completely standalone.",
          },
        ],
      },
    },
  },
  {
    slug: "free-no-login-resume",
    ctaHref: "/app/dashboard/resumes?action=create",
    secondaryCtaHref: (locale) => {
      if (locale === "de" || locale === "fr") return `/${locale}`;
      return resolvePublicLink(locale, "/templates");
    },
    relatedTemplates: ["classic", "minimalist", "jp-rirekisho"],
    locales: {
      zh: {
        badge: "免费 · 免登录 · 隐私优先",
        title: "真正免费、免登录、无水印的在线简历制作工具",
        seoTitle: "免登录不收费无水印简历网站 - 本地离线免费导出PDF | EasyResume",
        seoDescription:
          "无需注册手机号、导出不设付费墙的免费在线简历工具：17套ATS与日德法合规模板，浏览器本地离线存储，免费导出无水印矢量PDF与JSON。",
        keywords: [
          "免登录不收费简历网站",
          "无水印免费PDF简历",
          "无付费墙在线简历制作",
          "本地离线隐私简历工具",
          "免注册简历模板",
        ],
        lead: "打开浏览器即可制作简历，草稿默认保存在本地。全部 17 套模板编辑和无水印 PDF 导出无需注册，也可以导出 JSON 备份或绑定本机文件夹，换设备继续编辑。",
        ctaLabel: "免登录立即开始制作",
        secondaryCtaLabel: "先逛逛 17 套免费模板",
        highlights: [
          {
            title: "打开即写，零注册零手机验证",
            detail: "不需要微信扫码、不需要绑定手机号，进入工作台第一秒就可以直接写简历。",
          },
          {
            title: "17 套模板导出 PDF 零套路、零水印",
            detail: "包含 11 套通用 ATS 模板与 6 套日/德/法合规模板，全部免费导出矢量 PDF、套包 PDF、PNG、Markdown 和 JSON。",
          },
          {
            title: "本地优先存储 + 可选本地文件夹 / Apple 同步",
            detail: "默认存在当前浏览器中，避免个人隐私被滥用；也支持同步本机文件夹，或通过 Apple 登录开启云同步。",
          },
          {
            title: "数据随时带走，绝不锁死用户",
            detail: "支持随时导出完整 JSON 配置文件，在 Web 和 EasyResume iOS App 之间自由导入恢复。",
          },
        ],
        steps: [
          {
            title: "无需登录，直接点击开始制作",
            detail: "打开工作台即可新建空白简历，或从 17 套模板与内置示例快速修改。",
          },
          {
            title: "边写边看实时 A4 / Letter 排版预览",
            detail: "左侧填内容，右侧即时查看最终打印与投递效果，随时切换布局与合规模式。",
          },
          {
            title: "按需配置本地备份或 Apple 同步",
            detail: "在设置里选一个本机文件夹自动备份，或导出 .json 文件随身携带。",
          },
          {
            title: "免费导出无水印 PDF 投递",
            detail: "一秒下载正式投递版 PDF 或投递套包，不弹付费框，不留任何推广水印。",
          },
        ],
        faq: [
          {
            question: "真的写完导出 PDF 不收费、不加水印吗？",
            answer: "是的。全部 17 套简历模板、字体调整、实时预览与本地 PDF / 投递套包 / PNG / Markdown / JSON 导出完全免费且无任何水印。",
          },
          {
            question: "不登录的话，下次打开我写的简历还在吗？",
            answer: "在。只要使用同一台电脑的同一个浏览器且未清空站点数据，简历会自动保存在本地；更推荐同时导出 JSON 或配置本地文件夹同步以防误清缓存。",
          },
          {
            question: "换了电脑或想传到 iPhone 怎么继续编辑？",
            answer: "在旧设备导出 .json 备份文件，传到新设备点击“导入简历”即可恢复所有内容；iOS Pro 用户也可直接登录同一 Apple ID 云端同步。",
          },
        ],
      },
      en: {
        badge: "Free · No Sign-Up · Privacy-First",
        title: "Truly Free, No-Sign-Up Online Resume Builder",
        seoTitle: "Resume Builder Without Paywall or Login (Offline PDF)",
        seoDescription:
          "A truly free, local-first online resume builder: no account, no subscription paywall at export, offline browser storage, and watermark-free vector PDF.",
        keywords: [
          "resume builder without paywall",
          "free resume builder no credit card",
          "offline local first resume builder",
          "no watermark PDF resume maker",
          "privacy first resume editor",
        ],
        lead: "Too many resume websites call themselves free—until you spend an hour writing and hit a subscription paywall on export. EasyResume requires no sign-up, adds zero watermarks, and keeps your personal data on your own device by default.",
        ctaLabel: "Start Building Without Login",
        secondaryCtaLabel: "Browse 17 Free Templates",
        highlights: [
          {
            title: "Zero Account, Zero Email Wall",
            detail: "Open the editor and start writing immediately—no registration, no verification emails, no spam.",
          },
          {
            title: "Watermark-Free PDF Export on All 17 Templates",
            detail: "Export crisp vector PDFs, merged application packets, browser print layouts, long PNG images, Markdown, and JSON completely free.",
          },
          {
            title: "Local-First Privacy & Optional Sync",
            detail: "Your personal details stay in your browser by default—with optional local folder backup or Sign in with Apple cloud sync.",
          },
          {
            title: "Portable Data You Own Forever",
            detail: "Export a full JSON snapshot anytime and import it on another browser or inside the EasyResume iOS app.",
          },
        ],
        steps: [
          {
            title: "Launch Directly into the Workbench",
            detail: "No sign-up form—start from any of 17 templates or import an existing Web/iOS resume JSON file.",
          },
          {
            title: "Edit with Live A4 / Letter Preview",
            detail: "See exact page breaks, typography, and regional compliance fields update as you type.",
          },
          {
            title: "Back Up Locally on Your Terms",
            detail: "Save automatically in your browser, sync to a local folder, or export a JSON backup file.",
          },
          {
            title: "Download Your Clean PDF",
            detail: "Export an application-ready, watermark-free PDF or packet in one click.",
          },
        ],
        faq: [
          {
            question: "Is there any hidden paywall when downloading PDF?",
            answer: "None at all. Every template and every export format (PDF, packet PDF, PNG, Markdown, JSON) is completely free with zero watermarks.",
          },
          {
            question: "Will my resume still be there if I close the tab?",
            answer: "Yes. Your work is saved automatically in your browser's local storage. For long-term safety across devices, export a JSON backup or enable local folder sync.",
          },
          {
            question: "How do I move my resume to another computer or iPhone?",
            answer: "Export your resume as JSON on the first device, then import it on the second browser or iOS app—or sign in with Apple if you use iOS Pro.",
          },
        ],
      },
      "zh-hant": {
        badge: "免費 · 免登入 · 離線優先",
        title: "免登入、無浮水印、無訂閱的免費履歷產生器",
        seoTitle: "免登入無浮水印免費履歷產生器（無訂閱・離線PDF） | EasyResume",
        seoDescription:
          "告別編輯完才收費的履歷網站：EasyResume提供17套英文ATS與日德法合規範本，本機離線儲存、無浮水印免費匯出PDF，支援iOS買斷同步。",
        keywords: [
          "免登入免費履歷產生器",
          "無浮水印履歷製作網站",
          "無訂閱免費CV範本",
          "本機離線履歷編輯器",
          "不收費履歷PDF匯出",
        ],
        lead: "許多線上履歷網站寫完最後一步才彈出訂閱付費牆，EasyResume 堅持全部 17 套範本編輯與無浮水印 PDF 匯出完全免費、免註冊登入，並預設將資料保存在你的裝置本機。",
        ctaLabel: "免登入立即製作履歷",
        secondaryCtaLabel: "瀏覽 17 套免費範本",
        highlights: [
          {
            title: "打開即寫，不需手機或 Email 驗證",
            detail: "無需註冊帳號即可開始編輯，沒有試用倒數或匯出彈窗阻擋。",
          },
          {
            title: "17 套範本全面支援無浮水印向量 PDF",
            detail: "涵蓋英文單欄 ATS、台灣外商履歷、香港見工 CV、日本 JIS、德國 DIN 與法國規格。",
          },
          {
            title: "本機離線優先，隱私資料不上傳",
            detail: "所有草稿存在瀏覽器 localStorage，支援匯出 JSON 備份或與本機資料夾同步。",
          },
          {
            title: "可搭配 iOS 買斷制無訂閱同步",
            detail: "若需手機語音填表或雲端同步，iOS Pro 採一次性永久買斷，無每月自動扣款。",
          },
        ],
        steps: [
          {
            title: "免登入直接進入工作台",
            detail: "選擇空白履歷或 17 套多國合規範本中的任一款即時開始。",
          },
          {
            title: "即時 A4 / Letter 預覽排版",
            detail: "左側修改經歷，右側即時檢視分頁、字級與中英文雙語排版效果。",
          },
          {
            title: "自由匯出 JSON 備份",
            detail: "隨時將完整結構匯出為 .json 檔案保存，或匯入至 EasyResume iPhone 版。",
          },
          {
            title: "一鍵下載無浮水印高清 PDF",
            detail: "瀏覽器本地產生可選取文字的專業 PDF，直接投遞 104、Cake、LinkedIn 或外商系統。",
          },
        ],
        faq: [
          {
            question: "寫完匯出 PDF 真的不會突然收費或加浮水印嗎？",
            answer: "真的不會。所有 17 套範本與 PDF / 投遞套包 / PNG / JSON 匯出全部免費且無任何浮水印。",
          },
          {
            question: "關閉瀏覽器後，剛寫的履歷會不見嗎？",
            answer: "只要未清除瀏覽器網站資料，草稿會自動保存在本機；建議同時匯出 JSON 備份最安心。",
          },
        ],
      },
      ja: {
        badge: "完全無料 · 登録不要 · オフライン対応",
        title: "登録不要・営業電話なしの無料履歴書作成ツール",
        seoTitle: "登録不要・透かしなし無料履歴書メーカー（オフラインPDF）",
        seoDescription:
          "会員登録や月額課金なしで使える無料オンライン履歴書・職務経歴書作成ツール。JIS規格・和暦対応、ブラウザ内ローカル保存で透かしなしPDF出力。",
        keywords: [
          "履歴書 作成 登録不要 無料",
          "履歴書 透かしなし PDF 無料",
          "履歴書 メーカー サブスクなし",
          "職務経歴書 オンライン 無料 登録不要",
          "ローカル保存 履歴書 エディタ",
        ],
        lead: "入力し終わった最後に月額課金を求められる履歴書サイトとは違い、EasyResumeは会員登録不要・透かしなしPDF出力を完全無料で提供。データは初期状態でブラウザ内のみに保存されるため安心です。",
        ctaLabel: "登録なしで今すぐ作成",
        secondaryCtaLabel: "17種類のテンプレートを見る",
        highlights: [
          {
            title: "会員登録・メール認証一切なし",
            detail: "ページを開いた瞬間からJIS履歴書・職務経歴書・英文ATSを作成できます。",
          },
          {
            title: "全17テンプレートで透かしなしA4 PDF出力",
            detail: "コンビニ印刷やWeb応募にそのまま使える高精細ベクターPDFをローカル生成します。",
          },
          {
            title: "オフライン動作＆ローカル優先プライバシー",
            detail: "一度読み込めばオフラインでも編集可能。個人情報が勝手にサーバーへ送信されることはありません。",
          },
          {
            title: "JSONバックアップと買い切りiOS版連携",
            detail: "JSONファイルでの引き継ぎは無料。iPhoneとクラウド同期したい場合もサブスクなしの買い切りProに対応しています。",
          },
        ],
        steps: [
          {
            title: "ログインなしでワークスペースを開く",
            detail: "JIS履歴書・職務経歴書または欧米ATSテンプレートを選んで作成開始。",
          },
          {
            title: "A4リアルタイムプレビューで入力",
            detail: "和暦・西暦表記、ふりがな、3:4証明写真、志望動機をプレビューしながら調整できます。",
          },
          {
            title: "JSONファイルで手元にバックアップ",
            detail: "いつでもJSON書き出しが可能で、別のPCやiOSアプリへそのまま移行できます。",
          },
          {
            title: "透かしなしの正式PDFをダウンロード",
            detail: "フォントや余白を整えたら、追加費用なしで即座にPDF保存できます。",
          },
        ],
        faq: [
          {
            question: "本当に作成からPDFダウンロードまで無料ですか？",
            answer: "はい。全17テンプレートの編集と透かしなしPDF書き出しは完全無料・回数無制限です。",
          },
          {
            question: "作成した履歴書データは安全ですか？",
            answer: "未ログイン時はお使いのブラウザ内（localStorage）にのみ保存されます。必要なときだけJSONでローカル保存できます。",
          },
        ],
      },
      de: {
        badge: "Kostenlos · Ohne Abo · Lokal im Browser",
        title: "Kostenloser Lebenslauf-Editor ohne Anmeldung & ohne Abo",
        seoTitle: "Lebenslauf kostenlos ohne Anmeldung & ohne Abo (Offline PDF)",
        seoDescription:
          "Tabellarischen Lebenslauf und DIN 5008 Anschreiben komplett kostenlos ohne Account, ohne Abo-Falle und ohne Wasserzeichen lokal im Browser als PDF erstellen.",
        keywords: [
          "lebenslauf kostenlos ohne anmeldung ohne abo",
          "lebenslauf erstellen ohne wasserzeichen PDF",
          "lebenslauf offline lokal datenschutz",
          "bewerbung erstellen ohne abo falle",
        ],
        lead: "Viele Lebenslauf-Portale locken mit kostenlosen Vorlagen und verlangen beim PDF-Download ein teures Abo. EasyResume funktioniert komplett ohne Account, ohne Abo-Falle und speichert Ihre Daten lokal in Ihrem Browser.",
        ctaLabel: "Sofort ohne Anmeldung starten",
        secondaryCtaLabel: "Zur Startseite",
        highlights: [
          {
            title: "Keine Registrierung & keine versteckte Paywall",
            detail: "Alle 17 Vorlagen inklusive tabellarischem Lebenslauf und DIN 5008 Anschreiben sind beim PDF-Export 100 % kostenlos.",
          },
          {
            title: "Ohne Wasserzeichen & als Bewerbungsmappe-PDF",
            detail: "Exportieren Sie saubere Vektor-PDFs oder bündeln Sie Anschreiben, Lebenslauf und Zeugnisse in einer Datei.",
          },
          {
            title: "Datenschutz & Offline-Nutzung im Browser",
            detail: "Ihre Bewerbungsdaten bleiben lokal auf Ihrem Gerät – kein Pflicht-Upload auf fremde Server.",
          },
          {
            title: "JSON-Export & optionaler iOS-Sync (Einmalkauf)",
            detail: "Sichern Sie Ihren Stand jederzeit als JSON oder synchronisieren Sie optional mit der EasyResume iOS-App ohne Abo.",
          },
        ],
        steps: [
          {
            title: "Direkt im Browser loslegen",
            detail: "Ohne Konto anlegen wählen Sie den DACH-Lebenslauf oder das DIN-5008-Anschreiben.",
          },
          {
            title: "Live-Vorschau im DIN-A4-Format",
            detail: "Prüfen Sie Seitenumbrüche, Abstände und MM/JJJJ-Spalten während des Schreibens.",
          },
          {
            title: "Lokal als JSON sichern",
            detail: "Exportieren Sie eine JSON-Kopie für spätere Updates oder andere Geräte.",
          },
          {
            title: "PDF ohne Wasserzeichen herunterladen",
            detail: "Laden Sie Ihren fertigen Lebenslauf oder die gesamte Bewerbungsmappe kostenlos herunter.",
          },
        ],
        faq: [
          {
            question: "Wird beim Download des PDFs ein Abo abgeschlossen?",
            answer: "Nein. Der Web-Editor sowie alle PDF-, Mappe- und JSON-Exporte sind dauerhaft kostenlos und ohne Wasserzeichen.",
          },
          {
            question: "Werden meine Lebenslauf-Daten auf einen Server hochgeladen?",
            answer: "Standardmäßig nein. Alle Entwürfe bleiben lokal in Ihrem Browser gespeichert.",
          },
        ],
      },
      fr: {
        badge: "Gratuit · Sans compte · 100 % Local",
        title: "Créateur de CV gratuit sans inscription ni filigrane",
        seoTitle: "CV gratuit sans inscription, sans filigrane ni abonnement",
        seoDescription:
          "Créez et exportez votre CV français (Alternance, stage, CDI) en PDF vectoriel sans filigrane, sans compte et sans abonnement caché, 100 % local.",
        keywords: [
          "CV gratuit sans inscription ni filigrane",
          "créer un CV vraiment gratuit sans abonnement",
          "CV PDF sans filigrane gratuit",
          "éditeur CV hors ligne local",
        ],
        lead: "Fini les éditeurs qui demandent une carte bancaire au moment de télécharger votre CV. Avec EasyResume, les 17 modèles (dont CV français, Alternance et Lettre de motivation) et l'export PDF sans filigrane sont 100 % gratuits et sans compte.",
        ctaLabel: "Créer mon CV sans inscription",
        secondaryCtaLabel: "Retour à l'accueil",
        highlights: [
          {
            title: "Zéro inscription, zéro piège d'abonnement",
            detail: "Accédez immédiatement à l'éditeur sans e-mail ni carte bancaire et téléchargez autant de PDF que nécessaire.",
          },
          {
            title: "PDF vectoriel sans filigrane & Dossier complet",
            detail: "Texte sélectionnable pour les logiciels ATS, avec fusion possible Lettre + CV + diplômes.",
          },
          {
            title: "Confidentialité locale et édition hors ligne",
            detail: "Vos données restent dans votre navigateur sans téléversement obligatoire sur un serveur tiers.",
          },
          {
            title: "Export JSON portable & appli iOS sans abonnement",
            detail: "Sauvegardez votre CV en JSON ou retrouvez-le sur EasyResume iOS via achat unique.",
          },
        ],
        steps: [
          {
            title: "Ouvrir l'éditeur sans créer de compte",
            detail: "Choisissez le modèle CV Français Moderne, Lettre de motivation ou un format ATS international.",
          },
          {
            title: "Rédiger avec aperçu A4 en direct",
            detail: "Vérifiez la mise en page sur une page, le Permis B et le rythme d'alternance en temps réel.",
          },
          {
            title: "Sauvegarder en JSON localement",
            detail: "Téléchargez une copie JSON pour reprendre votre CV plus tard sur n'importe quel ordinateur.",
          },
          {
            title: "Télécharger le PDF sans filigrane",
            detail: "Obtenez un PDF propre prêt à envoyer aux recruteurs ou sur les plateformes d'emploi.",
          },
        ],
        faq: [
          {
            question: "Le téléchargement du CV en PDF est-il vraiment gratuit ?",
            answer: "Oui, intégralement gratuit, illimité et sans aucun filigrane ni abonnement caché.",
          },
          {
            question: "Mes informations personnelles restent-elles privées ?",
            answer: "Oui. Sans connexion, vos brouillons restent uniquement enregistrés localement dans votre navigateur.",
          },
        ],
      },
    },
  },
  {
    slug: "mcp-agent-skill",
    ctaHref: "/app/dashboard/resumes?action=create",
    secondaryCtaHref: (locale) => resolvePublicLink(locale, "/features/ats-resume-checker"),
    relatedTemplates: ["classic", "jakes-latex", "modern"],
    locales: {
      zh: {
        badge: "MCP Server · Agent Skill · A2A · WebMCP",
        title: "MCP Server 与 Agent Skill：让 AI 助手直连生成与体检简历",
        seoTitle: "MCP Server 与 Agent Skill 接入 - AI 直连生成简历 | EasyResume",
        seoDescription:
          "免鉴权 Streamable HTTP MCP、Agent Skill (SKILL.md)、A2A 与 WebMCP：在 ChatGPT、Claude Code、Cursor、Codex 中直接生成、ATS 体检与脱敏简历，一键返回可编辑链接。",
        keywords: [
          "MCP 简历生成器",
          "Agent Skill 简历",
          "Cursor MCP 写简历",
          "Claude Code 简历 Skill",
          "EasyResume MCP",
        ],
        lead: "EasyResume 内置免鉴权、无状态的远程 MCP 服务（/mcp）、标准 Agent Skill（/skill.md）、A2A Agent Card 与浏览器 WebMCP。无论是在代码仓库总结项目经历，还是针对目标 JD 改写简历并做 ATS 体检，AI 助手都能直接调用工具并返回一键可编辑链接。",
        ctaLabel: "打开简历工作台",
        secondaryCtaLabel: "体验本地 ATS 体检",
        highlights: [
          {
            title: "8 个无状态 MCP 工具 + 3 套 Prompt",
            detail: "涵盖模板查询、Schema 说明、创建/局部更新简历、Markdown 与 iOS JSON 互转、ATS & JD 关键词审计（audit_resume_ats）与一键脱敏（anonymize_resume）。",
          },
          {
            title: "零配置远程接入，不上传留存隐私",
            detail: "使用 Streamable HTTP（https://cv.oncebench.com/mcp）免鉴权直连，简历数据通过压缩草稿令牌（editorUrl）传回你的浏览器本地，服务端不落盘保存。",
          },
          {
            title: "标准 Agent Skill + Claude Plugin 生态",
            detail: "提供符合 Agent Skills 规范的 SKILL.md 与 .claude-plugin 清单，支持 npx skills add 一键安装，约束 AI 零幻觉输出真实工程履历。",
          },
          {
            title: "A2A Agent Card + WebMCP + llms-full.txt",
            detail: "同步开放 /.well-known/agent-card.json、/.well-known/skills/index.json、Content-Signal 与 Accept: text/markdown 内容协商，吃满现代 AI 发现协议。",
          },
        ],
        steps: [
          {
            title: "一键接入 Remote MCP 或安装 Skill",
            detail: "在 Cursor 点击一键深链，或在 Claude Code / Codex / Antigravity 添加 https://cv.oncebench.com/mcp；也可以通过 npx skills add 安装本地 Skill。",
          },
          {
            title: "让 AI 读取当前项目或目标 JD",
            detail: "使用内置 Prompt（create_resume_from_project / tailor_resume_for_jd / audit_and_fix_resume），AI 会提炼真实项目产出并调用 create_resume 或 audit_resume_ats。",
          },
          {
            title: "点击返回的 editorUrl 打开工作台",
            detail: "草稿自动导入浏览器本地工作台，自由切换 17 套 ATS 与日/德/法合规模板，实时预览分页。",
          },
          {
            title: "本地导出无水印 PDF 或 Word",
            detail: "在浏览器本机免费生成矢量 PDF、DOCX 或投递套包；已登录 Pro 账号还会自动云端同步。",
          },
        ],
        faq: [
          {
            question: "接入 EasyResume MCP 需要申请 API Key 或注册账号吗？",
            answer: "不需要。Remote MCP（https://cv.oncebench.com/mcp）完全免鉴权、无状态运行，ChatGPT、Claude Code、Cursor、Codex 和 Antigravity 均可直接连接使用。",
          },
          {
            question: "AI 通过 MCP 生成的简历会保存在你们服务器上吗？",
            answer: "不会。MCP 工具把结构化简历压缩进一次性 URL Hash（#draft=...）并返回给你，服务端不存储用户简历正文；你点击 editorUrl 后草稿直接保存在本地浏览器。",
          },
          {
            question: "除了 MCP，还支持哪些 AI 生态协议？",
            answer: "同时完整支持 Agent Skill（/skill.md 与 /.well-known/skills/index.json）、A2A Agent Card（/.well-known/agent-card.json）、WebMCP（navigator.modelContext）、llms.txt / llms-full.txt 与 Accept: text/markdown 内容协商。",
          },
        ],
      },
      en: {
        badge: "MCP Server · Agent Skill · A2A · WebMCP",
        title: "MCP Server & Agent Skill for AI Resume Building",
        seoTitle: "MCP Server & Agent Skill for Resumes | EasyResume",
        seoDescription:
          "Stateless MCP (/mcp), Agent Skill (SKILL.md), A2A & WebMCP: create, ATS-audit, tailor, and anonymize resumes from ChatGPT, Claude Code, Cursor, or Codex.",
        keywords: [
          "resume MCP server",
          "agent skill resume builder",
          "Cursor MCP resume",
          "Claude Code resume skill",
          "EasyResume MCP",
        ],
        lead: "Connect ChatGPT, Claude Code, Cursor, Codex, or Antigravity directly to EasyResume via our stateless Streamable HTTP MCP server (/mcp), standard Agent Skill (SKILL.md), A2A Agent Card, and browser WebMCP—turning git repos or job descriptions into clickable, ATS-checked editor links.",
        ctaLabel: "Open Resume Workbench",
        secondaryCtaLabel: "Try Local ATS Checker",
        highlights: [
          {
            title: "8 Stateless MCP Tools + 3 Guided Prompts",
            detail: "List all 17 templates, inspect schemas, create or patch resumes, convert Markdown/iOS JSON, run ATS & JD keyword audits (audit_resume_ats), and redact PII (anonymize_resume).",
          },
          {
            title: "Zero-Auth Remote Endpoint & No Server Storage",
            detail: "Connect https://cv.oncebench.com/mcp with authentication: none. Drafts travel inside a compressed #draft= token directly into your browser—never persisted on our servers.",
          },
          {
            title: "Standard Agent Skill & Plugin Bundle",
            detail: "Ships SKILL.md, compliance references, .mcp.json, and .claude-plugin manifests so coding agents follow zero-hallucination guardrails automatically.",
          },
          {
            title: "Full AI Discovery Stack (A2A, WebMCP, Markdown)",
            detail: "Includes /.well-known/mcp.json, /.well-known/agent-card.json, /.well-known/skills/index.json, llms-full.txt, navigator.modelContext WebMCP tools, and Accept: text/markdown negotiation.",
          },
        ],
        steps: [
          {
            title: "Connect MCP or Install the Agent Skill",
            detail: "Use the one-click Cursor deeplink, run claude mcp add for Claude Code, paste https://cv.oncebench.com/mcp in ChatGPT Connectors, or run npx skills add.",
          },
          {
            title: "Generate, Tailor, or Audit ATS Gaps",
            detail: "Ask your agent to summarize your codebase or tailor against a JD; it calls create_resume, audit_resume_ats, and update_resume truthfully.",
          },
          {
            title: "Open the Clickable editorUrl",
            detail: "Launch straight into the local EasyResume Workbench with your structured draft preloaded across 17 ATS and regional templates.",
          },
          {
            title: "Export Watermark-Free PDF or DOCX Locally",
            detail: "Tweak layout, verify A4/Letter pagination, and download vector PDF or Word (.docx) locally with zero sign-up.",
          },
        ],
        faq: [
          {
            question: "Does EasyResume MCP require an API key or login?",
            answer: "No. https://cv.oncebench.com/mcp is stateless and requires no authentication, working out of the box in ChatGPT, Claude Code, Cursor, Codex, and Antigravity.",
          },
          {
            question: "Are resumes created via MCP stored on EasyResume servers?",
            answer: "No. Drafts are compressed into the URL fragment (#draft=...) of the returned editorUrl and saved locally in your browser once opened.",
          },
          {
            question: "Which AI discovery and agent standards are supported?",
            answer: "EasyResume supports MCP (Streamable HTTP + stdio), Agent Skills (SKILL.md + /.well-known/skills/index.json), A2A Agent Card (/.well-known/agent-card.json), WebMCP (navigator.modelContext), llms.txt / llms-full.txt, and Accept: text/markdown.",
          },
        ],
      },
    },
  },
];

const RAW_GUIDE_SEO_CATALOG: RawGuideSeoEntry[] = [
  {
    slug: "ats-resume-guide",
    updatedAt: "2026-11-24",
    recommendedTemplates: ["classic", "minimalist", "elegant"],
    locales: {
      zh: {
        category: "简历避坑",
        readingMinutes: 5,
        title: "ATS 简历筛选系统避坑指南：怎么排版才不会被机器误杀？",
        seoTitle: "ATS 简历筛选避坑指南：简历排版与关键词优化全攻略 | EasyResume",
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
        seoTitle: "ATS Resume Guide & Free ATS Checker Tips (2026)",
        seoDescription:
          "Learn how applicant tracking systems parse PDF resumes, check your ATS score and job description keywords locally, and avoid common formatting traps.",
        keywords: [
          "ATS resume guide",
          "ATS resume checker",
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
            heading: "4. Mirror Job Description Keywords With a Local ATS Resume Checker",
            paragraphs: [
              "Scan 3–5 target job postings for recurring technologies, domain concepts, and role-specific skills, or paste the job description directly into EasyResume's built-in local ATS Resume Checker to spot missing keywords without uploading your resume.",
              "Weave the skills you genuinely have into both your Skills list and your Experience bullets with concrete, measurable outcomes.",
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
      "zh-hant": {
        category: "ATS 求職策略",
        readingMinutes: 5,
        title: "台灣外商與香港見工 ATS 英文履歷避坑指南",
        seoTitle: "台灣外商與香港見工ATS英文履歷寫法＆排版避坑指南 | EasyResume",
        seoDescription:
          "拆解外商與跨國企業ATS履歷篩選規則：單欄版面、英文關鍵字對齊、自傳與量化成果寫法，以及避免PDF無法解析的實戰檢查清單。",
        keywords: [
          "外商英文履歷寫法",
          "ATS履歷篩選指南",
          "香港見工CV排版",
          "台灣求職英文履歷範本",
          "履歷PDF解析檢查",
        ],
        summary:
          "應徵台灣外商、遠端軟體職缺或香港跨國企業時，履歷往往會先經過 ATS 系統自動解析與關鍵字比對。掌握以下版面與關鍵字規範，確保機器與 HR 都能完整讀取你的實力。",
        sections: [
          {
            heading: "一、為什麼設計華麗的履歷常在 ATS 第一關就被刷掉？",
            paragraphs: [
              "外商常用的 Greenhouse、Workday、Lever 等 ATS 系統，會先將 PDF 轉成純文字並自動抽取學歷、公司、任期與技能關鍵字。",
              "若使用簡報或修圖軟體製作履歷，容易產生圖片型 PDF 或多層巢狀文字框，導致系統讀取順序錯亂甚至整頁空白，讓優秀候選人在初篩就失去面試機會。",
            ],
          },
          {
            heading: "二、外商與香港見工英文 CV 的 5 條版面守則",
            paragraphs: [
              "想要同時兼顧乾淨美觀與 100% 機器可讀性，建議遵守以下五項結構原則：",
            ],
            bullets: [
              "優先選擇單欄版式（例如經典單欄或極簡範本），確保閱讀與解析順序由上而下完全一致。",
              "確認匯出的是可選取文字的向量 PDF，而非截圖拼貼檔。",
              "使用標準英文標題：Experience、Education、Projects、Skills、Certifications。",
              "切勿用星號、進度條或雷達圖代表技能熟練度，改用清楚的技術名詞清單。",
              "外商與香港英文履歷通常不放證件照、年齡與婚姻狀況，並使用一致的西元年月格式（如 May 2023 – Present）。",
            ],
          },
          {
            heading: "三、10 秒自測 PDF 文字層是否健康",
            paragraphs: [
              "匯出 PDF 後用瀏覽器開啟，按下 Cmd+A / Ctrl+A 全選複製並貼到純文字記事本中。若所有公司名稱、學校與專案條目順序正確且無亂碼，即代表通過基本解析檢驗。",
            ],
          },
          {
            heading: "四、精準對齊英文 JD 關鍵字與量化成果",
            paragraphs: [
              "仔細整理目標職缺英文 JD 中重複出現的技術名詞與領域詞彙，自然融入 Skills 與工作經歷的量化成果句型中（動作動詞 + 方法 + 具體指標），切忌整段照抄 JD。",
            ],
          },
        ],
        faq: [
          {
            question: "台灣外商或香港求職應該用中文還是英文履歷？",
            answer: "若職缺描述為英文或為跨國團隊，務必優先提供英文單欄 ATS CV；部分在台外商可採中英文雙語或附兩份檔案。",
          },
          {
            question: "EasyResume 匯出的 PDF 支援 ATS 解析嗎？",
            answer: "支援。工作台會於瀏覽器本地生成真實可選取文字層的向量 PDF 與可點擊超連結，並提供 US-ATS 合規一鍵隱藏照片功能。",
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
        seoTitle: "STAR 法则写简历范例：如何把流水账改成高分项目经历 | EasyResume",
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
        seoTitle: "应届生校招简历怎么写：没实习经历也能出彩的一页简历模板指南 | EasyResume",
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
        seoTitle: "程序员简历模板与写作指南：前端/后端/算法工程师高分简历 | EasyResume",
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
              "EasyResume支持直接导出 Markdown 与 JSON，方便放进 Git 仓库管理不同版本或与 iOS App 互通；内置单栏经典、极简留白和瑞士网格三套工程师最爱的版式，打开浏览器免登录即可导出矢量无水印 PDF。",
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
            answer: "Yes. EasyResume supports exporting Markdown and JSON (plus re-importing JSON) so you can track edits in Git.",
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
        seoTitle: "简历导出 PDF 排版错乱与字体模糊解决方法 - 投递前检查清单 | EasyResume",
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
              "Blurry text on zoom: Caused by screenshot-to-PDF exporters. Use vector PDF rendering (built into EasyResume for all 17 templates) so text stays razor sharp and selectable.",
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
  {
    slug: "jis-rirekisho-guide",
    updatedAt: "2026-12-05",
    recommendedTemplates: ["jp-rirekisho", "jp-shokumukeirekisho", "classic"],
    locales: {
      zh: {
        category: "日本求职指南",
        readingMinutes: 5,
        title: "日本 JIS 履歴書与職務経歴書写法指南：日期、证件照与 PDF 导出规范",
        seoTitle: "日本 JIS 履历书与职务经历书写作指南：格式与日期规范 | EasyResume",
        seoDescription:
          "赴日就活或 IT 转职必备指南：详解日本 JIS 履歴書与職務経歴書的分工、和历/西历日期统一、3:4 证件照规范及无水印 A4 PDF 自检清单。",
        keywords: [
          "日本履历书怎么写",
          "JIS履歴書规范",
          "职务经历书写作指南",
          "赴日求职简历",
        ],
        summary:
          "日本企业招聘有一套高度标准化的文书规范。分清履歴書与職務経歴書各自的职责，并避开日期混用、照片比例错误与假名遗漏等细节失误，能明显提高日企书类通过率。",
        sections: [
          {
            heading: "一、履歴書与職務経歴書有什么区别？",
            paragraphs: [
              "「履歴書（Rirekisho）」采用固定 JIS 表格结构，侧重个人基础资料、学历与入退社时间线、资格证书、最近车站与志望動機；而「職務経歴書（Shokumukeirekisho）」则是自由展开的职业履历，用于向用人部门和面试官展示具体项目规模、技术栈与量化业绩。",
              "新卒校招通常提交履歴書即可；中途转职（社招）几乎都要求同时提交这两份文件。",
            ],
          },
          {
            heading: "二、日本 HR 最在意的 5 个细节规范",
            paragraphs: [
              "日企非常重视文书的严谨程度，填写时建议逐项核对：",
            ],
            bullets: [
              "全篇日期统一：要么统一使用西历（2026年12月），要么统一使用和历（令和8年12月），切忌混用。",
              "ふりがな（注音）与空白项处理：姓名与地址栏上的注音务必写对；无特别事项可写「特になし」，避免整格留空。",
              "3:4 证件照比例：选择背景干净、着正装或商务休闲装的正面半身照，EasyResume JP-JIS 模式会自动按 3:4 裁剪。",
              "学歴・職歴结尾标注「以上」：按时间正序书写，并在最后一行的右下方标注「以上」。",
              "通勤时间与最寄り駅：如实填写距住处最近的电车站与大致通勤分钟数，便于日方人事核算交通补助（交通費支給）。",
            ],
          },
          {
            heading: "三、使用 EasyResume 快速制作与导出",
            paragraphs: [
              "在工作台新建简历时直接选择「jp-rirekisho」或「jp-shokumukeirekisho」，系统会自动开启 JP-JIS 合规字段。写完一份后复制一份并切换模板，即可把同一套工作经历直接转成職務経歴書，最后免费导出无水印 A4 PDF。",
            ],
          },
        ],
        faq: [
          {
            question: "日期应该写西历还是和历（令和/平成）？",
            answer: "目前日本 IT 与外资企业普遍接受西历（如 2024年4月），传统日企偏爱和历；最重要是全份文件保持统一。",
          },
          {
            question: "不会日语可以先把经历写好再润色吗？",
            answer: "可以。你可以先整理好经历要点与时间线，或配合 AI 零幻觉精修表达后再导出标准 A4 PDF。",
          },
        ],
      },
      en: {
        category: "Japan Hiring Guide",
        readingMinutes: 5,
        title: "Japanese Rirekisho & Shokumukeirekisho Guide: JIS Rules, Dates & Photos",
        seoTitle: "Japanese Rirekisho & Shokumukeirekisho Guide (JIS PDF)",
        seoDescription:
          "Learn the difference between Japanese JIS Rirekisho and Shokumukeirekisho, how to format dates and 3:4 ID photos, and how to export clean A4 PDFs.",
        keywords: [
          "japanese rirekisho guide",
          "how to write shokumukeirekisho",
          "JIS rirekisho format rules",
          "japan job application PDF",
        ],
        summary:
          "Japanese hiring relies on two distinct documents: the standardized JIS Rirekisho and the narrative Shokumukeirekisho. Follow these conventions on dates, furigana, photos, and PDF checks to pass Japanese HR screening cleanly.",
        sections: [
          {
            heading: "1. Rirekisho vs. Shokumukeirekisho: When You Need Both",
            paragraphs: [
              "A JIS Rirekisho is a standardized personal record covering contact info, furigana, education/employment dates, commute station, licenses, and motivation. A Shokumukeirekisho is a detailed career summary expanding on the systems you built, tech stack, team scope, and measurable impact.",
              "New graduates (Shinsotsu) usually submit a Rirekisho; mid-career applicants (Chuto Saiyo) almost always submit both.",
            ],
          },
          {
            heading: "2. Five Details Japanese Recruiters Check First",
            paragraphs: [
              "Pay close attention to consistency across both documents:",
            ],
            bullets: [
              "Consistent date format: Stick exclusively to Western years (YYYY/MM) or Japanese Wareki eras throughout—never mix them.",
              "Accurate Furigana: Always fill phonetic readings above your name and address.",
              "3:4 Portrait ID Photo: Upload a clean, formal headshot—JP-JIS mode automatically crops to 3:4 proportions.",
              "Chronological Education & Employment: List entries oldest-to-newest on a Rirekisho, ending with 以上 (That is all).",
              "Nearest Station & Commute Time: Japanese employers commonly use this to estimate transit allowance.",
            ],
          },
          {
            heading: "3. Build Both From One Resume in EasyResume",
            paragraphs: [
              "Start with the jp-rirekisho template in JP-JIS compliance mode, then duplicate the resume and switch to jp-shokumukeirekisho to reuse your underlying dates and roles without retyping.",
            ],
          },
        ],
        faq: [
          {
            question: "Should I use Western years or Japanese Wareki eras?",
            answer: "Tech and international firms in Tokyo comfortably accept Western years (e.g., 2024年4月), while traditional companies prefer Wareki. Whichever you pick, stay 100% consistent.",
          },
          {
            question: "Can I bundle my JLPT or IT certificates with my Rirekisho PDF?",
            answer: "Yes. Upload certificate images in the Certificates panel and export a combined A4 PDF.",
          },
        ],
      },
      ja: {
        category: "応募書類ガイド",
        readingMinutes: 5,
        title: "厚生労働省様式例 履歴書と職務経歴書の正しい書き方ガイド",
        seoTitle: "厚生労働省様式例 履歴書・職務経歴書の書き方完全ガイド",
        seoDescription:
          "日本の転職・就活で押さえておきたい厚生労働省履歴書様式例と職務経歴書3大形式の違い、西暦・和暦の統一、40×30mm証明写真、PDF提出マナーを解説。",
        keywords: [
          "履歴書 書き方 厚生労働省",
          "職務経歴書 書き方 ポイント",
          "履歴書 西暦 和暦 統一",
          "履歴書 PDF 提出 マナー",
        ],
        summary:
          "日本企業の採用選考では最新の「厚生労働省履歴書様式例」と「職務経歴書（逆編年体・編年体・キャリア式）」の役割を正しく理解し、年号・ふりがな・証明写真サイズまで整えることが書類通過の近道です。",
        sections: [
          {
            heading: "1. 履歴書と職務経歴書の違いと使い分け",
            paragraphs: [
              "「履歴書」は氏名・住所・学歴職歴の時系列・保有資格・志望動機などを定型フォーマットで確認するための公的プロフィールシートです。一方、「職務経歴書」はこれまでの担当業務・プロジェクト実績・技術スキルを具体的に伝えるプレゼン資料の役割を持ちます。",
              "新卒採用では履歴書のみ（またはエントリーシート）が中心ですが、中途採用ではほぼすべての企業で両方の提出が求められます。",
            ],
          },
          {
            heading: "2. 採用担当者が必ず見る 5 つの基本マナー",
            paragraphs: [
              "内容の良し悪し以前に、基本ルールが守られているかを必ず確認しましょう。",
            ],
            bullets: [
              "西暦・和暦を統一する：書類全体で「2024年4月」または「令和6年4月」のどちらかに統一し、混在を避けます。",
              "ふりがなを正確に記入する：「ふりがな」はひらがな、「フリガナ」はカタカナで記入するのが基本ルールです。",
              "証明写真は 3:4 比率・清潔感重視：JP-JIS モードでは 3:4 トリミングが自動適用され、背景の整った写真が見やすく収まります。",
              "職歴の最後は「以上」で締める：学歴・職歴は時系列（古い順）で記入し、最終行の右端に「以上」を入れます。",
              "最寄り駅と通勤時間を明記する：通勤手当の計算や配属検討に使われるため、正確に記載します。",
            ],
          },
          {
            heading: "3. EasyResume で効率よく 2 つの書類を作るコツ",
            paragraphs: [
              "まずは「JIS 履歴書」テンプレートで基本情報・学歴・職歴を入力し、完成後に履歴書を複製してテンプレートを「職務経歴書」に切り替えるだけで、共通データを活かしてスムーズに両方の A4 PDF を用意できます。",
            ],
          },
        ],
        faq: [
          {
            question: "日付は西暦と和暦のどちらが好まれますか？",
            answer: "IT 企業や外資系では西暦（例：2024年4月）が一般的ですが、老舗企業や公務関連では和暦が好まれることもあります。履歴書と職務経歴書を通してどちらかに統一していれば問題ありません。",
          },
          {
            question: "メールや採用システムに提出する際の PDF ファイル名は？",
            answer: "「履歴書_氏名.pdf」「職務経歴書_氏名.pdf」のように内容とフルネームがひと目で分かるファイル名にするのがビジネスマナーです。",
          },
        ],
      },
    },
  },
];

function requireJaLocale<T>(
  kind: string,
  id: string,
  existing: T | undefined,
  fallbackMap: Record<string, T | undefined>,
): T {
  const resolved = existing ?? fallbackMap[id];
  if (!resolved) {
    throw new Error(`[seo-catalog] Missing Japanese ("ja") SEO copy for ${kind} "${id}"`);
  }
  return resolved;
}

export const TEMPLATE_SEO_CATALOG: TemplateSeoEntry[] = RAW_TEMPLATE_SEO_CATALOG.map(
  (entry) => ({
    ...entry,
    locales: {
      ...(TEMPLATE_SEO_ZH_HANT[entry.id] ? { "zh-hant": TEMPLATE_SEO_ZH_HANT[entry.id] } : {}),
      ...(TEMPLATE_SEO_DE[entry.id] ? { de: TEMPLATE_SEO_DE[entry.id] } : {}),
      ...(TEMPLATE_SEO_FR[entry.id] ? { fr: TEMPLATE_SEO_FR[entry.id] } : {}),
      ...entry.locales,
      ja: requireJaLocale("template", entry.id, entry.locales.ja, TEMPLATE_SEO_JA),
    },
  }),
);

export const FEATURE_SEO_CATALOG: FeatureSeoEntry[] = RAW_FEATURE_SEO_CATALOG.map(
  (entry) => ({
    ...entry,
    locales: {
      ...(FEATURE_SEO_ZH_HANT[entry.slug] ? { "zh-hant": FEATURE_SEO_ZH_HANT[entry.slug] } : {}),
      ...(FEATURE_SEO_DE[entry.slug] ? { de: FEATURE_SEO_DE[entry.slug] } : {}),
      ...(FEATURE_SEO_FR[entry.slug] ? { fr: FEATURE_SEO_FR[entry.slug] } : {}),
      ...entry.locales,
      ja: requireJaLocale("feature", entry.slug, entry.locales.ja, FEATURE_SEO_JA),
    },
  }),
);

export const GUIDE_SEO_CATALOG: GuideSeoEntry[] = [
  ...RAW_GUIDE_SEO_CATALOG.map((entry) => ({
    ...entry,
    locales: {
      ...entry.locales,
      ja: requireJaLocale("guide", entry.slug, entry.locales.ja, GUIDE_SEO_JA),
    },
  })),
  ...JA_REGIONAL_GUIDES.map((item) => ({
    slug: item.slug,
    updatedAt: item.updatedAt,
    recommendedTemplates: item.recommendedTemplates,
    locales: {
      ja: item.ja,
    } as GuideSeoEntry["locales"],
  })),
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
