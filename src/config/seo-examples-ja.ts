import type { ExampleRoleSlug, RoleExampleSeoContent } from "./seo-examples";

export const ROLE_EXAMPLE_SEO_JA: Record<ExampleRoleSlug, RoleExampleSeoContent> = {
  "software-engineer": {
    badge: "技術・開発（全般）",
    roleName: "ソフトウェアエンジニア",
    title: "ソフトウェアエンジニア職務経歴書サンプル：構成・ATS キーワード・改写例",
    seoTitle: "ソフトウェアエンジニア職務経歴書サンプル無料 | EasyResume",
    seoDescription:
      "ソフトウェアエンジニア向けの職務経歴書・履歴書サンプル。頻出 ATS キーワード、STAR 法ビフォーアフター改写例、即戦力が伝わる構成と無料テンプレートを紹介。",
    keywords: [
      "ソフトウェアエンジニア 職務経歴書 サンプル",
      "エンジニア 履歴書 書き方 例",
      "ソフトウェアエンジニア ATS キーワード",
      "IT 転職 職務経歴書 無料",
    ],
    lead: "システム設計・開発・運用改善を定量数値で示し、技術面接官と採用担当者の双方から高評価を得るためのソフトウェアエンジニア向け職務経歴書サンプルです。",
    atsKeywords: [
      { category: "言語・基盤", items: ["TypeScript", "Go", "Java", "Python", "REST API", "GraphQL"] },
      { category: "インフラ・品質", items: ["AWS", "Docker", "Kubernetes", "CI/CD", "Automated Testing", "Observability"] },
      { category: "設計・開発手法", items: ["System Design", "Microservices", "Code Review", "Agile / Scrum", "Performance Tuning"] },
    ],
    bulletRewrites: [
      {
        context: "機能開発と性能改善",
        before: "自社 SaaS の新機能開発と既存機能のバグ修正を担当。",
        after: "請求処理パイプラインの非同期化とクエリ最適化を主導し、ピーク時処理時間を 62% 短縮・月間障害件数をゼロへ改善。",
      },
      {
        context: "開発生産性の向上",
        before: "CI/CD の整備とテストコードの作成を実施。",
        after: "GitHub Actions の並列テスト基盤と型安全な API 契約を導入し、リリース頻度を週 1 回から毎日へ向上（デプロイ失敗率 -45%）。",
      },
    ],
    sampleProfile: {
      headline: "シニアソフトウェアエンジニア（Web アプリケーション / 分散システム・経験 5 年）",
      summary:
        "TypeScript・Go・AWS を軸に B2B SaaS の設計から運用まで一貫担当。パフォーマンス改善と自動テスト基盤整備により、可用性 99.95% と開発速度向上を両立。",
      sectionOrder: ["基本情報・職務要約", "技術スタック", "職務経歴（逆編年体）", "主要プロジェクト", "学歴・資格"],
      experiences: [
        {
          companyOrContext: "株式会社クラウドワークス系 SaaS（従業員 200 名規模）",
          roleTitle: "シニアソフトウェアエンジニア",
          period: "2023/04 - 現在",
          bullets: [
            "月間 1,200 万リクエストを処理する注文・請求 API を Go / PostgreSQL で再設計し、P99 レイテンシを 380ms から 110ms へ改善。",
            "E2E・単体テストの自動実行パイプラインを整備し、本番回帰バグを前年比 58% 削減。",
            "エンジニア 4 名の設計レビューとオンボーディングを主導し、新メンバーの初回リリース期間を 3 週間から 1 週間へ短縮。",
          ],
        },
      ],
      skillsLine: "TypeScript, Go, Python / React, Node.js, Gin / PostgreSQL, Redis, AWS (ECS, RDS, SQS), Docker, Terraform, GitHub Actions",
    },
    writingChecklist: [
      "技術スタックを 4〜5 カテゴリへ分類し、実務で説明できる技術から左に並べたか",
      "各職歴に最低 2 件はトラフィック規模・短縮率・障害削減などの定量数値を入れたか",
      "GitHub や技術記事 URL が PDF 上でクリック可能か確認したか",
    ],
    faq: [
      {
        question: "使用経験が浅い技術もスキル欄に書いてよいですか？",
        answer:
          "面接で深掘りされるため、実務経験のある主要スキルと学習・検証レベルのスキルを分けて記載するのが安全です。",
      },
    ],
  },
  "frontend-developer": {
    badge: "フロントエンド開発",
    roleName: "フロントエンドエンジニア",
    title: "フロントエンドエンジニア職務経歴書サンプル：Core Web Vitals・UI 設計の書き方",
    seoTitle: "フロントエンドエンジニア職務経歴書サンプル無料 | EasyResume",
    seoDescription:
      "React・Vue・TypeScript を扱うフロントエンドエンジニア向け職務経歴書サンプル。表示速度改善、デザインシステム構築、ATS キーワードと改写例を解説。",
    keywords: [
      "フロントエンドエンジニア 職務経歴書 サンプル",
      "React TypeScript 職務経歴書 例",
      "フロントエンド 履歴書 書き方",
      "Core Web Vitals 職務経歴書",
    ],
    lead: "画面実装だけでなく、Core Web Vitals 改善・デザインシステム運用・アクセシビリティ対応・事業指標（CVR）への貢献を明確に伝えるフロントエンド向けサンプルです。",
    atsKeywords: [
      { category: "主要技術", items: ["TypeScript", "React", "Next.js", "Vue.js", "HTML5 / CSS3", "Tailwind CSS"] },
      { category: "品質・性能", items: ["Core Web Vitals", "LCP / CLS", "Playwright / Vitest", "Accessibility (WCAG)", "Design System"] },
      { category: "ビルド・連携", items: ["Vite", "Webpack", "REST / GraphQL", "SSR / SSG", "Storybook"] },
    ],
    bulletRewrites: [
      {
        context: "画面表示速度の最適化",
        before: "React を使ったトップページと商品ページの実装・保守を担当。",
        after: "コード分割・画像最適化・キャッシュ設計を実施し、LCP を 3.9 秒から 1.5 秒へ短縮（モバイル CVR +9.4%）。",
      },
      {
        context: "コンポーネント基盤整備",
        before: "共通 UI コンポーネントを作成しチームで共有。",
        after: "Storybook とアクセシビリティ自動検証を備えた共通 UI ライブラリ 38 種を構築し、新規画面の実装工数を 35% 削減。",
      },
    ],
    sampleProfile: {
      headline: "フロントエンドエンジニア（React / Next.js / TypeScript・経験 4 年）",
      summary:
        "大規模 Web アプリの UI 設計・パフォーマンス最適化・共通コンポーネント基盤構築を主導。デザイナー・バックエンドと密に連携し、UX 改善と事業数値向上に貢献。",
      sectionOrder: ["基本情報・職務要約", "技術スタック", "職務経歴", "個人開発・OSS", "学歴"],
      experiences: [
        {
          companyOrContext: "EC プラットフォーム事業会社",
          roleTitle: "フロントエンドエンジニア（リード）",
          period: "2022/07 - 現在",
          bullets: [
            "レガシー jQuery 画面 24 ページを React / TypeScript へ段階移行し、フロント起因の問い合わせ件数を 48% 削減。",
            "Vite 導入と依存整理により CI ビルド時間を 9 分から 2.5 分へ短縮。",
            "WCAG 2.1 AA 基準に沿ったキーボード操作・コントラスト改善を推進。",
          ],
        },
      ],
      skillsLine: "TypeScript, JavaScript, HTML5, CSS3 / React, Next.js, Vue 3, Tailwind CSS / Vite, Storybook, Vitest, Playwright, Figma",
    },
    writingChecklist: [
      "LCP・CLS・バンドルサイズ・ビルド時間などフロントエンド特有の定量指標を盛り込んだか",
      "単なるコーディングではなく設計判断やデザイナー・PM との協働実績を書いたか",
      "ポートフォリオやデモサイト URL のリンク切れがないか確認したか",
    ],
    faq: [
      {
        question: "フロントエンド職でも単一カラムテンプレートの方がよいですか？",
        answer:
          "外資系や ATS 選考がある場合はクラシックまたはミニマルの単一カラムが最も安全です。デザイン力を重視する国内スタートアップではスイスグリッドやモダンも好まれます。",
      },
    ],
  },
  "backend-developer": {
    badge: "バックエンド開発",
    roleName: "バックエンドエンジニア",
    title: "バックエンドエンジニア職務経歴書サンプル：API 設計・DB 最適化・高可用性",
    seoTitle: "バックエンドエンジニア職務経歴書サンプル無料 | EasyResume",
    seoDescription:
      "Go・Java・Python・Node.js のバックエンドエンジニア向け職務経歴書サンプル。分散システム、SQL チューニング、SLA 改善の改写例と ATS キーワード集。",
    keywords: [
      "バックエンドエンジニア 職務経歴書 サンプル",
      "サーバーサイド 職務経歴書 書き方",
      "Go Java バックエンド 履歴書 例",
      "DB チューニング 職務経歴書",
    ],
    lead: "高負荷トラフィック処理・データ整合性・DB パフォーマンス・インフラコスト最適化など、サーバーサイドの専門性を数値で裏付けるバックエンド向けサンプルです。",
    atsKeywords: [
      { category: "言語・API", items: ["Go", "Java", "Python", "Node.js", "gRPC", "REST API"] },
      { category: "データ・キャッシュ", items: ["PostgreSQL", "MySQL", "Redis", "Kafka / SQS", "Query Optimization", "Data Modeling"] },
      { category: "運用・信頼性", items: ["AWS / GCP", "Kubernetes", "Terraform", "SLA / SLO", "Distributed Tracing"] },
    ],
    bulletRewrites: [
      {
        context: "データベース高速化",
        before: "MySQL のテーブル設計と API の開発・運用を担当。",
        after: "スロークエリの複合インデックス再設計と Redis 読み取りキャッシュ導入で、検索 API の応答時間を 650ms から 85ms へ短縮。",
      },
      {
        context: "高負荷対策と信頼性向上",
        before: "セール時のサーバー負荷対応と障害調査を実施。",
        after: "SQS 非同期キューとレート制御を設計し、通常比 8 倍のアクセス集中下でもエラー率 0.02% 未満（稼働率 99.98%）を維持。",
      },
    ],
    sampleProfile: {
      headline: "バックエンドエンジニア（Go / Java / PostgreSQL / AWS・経験 5 年）",
      summary:
        "決済・受注ドメインの高可用性 API とデータ基盤の設計・運用を主導。DB チューニング、非同期アーキテクチャ、監視整備により安定稼働とコスト最適化を実現。",
      sectionOrder: ["基本情報・職務要約", "技術スタック", "職務経歴", "設計・運用実績", "学歴・資格"],
      experiences: [
        {
          companyOrContext: "FinTech / 決済プラットフォーム企業",
          roleTitle: "バックエンドエンジニア",
          period: "2022/04 - 現在",
          bullets: [
            "日次 150 万件の決済トランザクションを処理する Go マイクロサービスを設計・運用し、冪等性保証により二重課金障害ゼロを達成。",
            "AWS RDS・ECS のオートスケール最適化とクエリ改善により、月額インフラコストを 28% 削減。",
            "OpenTelemetry による分散トレーシングを導入し、平均障害復旧時間（MTTR）を 45 分から 12 分へ短縮。",
          ],
        },
      ],
      skillsLine: "Go, Java, SQL, Python / PostgreSQL, MySQL, Redis, Kafka / AWS (ECS, RDS, SQS, Lambda), Docker, Kubernetes, Terraform, Datadog",
    },
    writingChecklist: [
      "QPS・日次トランザクション数・データ量などシステム規模の前提を明記したか",
      "レイテンシ・稼働率・MTTR・インフラコスト等の定量成果を記載したか",
      "セキュリティやトランザクション整合性への配慮が伝わる記述を入れたか",
    ],
    faq: [
      {
        question: "インフラ経験が少ないバックエンドでも採用されますか？",
        answer:
          "はい。アプリケーション設計や SQL 最適化の強みを軸にしつつ、Docker や CI/CD、監視ログ分析など触れた範囲を正確に記載すると評価されやすくなります。",
      },
    ],
  },
  "product-manager": {
    badge: "プロダクト企画・PdM",
    roleName: "プロダクトマネージャー",
    title: "プロダクトマネージャー職務経歴書サンプル：KPI・仮説検証・ロードマップの書き方",
    seoTitle: "プロダクトマネージャー職務経歴書サンプル無料 | EasyResume",
    seoDescription:
      "PdM・PM 向けの職務経歴書・履歴書サンプル。CVR 改善・A/B テスト・プライシング・開発連携の STAR 法改写例と ATS キーワードを収録。",
    keywords: [
      "プロダクトマネージャー 職務経歴書 サンプル",
      "PdM 履歴書 書き方 例",
      "PM 職務経歴書 KPI 実績",
      "プロダクト企画 転職 職務経歴書",
    ],
    lead: "機能リリースの羅列ではなく、ユーザー課題の特定・優先順位付け・A/B 検証・売上や継続率などの事業インパクトを明快に示すプロダクトマネージャー向けサンプルです。",
    atsKeywords: [
      { category: "企画・戦略", items: ["Product Roadmap", "PRD / Spec", "Prioritization", "Pricing & Monetization", "Go-to-Market"] },
      { category: "分析・検証", items: ["A/B Testing", "Funnel Analysis", "Retention / Churn", "SQL / GA4", "User Research"] },
      { category: "推進・協働", items: ["Cross-Functional Leadership", "Agile / Scrum", "Stakeholder Alignment", "OKR"] },
    ],
    bulletRewrites: [
      {
        context: "オンボーディング改善",
        before: "新規ユーザー向けのオンボーディング画面のリニューアルを企画・進行。",
        after: "ファネル離脱分析と 18 名のユーザーインタビューから初回設定を 5 段階→2 段階へ刷新し、7 日継続率を +11.2pt 改善。",
      },
      {
        context: "B2B 収益化施策",
        before: "法人向け新プランの要件定義と営業連携を担当。",
        after: "エンタープライズ向け権限管理機能と年額プランを立ち上げ、リリース 2 四半期で ARR +8,500 万円を創出。",
      },
    ],
    sampleProfile: {
      headline: "プロダクトマネージャー（B2B SaaS / グロース領域・経験 5 年）",
      summary:
        "定性インタビューと SQL 定量分析を組み合わせた仮説検証が強み。エンジニア・デザイナー 12 名のスクラムチームと協働し、継続率改善と新規収益化を主導。",
      sectionOrder: ["基本情報・職務要約", "コアスキル", "職務経歴", "主要プロダクト成果", "学歴"],
      experiences: [
        {
          companyOrContext: "B2B 業務自動化 SaaS 企業",
          roleTitle: "シニアプロダクトマネージャー",
          period: "2022/06 - 現在",
          bullets: [
            "解約顧客 30 社のヒアリングと利用ログ分析からセルフサーブ導入導線を再設計し、月次チャーン率を 3.4% から 2.1% へ低減。",
            "12 件の A/B テストを設計・実行し、無料トライアルから有料プランへの転換率を 18% 向上。",
            "四半期 OKR とロードマップ策定を主導し、重要マイルストーンの予定内リリース率 92% を維持。",
          ],
        },
      ],
      skillsLine: "Product Strategy, Roadmap, PRD, User Research, A/B Testing, SQL, GA4, Amplitude, Figma, Jira, Agile/Scrum",
    },
    writingChecklist: [
      "担当したプロダクトのユーザー規模やビジネスモデル（SaaS / EC 等）を明記したか",
      "「リリースした」で終わらず、継続率・CVR・ARR などの事後成果まで書いたか",
      "エンジニア・デザイン・営業との合意形成や優先順位付けの判断軸を示したか",
    ],
    faq: [
      {
        question: "エンジニアや営業から未経験で PdM へ転職する場合の書き方は？",
        answer:
          "現職で担当した要件整理・顧客ヒアリング・数値分析・他部門調整の経験を「課題→施策→事業数値」の形式で整理すると PdM 適性が伝わります。",
      },
    ],
  },
  "data-analyst": {
    badge: "データ分析・BI",
    roleName: "データアナリスト",
    title: "データアナリスト職務経歴書サンプル：SQL・Python・BI と意思決定インパクト",
    seoTitle: "データアナリスト職務経歴書サンプル無料 PDF | EasyResume",
    seoDescription:
      "SQL・Python・Tableau/Looker を活用するデータアナリスト向け職務経歴書サンプル。KPI 設計、要因分析、事業改善インパクトの改写例と ATS キーワード。",
    keywords: [
      "データアナリスト 職務経歴書 サンプル",
      "データ分析 履歴書 書き方 例",
      "SQL Python 職務経歴書",
      "BI ダッシュボード 職務経歴書",
    ],
    lead: "「レポートを作成した」だけで終わらせず、どんな経営・事業判断を動かし、どれだけの売上増加やコスト削減につながったかを示すデータアナリスト向けサンプルです。",
    atsKeywords: [
      { category: "分析・言語", items: ["SQL", "Python (pandas / NumPy)", "R", "Statistical Analysis", "A/B Testing"] },
      { category: "BI・データ基盤", items: ["BigQuery", "Snowflake", "dbt", "Tableau", "Looker Studio", "Power BI"] },
      { category: "ビジネス領域", items: ["KPI Design", "Cohort Analysis", "Attribution", "Forecasting", "Executive Reporting"] },
    ],
    bulletRewrites: [
      {
        context: "ダッシュボード構築と工数削減",
        before: "毎月の売上レポートを Excel で集計して役員に提出。",
        after: "BigQuery と dbt で自動集計マートを構築し Looker ダッシュボード化、月間集計工数を 32 時間削減し日次モニタリングを実現。",
      },
      {
        context: "施策効果の要因分析",
        before: "広告データと顧客データの分析を担当。",
        after: "コホート別 LTV とチャネル別獲得単価を再評価し、予算配分見直しを提案して四半期広告 ROAS を +24% 改善。",
      },
    ],
    sampleProfile: {
      headline: "データアナリスト（SQL / Python / BigQuery / Tableau・経験 4 年）",
      summary:
        "マーケティング・プロダクト領域の KPI 設計からデータマート構築、統計的効果検証まで一貫担当。現場の意思決定に直結する分析と自動化に強み。",
      sectionOrder: ["基本情報・職務要約", "分析スキル・ツール", "職務経歴", "主要分析プロジェクト", "学歴・資格"],
      experiences: [
        {
          companyOrContext: "サブスクリプション型デジタルサービス企業",
          roleTitle: "データアナリスト",
          period: "2022/04 - 現在",
          bullets: [
            "利用頻度と継続率の相関分析から「初回 7 日間の行動 KPI」を定義し、施策改善を通じて 30 日継続率を +6.8pt 向上。",
            "Python と BigQuery で解約予兆スコアリングモデルを構築し、CS チームの先行フォローにより年間更新率を 4.2% 改善。",
            "全社共通の指標定義書と Tableau ダッシュボード 12 種を整備し、部門間の数値認識ズレを解消。",
          ],
        },
      ],
      skillsLine: "SQL (BigQuery, PostgreSQL), Python (pandas, scikit-learn), dbt, Tableau, Looker Studio, GA4, Excel, A/B Testing",
    },
    writingChecklist: [
      "扱ったデータ規模（レコード数・テーブル数・対象事業規模）を具体的に書いたか",
      "分析結果が「どの意思決定・施策・数値改善」に結びついたかを明記したか",
      "SQL・Python・BI ツール・データ基盤のスキルを明確に分類したか",
    ],
    faq: [
      {
        question: "データアナリストの履歴書に統計検定や資格は書くべきですか？",
        answer:
          "はい。統計検定 2 級以上、Google Data Analytics、AWS / GCP 関連資格などは基礎力の客観的証明として有効です。",
      },
    ],
  },
  "ui-ux-designer": {
    badge: "デザイン・UX",
    roleName: "UI/UX デザイナー",
    title: "UI/UX デザイナー職務経歴書サンプル：デザインシステム・リサーチ・数値成果",
    seoTitle: "UI/UX デザイナー職務経歴書サンプル無料 PDF | EasyResume",
    seoDescription:
      "Figma・ユーザーリサーチ・デザインシステムを扱う UI/UX デザイナー向け職務経歴書サンプル。体験改善の数値化、ポートフォリオ連携、ATS キーワード集。",
    keywords: [
      "UI UX デザイナー 職務経歴書 サンプル",
      "Web デザイナー 履歴書 書き方",
      "Figma 職務経歴書 例",
      "デザイナー ポートフォリオ 履歴書",
    ],
    lead: "ビジュアル制作力だけでなく、ユーザーリサーチ・情報設計・デザインシステム運用・CVR やタスク完了率などのビジネス成果を伝える UI/UX デザイナー向けサンプルです。",
    atsKeywords: [
      { category: "デザイン・設計", items: ["Figma", "Design System", "Information Architecture", "Prototyping", "Interaction Design"] },
      { category: "リサーチ・検証", items: ["Usability Testing", "User Interviews", "Journey Mapping", "Heuristic Evaluation", "Accessibility"] },
      { category: "開発連携", items: ["Design Tokens", "HTML / CSS", "Agile Collaboration", "Design Handoff"] },
    ],
    bulletRewrites: [
      {
        context: "体験リニューアルによる成果",
        before: "決済画面の UI デザイン改修と Figma モックアップ作成を担当。",
        after: "ユーザビリティテスト 12 名の観察をもとに購入フローを 4 画面→2 画面へ統合し、決済完了率を +14.5% 改善。",
      },
      {
        context: "デザインシステム整備",
        before: "社内のデザインガイドラインとコンポーネントを管理。",
        after: "Figma Variables とデザイントークンで 3 プロダクト共通の UI システムを構築し、画面設計から実装レビューまでのリードタイムを 40% 短縮。",
      },
    ],
    sampleProfile: {
      headline: "UI/UX デザイナー（SaaS / モバイルアプリ・経験 4 年）",
      summary:
        "ユーザーリサーチから情報設計、Figma デザインシステム構築、フロントエンド実装レビューまで一貫担当。使いやすさと事業 KPI の両立を重視。",
      sectionOrder: ["基本情報・ポートフォリオ URL", "職務要約・スキル", "職務経歴", "代表プロジェクト", "学歴"],
      experiences: [
        {
          companyOrContext: "モバイル・Web サービス事業会社",
          roleTitle: "プロダクトデザイナー（UI/UX）",
          period: "2022/05 - 現在",
          bullets: [
            "iOS / Web 共通の検索・絞り込み体験を再設計し、検索経由のコンバージョン率を +12.3% 向上。",
            "月次ユーザーインタビューとプロトタイプ検証の仕組みを定着させ、開発着手後の手戻り件数を 35% 削減。",
            "WCAG 準拠のカラーコントラストとフォーカス設計を導入し、アクセシビリティ品質を標準化。",
          ],
        },
      ],
      skillsLine: "Figma, FigJam, Design Systems, Prototyping, Usability Testing, Information Architecture, WCAG, HTML/CSS, Notion, Jira",
    },
    writingChecklist: [
      "ポートフォリオ URL（パスワードがある場合は記載ルール確認）を最上部に置いたか",
      "担当範囲（リサーチ・IA・UI・検証のどこまでを担ったか）を明確にしたか",
      "CVR・離脱率・問い合わせ削減などデザイン変更後の定量成果を書いたか",
    ],
    faq: [
      {
        question: "デザイナーの履歴書は装飾が多いテンプレートの方がよいですか？",
        answer:
          "ポートフォリオが視覚表現の主役になるため、履歴書自体はミニマル・スイスグリッド・クリエイティブなど「文字組みの美しさと読みやすさ」が伝わる構成が最も評価されます。",
      },
    ],
  },
  "marketing-manager": {
    badge: "マーケティング・グロース",
    roleName: "マーケティングマネージャー",
    title: "マーケティング職務経歴書サンプル：SEO・広告 ROAS・リード獲得の書き方",
    seoTitle: "マーケティング職務経歴書サンプル無料 PDF | EasyResume",
    seoDescription:
      "デジタルマーケティング・SEO・広告運用・B2B マーケター向け職務経歴書サンプル。ROAS・CAC・MQL などの定量表現と ATS キーワード、改写例を解説。",
    keywords: [
      "マーケティング 職務経歴書 サンプル",
      "Web マーケター 履歴書 書き方",
      "SEO 広告運用 職務経歴書 例",
      "B2B マーケティング 職務経歴書",
    ],
    lead: "運用予算規模・獲得チャネル・CPA/CAC・ROAS・商談化率（MQL/SQL）など、マーケティング投資対効果を明快に伝える職務経歴書サンプルです。",
    atsKeywords: [
      { category: "獲得・チャネル", items: ["SEO / Content Marketing", "Paid Search (Google Ads)", "Paid Social", "Email / CRM", "Demand Generation"] },
      { category: "指標・分析", items: ["ROAS / ROI", "CAC / LTV", "MQL / SQL", "Conversion Rate Optimization", "GA4 / Looker"] },
      { category: "戦略・運用", items: ["Go-to-Market", "Budget Management", "Attribution Modeling", "Marketing Automation"] },
    ],
    bulletRewrites: [
      {
        context: "SEO とコンテンツ成長",
        before: "自社オウンドメディアの記事企画と SEO 対策を担当。",
        after: "検索意図別の記事設計とテクニカル SEO 改善を主導し、12 か月で自然検索セッションを 3.1 倍・月間資料請求を +140 件へ拡大。",
      },
      {
        context: "広告運用と獲得効率改善",
        before: "リスティング広告と SNS 広告の運用・代理店管理を実施。",
        after: "月額 1,200 万円の広告予算を成果地点ベースで再配分し、LP 改善と合わせて CPA を 29% 削減（ROAS 3.8 倍達成）。",
      },
    ],
    sampleProfile: {
      headline: "デジタルマーケティングマネージャー（B2B / グロース・経験 5 年）",
      summary:
        "SEO・運用型広告・CRM を横断したリード獲得とパイプライン創出を主導。年額 1.5 億円規模の予算管理とデータドリブンなファネル最適化に強み。",
      sectionOrder: ["基本情報・職務要約", "専門領域・ツール", "職務経歴", "主要キャンペーン成果", "学歴・資格"],
      experiences: [
        {
          companyOrContext: "クラウド SaaS 事業会社",
          roleTitle: "マーケティングマネージャー",
          period: "2022/04 - 現在",
          bullets: [
            "検索広告・SEO・ウェビナーの統合ファネルを再設計し、年間 MQL 数を前年比 +68%・商談化率を +5.4pt 改善。",
            "HubSpot によるナーチャリング自動化を構築し、休眠リードからの商談再創出を四半期 45 件へ拡大。",
            "メンバー 3 名および外部制作パートナーを統括し、制作リードタイムを 30% 短縮。",
          ],
        },
      ],
      skillsLine: "SEO, Google Ads, Meta Ads, HubSpot, Salesforce, GA4, Google Search Console, Looker Studio, A/B Testing, Copywriting",
    },
    writingChecklist: [
      "担当した月額・年額の広告予算や対象商材（B2B / B2C）の規模を書いたか",
      "セッション数だけでなく CPA・ROAS・MQL・売上貢献など事業指標まで繋げたか",
      "自社で手を動かした領域と代理店マネジメント領域を明確に書き分けたか",
    ],
    faq: [
      {
        question: "複数チャネルを広く担当している場合、どう整理すべきですか？",
        answer:
          "最も成果が大きい 2〜3 チャネル（例：SEO・広告・CRM）を主軸にまとめ、施策→数値結果のセットで書くと専門性がぼやけません。",
      },
    ],
  },
  "operations-specialist": {
    badge: "事業運営・オペレーション",
    roleName: "オペレーション・業務推進",
    title: "オペレーション・事業運営職務経歴書サンプル：SOP 設計・継続率・業務効率化",
    seoTitle: "オペレーション・事業運営職務経歴書サンプル無料 | EasyResume",
    seoDescription:
      "事業運営・カスタマーサクセス・業務改善担当向けの職務経歴書サンプル。SOP 標準化、工数削減、顧客維持率改善の STAR 法改写例と ATS キーワード集。",
    keywords: [
      "オペレーション 職務経歴書 サンプル",
      "業務改善 職務経歴書 書き方",
      "カスタマーサクセス 履歴書 例",
      "事業推進 職務経歴書 無料",
    ],
    lead: "日々の運用業務を「仕組み化・標準化（SOP）・数値改善」として言語化し、再現性ある運用力をアピールするためのオペレーション職サンプルです。",
    atsKeywords: [
      { category: "運用・仕組み化", items: ["SOP Design", "Process Optimization", "Workflow Automation", "Quality Assurance", "Vendor Management"] },
      { category: "顧客・指標", items: ["SLA Management", "Retention / NPS", "Cost Reduction", "Capacity Planning", "KPI Monitoring"] },
      { category: "ツール", items: ["Excel / Sheets", "SQL", "Notion", "Salesforce / Zendesk", "Zapier / RPA"] },
    ],
    bulletRewrites: [
      {
        context: "業務フロー標準化",
        before: "問い合わせ対応とバックオフィス事務処理を担当。",
        after: "頻出問い合わせ 40 類型の対応 SOP とマクロ返信を整備し、平均初回応答時間を 18 時間から 3.5 時間へ短縮（CSAT 94%）。",
      },
      {
        context: "コスト・工数削減",
        before: "外注パートナーへの発注管理と納期確認を実施。",
        after: "検品チェックリストと自動集計シートを導入し、差し戻し率を 14% から 3% へ低減・月間運用コストを 18% 削減。",
      },
    ],
    sampleProfile: {
      headline: "オペレーションスペシャリスト（業務設計・CS 運用・経験 4 年）",
      summary:
        "急成長サービスの業務フロー標準化・品質管理・自動化を推進。現場課題の可視化とツール活用により、SLA 達成率向上と工数削減を継続実現。",
      sectionOrder: ["基本情報・職務要約", "コアスキル・ツール", "職務経歴", "業務改善実績", "学歴"],
      experiences: [
        {
          companyOrContext: "マーケットプレイス運営企業",
          roleTitle: "オペレーションリード",
          period: "2022/08 - 現在",
          bullets: [
            "加盟店審査・オンボーディング工程を再設計し、平均審査日数を 5 営業日から 1.5 営業日へ短縮。",
            "15 名規模の運用チーム向け KPI ダッシュボードと研修マニュアルを構築し、新人立ち上げ期間を 40% 短縮。",
            "定型データ照合をスプレッドシート自動化ツールへ移行し、月間 110 時間の単純作業を削減。",
          ],
        },
      ],
      skillsLine: "SOP Design, Process Improvement, SLA/KPI Management, Zendesk, Salesforce, Notion, Excel/Google Sheets, SQL, RPA",
    },
    writingChecklist: [
      "処理件数・対象チーム規模・SLA 基準など業務ボリュームを明記したか",
      "「日々回した」だけでなく、ミス削減・時間短縮・標準化など仕組み改善を書いたか",
      "他部署（営業・開発・CS）との連携や調整実績を盛り込んだか",
    ],
    faq: [
      {
        question: "ルーチン業務が多く大きなプロジェクト実績がない場合はどう書けばよいですか？",
        answer:
          "日々の処理件数・正確性（ミス率）・マニュアル整備・引き継ぎ効率化・ツール自動化など、小さな改善の積み重ねを月間・年間の削減時間に換算すると説得力が出ます。",
      },
    ],
  },
  "finance-accountant": {
    badge: "経理・財務・会計",
    roleName: "経理・財務スペシャリスト",
    title: "経理・財務職務経歴書サンプル：月次決算・連結・税務・監査対応の書き方",
    seoTitle: "経理・財務職務経歴書サンプル無料 PDF 書き出し | EasyResume",
    seoDescription:
      "経理・財務・会計職向けの職務経歴書・履歴書サンプル。月次・年次決算の早期化、連結会計、監査対応、簿記・CPA 資格の見せ方と改写例を解説。",
    keywords: [
      "経理 職務経歴書 サンプル",
      "財務 会計 履歴書 書き方 例",
      "月次決算 職務経歴書 実績",
      "簿記 経理 転職 職務経歴書",
    ],
    lead: "担当決算範囲（単体・連結・上場基準）・決算早期化・内部統制・資金繰り改善を客観的数値で示し、信頼感を高める経理・財務職向けサンプルです。",
    atsKeywords: [
      { category: "会計・決算", items: ["Monthly / Annual Close", "Consolidated Financials", "J-GAAP / IFRS", "Audit Support", "Tax Filing"] },
      { category: "財務・管理会計", items: ["FP&A / Budgeting", "Cash Flow Forecasting", "Variance Analysis", "Internal Controls (J-SOX)"] },
      { category: "システム・資格", items: ["SAP / NetSuite / freee", "Excel (VBA / Pivot)", "日商簿記 1・2 級", "USCPA / 公認会計士"] },
    ],
    bulletRewrites: [
      {
        context: "決算業務の早期化",
        before: "月次決算の仕訳入力と請求書処理を担当。",
        after: "月次締めチェックリストと勘定科目自動連携を整備し、単体月次決算の確定日数を 10 営業日から 5 営業日へ短縮。",
      },
      {
        context: "監査・内部統制対応",
        before: "年次監査の資料準備と会計士への対応を実施。",
        after: "子会社 4 社の連結パッケージと証憑管理フローを標準化し、2 期連続で監査指摘事項ゼロ・修正仕訳ゼロを達成。",
      },
    ],
    sampleProfile: {
      headline: "経理・財務シニアスタッフ（単体・連結決算 / 予実管理・経験 5 年）",
      summary:
        "事業会社にて月次・年次決算、子会社連結、監査法人対応、部門別予実管理を一貫担当。会計システム移行と業務自動化による決算早期化・統制強化に強み。",
      sectionOrder: ["基本情報・職務要約", "保有資格・会計システム", "職務経歴", "改善・プロジェクト実績", "学歴"],
      experiences: [
        {
          companyOrContext: "上場準備中 IT 事業会社（売上規模 60 億円・子会社 3 社）",
          roleTitle: "経理・財務リーダー",
          period: "2022/04 - 現在",
          bullets: [
            "単体および連結月次決算を主導し、請求・経費精算ワークフロー刷新により締め日数を 9 営業日から 4 営業日へ短縮。",
            "12 か月ローリング資金繰り予測モデルを構築し、運転資金の可視化と借入条件見直しで年間支払利息を 450 万円削減。",
            "J-SOX 対応の業務記述書・RCM 整備と監査法人折衝を主導し、スケジュール通りに年次監査を完了。",
          ],
        },
      ],
      skillsLine: "J-GAAP, 連結決算, 予実管理 (FP&A), 資金繰り管理, 税務申告補助, J-SOX / freee, 勘定奉行, SAP, Excel (Power Query / Pivot) / 日商簿記 2 級",
    },
    writingChecklist: [
      "担当した企業の売上規模・従業員数・子会社数・上場/非上場区分を明記したか",
      "仕訳〜月次・年次・連結・税務・開示のうち「どこまで自走できるか」を明確にしたか",
      "使用した会計ソフト・ERP と保有資格（簿記・税理士科目・USCPA 等）を明記したか",
    ],
    faq: [
      {
        question: "経理・財務職におすすめのテンプレートはどれですか？",
        answer:
          "正確性と信頼感が最優先されるため、クラシック単一カラム、エレガント、または日本標準の職務経歴書テンプレートが最も適しています。",
      },
    ],
  },
  "project-manager": {
    badge: "プロジェクト管理・PMO",
    roleName: "プロジェクトマネージャー",
    title: "プロジェクトマネージャー職務経歴書サンプル：WBS・予算・納期遵守の書き方",
    seoTitle: "プロジェクトマネージャー職務経歴書サンプル無料 | EasyResume",
    seoDescription:
      "IT・事業プロジェクトマネージャー・PMO 向け職務経歴書サンプル。予算・人数規模、WBS・リスク管理、PMP/アジャイル実績の改写例と ATS キーワード。",
    keywords: [
      "プロジェクトマネージャー 職務経歴書 サンプル",
      "PMO 履歴書 書き方 例",
      "PMP 職務経歴書 書き方",
      "システム導入 PM 職務経歴書",
    ],
    lead: "管理した予算規模・チーム人数・ステークホルダー数・納期遵守率・リスク回避実績を明快に伝え、大規模案件の推進力を示す PM / PMO 向けサンプルです。",
    atsKeywords: [
      { category: "マネジメント手法", items: ["WBS / Schedule Management", "Risk & Change Management", "Budget Control", "Agile / Waterfall", "PMO Governance"] },
      { category: "推進・折衝", items: ["Stakeholder Management", "Vendor Management", "Scope Control", "Executive Reporting", "Cross-Functional Delivery"] },
      { category: "ツール・資格", items: ["Jira / Asana / MS Project", "Confluence", "PMP", "情報処理技術者（PM）", "Certified ScrumMaster"] },
    ],
    bulletRewrites: [
      {
        context: "大規模導入プロジェクト推進",
        before: "基幹システム刷新プロジェクトの進行管理と会議運営を担当。",
        after: "予算 2.5 億円・45 名体制の基幹刷新を PM として統括し、週次リスク棚卸しと変更管理徹底により予算内・予定通り本番切替を完了。",
      },
      {
        context: "開発プロセス・PMO 改善",
        before: "複数チームの進捗レポートを集約して経営陣に報告。",
        after: "Jira 進捗可視化ルールと共通課題管理テンプレートを 6 チームへ展開し、マイルストーン納期遵守率を 72% から 94% へ改善。",
      },
    ],
    sampleProfile: {
      headline: "プロジェクトマネージャー / PMO（システム刷新・DX 推進・経験 6 年）",
      summary:
        "最大 50 名・予算 3 億円規模のシステム導入および全社 DX 案件を統括。要件定義からベンダー折衝、品質・リスク管理まで一気通貫で納期・予算遵守を実現。",
      sectionOrder: ["基本情報・職務要約", "保有資格・管理手法", "職務経歴", "主要プロジェクト規模一覧", "学歴"],
      experiences: [
        {
          companyOrContext: "SIer / エンタープライズ DX 支援企業",
          roleTitle: "シニアプロジェクトマネージャー",
          period: "2021/10 - 現在",
          bullets: [
            "製造業向け ERP・CRM 統合案件（予算 2.8 億円・開発/業務側計 42 名）を統括し、予定工期 14 か月で無遅延カットオーバーを達成。",
            "ベンダー 3 社との契約・SLA・受け入れ基準を標準化し、仕様変更に伴う追加コストを当初見込み比 22% 抑制。",
            "経営層向け週次ステアリングコミッティを設計し、重要意思決定のリードタイムを平均 2 週間から 3 営業日へ短縮。",
          ],
        },
      ],
      skillsLine: "Project Management (Waterfall / Agile), WBS, Risk/Change Control, Vendor Management, Budget Control / Jira, Confluence, MS Project / PMP",
    },
    writingChecklist: [
      "案件ごとに「予算規模・チーム人数・期間・役割（PM / PMO）」の 4 指標を明記したか",
      "納期遵守率・予算差異・品質指標（重大障害件数等）の結果まで書いたか",
      "PMP・ScrumMaster・プロジェクトマネージャ試験などの資格を分かりやすく配置したか",
    ],
    faq: [
      {
        question: "複数案件を並行管理していた場合はどう記載すべきですか？",
        answer:
          "代表的な 2〜3 件を規模・役割・成果付きで詳しく書き、その他は「同時並行 5 案件（計 25 名規模）の PMO 統括」のように全体ボリュームでまとめると読みやすくなります。",
      },
    ],
  },
};
