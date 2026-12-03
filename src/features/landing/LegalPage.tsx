import { useLocale } from "@/i18n/LocaleProvider";
import { brandName, SITE_CONTACT_EMAIL, SITE_OPERATOR } from "@/config/brand";
import LandingHeader from "@/features/landing/LandingHeader";
import Footer from "@/features/landing/Footer";
import "@/styles/landing.css";

const copy = {
  en: {
    privacy: {
      title: "Privacy Policy",
      paragraphs: [
        "Resume drafts and settings are saved in this browser. Standard editing and local export use the data on your device. You can delete drafts in the dashboard or clear this site's browser data. Save a backup first if you want to keep your work.",
        "Optional features such as AI rewriting, proofreading, translation, and AI-assisted import send the text or page images needed for the task to our API, which forwards them to your selected AI provider. Your provider credentials are used to authorize those requests. The provider's privacy terms apply to its handling of the data.",
        "Cloudflare processes requests when you visit the site. If you email us, we receive the contents of your message and your return address.",
      ],
    },
    terms: {
      title: "Terms of Use",
      paragraphs: [
        "Use EasyResume to create and manage resumes using information you are authorized to provide. Avoid including confidential or unnecessary personal information when using optional AI features.",
        "Review your resume, including generated suggestions and imported text, for accuracy before submitting it. Keep your own backup copies of resumes and exports.",
      ],
    },
    contact: "Contact us",
    operator: "Site operator",
  },
  zh: {
    privacy: {
      title: "隐私政策",
      paragraphs: [
        "简历草稿和设置保存在当前浏览器。常规编辑和本地导出使用设备上的数据。你可以在工作台删除草稿或清除此网站的浏览器数据。如需保留内容，请先备份。",
        "使用 AI 润色、语法检查、翻译或 AI 辅助导入时，相关文本或页面图像会发送到本站接口，再转交你选择的 AI 服务商。接口使用你提供的服务凭据授权请求。第三方如何处理这些数据，适用该服务商的隐私条款。",
        "访问网站时，Cloudflare 会处理网页请求。若你主动发送邮件，我们会收到邮件内容和发件地址。",
      ],
    },
    terms: {
      title: "使用条款",
      paragraphs: [
        "请使用你有权提供的信息制作与管理简历。使用可选 AI 功能时，请避免提供机密信息和不必要的个人信息。",
        "投递前请检查简历内容，并核对生成的建议与导入的文字。请自行保存简历备份和导出文件。",
      ],
    },
    contact: "联系我们",
    operator: "运营主体",
  },
} as const;

export function legalTitle(locale: keyof typeof copy, kind: "privacy" | "terms") {
  return copy[locale][kind].title;
}

export default function LegalPage({ kind }: { kind: "privacy" | "terms" }) {
  const locale = useLocale();
  const { contact, operator, [kind]: page } = copy[locale];

  return (
    <div className="landing-page" lang={locale}>
      <LandingHeader />
      <main id="main-content" className="landing-shell py-16">
        <article className="mx-auto max-w-3xl space-y-5">
          <h1 className="text-3xl font-bold">{page.title} · {brandName(locale)}</h1>
          {SITE_OPERATOR && <p>{operator} {SITE_OPERATOR}</p>}
          {page.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          {SITE_CONTACT_EMAIL && <a className="underline" href={`mailto:${SITE_CONTACT_EMAIL}`}>{contact}</a>}
        </article>
      </main>
      <Footer />
    </div>
  );
}
