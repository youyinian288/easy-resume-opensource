import type { SeoCoreLocale } from "@/i18n/config";

export const ABOUT_COPY = {
  en: {
    breadcrumb: "About",
    badge: "About EasyResume",
    title: "About EasyResume - Resume Builder",
    lead: "EasyResume is a free, no-signup online resume builder designed for privacy-first editing, 17 general ATS & regional compliance templates (US, Japan JIS, Germany DIN, France CV), Web/iOS continuity, and watermark-free local PDF export.",
    primaryCta: "Create Resume Free",
    secondaryCta: "Browse 17 Templates",
    sections: [
      {
        heading: "1. What EasyResume Does",
        paragraphs: [
          "Most online resume builders lock clean PDF downloads behind subscriptions or require phone-number registration before you can export. EasyResume keeps the entire resume drafting, template switching, regional formatting, and export workflow free in the browser.",
          "It includes 17 templates—11 general ATS layouts (Classic, Minimalist, Modern, Left-Right, Timeline, Elegant, Creative, Editorial, Swiss Grid) plus 6 regional compliance layouts for Japan JIS (Rirekisho & Shokumukeirekisho), Germany DIN (Lebenslauf & Anschreiben), and France (CV & Lettre de motivation)—with local PDF, application packet PDF, PNG, Markdown, and JSON export.",
        ],
      },
      {
        heading: "2. Local-First Privacy & Optional Apple Cloud Sync",
        paragraphs: [
          "By default, your resume drafts and settings stay inside your browser's localStorage—never uploaded to an account database. In desktop browsers supporting the File System Access API, you can also sync backups directly to a local folder, or exchange native JSON files with the EasyResume iOS app.",
          "If you unlock Lifetime Pro in the EasyResume iOS app and choose to sign in with Apple, your cloud resumes and 20 shared cloud DeepSeek AI polish credits sync securely across iOS and Web.",
        ],
      },
      {
        heading: "3. Architecture & Self-Hosting",
        paragraphs: [
          "EasyResume is built with TanStack Start, React 18, TypeScript, Zustand, Tiptap, and @react-pdf/renderer, and can be deployed with Docker or Cloudflare Workers without external database dependencies in local-first mode.",
        ],
      },
      {
        heading: "4. Editorial & Guide Maintenance",
        paragraphs: [
          "Our writing guides—covering ATS parsing, STAR bullet points, new-graduate resumes, software engineering CVs, Japanese JIS Rirekisho standards, and PDF troubleshooting—are authored and maintained by the EasyResume Editorial Team against the actual behavior of our export pipeline.",
        ],
      },
    ],
    repoHeading: "Official Links & Legal Information",
    repoLabel: "Source Repository on GitHub",
    operatorLabel: "Site Operator",
    contactLabel: "Contact Email",
    icpLabel: "ICP Filing",
    linksHeading: "Explore EasyResume",
    links: [
      { label: "17 Free Templates", href: "/en/templates", desc: "Compare general ATS and regional JIS/DIN/FR layouts." },
      { label: "Core Features", href: "/en/features", desc: "Regional packet PDF, Web/iOS sync, DeepSeek AI, and free export." },
      { label: "Resume Guides", href: "/en/guides", desc: "ATS formatting, STAR method, JIS Rirekisho, and PDF tips." },
      { label: "Privacy Policy", href: "/en/privacy", desc: "How local storage, optional Apple sync, and DeepSeek AI work." },
      { label: "Terms of Use", href: "/en/terms", desc: "Usage guidelines for EasyResume." },
    ],
  },
  zh: {
    breadcrumb: "关于我们",
    badge: "关于 EasyResume",
    title: "关于 EasyResume 简历制作专家",
    lead: "EasyResume 简历制作专家是一款免费、免登录的在线简历制作工具，坚持本地优先的隐私架构，提供 17 套通用 ATS 与日/德/法地区合规模板、Web/iOS 跨端互通以及浏览器本地无水印 PDF 与投递套包导出。",
    primaryCta: "免费开始制作简历",
    secondaryCta: "浏览全部 17 套模板",
    sections: [
      {
        heading: "一、产品定位与核心能力",
        paragraphs: [
          "很多在线简历网站会把无水印 PDF 导出放在付费墙后，或要求先注册手机号才能下载。EasyResume 将完整的简历编辑、版式切换、多国合规适配与本地导出能力全部免费开放，打开浏览器即可使用。",
          "产品内置 17 套模板：包含 11 套通用版式（经典单栏、极简留白、现代两栏、左右结构、时间线、优雅精致、创意个性、画报风与瑞士美学）以及 6 套地区标准版式（日本 JIS 履歴書 / 職務経歴書、德国 DIN Lebenslauf / Anschreiben、法国 CV / Lettre de motivation），支持本地 PDF、一键投递套包 PDF、PNG 长图、Markdown 和 JSON 导出。",
        ],
      },
      {
        heading: "二、本地优先隐私架构与可选 Apple 云同步",
        paragraphs: [
          "默认情况下，你的所有简历草稿与配置仅保存在当前浏览器的 localStorage 中，无需创建账号、不向服务器上传简历。桌面端还支持绑定本机文件夹备份，并可直接导入/导出与 EasyResume iOS App 互通的原生 JSON 文件。",
          "如果你在 iOS App 购买了 Pro 永久买断并选择使用 Sign in with Apple 登录，可自动同步云端简历并在双端共享 20 次云端 DeepSeek AI 润色额度。",
        ],
      },
      {
        heading: "三、技术栈与部署方式",
        paragraphs: [
          "Web 端基于 TanStack Start、React 18、TypeScript、Zustand、Tiptap 与 @react-pdf/renderer 构建，支持零依赖以纯本地模式运行在 Cloudflare Workers 或 Docker 环境中。",
        ],
      },
      {
        heading: "四、求职指南维护原则",
        paragraphs: [
          "站内的 ATS 简历指南、STAR 法则范例、应届生简历、程序员简历、日本 JIS 履历书指南及 PDF 导出排错等文章，均由 EasyResume 编辑团队结合导出引擎实现与主流招聘系统的实际解析规则持续校对更新。",
        ],
      },
    ],
    repoHeading: "官方链接与站点信息",
    repoLabel: "GitHub 仓库",
    operatorLabel: "运营主体",
    contactLabel: "联系邮箱",
    icpLabel: "备案信息",
    linksHeading: "快速导航",
    links: [
      { label: "17 套免费简历模板", href: "/zh/templates", desc: "对比通用 ATS 版式与日本/德国/法国地区合规模板。" },
      { label: "功能介绍", href: "/zh/features", desc: "多国合规套包、Web/iOS 同步、DeepSeek AI 润色与免费导出。" },
      { label: "求职与写作指南", href: "/zh/guides", desc: "ATS 排版、STAR 法则、日本 JIS 规范与 PDF 排错。" },
      { label: "隐私政策", href: "/zh/privacy", desc: "了解本地存储、可选 Apple 同步与 AI 请求的数据边界。" },
      { label: "使用条款", href: "/zh/terms", desc: "查看 EasyResume 站点使用条款。" },
    ],
  },
  ja: {
    breadcrumb: "サービスについて",
    badge: "EasyResume について",
    title: "EasyResume - 登録不要・営業電話なしの無料履歴書作成ツール",
    lead: "EasyResume はプライバシー優先の完全ローカル保存を基本に、厚生労働省履歴書様式例・職務経歴書・欧米 ATS を含む 17 種類のテンプレート、A4/A3見開き PDF・Word(.docx) 出力を無料で提供する履歴書作成ツールです。",
    primaryCta: "無料で履歴書を作成（登録不要）",
    secondaryCta: "17 種類のテンプレートを見る",
    sections: [
      {
        heading: "1. EasyResume の特徴と主な機能",
        paragraphs: [
          "多くのオンライン履歴書作成サービスでは、会員登録に伴う人材紹介会社からの営業電話や、海外サイト特有の自動更新サブスクリプションが課題となっています。EasyResume は編集・テンプレート切替・地域規格への自動対応・PDF/Word 出力をすべて登録不要・営業電話なし・無料で開放しています。",
          "汎用 ATS 対応の 11 種類（クラシック、ミニマル、モダン、左右分割、タイムライン、エレガント、クリエイティブ、エディトリアル、スイスグリッド）に加え、日本の厚生労働省履歴書様式例（新卒・転職・アルバイト・在日外国人・旧JIS互換切替対応）・職務経歴書（逆編年体/編年体/キャリア式）、ドイツ DIN、フランス CV の 6 種類を含む計 17 テンプレートを搭載し、A4単票・A3見開き PDF・Word(.docx)・送付状・PNG・Markdown・JSON で書き出せます。",
        ],
      },
      {
        heading: "2. ローカル優先のプライバシー設計と任意の Apple クラウド同期",
        paragraphs: [
          "初期設定では、作成した履歴書データはお使いのブラウザの localStorage にのみ保存され、サーバーへ自動送信されません。共有PC向けのワンクリック全データ削除機能や、デスクトップブラウザのローカルフォルダバックアップ、EasyResume iOS アプリとのネイティブ JSON 相互インポートにも対応しています。",
          "複数端末同期を希望する場合は、自動更新なしの買い切り型 Pro と Sign in with Apple を利用して暗号化クラウド同期と、氏名・企業名自動マスク対応の AI 添削クレジット 20 回分を利用できます。",
        ],
      },
      {
        heading: "3. 技術構成とローカル出力パイプライン",
        paragraphs: [
          "Web 版は TanStack Start、React 18、TypeScript、Zustand、Tiptap、@react-pdf/renderer で構築されており、ローカル優先モードでは外部データベース不要でブラウザ内完結で動作します。",
        ],
      },
      {
        heading: "4. 書き方ガイドの編集方針",
        paragraphs: [
          "厚生労働省履歴書様式例と旧 JIS 規格の違い、コンビニ20円印刷手順、在日外国人向け履歴書、職務経歴書の書き方、ATS 対策などのガイド記事は、厚生労働省の公式一次資料と実際の採用運用をもとに EasyResume 編集チームが継続的に検証・更新しています。",
        ],
      },
    ],
    repoHeading: "公式リンク・運営情報",
    repoLabel: "GitHub リポジトリ",
    operatorLabel: "運営者",
    contactLabel: "お問い合わせメール",
    icpLabel: "届出番号",
    linksHeading: "EasyResume を探す",
    links: [
      { label: "安全性・プライバシー保護の仕組み", href: "/ja/security", desc: "サーバー保存なし・営業電話ゼロの検証方法とデータ削除。" },
      { label: "17 種類の無料テンプレート", href: "/ja/templates", desc: "厚生労働省様式例・職務経歴書・ATS・欧州規格を比較。" },
      { label: "履歴書・職務経歴書ガイド", href: "/ja/guides", desc: "厚労省様式例と旧JISの違い、コンビニ印刷、外国人向け書き方。" },
      { label: "プライバシーポリシー", href: "/ja/privacy", desc: "ローカル保存、Apple 同期、AI 添削時のデータ保護方針。" },
      { label: "特定商取引法に基づく表記", href: "/ja/tokushoho", desc: "買い切りプラン・自動更新なしに関する法定表記。" },
    ],
  },
} as const satisfies Record<SeoCoreLocale, unknown>;
