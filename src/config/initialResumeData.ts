import { DEFAULT_FIELD_ORDER, DEFAULT_FIELD_ORDER_EN } from "./constants";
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
    title: "Backend Engineer",
    employementStatus: "",
    email: "ethan.lin@example.com",
    phone: "+1 415 555 0142",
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
    customFields: [],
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
        <li>Coursework: Data Structures, Algorithms, Operating Systems, Computer Networks, and Database Systems</li>
        <li>Built a strong foundation in Java backend development and relational database design</li>
        <li>Developed REST APIs and persistence modules for a university lab project</li>
      </ul>`,
    },
  ],
  skillContent: `<div class="skill-content">
  <ul>
    <li>Languages: Java, concurrency fundamentals, JVM basics, and common design patterns</li>
    <li>Backend: Spring Boot, Spring MVC, MyBatis, and REST API design</li>
    <li>Data: MySQL indexing and transactions, Redis caching, and basic MongoDB</li>
    <li>Messaging: Kafka, idempotency, retry handling, and eventual consistency</li>
    <li>Distributed systems: Microservice fundamentals, service discovery, rate limiting, and distributed locks</li>
    <li>Tools: Linux, Docker, Git, Maven, CI/CD, JUnit, and Mockito</li>
  </ul>
</div>`,
  selfEvaluationContent: "",
  experience: [
    {
      id: "1",
      company: "Northstar Software",
      position: "Backend Engineer",
      date: "2022.07 - Present",
      visible: true,
      logo: "",
      details: `<ul>
      <li>Build and maintain transaction and order services with Spring Boot, MyBatis, and REST APIs</li>
      <li>Refactored order queries and tuned MySQL indexes, reducing average response time by about 35%</li>
      <li>Added Redis caching for hot product and inventory data with explicit cache consistency handling</li>
      <li>Introduced Kafka for asynchronous order notifications with retries and alerting</li>
      <li>Expanded automated tests, structured logs, and service metrics to improve issue diagnosis</li>
    </ul>`,
    },
  ],
  draggingProjectId: null,
  projects: [
    {
      id: "p1",
      name: "Commerce Order Service",
      role: "Backend Engineer",
      date: "2023.01 - Present",
      description: `<ul>
        <li>REST APIs for order creation, lookup, status transitions, and after-sales workflows</li>
        <li>Spring Boot services use MySQL transactions to protect critical order operations</li>
        <li>Redis locks and idempotency checks handle duplicate submissions and concurrent inventory updates</li>
        <li>Kafka decouples order events from notification tasks with retry support</li>
        <li>Added service monitoring and slow-query analysis to improve response times and recovery</li>
      </ul>`,
      visible: true,
    },
    {
      id: "p2",
      name: "Messaging and Job Platform",
      role: "Backend Engineer",
      date: "2022.09 - 2023.06",
      description: `<ul>
        <li>Internal service for submitting, scheduling, and executing asynchronous jobs</li>
        <li>Spring Boot and Kafka handle job delivery, consumption, and status tracking</li>
        <li>Added backoff retries and idempotent processing to handle duplicate messages and transient failures</li>
        <li>MySQL stores job state while Redis supports short-term deduplication and scheduling locks</li>
      </ul>`,
      visible: true,
    },
    {
      id: "p3",
      name: "Service Health and Alert Center",
      role: "Backend Engineer",
      date: "2022.07 - 2022.12",
      description: `<ul>
        <li>Built APIs for service health collection and alert rule management</li>
        <li>Designed alert event persistence and status transitions with service and environment filters</li>
        <li>Scheduled threshold checks and notifications with deduplication to reduce repeated alerts</li>
        <li>Added Docker development setup and deployment documentation for team onboarding</li>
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
      id: "skills",
      title: "Skills",
      icon: "⚡",
      enabled: true,
      order: 1,
    },
    {
      id: "experience",
      title: "Experience",
      icon: "💼",
      enabled: true,
      order: 2,
    },
    {
      id: "projects",
      title: "Projects",
      icon: "🚀",
      enabled: true,
      order: 3,
    },
    {
      id: "education",
      title: "Education",
      icon: "🎓",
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
