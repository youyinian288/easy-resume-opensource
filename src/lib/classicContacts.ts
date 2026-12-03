import type { BasicInfo, BasicFieldType, ResumeDateFormat } from "@/types/resume";
import { getCustomFieldDisplayText, getCustomFieldHref, shouldShowCustomFieldLabelPrefix } from "@/domain/resume/fieldHelpers";
import { formatDateString } from "@/shared/utils/formatters";

export function getClassicContacts(
  basic: BasicInfo,
  locale: string,
  dateFormat?: ResumeDateFormat,
  translateLabel?: (key: string) => string,
) {
  const legacyEmail: BasicFieldType = { id: "email", key: "email", label: "电子邮箱", visible: true };
  const fields = (basic.fieldOrder ?? [legacyEmail])
    .filter(({ visible, key }) => visible !== false && key !== "name" && key !== "title")
    .map(({ key, label, custom }) => ({
      key,
      label: custom ? label : translateLabel?.(key) ?? label,
      value: key === "birthDate" ? formatDateString(basic.birthDate, locale, dateFormat) : String(basic[key] ?? ""),
      icon: basic.icons?.[key] || (!basic.fieldOrder ? "Mail" : "User"),
      href: key === "email" ? `mailto:${basic.email}` : null,
    }));

  const custom = (basic.customFields ?? []).filter(field => field.visible !== false).map(field => ({
    key: field.id,
    label: shouldShowCustomFieldLabelPrefix(field) ? field.label : "",
    value: getCustomFieldDisplayText(field),
    icon: field.icon,
    href: getCustomFieldHref(field),
  }));
  return [...fields, ...custom].filter(field => field.value);
}
