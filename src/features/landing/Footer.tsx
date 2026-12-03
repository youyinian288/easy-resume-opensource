import { ArrowUpRight } from "lucide-react";
import { GITHUB_REPO_URL } from "@/config";
import {
  brandName,
  SITE_CONTACT_EMAIL,
  SITE_ICP,
  SITE_OPERATOR,
} from "@/config/brand";
import {
  FEATURE_SEO_CATALOG,
  GUIDE_SEO_CATALOG,
  TEMPLATE_SEO_CATALOG,
} from "@/config/seo-catalog";
import { SOLUTION_SEO_CATALOG } from "@/config/seo-solutions";
import { useLocale, useTranslations } from "@/i18n/LocaleProvider";
import Link from "@/shared/components/AppLink";

interface NavColumnProps {
  title: string;
  items: Array<{ href: string; label: string }>;
}

function FooterNavColumn({ title, items }: NavColumnProps) {
  return (
    <nav className="landing-footer-col" aria-label={title}>
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item.href}>
            <Link href={item.href}>{item.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export default function Footer() {
  const locale = useLocale();
  const t = useTranslations("home.redesign");
  const isEn = locale === "en";

  const columns: NavColumnProps[] = [
    {
      title: isEn ? "Resume Templates" : "简历模板",
      items: [
        {
          href: `/${locale}/templates`,
          label: isEn ? "All 9 Free Templates" : "全部 9 套免费模板",
        },
        ...TEMPLATE_SEO_CATALOG.map((item) => ({
          href: `/${locale}/templates/${item.id}`,
          label: item.locales[locale].name,
        })),
      ],
    },
    {
      title: isEn ? "Features" : "特色功能",
      items: [
        {
          href: `/${locale}/features`,
          label: isEn ? "All features" : "全部功能",
        },
        ...FEATURE_SEO_CATALOG.map((item) => ({
          href: `/${locale}/features/${item.slug}`,
          label: item.locales[locale].title,
        })),
      ],
    },
    {
      title: isEn ? "By Use Case" : "按场景找方案",
      items: SOLUTION_SEO_CATALOG.filter((item) =>
        item.locales.includes(locale)
      ).map((item) => ({
        href: `/${locale}/${item.slug}`,
        label: item.content[locale]?.navLabel ?? item.slug,
      })),
    },
    {
      title: isEn ? "Resume Guides" : "求职指南",
      items: [
        {
          href: `/${locale}/guides`,
          label: isEn ? "All Writing Guides" : "全部求职与写作指南",
        },
        ...GUIDE_SEO_CATALOG.map((item) => ({
          href: `/${locale}/guides/${item.slug}`,
          label: item.locales[locale].title,
        })),
      ],
    },
  ];

  return (
    <footer className="landing-footer">
      <div className="landing-shell landing-footer-grid">
        <div className="landing-footer-brand">
          <Link href={`/${locale}`} className="landing-brand">
            <span>{brandName(locale)}</span>
          </Link>
          <p>{t("footer.note")}</p>
          <p>© {SITE_OPERATOR || brandName(locale)}</p>
          <nav aria-label={isEn ? "Site information" : "站点信息"}>
            <ul className="landing-footer-legal">
              <li>
                <Link href={`/${locale}/about`}>
                  {isEn ? "About" : "关于我们"}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/privacy`}>
                  {isEn ? "Privacy Policy" : "隐私政策"}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/terms`}>
                  {isEn ? "Terms of Use" : "使用条款"}
                </Link>
              </li>
              {SITE_CONTACT_EMAIL && (
                <li>
                  <a href={`mailto:${SITE_CONTACT_EMAIL}`}>
                    {isEn ? "Contact us" : "联系我们"}
                  </a>
                </li>
              )}
            </ul>
          </nav>
          {SITE_ICP && (
            <p>
              <a href="https://beian.miit.gov.cn/">{SITE_ICP}</a>
            </p>
          )}
          {GITHUB_REPO_URL && (
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="landing-footer-source"
            >
              {t("footer.source")}
              <ArrowUpRight size={14} />
            </a>
          )}
        </div>

        {columns.map((col) => (
          <FooterNavColumn key={col.title} {...col} />
        ))}
      </div>
    </footer>
  );
}
