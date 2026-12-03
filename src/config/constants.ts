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
