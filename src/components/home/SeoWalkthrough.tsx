import type { SeoCoreLocale } from "@/i18n/config";

interface WalkthroughExample {
  label: string;
  heading: string;
  lines: string[];
  overflow?: string[];
}

interface WalkthroughContent {
  title: string;
  intro: string;
  caption: string;
  examples: WalkthroughExample[];
  steps: string[];
}

export type WalkthroughSlug =
  | "free-no-login-resume"
  | "regional-application-packet"
  | "ios-web-sync"
  | "resume-pdf-export-tips";

const walkthroughs: Record<WalkthroughSlug, Record<SeoCoreLocale, WalkthroughContent>> = {
  "free-no-login-resume": {
    zh: {
      title: "清理浏览器前，先导出 JSON 备份",
      intro:
        "草稿默认保存在当前浏览器。清除站点数据、切换浏览器或更换电脑前，把每份要保留的简历导出为 JSON（也支持与 EasyResume iOS App 直接互导）。",
      caption: "操作前后示意，使用虚构的简历内容。",
      examples: [
        {
          label: "备份前 · 旧浏览器",
          heading: "我的简历",
          lines: ["林予安 · 前端工程师", "草稿保存在当前浏览器"],
        },
        {
          label: "恢复后 · 新浏览器 / iOS",
          heading: "我的简历",
          lines: ["林予安 · 前端工程师", "已从 .json 导入，可继续编辑"],
        },
      ],
      steps: [
        "在「我的简历」打开要保留的简历，点击右上角的导出菜单，选择「导出 JSON」。每份要保留的简历都做一次。",
        "确认下载目录里有 .json 文件，把它复制到新电脑或发送到 iPhone。PDF 用于投递，JSON 用于恢复可编辑内容和排版设置。",
        "在新设备打开「我的简历 → 导入简历」，选择刚保存的 .json 文件，核对经历、模板和版式后再清理旧浏览器。",
      ],
    },
    en: {
      title: "Export a JSON Backup Before Clearing Your Browser",
      intro:
        "Drafts stay in your browser's localStorage by default. Before clearing site data, switching browsers, or moving to a new computer, export each resume as JSON (also compatible with the EasyResume iOS app).",
      caption: "Illustrative before-and-after workflow using sample resume data.",
      examples: [
        {
          label: "Before · Old Browser",
          heading: "My Resumes",
          lines: ["Alex Lin · Frontend Engineer", "Draft saved locally in browser"],
        },
        {
          label: "After · New Browser / iOS",
          heading: "My Resumes",
          lines: ["Alex Lin · Frontend Engineer", "Restored from .json, ready to edit"],
        },
      ],
      steps: [
        'Open the resume you want to keep in "My Resumes", open the export menu in the top-right corner, and choose "Export JSON".',
        "Verify the .json file is saved in your downloads folder and copy it to your new device or iPhone. Keep PDF for applications and JSON for editable backups.",
        'On the new device, open "My Resumes → Import Resume", select the .json file, and verify your sections and layout before clearing the old browser.',
      ],
    },
    ja: {
      title: "ブラウザのデータを消す前に JSON バックアップを書き出す",
      intro:
        "下書きは初期設定でブラウザの localStorage に保存されます。サイトデータの削除・ブラウザ変更・PC 買い替えの前に、残したい履歴書を JSON で書き出しておきましょう（EasyResume iOS アプリとも相互インポート可能です）。",
      caption: "架空のサンプルデータを用いた操作前後のイメージです。",
      examples: [
        {
          label: "バックアップ前 · 旧ブラウザ",
          heading: "マイ履歴書",
          lines: ["佐藤 健太 · フロントエンドエンジニア", "現在のブラウザ内にローカル保存"],
        },
        {
          label: "復元後 · 新ブラウザ / iOS",
          heading: "マイ履歴書",
          lines: ["佐藤 健太 · フロントエンドエンジニア", ".json から復元済み・そのまま編集可能"],
        },
      ],
      steps: [
        "「マイ履歴書」で保存したい履歴書を開き、右上の書き出しメニューから「JSON を書き出す」を選びます。",
        "ダウンロードフォルダに .json ファイルが保存されたことを確認し、新しい PC や iPhone にコピーします（応募用は PDF、再編集用は JSON）。",
        "新しい端末で「マイ履歴書 → 履歴書をインポート」から .json を読み込み、内容とレイアウトを確認してから旧ブラウザを整理します。",
      ],
    },
  },
  "regional-application-packet": {
    zh: {
      title: "一键切换地区合规并导出完整投递套包 PDF",
      intro:
        "不同国家招聘标准差异很大。切换合规模式会无损保留你的原始资料，德国与法国模式还支持将求职信、简历与证书扫描件自动按顺序合并成单个 PDF。",
      caption: "操作前后示意，使用虚构的简历内容。",
      examples: [
        {
          label: "分离文件 · 易漏页错序",
          heading: "待合并材料",
          lines: ["01 求职信 (Anschreiben / Lettre)", "02 主简历 + 证书扫描件"],
        },
        {
          label: "合并后 · 一份完整套包 PDF",
          heading: "Bewerbungsmappe.pdf",
          lines: ["第 1 页：求职信（自动对齐目标公司）", "第 2–4 页：简历与资质证书附页"],
        },
      ],
      steps: [
        "在侧边栏「基本信息」或「模式设置」中选择目标地区标准（US-ATS、JP-JIS、DE-DIN 或 FR-CV）。",
        "按提示补充对应地区字段（例如日本的ふりがな/最寄り駅，或德法的目标公司名称）。",
        "如有语言或学历证书，在「证书附件」上传或粘贴图片，点击导出面板的「一键导出投递套包 PDF」即可。",
      ],
    },
    en: {
      title: "Switch Regional Compliance and Export One Application Packet PDF",
      intro:
        "Hiring conventions vary sharply by country. Switching compliance modes preserves all your underlying data non-destructively, and Germany/France modes merge your cover letter, CV, and certificates into a single ordered PDF.",
      caption: "Illustrative before-and-after workflow using sample resume data.",
      examples: [
        {
          label: "Before · Separate Files",
          heading: "Unmerged Attachments",
          lines: ["01 Cover Letter (Anschreiben / Lettre)", "02 Main CV + Certificate Scans"],
        },
        {
          label: "After · Single Packet PDF",
          heading: "Bewerbungsmappe.pdf",
          lines: ["Page 1: Cover Letter (target company aligned)", "Pages 2–4: CV & Certificate Appendix"],
        },
      ],
      steps: [
        'Choose your target market standard (US-ATS, JP-JIS, DE-DIN, or FR-CV) in the "Basic Info" or "Mode" sidebar panel.',
        "Fill in the region-specific fields prompted by the editor (such as Japanese Furigana / nearest station, or target company for DIN/FR letters).",
        'Attach language or degree certificates in the Certificates panel, then click "Export Application Packet PDF" to bundle everything in order.',
      ],
    },
    ja: {
      title: "地域規格を切り替えて応募書類一式を 1 つの PDF にまとめる",
      intro:
        "採用書類のルールは国・地域ごとに異なります。コンプライアンスモードを切り替えても元の入力データは失われず、ドイツ・フランス形式ではカバーレター・履歴書・証明書を 1 本の PDF に自動結合できます。",
      caption: "架空のサンプルデータを用いた操作前後のイメージです。",
      examples: [
        {
          label: "結合前 · 個別ファイル",
          heading: "バラバラの提出書類",
          lines: ["01 カバーレター (Anschreiben / Lettre)", "02 履歴書本体 + 資格証明書スキャン"],
        },
        {
          label: "結合後 · 応募書類一式 PDF",
          heading: "Bewerbungsmappe.pdf",
          lines: ["1 ページ目：志望動機書（応募先企業に整合）", "2〜4 ページ目：履歴書・証明書付録"],
        },
      ],
      steps: [
        "サイドバーの「基本情報」または「モード設定」から応募先の地域規格（US-ATS / JP-JIS / DE-DIN / FR-CV）を選択します。",
        "表示された地域専用項目（日本のふりがな・最寄り駅、欧米の応募先企業名など）を入力します。",
        "語学・学位証明書があれば「証明書添付」に追加し、書き出しパネルの「応募書類一式 PDF」から 1 ファイルで書き出します。",
      ],
    },
  },
  "ios-web-sync": {
    zh: {
      title: "电脑精排 + iPhone 随时改：两种双端同步方式",
      intro:
        "免登录时可以用 Web/iOS 原生 JSON 互传；如果已经在 iOS App 永久买断 Pro，只需用同一 Apple ID 登录即可自动开启云端同步与 20 次 AI 精修额度。",
      caption: "操作前后示意，使用虚构的简历内容。",
      examples: [
        {
          label: "iPhone 端 · EasyResume iOS",
          heading: "语音填表 & 证书扫描",
          lines: ["购买 Pro 永久买断", "登录 Sign in with Apple"],
        },
        {
          label: "桌面端 · Web 工作台",
          heading: "大屏精排 & 套包导出",
          lines: ["同步云端简历草稿", "共享 20 次 AI 精修"],
        },
      ],
      steps: [
        "免登录路径：在 Web 或 iOS 导出简历 .json 文件，在另一端点击「导入简历」直接载入即可（支持 iOS 原生 JSON 格式）。",
        "云端同步路径：在 EasyResume iOS App 完成一次性 Pro 买断并绑定 Apple 账号。",
        "在 Web 工作台点击「Apple 登录同步」，即可自动同步云端简历并在双端共享 20 次免 Key AI 精修额度。",
      ],
    },
    en: {
      title: "Fine-Tune on Desktop + Edit on iPhone: Two Sync Paths",
      intro:
        "Stay account-free by exchanging native Web/iOS JSON files, or unlock Lifetime Pro in the iOS app and sign in with the same Apple ID for automatic cloud sync and 20 shared Honest AI bullet polish credits.",
      caption: "Illustrative workflow across iOS and desktop Web.",
      examples: [
        {
          label: "iPhone · EasyResume iOS",
          heading: "Voice Fill & Certificate Scan",
          lines: ["One-time Lifetime Pro unlock", "Sign in with Apple"],
        },
        {
          label: "Desktop · Web Workbench",
          heading: "Full-Screen Layout & Packet PDF",
          lines: ["Cloud resume drafts synced", "20 shared AI polish credits"],
        },
      ],
      steps: [
        'No-account path: export a .json file on Web or iOS, then tap "Import Resume" on the other device (both native formats are supported).',
        "Cloud sync path: unlock Lifetime Pro once in the EasyResume iOS app and link your Apple account.",
        'Click "Sign in with Apple" in the Web workbench to sync cloud resumes and share your 20 built-in Honest AI bullet polish credits across both devices.',
      ],
    },
    ja: {
      title: "PC で精密レイアウト + iPhone で隙間時間に編集：2 通りの連携方法",
      intro:
        "ログインなしでも Web / iOS 間でネイティブ JSON を相互インポートできます。iOS アプリで買い切り型 Pro を購入済みの場合は、同じ Apple ID でサインインするだけでクラウド同期と AI 添削 20 回分が自動共有されます。",
      caption: "iPhone と PC ブラウザ間の連携イメージです。",
      examples: [
        {
          label: "iPhone · EasyResume iOS",
          heading: "音声入力 & 証明書スキャン",
          lines: ["買い切り型 Pro を一度購入", "Sign in with Apple でサインイン"],
        },
        {
          label: "PC · Web ワークベンチ",
          heading: "大画面調整 & 一式 PDF 出力",
          lines: ["クラウド履歴書を自動同期", "AI 添削 20 回を共有"],
        },
      ],
      steps: [
        "ログイン不要ルート：Web または iOS で .json を書き出し、もう一方の端末で「履歴書をインポート」から読み込みます。",
        "クラウド同期ルート：EasyResume iOS アプリで買い切り Pro を購入し、Apple アカウントを連携します。",
        "Web ワークベンチで「Apple でサインイン」すると、履歴書データと 20 回分の AI 添削クレジットが双方向に同期されます。",
      ],
    },
  },
  "resume-pdf-export-tips": {
    zh: {
      title: "简历 PDF 第二页只有几行，怎么调回一页？",
      intro:
        "先在 A4 预览定位第二页开头。如果只有一两行项目说明溢出，可以先精简内容，再调整间距。",
      caption: "操作前后示意，使用虚构的简历内容。",
      examples: [
        {
          label: "调整前 · 第二页只有两行",
          heading: "A4 第 1 页",
          lines: ["工作经历", "项目经历"],
          overflow: ["A4 第 2 页", "补齐 8 条关键交互测试"],
        },
        {
          label: "调整后 · 项目要点留在同页",
          heading: "A4 第 1 页",
          lines: ["工作经历", "项目经历 · 补齐 8 条关键交互测试"],
        },
      ],
      steps: [
        "在编辑器把纸张设为 A4，打开预览，找出被拆开的模块。优先合并重复描述，保留职责、行动和可核对的成果数字。",
        "在「间距」中先小幅收紧模块间距与段落间距，再微调页边距。也可以试用「自动一页纸」。如果还是溢出，保留两页，并检查第二页开头是否能独立读懂。",
        "用「本地 PDF」重新导出，打开下载的文件检查实际页数、页尾的项目要点和文字可选性。",
      ],
    },
    en: {
      title: "Only a Few Lines Spill Onto Page 2 — How to Fit Cleanly on One Page",
      intro:
        "Inspect the top of page 2 in the A4 or US Letter preview first. When only one or two bullets overflow, tighten wording before shrinking spacing.",
      caption: "Illustrative before-and-after pagination example using sample content.",
      examples: [
        {
          label: "Before · 2 Orphan Lines on Page 2",
          heading: "A4 Page 1",
          lines: ["Work Experience", "Projects"],
          overflow: ["A4 Page 2", "Added 8 end-to-end checkout tests"],
        },
        {
          label: "After · Fits Cleanly on Page 1",
          heading: "A4 Page 1",
          lines: ["Work Experience", "Projects · Added 8 end-to-end checkout tests"],
        },
      ],
      steps: [
        "Set your paper size to A4 or US Letter in the editor and check which section splits across the page break. Trim filler words while keeping concrete actions and metrics.",
        'In the Spacing panel, slightly reduce section gap and paragraph spacing before adjusting page margins—or try "Auto One-Page". If two pages still read better, make sure page 2 starts with a complete section heading.',
        'Re-export with "Local PDF", open the file in a PDF viewer, and verify total page count, bottom margins, and selectable text (Cmd/Ctrl+F).',
      ],
    },
    ja: {
      title: "PDF の 2 ページ目に数行だけはみ出すときの 1 ページ収め方",
      intro:
        "まず A4 プレビューで 2 ページ目の先頭に何が押し出されているかを確認します。1〜2 行だけのはみ出しなら、文章の簡潔化→余白微調整の順で整えるのが確実です。",
      caption: "架空のサンプルデータを用いたページ収まりの前後イメージです。",
      examples: [
        {
          label: "調整前 · 2 ページ目に 2 行だけはみ出し",
          heading: "A4 1 ページ目",
          lines: ["職務経歴", "プロジェクト実績"],
          overflow: ["A4 2 ページ目", "主要 E2E テスト 8 件を整備"],
        },
        {
          label: "調整後 · 1 ページにすっきり収まる",
          heading: "A4 1 ページ目",
          lines: ["職務経歴", "プロジェクト実績 · 主要 E2E テスト 8 件を整備"],
        },
      ],
      steps: [
        "エディタで用紙サイズを A4 に設定し、改ページで分断されているセクションを特定します。重複表現を削り、役割・施策・数値成果を残します。",
        "「余白・間隔」でセクション間隔と段落間隔を少しずつ詰め、必要なら「自動 1 ページ調整」を試します。2 ページ構成にする場合は、2 ページ目先頭が見出しから始まるよう調整します。",
        "「ローカル PDF」で再書き出しし、PDF ビューアで総ページ数・下余白・テキスト選択（Cmd/Ctrl+F）を確認します。",
      ],
    },
  },
};

export default function SeoWalkthrough({
  slug,
  locale,
}: {
  slug: WalkthroughSlug;
  locale: SeoCoreLocale;
}) {
  const data = walkthroughs[slug][locale];

  return (
    <section className="seo-section seo-walkthrough" aria-labelledby="seo-walkthrough-title">
      <h2 id="seo-walkthrough-title">{data.title}</h2>
      <p>{data.intro}</p>
      <figure className="seo-walkthrough-figure">
        <div className="seo-walkthrough-grid" data-topic={slug}>
          {data.examples.map((example) => (
            <div className="seo-walkthrough-example" key={example.label}>
              <h3>{example.label}</h3>
              <div className="seo-walkthrough-paper">
                <strong>{example.heading}</strong>
                <div className="seo-walkthrough-lines">
                  {example.lines.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </div>
              </div>
              {example.overflow && (
                <div className="seo-walkthrough-paper seo-walkthrough-overflow">
                  {example.overflow.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
        <figcaption>{data.caption}</figcaption>
      </figure>
      <ol className="seo-walkthrough-steps">
        {data.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </section>
  );
}
