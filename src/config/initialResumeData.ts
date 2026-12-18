import { DEFAULT_FIELD_ORDER, DEFAULT_FIELD_ORDER_EN, getDefaultFieldOrder } from "./constants";
import { GlobalSettings, DEFAULT_CONFIG, ResumeData } from "../types/resume";
const initialGlobalSettings: GlobalSettings = {
  baseFontSize: 16,
  pagePadding: 32,
  paragraphSpacing: 12,
  lineHeight: 1.5,
  sectionSpacing: 10,
  headerSize: 18,
  subheaderSize: 16,
  useIconMode: true,
  themeColor: "#000000",
  centerSubtitle: true,
};

// English-speaking markets expect "Jul 2022" style dates rather than YYYY/MM,
// and North American ATS workflows default to US Letter paper without photos.
const initialGlobalSettingsEn: GlobalSettings = {
  ...initialGlobalSettings,
  baseFontSize: 13,
  headerSize: 15.5,
  subheaderSize: 13.5,
  lineHeight: 1.4,
  paragraphSpacing: 7,
  sectionSpacing: 11,
  dateFormat: "short-month",
  pageSize: "LETTER",
};

export const initialResumeState = {
  title: "后端开发工程师简历",
  basic: {
    name: "林知远",
    title: "后端开发工程师",
    employementStatus: "在职，考虑机会",
    email: "lin.zhiyuan@example.com",
    phone: "13900001234",
    location: "上海市浦东新区",
    birthDate: "1996-08",
    fieldOrder: DEFAULT_FIELD_ORDER,
    icons: {
      email: "Mail",
      phone: "Phone",
      birthDate: "CalendarRange",
      employementStatus: "Briefcase",
      location: "MapPin",
    },
    photoConfig: DEFAULT_CONFIG,
    customFields: [
      {
        id: "personal",
        label: "技术博客",
        value: "https://blog.example.com",
        icon: "Globe",
      },
    ],
    photo: "/avatar.png",
    githubKey: "",
    githubUseName: "",
    githubContributionsVisible: false,
  },
  education: [
    {
      id: "1",
      school: "上海交通大学",
      major: "计算机科学与技术",
      degree: "",
      startDate: "2015-09",
      endDate: "2019-06",
      visible: true,
      gpa: "",
      logo: "",
      description: `<ul>
        <li>主修数据结构、操作系统、计算机网络和数据库系统，在课程实验中实现过线程池与基于 TCP 的文件传输服务</li>
        <li>在数据库课程设计中完成图书借阅系统，设计馆藏、读者和借阅记录三类数据表，用事务处理借还操作</li>
        <li>参与实验室设备预约服务开发，负责预约与取消接口，通过时间段冲突检查避免同一设备被重复占用</li>
      </ul>`,
    },
  ],
  skillContent: `<div class="skill-content">
  <ul>
    <li>Java 开发：熟悉集合、线程池和并发控制，能结合线程栈与 JVM 垃圾回收日志排查接口阻塞、响应抖动等问题</li>
    <li>接口设计：使用 Spring Boot、Spring MVC 和 MyBatis 开发业务接口，统一处理参数校验、分页查询和异常响应</li>
    <li>数据存储：使用 MySQL 设计表结构并分析慢查询，结合执行计划调整联合索引，使用 Redis 缓存高频读取的数据</li>
    <li>消息处理：使用 Kafka 拆分异步任务，通过业务唯一键识别重复消息，为暂时失败的任务设置退避重试和人工补偿入口</li>
    <li>服务治理：熟悉超时、限流与熔断的适用场景，能够根据下游依赖的响应时间配置调用预算，避免故障向上游扩散</li>
    <li>开发交付：使用 Maven 管理依赖、Docker 打包服务，在持续集成流程中完成编译和测试，并保留可回滚的镜像版本</li>
    <li>质量保障：使用 JUnit 和 Mockito 覆盖订单状态变更的正常与异常分支，通过日志中的请求编号追踪跨服务调用</li>
  </ul>
</div>`,
  selfEvaluationContent: "",
  experience: [
    {
      id: "1",
      company: "云杉科技",
      position: "后端开发工程师",
      date: "2022.07 - 至今",
      visible: true,
      logo: "",
      details: `<ul>
      <li>负责交易与订单服务的接口设计和交付，与产品、支付和仓储团队约定状态流转规则，处理取消订单与发货并发的情况</li>
      <li>分析订单列表的慢查询日志，按商户、状态和创建时间调整联合索引，核心查询接口的平均响应时间降低约 35%</li>
      <li>将高频访问的商品信息写入 Redis，商品变更后主动失效缓存，并为热点键设置错开的过期时间，减轻数据库瞬时压力</li>
      <li>将订单通知移交 Kafka 异步处理，记录每次投递结果与失败原因，使客服能够按订单编号查找并补发遗漏通知</li>
      <li>为上线流程补充接口回归用例和监控面板，按版本对比错误率、接口耗时与消费积压，辅助发布后的故障定位</li>
    </ul>`,
    },
  ],
  draggingProjectId: null,
  projects: [
    {
      id: "p1",
      name: "交易订单服务",
      role: "后端开发",
      date: "2023.01 - 至今",
      description: `<ul>
        <li>设计订单创建、支付确认、取消和售后接口，将允许的状态变更集中校验，避免已取消的订单被延迟回调重新激活</li>
        <li>在同一 MySQL 事务中保存订单主表、商品明细和待发布事件，确保事务回滚后不会向仓储系统发出无效订单</li>
        <li>用请求唯一键识别客户端重复提交，通过带库存条件的更新语句扣减可用量，避免并发下单导致重复扣减或超卖</li>
        <li>通过 Kafka 向履约服务分发订单事件，消费端按事件编号去重，并支持根据订单编号重放处理失败的消息</li>
        <li>按商户与时间范围优化历史订单检索，使用游标分页替代深分页，减少运营人员连续翻页时数据库重复扫描的记录数</li>
      </ul>`,
      visible: true,
    },
    {
      id: "p2",
      name: "统一消息与任务平台",
      role: "后端开发",
      date: "2022.09 - 2023.06",
      description: `<ul>
        <li>为通知发送、报表生成等业务提供统一任务接口，调用方提交后获得任务编号，可查询执行进度并获取失败原因</li>
        <li>基于 Spring Boot 和 Kafka 分离任务提交与执行，按任务类型划分消费组，避免耗时的报表任务阻塞通知发送</li>
        <li>区分临时故障与无效请求，仅对临时故障执行退避重试，超过次数上限后保留现场信息供运营人员检查与重放</li>
        <li>使用 MySQL 保存任务状态、尝试次数和最近一次错误，通过条件更新领取待执行任务，避免多个实例重复调度</li>
      </ul>`,
      visible: true,
    },
    {
      id: "p3",
      name: "服务健康与告警中心",
      role: "后端开发",
      date: "2022.07 - 2022.12",
      description: `<ul>
        <li>开发服务健康指标采集与告警规则接口，支持按环境分别配置延迟、错误率和消息积压阈值，区分测试与生产告警</li>
        <li>设计告警从触发、认领到恢复的状态流转，保留每次处理记录，方便值班人员按服务与时间范围回顾故障经过</li>
        <li>按服务、环境和规则合并重复事件，在首次触发及恢复时发送通知，降低持续故障期间重复告警对值班人员的干扰</li>
        <li>提供 Docker 本地运行配置与示例规则，整理从模拟故障到收到恢复通知的接入步骤，方便业务团队独立验收告警</li>
      </ul>`,
      visible: true,
    },
  ],
  menuSections: [
    { id: "basic", title: "基本信息", icon: "👤", enabled: true, order: 0 },
    { id: "skills", title: "专业技能", icon: "⚡", enabled: true, order: 1 },
    {
      id: "experience",
      title: "工作经验",
      icon: "💼",
      enabled: true,
      order: 2,
    },

    {
      id: "projects",
      title: "项目经历",
      icon: "🚀",
      enabled: true,
      order: 3,
    },
    {
      id: "education",
      title: "教育经历",
      icon: "🎓",
      enabled: true,
      order: 4,
    },
  ],
  publications: [],
  certificates: [],
  customData: {},
  activeSection: "basic",
  globalSettings: initialGlobalSettings,
};

export const initialResumeStateEn = {
  title: "Backend Engineer Resume",
  basic: {
    name: "Ethan Lin",
    title: "Senior Backend Engineer",
    employementStatus: "",
    email: "ethan.lin@example.com",
    phone: "(206) 555-0142",
    location: "Seattle, WA",
    birthDate: "",
    fieldOrder: DEFAULT_FIELD_ORDER_EN,
    icons: {
      email: "Mail",
      phone: "Phone",
      birthDate: "CalendarRange",
      employementStatus: "Briefcase",
      location: "MapPin",
    },
    photoConfig: { ...DEFAULT_CONFIG, visible: false },
    customFields: [
      {
        id: "linkedin",
        label: "LinkedIn",
        value: "linkedin.com/in/ethanlin",
        icon: "Linkedin",
        visible: true,
        custom: true,
      },
      {
        id: "github",
        label: "GitHub",
        value: "github.com/ethanlin",
        icon: "Github",
        visible: true,
        custom: true,
      },
    ],
    // US/UK-style resumes generally omit a headshot, so the English sample starts without one.
    photo: "",
    githubKey: "",
    githubUseName: "",
    githubContributionsVisible: false,
  },
  education: [
    {
      id: "1",
      school: "University of Washington",
      major: "Computer Science",
      degree: "B.S.",
      startDate: "2015-09",
      endDate: "2019-06",
      visible: true,
      gpa: "",
      logo: "",
      description: `<ul>
        <li>Relevant coursework: Distributed Systems, Database Internals, Operating Systems, and Computer Networks</li>
      </ul>`,
    },
  ],
  skillContent: `<div class="skill-content">
  <ul>
    <li><strong>Languages &amp; Frameworks:</strong> Java, Go, TypeScript, SQL, Spring Boot, Hibernate / JPA, gRPC, REST APIs</li>
    <li><strong>Data &amp; Messaging:</strong> PostgreSQL, MySQL, Redis, Apache Kafka, DynamoDB</li>
    <li><strong>Infrastructure &amp; Tooling:</strong> AWS (ECS, RDS, SQS), Docker, Kubernetes, GitHub Actions, Datadog, JUnit</li>
  </ul>
</div>`,
  selfEvaluationContent: "",
  experience: [
    {
      id: "1",
      company: "Northstar Software",
      position: "Senior Backend Engineer",
      date: "2022.07 - Present",
      visible: true,
      logo: "",
      details: `<ul>
      <li>Architected order and checkout microservices in Java and Spring Boot serving 12K+ peak req/min</li>
      <li>Tuned PostgreSQL indexes and query plans, cutting P95 order latency by 38% across 40M+ rows</li>
      <li>Built Redis caching and idempotent Kafka consumers, reducing duplicate payment alerts by 94%</li>
      <li>Led zero-downtime migrations and Datadog SLO dashboards, cutting incident recovery time by 45%</li>
    </ul>`,
    },
    {
      id: "2",
      company: "Cascade Commerce",
      position: "Software Engineer",
      date: "2019.07 - 2022.06",
      visible: true,
      logo: "",
      details: `<ul>
      <li>Built inventory reservation and webhook services in Java, Go, and AWS SQS for 300+ retail partners</li>
      <li>Implemented backoff retries and dead-letter replay tooling, raising webhook delivery to 99.95%</li>
      <li>Raised integration test coverage from 42% to 84% using JUnit and Testcontainers in GitHub Actions</li>
    </ul>`,
    },
  ],
  draggingProjectId: null,
  projects: [
    {
      id: "p1",
      name: "PulseQueue — Distributed Job Scheduler",
      role: "Creator & Maintainer",
      date: "2023.04 - Present",
      description: `<ul>
        <li>Open-source Go &amp; Redis scheduler with cron triggers, worker heartbeats, and idempotent retries</li>
        <li>Published Docker quickstart and OpenTelemetry tracing; adopted by 600+ developers on GitHub</li>
      </ul>`,
      visible: true,
    },
  ],
  menuSections: [
    {
      id: "basic",
      title: "Profile",
      icon: "👤",
      enabled: true,
      order: 0,
    },
    {
      id: "experience",
      title: "Experience",
      icon: "💼",
      enabled: true,
      order: 1,
    },
    {
      id: "projects",
      title: "Projects",
      icon: "🚀",
      enabled: true,
      order: 2,
    },
    {
      id: "education",
      title: "Education",
      icon: "🎓",
      enabled: true,
      order: 3,
    },
    {
      id: "skills",
      title: "Skills",
      icon: "⚡",
      enabled: true,
      order: 4,
    },
  ],
  publications: [],
  certificates: [],
  customData: {},
  activeSection: "basic",
  globalSettings: initialGlobalSettingsEn,
};

export const blankResumeState = {
  ...initialResumeState,
  title: "新建简历",
  basic: {
    ...initialResumeState.basic,
    name: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    birthDate: "",
    employementStatus: "",
    photo: "",
    customFields: [],
  },
  education: [],
  skillContent: "",
  selfEvaluationContent: "",
  experience: [],
  projects: [],
  publications: [],
  certificates: [],
  menuSections: [initialResumeState.menuSections[0]],
};

export const initialResumeStateZhHant = {
  title: "後端開發工程師履歷",
  basic: {
    name: "林知遠",
    title: "後端開發工程師",
    employementStatus: "在職，考慮機會",
    email: "lin.zhiyuan@example.com",
    phone: "0912-345-678",
    location: "臺北市信義區",
    birthDate: "1996-08",
    fieldOrder: getDefaultFieldOrder("zh-hant"),
    icons: {
      email: "Mail",
      phone: "Phone",
      birthDate: "CalendarRange",
      employementStatus: "Briefcase",
      location: "MapPin",
    },
    photoConfig: DEFAULT_CONFIG,
    customFields: [
      {
        id: "personal",
        label: "技術部落格",
        value: "https://blog.example.com",
        icon: "Globe",
      },
    ],
    photo: "/avatar.png",
    githubKey: "",
    githubUseName: "",
    githubContributionsVisible: false,
  },
  education: [
    {
      id: "1",
      school: "國立臺灣大學",
      major: "資訊工程學系",
      degree: "學士",
      startDate: "2015-09",
      endDate: "2019-06",
      visible: true,
      gpa: "",
      logo: "",
      description: `<ul>
        <li>主修資料結構、作業系統、電腦網路與資料庫系統，於課程專案實作執行緒池與基於 TCP 的檔案傳輸服務</li>
        <li>於資料庫課程完成圖書借閱系統，規劃館藏、讀者與借閱紀錄三類資料表，透過交易確保借還一致性</li>
        <li>參與實驗室設備預約服務開發，負責預約與取消介面，透過時段衝突檢查避免重複佔用</li>
      </ul>`,
    },
  ],
  skillContent: `<div class="skill-content">
  <ul>
    <li>Java 開發：熟悉集合、執行緒池與併發控制，能結合執行緒堆疊與 JVM 垃圾回收日誌排查介面阻塞與延遲抖動</li>
    <li>介面設計：使用 Spring Boot、Spring MVC 與 MyBatis 開發商業邏輯介面，統一處理參數驗證、分頁查詢與例外回應</li>
    <li>資料儲存：使用 MySQL 設計資料表並分析慢查詢，依執行計畫調整複合索引，搭配 Redis 快取高頻讀取資料</li>
    <li>訊息處理：使用 Kafka 拆分非同步任務，以業務唯一鍵辨識重複訊息，並為暫時性失敗設計退避重試與人工補償機制</li>
    <li>服務治理：熟悉逾時、限流與熔斷的適用場景，依下游服務回應時間設定呼叫預算，避免故障向上游擴散</li>
    <li>開發交付：使用 Maven 管理相依套件、Docker 打包服務，在持續整合流程完成編譯測試並保留可回滾映像版本</li>
    <li>品質保障：使用 JUnit 與 Mockito 覆蓋訂單狀態變更的正常與異常分支，透過日誌請求編號追蹤跨服務呼叫</li>
  </ul>
</div>`,
  selfEvaluationContent: "",
  experience: [
    {
      id: "1",
      company: "雲杉科技",
      position: "後端開發工程師",
      date: "2022.07 - 至今",
      visible: true,
      logo: "",
      details: `<ul>
      <li>負責交易與訂單服務的介面設計與交付，與產品、支付及倉儲團隊制定狀態流轉規則，處理取消訂單與出貨併發情境</li>
      <li>分析訂單清單慢查詢日誌，依商戶、狀態與建立時間調整複合索引，核心查詢介面平均回應時間降低約 35%</li>
      <li>將高頻存取商品資訊寫入 Redis，商品異動時主動失效快取，並為熱門鍵設定錯開過期時間以減輕資料庫瞬時壓力</li>
      <li>將訂單通知移交 Kafka 非同步處理，記錄每次投遞結果與失敗原因，協助客服依訂單編號查詢並補發遺漏通知</li>
      <li>為上線流程補齊介面回歸測試與監控儀表板，依版本對比錯誤率、介面耗時與消費積壓，加速發佈後故障定位</li>
    </ul>`,
    },
  ],
  draggingProjectId: null,
  projects: [
    {
      id: "p1",
      name: "交易訂單服務",
      role: "後端開發",
      date: "2023.01 - 至今",
      description: `<ul>
        <li>設計訂單建立、付款確認、取消與售後介面，集中驗證允許的狀態變更，避免已取消訂單被延遲回呼重新啟用</li>
        <li>於同一 MySQL 交易內儲存訂單主表、商品明細與待發佈事件，確保交易回滾後不會向倉儲系統送出無效訂單</li>
        <li>以請求唯一鍵辨識用戶端重複提交，透過帶庫存條件的更新語句扣減可用量，防止併發下單造成超賣</li>
        <li>透過 Kafka 向履約服務派發訂單事件，消費端依事件編號去重，並支援依訂單編號重放處理失敗的訊息</li>
        <li>依商戶與時間區間最佳化歷史訂單檢索，以游標分頁取代深分頁，大幅減少連續翻頁的資料庫掃描筆數</li>
      </ul>`,
      visible: true,
    },
    {
      id: "p2",
      name: "統一訊息與任務平台",
      role: "後端開發",
      date: "2022.09 - 2023.06",
      description: `<ul>
        <li>為通知發送、報表產製等業務提供統一任務介面，呼叫端提交後取得任務編號，可即時查詢進度與失敗原因</li>
        <li>基於 Spring Boot 與 Kafka 分離任務提交與執行，依任務類型切分消費組，避免耗時報表阻塞即時通知</li>
        <li>區分暫時故障與無效請求，僅對暫時故障執行退避重試，超過上限後保留現場資訊供維運人員檢查與重放</li>
        <li>以 MySQL 儲存任務狀態、嘗試次數與最近錯誤，透過條件更新領取待執行任務，避免多實例重複排程</li>
      </ul>`,
      visible: true,
    },
  ],
  menuSections: [
    { id: "basic", title: "基本資訊", icon: "👤", enabled: true, order: 0 },
    { id: "skills", title: "專業技能", icon: "⚡", enabled: true, order: 1 },
    { id: "experience", title: "工作經歷", icon: "💼", enabled: true, order: 2 },
    { id: "projects", title: "專案經驗", icon: "🚀", enabled: true, order: 3 },
    { id: "education", title: "學歷背景", icon: "🎓", enabled: true, order: 4 },
  ],
  publications: [],
  certificates: [],
  customData: {},
  activeSection: "basic",
  globalSettings: initialGlobalSettings,
};

export const blankResumeStateZhHant = {
  ...initialResumeStateZhHant,
  title: "新建履歷",
  basic: {
    ...initialResumeStateZhHant.basic,
    name: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    birthDate: "",
    employementStatus: "",
    photo: "",
    customFields: [],
  },
  education: [],
  skillContent: "",
  selfEvaluationContent: "",
  experience: [],
  projects: [],
  publications: [],
  certificates: [],
  menuSections: [initialResumeStateZhHant.menuSections[0]],
};

export const blankResumeStateEn = {
  ...initialResumeStateEn,
  title: "New Resume",
  basic: {
    ...initialResumeStateEn.basic,
    name: "",
    title: "",
    email: "",
    phone: "",
    location: "",
    birthDate: "",
    employementStatus: "",
    photo: "",
    customFields: [],
  },
  education: [],
  skillContent: "",
  selfEvaluationContent: "",
  experience: [],
  projects: [],
  publications: [],
  certificates: [],
  menuSections: [initialResumeStateEn.menuSections[0]],
};
