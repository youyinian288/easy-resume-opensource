import type {
  CustomFieldType,
  Project,
  Publication,
  PublicationStatus,
} from "@/types/resume";

const SCHEME_PATTERN = /^[a-z][a-z\d+\-.]*:/i;
const HTTP_SCHEME_PATTERN = /^https?:/i;
const trimText = (value?: string): string => value?.trim() || "";

export function getProjectLinkHref(link?: string): string | null {
  const raw = trimText(link);
  if (!raw) return null;
  if (HTTP_SCHEME_PATTERN.test(raw)) return raw;
  if (SCHEME_PATTERN.test(raw)) return null;
  return `https://${raw}`;
}

export function getProjectLinkLabel(
  project: Pick<Project, "link" | "linkLabel">,
  options?: { preferFullUrl?: boolean }
): string {
  const custom = trimText(project.linkLabel);
  if (custom) return custom;

  const rawLink = trimText(project.link);
  if (!rawLink) return "";
  if (options?.preferFullUrl) return rawLink;

  const href = getProjectLinkHref(rawLink);
  if (!href) return rawLink;

  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return rawLink;
  }
}

export function getProjectLinkMeta(
  project: Pick<Project, "link" | "linkLabel">,
  options?: { preferFullUrl?: boolean }
) {
  const href = getProjectLinkHref(project.link);
  if (!href) return null;

  return {
    href,
    label: getProjectLinkLabel(project, options),
    title: trimText(project.link) || href,
  };
}

export function getCustomFieldDisplayText(
  field: Pick<CustomFieldType, "label" | "value" | "displayLabel">
): string {
  const label = trimText(field.label);
  const value = trimText(field.value);
  return field.displayLabel ? label || value : value;
}

export function shouldShowCustomFieldLabelPrefix(
  field: Pick<CustomFieldType, "label" | "displayLabel">
): boolean {
  return !field.displayLabel && Boolean(trimText(field.label));
}

export function getCustomFieldHref(
  field: Pick<CustomFieldType, "value" | "displayLabel">
): string | null {
  return field.displayLabel ? getProjectLinkHref(field.value) : null;
}

export const PUBLICATION_STATUSES = [
  "published",
  "accepted",
  "preprint",
  "submitted",
] as const;

export const publicationStatusLabels: Record<
  "zh" | "en",
  Record<PublicationStatus, string>
> = {
  zh: {
    "": "",
    published: "已发表",
    accepted: "已录用",
    preprint: "预印本",
    submitted: "在投",
  },
  en: {
    "": "",
    published: "Published",
    accepted: "Accepted",
    preprint: "Preprint",
    submitted: "Submitted",
  },
};

export function getPublicationStatusLabel(
  status: PublicationStatus,
  locale: string
): string {
  const lang = locale === "en" ? "en" : "zh";
  return publicationStatusLabels[lang][status] || "";
}

export function getPublicationLink(value: string): string | null {
  const trimmed = value.trim();
  const doiCandidate = trimmed.replace(/^doi:\s*/i, "");
  if (!doiCandidate || /[\s\u0000-\u001f\u007f]/.test(doiCandidate)) {
    return null;
  }

  const candidateUrl = /^10\.\d{4,9}\/.+/i.test(doiCandidate)
    ? `https://doi.org/${doiCandidate}`
    : SCHEME_PATTERN.test(trimmed)
      ? trimmed
      : `https://${trimmed}`;

  try {
    const parsed = new URL(candidateUrl);
    if (
      !["http:", "https:"].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.username ||
      parsed.password
    ) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export function cleanAuthorName(name: string): string {
  return name.replace(/[\s*†‡#]+$/, "").trim();
}

export function splitAuthors(authors: string): string[] {
  const trimmed = authors.trim();
  if (!trimmed) return [];

  if (/[;；\n]/.test(trimmed)) {
    return trimmed
      .split(/[;；\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (/[，、]/.test(trimmed)) {
    return trimmed
      .split(/[，、]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  if (/,/.test(trimmed)) {
    return trimmed
      .split(/,/)
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [trimmed];
}

export function getAuthorDelimiter(authors: string): string {
  if (authors.includes("、")) return "、";
  if (authors.includes("，")) return "，";
  if (authors.includes("；")) return "；";
  return "; ";
}

export function getPublicationAuthors(
  authors: string,
  highlightedAuthor: string
) {
  const target = cleanAuthorName(highlightedAuthor).toLocaleLowerCase();
  return splitAuthors(authors).map((name) => ({
    name,
    highlighted:
      Boolean(target) && cleanAuthorName(name).toLocaleLowerCase() === target,
  }));
}

export function hasPublicationContent(publication: Publication): boolean {
  return [
    publication.title,
    publication.authors,
    publication.venue,
    publication.date,
    publication.link,
    publication.description,
  ].some((value) => Boolean(value?.trim()));
}
