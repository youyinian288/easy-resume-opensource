import type { JpCalendarMode, ResumeData } from "@/types/resume";
import {
  formatJapaneseWarekiDate,
  isPresentToken,
  parseDateParts,
  stripHtmlToLines,
} from "@/lib/regionalCompliance";

export function formatJapaneseYearLabel(
  year: number,
  month: number,
  mode: JpCalendarMode = "seireki",
  day = 1
): string {
  if (mode === "seireki") {
    return String(year);
  }
  if (year > 2019 || (year === 2019 && month >= 5)) {
    const n = year - 2018;
    return `令和${n === 1 ? "元" : n}`;
  }
  if (
    year > 1989 ||
    (year === 1989 && (month > 1 || (month === 1 && day >= 8)))
  ) {
    const n = year - 1988;
    return `平成${n === 1 ? "元" : n}`;
  }
  if (
    year > 1926 ||
    (year === 1926 && month === 12 && day >= 25)
  ) {
    const n = year - 1925;
    return `昭和${n === 1 ? "元" : n}`;
  }
  return String(year);
}

export function formatJapaneseFullDate(
  input: string | Date | undefined,
  mode: JpCalendarMode = "seireki"
): string {
  if (!input) return "";
  if (mode === "wareki") {
    return formatJapaneseWarekiDate(input);
  }
  const parts = parseDateParts(input);
  if (!parts) return typeof input === "string" ? input : "";
  if (parts.hasDay) {
    return `${parts.year}年${parts.month}月${parts.day}日`;
  }
  return `${parts.year}年${parts.month}月`;
}

export function formatJapanesePeriod(
  rawRange: string | undefined,
  mode: JpCalendarMode = "seireki"
): string {
  const trimmed = (rawRange ?? "").trim();
  if (!trimmed) return "";
  const parts = trimmed.split(/\s*(?:–|—|\s-\s|~|～)\s*/);
  const formatOne = (token: string) => {
    const clean = token.trim();
    if (!clean) return "";
    if (isPresentToken(clean)) return "現在";
    const parsed = parseDateParts(clean);
    if (!parsed) return clean;
    if (mode === "wareki") {
      return `${formatJapaneseYearLabel(parsed.year, parsed.month, "wareki", parsed.day)}年${parsed.month}月`;
    }
    return `${parsed.year}年${parsed.month}月`;
  };
  if (parts.length >= 2) {
    return [formatOne(parts[0]), formatOne(parts[parts.length - 1])]
      .filter(Boolean)
      .join(" ～ ");
  }
  return formatOne(trimmed);
}

export function calculateJapaneseTenure(
  rawRange: string | undefined,
  referenceDate: Date = new Date()
): string {
  const trimmed = (rawRange ?? "").trim();
  if (!trimmed) return "";
  const parts = trimmed.split(/\s*(?:–|—|\s-\s|~|～)\s*/);
  if (parts.length < 2) return "";
  const start = parseDateParts(parts[0]);
  if (!start) return "";
  const endToken = parts[parts.length - 1].trim();
  const end = isPresentToken(endToken)
    ? {
        year: referenceDate.getFullYear(),
        month: referenceDate.getMonth() + 1,
      }
    : parseDateParts(endToken);
  if (!end) return "";

  const totalMonths = (end.year - start.year) * 12 + (end.month - start.month) + 1;
  if (totalMonths <= 0 || totalMonths > 720) return "";
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years > 0 && months > 0) return `${years}年${months}ヶ月`;
  if (years > 0) return `${years}年`;
  return `${months}ヶ月`;
}

export type JpEducationLevel =
  | "highschool"
  | "vocational2"
  | "juniorCollege2"
  | "university4"
  | "master2";

export interface JpEducationEvent {
  stage: "elementary" | "juniorHigh" | "highSchool" | "higher" | "graduate";
  label: string;
  startYear: number;
  startMonth: number;
  endYear: number;
  endMonth: number;
  startDate: string;
  endDate: string;
  defaultSchoolPlaceholder: string;
  entryLabel: string;
  exitLabel: string;
}

/**
 * Calculates Japanese school entrance/graduation years from birthDate.
 * Respects 早生まれ (born Jan 1 – Apr 1 enters school 1 academic year earlier).
 */
export function calculateJapaneseEducationTimeline(
  birthDate: string,
  options?: {
    finalLevel?: JpEducationLevel;
    roninYears?: number;
    repeatYears?: number;
    includeCompulsory?: boolean;
    referenceYear?: number;
  }
): JpEducationEvent[] {
  const parts = parseDateParts(birthDate);
  if (!parts) return [];

  const finalLevel = options?.finalLevel ?? "university4";
  const roninYears = Math.max(0, Math.min(5, options?.roninYears ?? 0));
  const repeatYears = Math.max(0, Math.min(5, options?.repeatYears ?? 0));
  const includeCompulsory = options?.includeCompulsory ?? false;
  const referenceYear = options?.referenceYear ?? new Date().getFullYear();

  // 早生まれ: Jan 1 through Apr 1 enters elementary school at age 6 in the same calendar year as turning 6
  const isHayaumare =
    parts.month < 4 || (parts.month === 4 && parts.day === 1);
  const elemEnter = isHayaumare ? parts.year + 6 : parts.year + 7;
  const elemGrad = elemEnter + 6;
  const jhEnter = elemGrad;
  const jhGrad = jhEnter + 3;
  const hsEnter = jhGrad;
  const hsGrad = hsEnter + 3;

  const fmt = (y: number, m: number) => `${y}-${String(m).padStart(2, "0")}`;
  const events: JpEducationEvent[] = [];

  if (includeCompulsory) {
    events.push({
      stage: "elementary",
      label: "小学校",
      startYear: elemEnter,
      startMonth: 4,
      endYear: elemGrad,
      endMonth: 3,
      startDate: fmt(elemEnter, 4),
      endDate: fmt(elemGrad, 3),
      defaultSchoolPlaceholder: "〇〇市立〇〇小学校",
      entryLabel: "入学",
      exitLabel: "卒業",
    });
    events.push({
      stage: "juniorHigh",
      label: "中学校",
      startYear: jhEnter,
      startMonth: 4,
      endYear: jhGrad,
      endMonth: 3,
      startDate: fmt(jhEnter, 4),
      endDate: fmt(jhGrad, 3),
      defaultSchoolPlaceholder: "〇〇市立〇〇中学校",
      entryLabel: "入学",
      exitLabel: "卒業",
    });
  }

  events.push({
    stage: "highSchool",
    label: "高等学校",
    startYear: hsEnter,
    startMonth: 4,
    endYear: hsGrad,
    endMonth: 3,
    startDate: fmt(hsEnter, 4),
    endDate: fmt(hsGrad, 3),
    defaultSchoolPlaceholder: "〇〇県立〇〇高等学校",
    entryLabel: "入学",
    exitLabel: hsGrad > referenceYear ? "卒業見込み" : "卒業",
  });

  if (finalLevel === "highschool") {
    return events;
  }

  const higherEnter = hsGrad + roninYears;
  const higherDuration =
    finalLevel === "vocational2" || finalLevel === "juniorCollege2" ? 2 : 4;
  const higherGrad = higherEnter + higherDuration + repeatYears;

  const higherMeta =
    finalLevel === "vocational2"
      ? { label: "専門学校", placeholder: "〇〇専門学校 〇〇学科" }
      : finalLevel === "juniorCollege2"
        ? { label: "短期大学", placeholder: "〇〇短期大学 〇〇学科" }
        : { label: "大学", placeholder: "〇〇大学 〇〇学部 〇〇学科" };

  events.push({
    stage: "higher",
    label: higherMeta.label,
    startYear: higherEnter,
    startMonth: 4,
    endYear: higherGrad,
    endMonth: 3,
    startDate: fmt(higherEnter, 4),
    endDate: fmt(higherGrad, 3),
    defaultSchoolPlaceholder: higherMeta.placeholder,
    entryLabel: "入学",
    exitLabel: higherGrad > referenceYear ? "卒業見込み" : "卒業",
  });

  if (finalLevel === "master2") {
    const gradEnter = higherGrad;
    const gradFinish = gradEnter + 2;
    events.push({
      stage: "graduate",
      label: "大学院（修士課程）",
      startYear: gradEnter,
      startMonth: 4,
      endYear: gradFinish,
      endMonth: 3,
      startDate: fmt(gradEnter, 4),
      endDate: fmt(gradFinish, 3),
      defaultSchoolPlaceholder: "〇〇大学大学院 〇〇研究科 修士課程",
      entryLabel: "入学",
      exitLabel: gradFinish > referenceYear ? "修了見込み" : "修了",
    });
  }

  return events;
}

export interface PostalLookupResult {
  postalCode: string;
  prefecture: string;
  prefectureKana: string;
  city: string;
  cityKana: string;
  fullAddress: string;
  fullKana: string;
}

/**
 * 100% local/offline Japanese postal code lookup (zero network requests).
 * Maps major 3-digit city/ward prefixes and falls back to all 47 prefectures by 2-digit prefix.
 */
const MAJOR_PREFIX3_MAP: Record<string, [string, string, string, string]> = {
  "100": ["東京都", "とうきょうと", "千代田区", "ちよだく"],
  "101": ["東京都", "とうきょうと", "千代田区", "ちよだく"],
  "102": ["東京都", "とうきょうと", "千代田区", "ちよだく"],
  "103": ["東京都", "とうきょうと", "中央区", "ちゅうおうく"],
  "104": ["東京都", "とうきょうと", "中央区", "ちゅうおうく"],
  "105": ["東京都", "とうきょうと", "港区", "みなとく"],
  "106": ["東京都", "とうきょうと", "港区", "みなとく"],
  "107": ["東京都", "とうきょうと", "港区", "みなとく"],
  "108": ["東京都", "とうきょうと", "港区", "みなとく"],
  "110": ["東京都", "とうきょうと", "台東区", "たいとうく"],
  "111": ["東京都", "とうきょうと", "台東区", "たいとうく"],
  "112": ["東京都", "とうきょうと", "文京区", "ぶんきょうく"],
  "113": ["東京都", "とうきょうと", "文京区", "ぶんきょうく"],
  "114": ["東京都", "とうきょうと", "北区", "きたく"],
  "115": ["東京都", "とうきょうと", "北区", "きたく"],
  "116": ["東京都", "とうきょうと", "荒川区", "あらかわく"],
  "120": ["東京都", "とうきょうと", "足立区", "あだちく"],
  "124": ["東京都", "とうきょうと", "葛飾区", "かつしかく"],
  "130": ["東京都", "とうきょうと", "墨田区", "すみだく"],
  "131": ["東京都", "とうきょうと", "墨田区", "すみだく"],
  "132": ["東京都", "とうきょうと", "江戸川区", "えどがわく"],
  "134": ["東京都", "とうきょうと", "江戸川区", "えどがわく"],
  "135": ["東京都", "とうきょうと", "江東区", "こうとうく"],
  "136": ["東京都", "とうきょうと", "江東区", "こうとうく"],
  "140": ["東京都", "とうきょうと", "品川区", "しながわく"],
  "141": ["東京都", "とうきょうと", "品川区", "しながわく"],
  "142": ["東京都", "とうきょうと", "品川区", "しながわく"],
  "143": ["東京都", "とうきょうと", "大田区", "おおたく"],
  "144": ["東京都", "とうきょうと", "大田区", "おおたく"],
  "145": ["東京都", "とうきょうと", "大田区", "おおたく"],
  "146": ["東京都", "とうきょうと", "大田区", "おおたく"],
  "150": ["東京都", "とうきょうと", "渋谷区", "しぶやく"],
  "151": ["東京都", "とうきょうと", "渋谷区", "しぶやく"],
  "152": ["東京都", "とうきょうと", "目黒区", "めぐろく"],
  "153": ["東京都", "とうきょうと", "目黒区", "めぐろく"],
  "154": ["東京都", "とうきょうと", "世田谷区", "せたがやく"],
  "155": ["東京都", "とうきょうと", "世田谷区", "せたがやく"],
  "156": ["東京都", "とうきょうと", "世田谷区", "せたがやく"],
  "157": ["東京都", "とうきょうと", "世田谷区", "せたがやく"],
  "158": ["東京都", "とうきょうと", "世田谷区", "せたがやく"],
  "160": ["東京都", "とうきょうと", "新宿区", "しんじゅくく"],
  "161": ["東京都", "とうきょうと", "新宿区", "しんじゅくく"],
  "162": ["東京都", "とうきょうと", "新宿区", "しんじゅくく"],
  "164": ["東京都", "とうきょうと", "中野区", "なかのく"],
  "165": ["東京都", "とうきょうと", "中野区", "なかのく"],
  "166": ["東京都", "とうきょうと", "杉並区", "すぎなみく"],
  "167": ["東京都", "とうきょうと", "杉並区", "すぎなみく"],
  "168": ["東京都", "とうきょうと", "杉並区", "すぎなみく"],
  "169": ["東京都", "とうきょうと", "新宿区", "しんじゅくく"],
  "170": ["東京都", "とうきょうと", "豊島区", "としまく"],
  "171": ["東京都", "とうきょうと", "豊島区", "としまく"],
  "173": ["東京都", "とうきょうと", "板橋区", "いたばしく"],
  "174": ["東京都", "とうきょうと", "板橋区", "いたばしく"],
  "175": ["東京都", "とうきょうと", "板橋区", "いたばしく"],
  "176": ["東京都", "とうきょうと", "練馬区", "ねりまく"],
  "177": ["東京都", "とうきょうと", "練馬区", "ねりまく"],
  "178": ["東京都", "とうきょうと", "練馬区", "ねりまく"],
  "180": ["東京都", "とうきょうと", "武蔵野市", "むさしのし"],
  "181": ["東京都", "とうきょうと", "三鷹市", "みたかし"],
  "182": ["東京都", "とうきょうと", "調布市", "ちょうふし"],
  "183": ["東京都", "とうきょうと", "府中市", "ふちゅうし"],
  "190": ["東京都", "とうきょうと", "立川市", "たちかわし"],
  "192": ["東京都", "とうきょうと", "八王子市", "はちおうじし"],
  "194": ["東京都", "とうきょうと", "町田市", "まちだし"],
  "210": ["神奈川県", "かながわけん", "川崎市川崎区", "かわさきしかわさきく"],
  "211": ["神奈川県", "かながわけん", "川崎市中原区", "かわさきしなかはらく"],
  "220": ["神奈川県", "かながわけん", "横浜市西区", "よこはましにしく"],
  "221": ["神奈川県", "かながわけん", "横浜市神奈川区", "よこはましかながわく"],
  "222": ["神奈川県", "かながわけん", "横浜市港北区", "よこはましこうほくく"],
  "231": ["神奈川県", "かながわけん", "横浜市中区", "よこはましなかく"],
  "260": ["千葉県", "ちばけん", "千葉市中央区", "ちばしちゅうおうく"],
  "272": ["千葉県", "ちばけん", "市川市", "いちかわし"],
  "273": ["千葉県", "ちばけん", "船橋市", "ふなばしし"],
  "277": ["千葉県", "ちばけん", "柏市", "かしわし"],
  "330": ["埼玉県", "さいたまけん", "さいたま市大宮区", "さいたましおおみやく"],
  "331": ["埼玉県", "さいたまけん", "さいたま市大宮区", "さいたましおおみやく"],
  "332": ["埼玉県", "さいたまけん", "川口市", "かわぐちし"],
  "336": ["埼玉県", "さいたまけん", "さいたま市南区", "さいたましみなみく"],
  "060": ["北海道", "ほっかいどう", "札幌市中央区", "さっぽろしちゅうおうく"],
  "064": ["北海道", "ほっかいどう", "札幌市中央区", "さっぽろしちゅうおうく"],
  "980": ["宮城県", "みやぎけん", "仙台市青葉区", "せんだいしあおばく"],
  "450": ["愛知県", "あいちけん", "名古屋市中村区", "なごやしなかむらく"],
  "460": ["愛知県", "あいちけん", "名古屋市中区", "なごやしなかく"],
  "461": ["愛知県", "あいちけん", "名古屋市東区", "なごやしひがしく"],
  "530": ["大阪府", "おおさかふ", "大阪市北区", "おおさかしきたく"],
  "531": ["大阪府", "おおさかふ", "大阪市北区", "おおさかしきたく"],
  "532": ["大阪府", "おおさかふ", "大阪市淀川区", "おおさかしよどがわく"],
  "540": ["大阪府", "おおさかふ", "大阪市中央区", "おおさかしちゅうおうく"],
  "541": ["大阪府", "おおさかふ", "大阪市中央区", "おおさかしちゅうおうく"],
  "542": ["大阪府", "おおさかふ", "大阪市中央区", "おおさかしちゅうおうく"],
  "550": ["大阪府", "おおさかふ", "大阪市西区", "おおさかしにしく"],
  "556": ["大阪府", "おおさかふ", "大阪市浪速区", "おおさかしなにわく"],
  "600": ["京都府", "きょうとふ", "京都市下京区", "きょうとししもぎょうく"],
  "604": ["京都府", "きょうとふ", "京都市中京区", "きょうとしなかぎょうく"],
  "650": ["兵庫県", "ひょうごけん", "神戸市中央区", "こうべしちゅうおうく"],
  "651": ["兵庫県", "ひょうごけん", "神戸市中央区", "こうべしちゅうおうく"],
  "730": ["広島県", "ひろしまけん", "広島市中区", "ひろしましなかく"],
  "810": ["福岡県", "ふくおかけん", "福岡市中央区", "ふくおかしちゅうおうく"],
  "812": ["福岡県", "ふくおかけん", "福岡市博多区", "ふくおかしはかたく"],
  "900": ["沖縄県", "おきなわけん", "那覇市", "なはし"],
};

const PREFECTURE_BY_PREFIX2: Array<[number, number, string, string]> = [
  [0, 0, "北海道", "ほっかいどう"],
  [1, 1, "秋田県", "あきたけん"],
  [2, 2, "岩手県", "いわてけん"],
  [3, 3, "青森県", "あおもりけん"],
  [4, 9, "北海道", "ほっかいどう"],
  [10, 20, "東京都", "とうきょうと"],
  [21, 25, "神奈川県", "かながわけん"],
  [26, 29, "千葉県", "ちばけん"],
  [30, 31, "茨城県", "いばらきけん"],
  [32, 32, "栃木県", "とちぎけん"],
  [33, 36, "埼玉県", "さいたまけん"],
  [37, 37, "群馬県", "ぐんまけん"],
  [38, 39, "長野県", "ながのけん"],
  [40, 40, "山梨県", "やまなしけん"],
  [41, 43, "静岡県", "しずおかけん"],
  [44, 49, "愛知県", "あいちけん"],
  [50, 50, "岐阜県", "ぎふけん"],
  [51, 51, "三重県", "みえけん"],
  [52, 52, "滋賀県", "しがけん"],
  [53, 59, "大阪府", "おおさかふ"],
  [60, 62, "京都府", "きょうとふ"],
  [63, 63, "奈良県", "ならけん"],
  [64, 64, "和歌山県", "わかやまけん"],
  [65, 67, "兵庫県", "ひょうごけん"],
  [68, 68, "鳥取県", "とっとりけん"],
  [69, 69, "島根県", "しまねけん"],
  [70, 71, "岡山県", "おかやまけん"],
  [72, 73, "広島県", "ひろしまけん"],
  [74, 75, "山口県", "やまぐちけん"],
  [76, 76, "香川県", "かがわけん"],
  [77, 77, "徳島県", "とくしまけん"],
  [78, 78, "高知県", "こうちけん"],
  [79, 79, "愛媛県", "えひめけん"],
  [80, 83, "福岡県", "ふくおかけん"],
  [84, 84, "佐賀県", "さがけん"],
  [85, 85, "長崎県", "ながさきけん"],
  [86, 86, "熊本県", "くまもとけん"],
  [87, 87, "大分県", "おおいたけん"],
  [88, 88, "宮崎県", "みやざきけん"],
  [89, 89, "鹿児島県", "かごしまけん"],
  [90, 90, "沖縄県", "おきなわけん"],
  [91, 91, "福井県", "ふくいけん"],
  [92, 92, "石川県", "いしかわけん"],
  [93, 93, "富山県", "とやまけん"],
  [94, 95, "新潟県", "にいがたけん"],
  [96, 97, "福島県", "ふくしまけん"],
  [98, 98, "宮城県", "みやぎけん"],
  [99, 99, "山形県", "やまがたけん"],
];

// Unassigned Japan Post 3-digit prefixes (e.g. 000, 008, 009 are unassigned;
// Sapporo 00x codes are strictly 001..007).
const INVALID_POSTAL_PREFIX3 = new Set(["000", "008", "009"]);

export function lookupJapanesePostalCode(rawInput: string): PostalLookupResult | null {
  const trimmed = rawInput
    .trim()
    .replace(/^〒\s*/, "")
    .replace(/[－ー‐]/g, "-");
  if (!trimmed) return null;
  // Accept standard 7-digit (1500041 / 150-0041) or 3-digit prefix (150) only.
  if (!/^(?:\d{3}-?\d{4}|\d{3})$/.test(trimmed)) return null;

  const digits = trimmed.replace(/-/g, "");
  if (digits === "0000000") return null;

  const p3 = digits.slice(0, 3);
  if (INVALID_POSTAL_PREFIX3.has(p3)) return null;

  const normalizedCode =
    digits.length === 7 ? `${digits.slice(0, 3)}-${digits.slice(3, 7)}` : p3;

  const major = MAJOR_PREFIX3_MAP[p3];
  if (major) {
    const [prefecture, prefectureKana, city, cityKana] = major;
    return {
      postalCode: normalizedCode,
      prefecture,
      prefectureKana,
      city,
      cityKana,
      fullAddress: `〒${normalizedCode} ${prefecture}${city}`,
      fullKana: `${prefectureKana}${cityKana}`,
    };
  }

  const p2 = Number(digits.slice(0, 2));
  const found = PREFECTURE_BY_PREFIX2.find(([min, max]) => p2 >= min && p2 <= max);
  if (!found) return null;
  const [, , prefecture, prefectureKana] = found;
  return {
    postalCode: normalizedCode,
    prefecture,
    prefectureKana,
    city: "",
    cityKana: "",
    fullAddress: `〒${normalizedCode} ${prefecture}`,
    fullKana: prefectureKana,
  };
}

export interface MaskedPiiResult {
  maskedText: string;
  replacements: Array<{ token: string; original: string }>;
}

/**
 * Masks personal names, contact details, and company names before sending text to an AI endpoint.
 */
export function maskSensitiveJapaneseText(
  text: string,
  resume?: Pick<ResumeData, "basic" | "experience"> | null
): MaskedPiiResult {
  if (!text) return { maskedText: "", replacements: [] };

  let masked = text;
  const replacements: Array<{ token: string; original: string }> = [];
  const seen = new Set<string>();

  const escapeRegExp = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

  const replaceAllLiteral = (
    original: string | undefined,
    token: string,
    useAsciiWordBoundary = false
  ) => {
    const clean = (original ?? "").trim();
    if (!clean || clean.length < 2 || seen.has(clean)) return;

    const isPureAscii = /^[\x20-\x7E]+$/.test(clean);
    if (useAsciiWordBoundary && isPureAscii) {
      const left = /^[A-Za-z0-9]/.test(clean) ? "(?<![A-Za-z0-9])" : "";
      const right = /[A-Za-z0-9]$/.test(clean) ? "(?![A-Za-z0-9])" : "";
      const re = new RegExp(`${left}${escapeRegExp(clean)}${right}`, "g");
      if (!re.test(masked)) return;
      seen.add(clean);
      masked = masked.replace(re, token);
      replacements.push({ token, original: clean });
      return;
    }

    if (!masked.includes(clean)) return;
    seen.add(clean);
    masked = masked.split(clean).join(token);
    replacements.push({ token, original: clean });
  };

  if (resume?.basic) {
    const trimmedName = resume.basic.name?.trim();
    const compactName = trimmedName?.replace(/\s+/g, "");
    replaceAllLiteral(trimmedName, "[氏名]", true);
    if (compactName && compactName !== trimmedName) {
      replaceAllLiteral(compactName, "[氏名_連結]", true);
    }
    replaceAllLiteral(resume.basic.furigana, "[ふりがな]");
    replaceAllLiteral(resume.basic.email, "[メールアドレス]");
    replaceAllLiteral(resume.basic.phone, "[電話番号]");
    replaceAllLiteral(resume.basic.location, "[住所]");
    replaceAllLiteral(resume.basic.targetCompany, "[応募先企業]", true);
  }

  const companies = (resume?.experience ?? [])
    .map((e) => e.company?.trim())
    .filter((c): c is string => Boolean(c && c.length >= 2));

  companies.forEach((company, idx) => {
    const label = String.fromCharCode(65 + (idx % 26));
    replaceAllLiteral(company, `[企業${label}]`, true);
  });

  // Also mask raw email addresses and Japanese mobile/landline numbers in free text
  let emailIdx = 1;
  masked = masked.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (match) => {
    const token = `[メール${emailIdx++}]`;
    replacements.push({ token, original: match });
    return token;
  });

  let phoneIdx = 1;
  masked = masked.replace(/\b0\d{1,4}-\d{1,4}-\d{3,4}\b/g, (match) => {
    const token = `[電話${phoneIdx++}]`;
    replacements.push({ token, original: match });
    return token;
  });

  return { maskedText: masked, replacements };
}

export function unmaskSensitiveText(
  text: string,
  replacements: Array<{ token: string; original: string }>
): string {
  let restored = text;
  for (const { token, original } of replacements) {
    if (restored.includes(token)) {
      restored = restored.split(token).join(original);
    }
  }
  return restored;
}

export type JpAuditCheckId =
  | "jpRequiredBasics"
  | "jpCalendarConsistency"
  | "jpNoAbbreviatedCompany"
  | "jpTargetCompanyMismatch"
  | "jpMhlwCompliance"
  | "jpMotivationFilled"
  | "jpNaturalWording";

export interface JpAuditCheckResult {
  id: JpAuditCheckId;
  status: "pass" | "warn" | "fail";
  detail?: string;
}

export interface JpAuditResult {
  score: number;
  checks: JpAuditCheckResult[];
}

const ABBREVIATED_COMPANY_RE = /(?:\(株\)|（株）|㈱|\(有\)|（有）|㈲|\(合\)|（合）)/;
const WAREKI_TOKEN_RE = /(?:令和|平成|昭和)(?:元|\d{1,2})年?/;
const SEIREKI_YEAR_RE = /\b(?:19\d{2}|20\d{2})年/;
const AI_BOILERPLATE_PHRASES = [
  "貴社のさらなる発展に貢献",
  "即戦力として貢献",
  "これまでの経験を活かし",
  "多角的な視点から",
  "最大限のパフォーマンスを発揮",
];

export type JpCompanyMismatchField =
  | "motivation"
  | "coverLetterContent"
  | "coverLetterSubject"
  | "coverLetterSalutation"
  | "shokumuSelfPr"
  | "selfEvaluationContent";

export interface JpTargetCompanyMismatch {
  company: string;
  field: JpCompanyMismatchField;
}

export interface JpTargetCompanyMismatchReport {
  targetCompany: string;
  mismatches: JpTargetCompanyMismatch[];
  uniqueWrongCompanies: string[];
}

const JP_COMPANY_MENTION_RE =
  /(?:株式会社|合同会社|有限会社)[^\s、。・「」()（）【】『』のにはがをでと様御中殿へよりからまで]{1,20}|[^\s、。・「」()（）【】『』のにはがをでとへよりからまで]{1,20}(?:株式会社|合同会社|有限会社)/g;

const WESTERN_COMPANY_MENTION_RE =
  /\b([A-ZÄÖÜÉÈÊÀÂÎÏÔÙÛÇ][A-Za-zÄÖÜäöüßÉÈÊËÀÂÎÏÔÙÛÇéèêëàâîïôùûç0-9&'-]{1,28}(?:\s+[A-ZÄÖÜÉÈÊÀÂÎÏÔÙÛÇ][A-Za-zÄÖÜäöüßÉÈÊËÀÂÎÏÔÙÛÇéèêëàâîïôùûç0-9&'-]{1,24}){0,3}\s+(?:SAS|SARL|EURL|SNC|GmbH|AG|KG|OHG|UG|SE|Inc\.?|LLC|Ltd\.?|Corp\.?|PLC|B\.V\.|N\.V\.))\b/g;

const LEADING_PREP_RE =
  /^(?:Chez|Pour|Avec|Dans|Sur|Vers|Bei|Für|Mit|Von|Zu|Als|An|In|At|For|With|From|Join|Joining|Rejoindre|Rejoignant)\s+/i;

function normalizeWesternCompanyMention(raw: string): string {
  let cleaned = raw.trim();
  while (LEADING_PREP_RE.test(cleaned)) {
    cleaned = cleaned.replace(LEADING_PREP_RE, "").trim();
  }
  return cleaned;
}

/**
 * Checks motivation, cover letter (subject/salutation/body), and self-PR fields
 * for stale company names (Japanese & Western corporate names) that differ from
 * the current `basic.targetCompany`.
 */
export function findJapaneseTargetCompanyMismatches(
  resume: ResumeData | null | undefined
): JpTargetCompanyMismatchReport {
  const targetCompany = resume?.basic?.targetCompany?.trim() ?? "";
  if (!resume || !targetCompany) {
    return { targetCompany, mismatches: [], uniqueWrongCompanies: [] };
  }

  const ownCompanies = Array.from(
    new Set(
      (resume.experience ?? [])
        .map((e) => e.company?.trim().toLowerCase())
        .filter((c): c is string => Boolean(c))
    )
  );
  const normalizedTarget = targetCompany.toLowerCase();

  const fieldsToCheck: Array<{ field: JpCompanyMismatchField; text: string }> = [
    { field: "motivation", text: stripHtmlToLines(resume.basic.motivation).join("\n") },
    { field: "coverLetterContent", text: stripHtmlToLines(resume.basic.coverLetterContent).join("\n") },
    { field: "coverLetterSubject", text: resume.basic.coverLetterSubject?.trim() ?? "" },
    { field: "coverLetterSalutation", text: resume.basic.coverLetterSalutation?.trim() ?? "" },
    { field: "shokumuSelfPr", text: stripHtmlToLines(resume.basic.shokumuSelfPr).join("\n") },
    { field: "selfEvaluationContent", text: stripHtmlToLines(resume.selfEvaluationContent).join("\n") },
  ];

  const mismatches: JpTargetCompanyMismatch[] = [];
  const seenKey = new Set<string>();
  const uniqueWrongSet = new Set<string>();

  for (const { field, text } of fieldsToCheck) {
    if (!text) continue;
    const jpMentions = text.match(JP_COMPANY_MENTION_RE) ?? [];
    const westernMentions = (text.match(WESTERN_COMPANY_MENTION_RE) ?? [])
      .map(normalizeWesternCompanyMention)
      .filter(Boolean);
    const mentions = [...jpMentions, ...westernMentions];
    for (const rawMention of mentions) {
      const mention = rawMention.trim();
      if (!mention) continue;
      const normalizedMention = mention.toLowerCase();
      const isOwnCompany = ownCompanies.some(
        (own) =>
          normalizedMention === own ||
          normalizedMention.endsWith(` ${own}`) ||
          own.includes(normalizedMention)
      );
      if (
        normalizedMention === normalizedTarget ||
        normalizedTarget.includes(normalizedMention) ||
        normalizedMention.includes(normalizedTarget) ||
        isOwnCompany
      ) {
        continue;
      }
      const dedupeKey = `${field}::${mention}`;
      if (!seenKey.has(dedupeKey)) {
        seenKey.add(dedupeKey);
        mismatches.push({ company: mention, field });
      }
      uniqueWrongSet.add(mention);
    }
  }

  return {
    targetCompany,
    mismatches,
    uniqueWrongCompanies: Array.from(uniqueWrongSet),
  };
}

/**
 * Returns a patch of updated basic / selfEvaluation fields replacing all detected
 * stale target company mentions with the current `basic.targetCompany`.
 */
export function buildReplaceMismatchedCompaniesPatch(
  resume: ResumeData
): {
  basic: Partial<ResumeData["basic"]>;
  selfEvaluationContent?: string;
} | null {
  const report = findJapaneseTargetCompanyMismatches(resume);
  if (report.uniqueWrongCompanies.length === 0 || !report.targetCompany) {
    return null;
  }

  const replaceAll = (source?: string): string | undefined => {
    if (!source) return source;
    let next = source;
    for (const wrong of report.uniqueWrongCompanies) {
      next = next.split(wrong).join(report.targetCompany);
    }
    return next;
  };

  const basicPatch: Partial<ResumeData["basic"]> = {};
  const fields: Array<keyof Pick<
    ResumeData["basic"],
    | "motivation"
    | "coverLetterContent"
    | "coverLetterSubject"
    | "coverLetterSalutation"
    | "shokumuSelfPr"
  >> = [
    "motivation",
    "coverLetterContent",
    "coverLetterSubject",
    "coverLetterSalutation",
    "shokumuSelfPr",
  ];

  for (const key of fields) {
    const current = resume.basic[key];
    const replaced = replaceAll(current);
    if (replaced !== current) {
      basicPatch[key] = replaced;
    }
  }

  const nextSelfEval = replaceAll(resume.selfEvaluationContent);
  return {
    basic: basicPatch,
    ...(nextSelfEval !== resume.selfEvaluationContent
      ? { selfEvaluationContent: nextSelfEval }
      : {}),
  };
}

/**
 * Japanese pre-submission self-check (提出前セルフチェック).
 * Catches calendar mixing, (株) abbreviations, target company copy-paste mistakes,
 * MHLW 14 prohibited fields contamination, and generic AI boilerplate.
 */
export function runJapaneseResumeAudit(resume: ResumeData): JpAuditResult {
  const { basic } = resume;
  const requiredMissing: string[] = [];
  if (!basic.name?.trim()) requiredMissing.push("氏名");
  if (!basic.birthDate?.trim()) requiredMissing.push("生年月日");
  if (!basic.phone?.trim()) requiredMissing.push("電話番号");
  if (!basic.email?.trim()) requiredMissing.push("E-mail");

  const motivationText = [
    ...stripHtmlToLines(basic.motivation),
    ...stripHtmlToLines(basic.coverLetterContent),
    ...stripHtmlToLines(basic.shokumuSelfPr),
    ...stripHtmlToLines(resume.selfEvaluationContent),
  ].join("\n");

  const allText = [
    basic.name,
    basic.location,
    basic.submissionDate ?? "",
    basic.birthDate,
    motivationText,
    basic.personalRequests ?? "",
    ...(resume.education ?? []).map((e) => `${e.school} ${e.major} ${e.startDate} ${e.endDate}`),
    ...(resume.experience ?? []).map(
      (e) => `${e.company} ${e.position} ${e.date} ${stripHtmlToLines(e.details).join(" ")}`
    ),
    ...Object.values(resume.customData ?? {})
      .flat()
      .map((item) => `${item.title} ${item.dateRange}`),
  ].join("\n");

  const calendarMode: JpCalendarMode =
    resume.globalSettings?.jpCalendarMode ?? "seireki";
  const hasWarekiInText = WAREKI_TOKEN_RE.test(allText);
  const hasSeirekiInText = SEIREKI_YEAR_RE.test(allText);
  const calendarMixed =
    (hasWarekiInText && hasSeirekiInText) ||
    (calendarMode === "wareki" && hasSeirekiInText) ||
    (calendarMode === "seireki" && hasWarekiInText);

  const abbrMatch = allText.match(ABBREVIATED_COMPANY_RE);

  // Target company check across motivation, cover letter, and self-PR
  const companyMismatchReport = findJapaneseTargetCompanyMismatches(resume);
  const wrongCompanyFound = companyMismatchReport.uniqueWrongCompanies[0] ?? null;

  // MHLW compliance check: ensure German birthPlace isn't leaking into Japanese resume
  const preset = resume.globalSettings?.jpRirekishoPreset ?? "mhlw";
  const hasProhibitedField = Boolean(basic.birthPlace?.trim());
  const usingLegacyJis = preset === "jis-legacy";

  const boilerplateHits = AI_BOILERPLATE_PHRASES.filter((phrase) =>
    motivationText.includes(phrase)
  );

  const checks: JpAuditCheckResult[] = [
    {
      id: "jpRequiredBasics",
      status: requiredMissing.length === 0 ? "pass" : "fail",
      detail: requiredMissing.length > 0 ? requiredMissing.join("・") : undefined,
    },
    {
      id: "jpCalendarConsistency",
      status: calendarMixed ? "fail" : "pass",
      detail:
        resume.globalSettings?.jpCalendarMode === "wareki" ? "和暦統一" : "西暦統一",
    },
    {
      id: "jpNoAbbreviatedCompany",
      status: abbrMatch ? "fail" : "pass",
      detail: abbrMatch?.[0],
    },
    {
      id: "jpTargetCompanyMismatch",
      status: wrongCompanyFound ? "fail" : "pass",
      detail: wrongCompanyFound ?? undefined,
    },
    {
      id: "jpMhlwCompliance",
      status: hasProhibitedField ? "fail" : usingLegacyJis ? "warn" : "pass",
      detail: hasProhibitedField ? "出生地" : usingLegacyJis ? "旧JIS互換" : "厚労省様式例",
    },
    {
      id: "jpMotivationFilled",
      status: motivationText.trim().length >= 40 ? "pass" : "warn",
      detail: `${motivationText.trim().length}文字`,
    },
    {
      id: "jpNaturalWording",
      status: boilerplateHits.length >= 2 ? "warn" : "pass",
      detail: boilerplateHits.length > 0 ? boilerplateHits.join(" / ") : undefined,
    },
  ];

  const weights: Record<JpAuditCheckId, number> = {
    jpRequiredBasics: 20,
    jpCalendarConsistency: 15,
    jpNoAbbreviatedCompany: 15,
    jpTargetCompanyMismatch: 20,
    jpMhlwCompliance: 10,
    jpMotivationFilled: 10,
    jpNaturalWording: 10,
  };

  let earned = 0;
  for (const check of checks) {
    const w = weights[check.id];
    if (check.status === "pass") earned += w;
    else if (check.status === "warn") earned += Math.round(w * 0.5);
  }

  return { score: Math.min(100, Math.max(0, earned)), checks };
}

export function buildJapaneseExportFileName(
  resume: Pick<ResumeData, "title" | "templateId" | "basic">,
  kind: "rirekisho" | "shokumukeirekisho" | "sofujo" | "auto" = "auto",
  date: Date = new Date()
): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const stamp = `${yyyy}${mm}${dd}`;
  const safeName = (resume.basic?.name || "氏名")
    .trim()
    .replace(/[\\/:*?"<>|]/g, "")
    .replace(/\s+/g, "");

  const resolvedKind =
    kind !== "auto"
      ? kind
      : resume.templateId === "jp-shokumukeirekisho"
        ? "shokumukeirekisho"
        : "rirekisho";

  const prefix =
    resolvedKind === "shokumukeirekisho"
      ? "職務経歴書"
      : resolvedKind === "sofujo"
        ? "送付状"
        : "履歴書";

  return `${prefix}_${safeName}_${stamp}`;
}
