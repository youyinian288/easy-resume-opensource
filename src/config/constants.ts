import { BasicFieldType } from "@/types/resume";

export const DEFAULT_FIELD_ORDER: BasicFieldType[] = [
  { id: "1", key: "name", label: "姓名", type: "text", visible: true },

  { id: "2", key: "title", label: "职位", type: "text", visible: true },
  {
    id: "3",
    key: "employementStatus",
    label: "状态",
    type: "text",
    visible: true
  },
  { id: "4", key: "birthDate", label: "生日", type: "date", visible: true },
  { id: "5", key: "email", label: "邮箱", type: "text", visible: true },
  { id: "6", key: "phone", label: "电话", type: "text", visible: true },
  { id: "7", key: "location", label: "所在地", type: "text", visible: true }
];

// Templates that print the stored label directly (rather than translating by
// key) need English labels for English-market resumes.
// US/Canada/UK anti-discrimination norms discourage DOB and employment status
// on resumes, so those fields start hidden in English mode while remaining
// available in the Basic panel if needed for other regions.
export const DEFAULT_FIELD_ORDER_EN: BasicFieldType[] = [
  { id: "1", key: "name", label: "Name", type: "text", visible: true },
  { id: "2", key: "title", label: "Title", type: "text", visible: true },
  {
    id: "3",
    key: "employementStatus",
    label: "Status",
    type: "text",
    visible: false
  },
  { id: "4", key: "birthDate", label: "Date of Birth", type: "date", visible: false },
  { id: "5", key: "email", label: "Email", type: "text", visible: true },
  { id: "6", key: "phone", label: "Phone", type: "text", visible: true },
  { id: "7", key: "location", label: "Location", type: "text", visible: true }
];

const LOCALIZED_FIELD_ORDERS: Record<string, BasicFieldType[]> = {
  zh: DEFAULT_FIELD_ORDER,
  "zh-hant": [
    { id: "1", key: "name", label: "姓名", type: "text", visible: true },
    { id: "2", key: "title", label: "職位", type: "text", visible: true },
    { id: "3", key: "employementStatus", label: "狀態", type: "text", visible: true },
    { id: "4", key: "birthDate", label: "生日", type: "date", visible: true },
    { id: "5", key: "email", label: "電子郵件", type: "text", visible: true },
    { id: "6", key: "phone", label: "電話", type: "text", visible: true },
    { id: "7", key: "location", label: "所在地", type: "text", visible: true },
  ],
  en: DEFAULT_FIELD_ORDER_EN,
  ja: [
    { id: "1", key: "name", label: "氏名", type: "text", visible: true },
    { id: "2", key: "title", label: "職種", type: "text", visible: true },
    { id: "3", key: "employementStatus", label: "ステータス", type: "text", visible: true },
    { id: "4", key: "birthDate", label: "生年月日", type: "date", visible: true },
    { id: "5", key: "email", label: "メール", type: "text", visible: true },
    { id: "6", key: "phone", label: "電話番号", type: "text", visible: true },
    { id: "7", key: "location", label: "住所", type: "text", visible: true },
  ],
  de: [
    { id: "1", key: "name", label: "Name", type: "text", visible: true },
    { id: "2", key: "title", label: "Position", type: "text", visible: true },
    { id: "3", key: "employementStatus", label: "Status", type: "text", visible: true },
    { id: "4", key: "birthDate", label: "Geburtsdatum", type: "date", visible: true },
    { id: "5", key: "email", label: "E-Mail", type: "text", visible: true },
    { id: "6", key: "phone", label: "Telefon", type: "text", visible: true },
    { id: "7", key: "location", label: "Wohnort", type: "text", visible: true },
  ],
  fr: [
    { id: "1", key: "name", label: "Nom", type: "text", visible: true },
    { id: "2", key: "title", label: "Poste", type: "text", visible: true },
    { id: "3", key: "employementStatus", label: "Statut", type: "text", visible: true },
    { id: "4", key: "birthDate", label: "Date de naissance", type: "date", visible: true },
    { id: "5", key: "email", label: "E-mail", type: "text", visible: true },
    { id: "6", key: "phone", label: "Téléphone", type: "text", visible: true },
    { id: "7", key: "location", label: "Localisation", type: "text", visible: true },
  ],
};

export function getDefaultFieldOrder(locale: string = "zh"): BasicFieldType[] {
  const normalized = locale.trim().toLowerCase();
  const base =
    LOCALIZED_FIELD_ORDERS[normalized] ??
    (normalized.startsWith("zh-hant") || normalized.startsWith("zh-tw") || normalized.startsWith("zh-hk")
      ? LOCALIZED_FIELD_ORDERS["zh-hant"]
      : normalized.startsWith("zh")
        ? LOCALIZED_FIELD_ORDERS.zh
        : normalized.startsWith("ja")
          ? LOCALIZED_FIELD_ORDERS.ja
          : normalized.startsWith("de")
            ? LOCALIZED_FIELD_ORDERS.de
            : normalized.startsWith("fr")
              ? LOCALIZED_FIELD_ORDERS.fr
              : LOCALIZED_FIELD_ORDERS.en);
  return base.map((field) => ({ ...field }));
}
