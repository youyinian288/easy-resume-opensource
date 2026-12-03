const walkthroughs = {
  "free-no-login-resume": {
    title: "清理浏览器前，先导出 JSON 备份",
    intro: "草稿默认保存在当前浏览器。清除站点数据、切换浏览器或更换电脑前，把每份要保留的简历导出为 JSON。日常编辑和本地导出无需启用 AI。主动使用 AI 导入、润色或语法检查时，相关内容会发送给你配置的模型服务商。",
    examples: [
      { label: "备份前 · 旧浏览器", heading: "我的简历", lines: ["林予安 · 前端工程师", "草稿保存在当前浏览器"] },
      { label: "恢复后 · 新浏览器", heading: "我的简历", lines: ["林予安 · 前端工程师", "已从 .json 导入，可继续编辑"] },
    ],
    steps: [
      "在「我的简历」打开要保留的简历，点击右上角的导出菜单，选择「导出 JSON」。每份要保留的简历都做一次。",
      "确认下载目录里有 .json 文件，把它复制到能带到新电脑的位置。PDF 用于投递，JSON 用于恢复可编辑内容和排版设置。",
      "在新电脑或另一个浏览器打开「我的简历 → 导入简历 → 导入 JSON」，选择刚保存的文件，核对经历、模板和版式后再清理旧浏览器。",
    ],
  },
  "markdown-to-resume": {
    title: "用 Markdown 样例换模板并导出 A4 PDF",
    intro: "用下面的虚构简历试一次。标题区分工作、项目和教育经历，列表保留完整的成果数字，导入后可以逐项核对。",
    examples: [
      { label: "导入前 · Markdown 源文件", heading: "# 林予安", lines: ["## 工作经历", "- 将订单列表的首屏加载时间从 2.4 秒降到 1.5 秒"] },
      { label: "换模板后 · A4 排版", heading: "林予安 ｜ 前端工程师", lines: ["工作经历 · 示例科技", "将订单列表的首屏加载时间从 2.4 秒降到 1.5 秒"] },
    ],
    steps: [
      "下载 UTF-8 编码的 .md 样例。先在工作台配置文字助手模型，也可以使用已配置的 PDF 模型处理 Markdown 纯文本。模型服务商可能按用量收费。",
      "从「我的简历 → 导入简历 → 导入 Markdown」选择样例文件或粘贴全文。解析完成后在预览里核对公司、日期和数字，再创建简历。",
      "选「经典单栏」预览 A4，检查项目内容和页尾，导出「本地 PDF」。把 .md 源文件留作下次更新，也可以从编辑器重新导出 Markdown。",
    ],
    sample: { href: "/examples/markdown-resume-template.md", label: "下载 Markdown 简历样例（.md）" },
  },
  "pdf-resume-import": {
    title: "把旧 PDF 改成可编辑的单栏简历",
    intro: "这个示例把侧栏的技能和正文的工作经历整理进同一条阅读顺序。你可以先用示例 PDF 练习，再导入自己的文件。",
    examples: [
      { label: "导入前 · 旧版双栏 PDF", heading: "林予安 ｜ 前端工程师", lines: ["左栏 · React、TypeScript", "右栏 · 示例科技，2023.07–2025.10"] },
      { label: "换模板后 · 可编辑单栏", heading: "林予安 ｜ 前端工程师", lines: ["工作经历 · 示例科技，2023.07–2025.10", "专业技能 · React、TypeScript"] },
    ],
    steps: [
      "在工作台配置支持图片输入的 PDF 导入模型。PDF 页面会交给你配置的模型服务商识别，练习时可以使用示例文件。",
      "打开「我的简历 → 导入简历 → 导入 PDF」，选择文件。在识别预览里重点核对双栏的阅读顺序、任职起止日期、邮箱和成果数字。",
      "确认后创建简历，套用「经典单栏」。按需重加头像，检查 A4 预览，再导出「本地 PDF」。打开成品试着搜索一个技术词，确认正文可选可复制。",
    ],
    sample: { href: "/examples/sample-resume.pdf", label: "打开练习用 PDF 简历" },
  },
  "resume-pdf-export-tips": {
    title: "简历 PDF 第二页只有几行，怎么调回一页？",
    intro: "先在 A4 预览定位第二页开头。如果只有一两行项目说明溢出，可以先精简内容，再调整间距。",
    examples: [
      { label: "调整前 · 第二页只有两行", heading: "A4 第 1 页", lines: ["工作经历", "项目经历"], overflow: ["A4 第 2 页", "补齐 8 条关键交互测试"] },
      { label: "调整后 · 项目要点留在同页", heading: "A4 第 1 页", lines: ["工作经历", "项目经历 · 补齐 8 条关键交互测试"] },
    ],
    steps: [
      "在编辑器把纸张设为 A4，打开预览，找出被拆开的模块。优先合并重复描述，保留职责、行动和可核对的成果数字。",
      "在「间距」中先小幅收紧模块间距与段落间距，再微调页边距。也可以试用「自动一页纸」。如果还是溢出，保留两页，并检查第二页开头是否能独立读懂。",
      "用「本地 PDF」重新导出，打开下载的文件检查实际页数、页尾的项目要点和文字可选性。",
    ],
  },
};

export default function SeoWalkthrough({ slug }: { slug: keyof typeof walkthroughs }) {
  const data = walkthroughs[slug];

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
                  {example.lines.map((line) => <span key={line}>{line}</span>)}
                </div>
              </div>
              {"overflow" in example && example.overflow && (
                <div className="seo-walkthrough-paper seo-walkthrough-overflow">
                  {example.overflow.map((line) => <span key={line}>{line}</span>)}
                </div>
              )}
            </div>
          ))}
        </div>
        <figcaption>操作前后示意，使用虚构的简历内容。</figcaption>
      </figure>
      <ol className="seo-walkthrough-steps">
        {data.steps.map((step) => <li key={step}>{step}</li>)}
      </ol>
      {"sample" in data && (
        <a
          className="landing-button landing-button-secondary"
          href={data.sample.href}
          download={slug === "markdown-to-resume"}
        >
          {data.sample.label}
        </a>
      )}
    </section>
  );
}
