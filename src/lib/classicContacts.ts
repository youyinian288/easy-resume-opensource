import type {
  BasicInfo,
  BasicFieldType,
  RegionalComplianceMode,
  ResumeDateFormat,
} from "@/types/resume";
import { getDefaultFieldOrder } from "@/config/constants";
import { getCustomFieldDisplayText, getCustomFieldHref, shouldShowCustomFieldLabelPrefix } from "./customField";
import { formatDateString } from "./utils";

const ENGLISH_COMPLIANCE_MODES = new Set<RegionalComplianceMode>([
  "us-ats",
  "sg-resume",
  "ca-resume",
  "uk-cv",
  "au-resume",
]);

const US_ATS_HIDDEN_CONTACT_KEYS = new Set<string>([
  "birthDate",
  "employementStatus",
  "nationality",
  "birthPlace",
  "hasSpouse",
  "dependentsCount",
  "drivingLicense",
  "furigana",
  "nearestStation",
  "commuteTime",
]);

const toPhoneHref = (phone?: string): string | null => {
  const cleaned = (phone ?? "").trim().replace(/[^\d+]/g, "");
  return /\d{3,}/.test(cleaned) ? `tel:${cleaned}` : null;
};

export function getClassicContacts(
  basic: BasicInfo,
  locale: string,
  dateFormat?: ResumeDateFormat,
  translateLabel?: (key: string) => string,
  complianceMode?: RegionalComplianceMode,
) {
  const defaultFields = getDefaultFieldOrder(locale);
  const legacyEmail: BasicFieldType =
    defaultFields.find((field) => field.key === "email") ?? {
      id: "email",
      key: "email",
      label: translateLabel?.("email") ?? "Email",
      visible: true,
    };
  const fields = (basic.fieldOrder ?? [legacyEmail])
    .filter(({ visible, key }) => {
      if (visible === false || key === "name" || key === "title") return false;
      if (
        complianceMode &&
        ENGLISH_COMPLIANCE_MODES.has(complianceMode) &&
        US_ATS_HIDDEN_CONTACT_KEYS.has(key)
      ) {
        return false;
      }
      return true;
    })
    .map(({ key, label, custom }) => ({
      key,
      label: custom
        ? label
        : translateLabel?.(key) ??
          defaultFields.find((field) => field.key === key)?.label ??
          label,
      value: key === "birthDate" ? formatDateString(basic.birthDate, locale, dateFormat) : String(basic[key] ?? ""),
      icon: basic.icons?.[key] || (!basic.fieldOrder ? "Mail" : "User"),
      href:
        key === "email"
          ? basic.email?.trim()
            ? `mailto:${basic.email.trim()}`
            : null
          : key === "phone"
            ? toPhoneHref(basic.phone)
            : null,
      displayLabel: false,
    }));

  const custom = (basic.customFields ?? []).filter(field => field.visible !== false).map(field => ({
    key: field.id,
    label: shouldShowCustomFieldLabelPrefix(field) ? field.label : "",
    value: getCustomFieldDisplayText(field),
    icon: field.icon,
    href: getCustomFieldHref(field),
    displayLabel: Boolean(field.displayLabel),
  }));
  const workAuth = basic.workAuthorization?.trim()
    ? [
        {
          key: "workAuthorization",
          label: translateLabel?.("workAuthorization") ?? "Work Authorization",
          value: basic.workAuthorization.trim(),
          icon: "ShieldCheck",
          href: null,
          displayLabel: false,
        },
      ]
    : [];
  return [...fields, ...workAuth, ...custom].filter(field => field.value);
}
