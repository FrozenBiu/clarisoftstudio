import {
  CiffField,
  TextField,
  DateSeparatorType,
  DateFieldType,
  DateOffsetUnit,
  DateFieldConfig,
} from "@claritysoft/ciff-engine";

export type {
  DateSeparatorType,
  DateFieldType,
  DateOffsetUnit,
  DateFieldConfig,
};

export const DATE_SEPARATOR_CHAR_MAP: Record<DateSeparatorType, string> = {
  "Space( )": " ",
  "Slash(/)": "/",
  "Dash(-)": "-",
  "Full Stop(.)": ".",
  "Colon(:)": ":",
  "Comma(,)": ",",
  None: "",
  "Back Slash(\\)": "\\",
};

export interface DateFormatOption {
  id: string;
  label: string;
  supported: boolean;
  description?: string;
}

export const DATE_FORMAT_OPTIONS: DateFormatOption[] = [
  {
    id: "User Defined",
    label: "User Defined",
    supported: true,
    description: "Định dạng người dùng tự cấu hình",
  },
  {
    id: "dd MM yyyy",
    label: "dd MM yyyy",
    supported: true,
    description: "Ngày Tháng Năm 4 số (22 10 2026)",
  },
  {
    id: "dd/MM/yyyy",
    label: "dd/MM/yyyy",
    supported: true,
    description: "Ngày/Tháng/Năm (22/10/2026)",
  },
  {
    id: "dd-MM-yyyy",
    label: "dd-MM-yyyy",
    supported: true,
    description: "Ngày-Tháng-Năm (22-10-2026)",
  },
  {
    id: "dd.MM.yyyy",
    label: "dd.MM.yyyy",
    supported: true,
    description: "Ngày.Tháng.Năm (22.10.2026)",
  },
  {
    id: "MM dd yyyy",
    label: "MM dd yyyy",
    supported: true,
    description: "Tháng Ngày Năm (10 22 2026)",
  },
  {
    id: "yyyy MM dd",
    label: "yyyy MM dd",
    supported: true,
    description: "Năm Tháng Ngày (2026 10 22)",
  },
  {
    id: "dd MM yy",
    label: "dd MM yy",
    supported: true,
    description: "Ngày Tháng Năm 2 số (22 10 26)",
  },
  {
    id: "yy MM dd",
    label: "yy MM dd",
    supported: true,
    description: "Năm 2 số Tháng Ngày (26 10 22)",
  },
  {
    id: "d MMMM yyyy",
    label: "d MMMM yyyy",
    supported: true,
    description: "Ngày Tên tháng Năm (22 October 2026)",
  },
  {
    id: "dd MMM yyyy",
    label: "dd MMM yyyy",
    supported: true,
    description: "Ngày Tháng viết tắt Năm (22 Oct 2026)",
  },
  {
    id: "dd MMM yy",
    label: "dd MMM yy",
    supported: true,
    description: "Ngày Tháng tắt Năm 2 số (22 Oct 26)",
  },
  {
    id: "MM yyyy",
    label: "MM yyyy",
    supported: true,
    description: "Tháng Năm (10 2026)",
  },
  {
    id: "MMM yy",
    label: "MMM yy",
    supported: true,
    description: "Tháng tắt Năm 2 số (Oct 26)",
  },
  {
    id: "DayOfYear",
    label: "DayOfYear",
    supported: true,
    description: "Số ngày trong năm (295)",
  },
  {
    id: "DayOfYearZ",
    label: "DayOfYearZ",
    supported: true,
    description: "Số ngày trong năm 3 số (JJJ / 295)",
  },
  {
    id: "WeekOfYear",
    label: "WeekOfYear",
    supported: true,
    description: "Tuần trong năm (43)",
  },
  {
    id: "WeekOfYearZ",
    label: "WeekOfYearZ",
    supported: true,
    description: "Tuần trong năm 2 số (01-53)",
  },
  { id: "dd", label: "dd", supported: true, description: "Ngày 2 số (01-31)" },
  { id: "MM", label: "MM", supported: true, description: "Tháng 2 số (01-12)" },
  { id: "yy", label: "yy", supported: true, description: "Năm 2 số (26)" },
  {
    id: "yyyy",
    label: "yyyy",
    supported: true,
    description: "Năm 4 số (2026)",
  },
];

export const DATE_SEPARATOR_OPTIONS: DateSeparatorType[] = [
  "Space( )",
  "Slash(/)",
  "Dash(-)",
  "Full Stop(.)",
  "Colon(:)",
  "Comma(,)",
  "None",
  "Back Slash(\\\\)" as any,
];

export type DateCalculationUnit = "Days" | "Weeks" | "Months" | "Years";

export interface DateCalculationTemplate {
  id: string;
  name: string;
  label: string;
  referenceDate?: string;
  offsetValue: number;
  offsetUnit: DateCalculationUnit;
  daysOffset: number;
  description?: string;
}

export const DEFAULT_CALCULATION_TEMPLATES: DateCalculationTemplate[] = [
  {
    id: "30_days",
    name: "30 Days (1 tháng)",
    label: "30 Days (1 tháng)",
    referenceDate: "Current Date",
    offsetValue: 30,
    offsetUnit: "Days",
    daysOffset: 30,
    description: "Hạn dùng 30 ngày (1 tháng)",
  },
  {
    id: "60_days",
    name: "60 Days (2 tháng)",
    label: "60 Days (2 tháng)",
    referenceDate: "Current Date",
    offsetValue: 60,
    offsetUnit: "Days",
    daysOffset: 60,
    description: "Hạn dùng 60 ngày (2 tháng)",
  },
  {
    id: "90_days",
    name: "90 Days (3 tháng)",
    label: "90 Days (3 tháng)",
    referenceDate: "Current Date",
    offsetValue: 90,
    offsetUnit: "Days",
    daysOffset: 90,
    description: "Hạn dùng 90 ngày (3 tháng)",
  },
  {
    id: "180_days",
    name: "180 Days (6 tháng)",
    label: "180 Days (6 tháng)",
    referenceDate: "Current Date",
    offsetValue: 180,
    offsetUnit: "Days",
    daysOffset: 180,
    description: "Hạn dùng 180 ngày (6 tháng)",
  },
  {
    id: "365_days",
    name: "365 Days (1 năm)",
    label: "365 Days (1 năm)",
    referenceDate: "Current Date",
    offsetValue: 1,
    offsetUnit: "Years",
    daysOffset: 365,
    description: "Hạn dùng 365 ngày (1 năm)",
  },
  {
    id: "2_years",
    name: "2 Years (2 năm)",
    label: "2 Years (2 năm)",
    referenceDate: "Current Date",
    offsetValue: 2,
    offsetUnit: "Years",
    daysOffset: 730,
    description: "Hạn dùng 2 năm",
  },
];

// Xóa bỏ cache toàn cục cũ nếu còn sót lại trong trình duyệt / app
if (typeof window !== "undefined") {
  try {
    localStorage.removeItem("clarisoft_date_calculations");
  } catch (_) {}
}

/**
 * Lấy danh sách template tính ngày áp dụng cho bản tin hiện tại.
 * Luôn bắt đầu bằng danh sách mặc định của hệ thống, kết hợp với các template custom của bản tin đó.
 */
export function getDocumentCalculations(
  customTemplates?: DateCalculationTemplate[],
): DateCalculationTemplate[] {
  if (!customTemplates || customTemplates.length === 0) {
    return [...DEFAULT_CALCULATION_TEMPLATES];
  }

  // Lọc để đảm bảo không trùng lặp id với default
  const defaultIds = new Set(DEFAULT_CALCULATION_TEMPLATES.map((d) => d.id));
  const validCustom = customTemplates.filter((t) => !defaultIds.has(t.id));

  return [...DEFAULT_CALCULATION_TEMPLATES, ...validCustom];
}

/**
 * Hàm tương thích ngược: Lấy template tính ngày theo danh sách custom của bản tin
 */
export function getStoredCalculations(
  customTemplates?: DateCalculationTemplate[],
): DateCalculationTemplate[] {
  return getDocumentCalculations(customTemplates);
}

/**
 * Không còn lưu vào localStorage toàn cục - templates được lưu trực tiếp trong CiffDocument.jobMetadata.dateCalculations
 */
export function saveStoredCalculations(
  _templates: DateCalculationTemplate[],
): void {
  // Scoped per CiffDocument, no global localStorage persistence
}

/**
 * Tính ngày đích theo đơn vị Days, Weeks, Months, Years
 */
export function calculateDateOffset(
  baseDate: Date = new Date(),
  offsetValue: number = 0,
  offsetUnit: DateCalculationUnit = "Days",
): Date {
  const result = new Date(baseDate.getTime());
  switch (offsetUnit) {
    case "Days":
      result.setDate(result.getDate() + offsetValue);
      break;
    case "Weeks":
      result.setDate(result.getDate() + offsetValue * 7);
      break;
    case "Months":
      result.setMonth(result.getMonth() + offsetValue);
      break;
    case "Years":
      result.setFullYear(result.getFullYear() + offsetValue);
      break;
  }
  return result;
}

/**
 * Format ngày theo chuẩn CLARiSOFT Preview: d MMM yyyy (ví dụ: '22 Oct 2026')
 */
export function formatCalculationPreview(date: Date): string {
  const d = date.getDate();
  const mmm = MONTH_NAMES_SHORT_EN[date.getMonth()];
  const yyyy = date.getFullYear();
  return `${d} ${mmm} ${yyyy}`;
}

export function getOffsetDaysForDateConfig(
  config?: DateFieldConfig,
  customTemplates?: DateCalculationTemplate[],
): number {
  if (!config) return 0;
  if (config.dateType !== "Calculated Date") return 0;

  const pool = getDocumentCalculations(customTemplates);

  const rawTarget = config.calculationToUse || "";
  const cleanTarget = rawTarget.replace(/^\+\s*/, "");

  const found = pool.find(
    (t) =>
      t.id === rawTarget ||
      t.label === rawTarget ||
      t.name === rawTarget ||
      (t.name && t.name.replace(/^\+\s*/, "") === cleanTarget) ||
      (t.label && t.label.replace(/^\+\s*/, "") === cleanTarget),
  );

  if (!found) return 0;

  if (found.offsetValue !== undefined && found.offsetUnit) {
    const now = new Date();
    const target = calculateDateOffset(
      now,
      found.offsetValue,
      found.offsetUnit,
    );
    return Math.round(
      (target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );
  }

  return found.daysOffset || 0;
}

export const AVAILABLE_DATE_TOKENS: string[] = [
  "d",
  "dd",
  "M",
  "MM",
  "MMM",
  "MMMM",
  "yy",
  "yyyy",
  "DayOfYear",
  "DayOfYearZ",
  "WeekOfYear",
  "WeekOfYearZ",
  "DayOfWeek",
  "DayOfWeekShort",
];

const MONTH_NAMES_EN = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const MONTH_NAMES_SHORT_EN = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DAY_NAMES_EN = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const DAY_NAMES_SHORT_EN = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/**
 * Tính ngày trong năm (1-366)
 */
export function getDayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 0);
  const diff = date.getTime() - start.getTime();
  const oneDay = 1000 * 60 * 60 * 24;
  return Math.floor(diff / oneDay);
}

/**
 * Tính tuần trong năm (1-53) theo tiêu chuẩn ISO
 */
export function getWeekOfYear(date: Date): number {
  const target = new Date(date.valueOf());
  const dayNr = (date.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNr + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
  }
  return 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
}

/**
 * Đánh giá giá trị của một Date token
 */
export function evaluateDateToken(
  token: string,
  date: Date = new Date(),
): string {
  const d = date.getDate();
  const dd = String(d).padStart(2, "0");
  const m = date.getMonth() + 1;
  const mm = String(m).padStart(2, "0");
  const yyyy = String(date.getFullYear());
  const yy = yyyy.slice(-2);
  const mmm = MONTH_NAMES_SHORT_EN[date.getMonth()];
  const mmmm = MONTH_NAMES_EN[date.getMonth()];
  const dayOfYear = getDayOfYear(date);
  const weekOfYear = getWeekOfYear(date);

  switch (token) {
    case "d":
      return String(d);
    case "dd":
      return dd;
    case "M":
      return String(m);
    case "MM":
      return mm;
    case "MMM":
      return mmm;
    case "MMMM":
      return mmmm;
    case "yy":
      return yy;
    case "yyyy":
      return yyyy;
    case "DayOfYear":
      return String(dayOfYear);
    case "DayOfYearZ":
      return String(dayOfYear).padStart(3, "0");
    case "WeekOfYear":
      return String(weekOfYear);
    case "WeekOfYearZ":
      return String(weekOfYear).padStart(2, "0");
    case "DayOfWeek":
      return DAY_NAMES_EN[date.getDay()];
    case "DayOfWeekShort":
      return DAY_NAMES_SHORT_EN[date.getDay()];
    default:
      return token;
  }
}

/**
 * Phân tách một chuỗi định dạng ngày tháng thành danh sách token chuẩn,
 * tôn trọng dấu phân cách đã cấu hình (kể cả khi Separator là 'None' thì không sinh ký tự space).
 */
export function parseDateFormatToTokens(
  formatString: string,
  separator: DateSeparatorType = "Space( )",
): string[] {
  if (!formatString || formatString === "User Defined") {
    const sep = DATE_SEPARATOR_CHAR_MAP[separator] ?? " ";
    return sep ? ["dd", sep, "MM", sep, "yyyy"] : ["dd", "MM", "yyyy"];
  }

  const sepChar = DATE_SEPARATOR_CHAR_MAP[separator] ?? " ";

  const isSpaceDelimitedPreset = [
    "dd MM yyyy",
    "MM dd yyyy",
    "yyyy MM dd",
    "dd MM yy",
    "yy MM dd",
    "MM yyyy",
    "d MMMM yyyy",
    "dd MMM yyyy",
    "dd MMM yy",
    "MMM yy",
  ].includes(formatString);

  if (isSpaceDelimitedPreset) {
    const parts = formatString.split(" ").filter(Boolean);
    if (!sepChar) {
      // separator là 'None': không có khoảng trắng ở giữa các token!
      return parts;
    }
    const tokens: string[] = [];
    for (let i = 0; i < parts.length; i++) {
      tokens.push(parts[i]);
      if (i < parts.length - 1) {
        tokens.push(sepChar);
      }
    }
    return tokens;
  }

  if (formatString === "dd/MM/yyyy") {
    const s = sepChar || "/";
    return !sepChar ? ["dd", "MM", "yyyy"] : ["dd", s, "MM", s, "yyyy"];
  }
  if (formatString === "dd-MM-yyyy") {
    const s = sepChar || "-";
    return !sepChar ? ["dd", "MM", "yyyy"] : ["dd", s, "MM", s, "yyyy"];
  }
  if (formatString === "dd.MM.yyyy") {
    const s = sepChar || ".";
    return !sepChar ? ["dd", "MM", "yyyy"] : ["dd", s, "MM", s, "yyyy"];
  }

  const KNOWN_TOKENS = [
    "DayOfYearZ",
    "DayOfYear",
    "WeekOfYearZ",
    "WeekOfYear",
    "DayOfWeekShort",
    "DayOfWeek",
    "MMMM",
    "MMM",
    "yyyy",
    "yy",
    "dd",
    "MM",
    "d",
    "M",
  ];

  const tokens: string[] = [];
  let remaining = formatString;
  while (remaining.length > 0) {
    let matchedToken: string | null = null;
    for (const t of KNOWN_TOKENS) {
      if (remaining.startsWith(t)) {
        matchedToken = t;
        break;
      }
    }

    if (matchedToken) {
      tokens.push(matchedToken);
      remaining = remaining.slice(matchedToken.length);
    } else {
      tokens.push(remaining[0]);
      remaining = remaining.slice(1);
    }
  }

  return tokens;
}

/**
 * Chuẩn hóa và làm phẳng danh sách token ngày tháng, phân rã các chuỗi gộp (như 'MM yyyy' thành ['MM', 'yyyy'])
 */
export function normalizeDateTokens(
  tokens: string[],
  separator: DateSeparatorType = "Space( )",
): string[] {
  if (!tokens || tokens.length === 0) return [];
  const result: string[] = [];
  for (const token of tokens) {
    if (!token) continue;
    if (AVAILABLE_DATE_TOKENS.includes(token) || token.length === 1) {
      result.push(token);
    } else {
      const subTokens = parseDateFormatToTokens(token, separator);
      result.push(...subTokens);
    }
  }
  return result;
}

/**
 * Ghép danh sách token lại thành chuỗi hoàn chỉnh
 */
export function formatDateTokens(
  tokens: string[],
  date: Date = new Date(),
): string {
  if (!tokens || tokens.length === 0) return "";
  return tokens.map((t) => evaluateDateToken(t, date)).join("");
}

/**
 * Format ngày tháng theo format, separator, và offset ngày
 */
export function formatDate(
  baseDate: Date = new Date(),
  format: string = "dd MM yyyy",
  separator: DateSeparatorType = "Space( )",
  customFormat?: string,
  offsetDays: number = 0,
  tokens?: string[],
): string {
  const date = new Date(baseDate.getTime() + offsetDays * 24 * 60 * 60 * 1000);

  if (tokens && tokens.length > 0) {
    return formatDateTokens(tokens, date);
  }

  const effectiveFormat =
    format === "User Defined" && customFormat ? customFormat : format;
  const sep = DATE_SEPARATOR_CHAR_MAP[separator] ?? " ";

  const d = String(date.getDate());
  const dd = d.padStart(2, "0");
  const m = String(date.getMonth() + 1);
  const mm = m.padStart(2, "0");
  const yyyy = String(date.getFullYear());
  const yy = yyyy.slice(-2);
  const mmm = MONTH_NAMES_SHORT_EN[date.getMonth()];
  const mmmm = MONTH_NAMES_EN[date.getMonth()];
  const dayOfYear = getDayOfYear(date);
  const weekOfYear = getWeekOfYear(date);

  switch (effectiveFormat) {
    case "dd MM yyyy":
      return [dd, mm, yyyy].join(sep);
    case "dd/MM/yyyy":
      return [dd, mm, yyyy].join(sep === " " ? "/" : sep);
    case "dd-MM-yyyy":
      return [dd, mm, yyyy].join(sep === " " ? "-" : sep);
    case "dd.MM.yyyy":
      return [dd, mm, yyyy].join(sep === " " ? "." : sep);
    case "MM dd yyyy":
      return [mm, dd, yyyy].join(sep);
    case "yyyy MM dd":
      return [yyyy, mm, dd].join(sep);
    case "dd MM yy":
      return [dd, mm, yy].join(sep);
    case "yy MM dd":
      return [yy, mm, dd].join(sep);
    case "d MMMM yyyy":
      return `${d} ${mmmm} ${yyyy}`;
    case "dd MMM yyyy":
      return `${dd} ${mmm} ${yyyy}`;
    case "dd MMM yy":
      return `${dd} ${mmm} ${yy}`;
    case "MM yyyy":
      return [mm, yyyy].join(sep);
    case "MMM yy":
      return `${mmm} ${yy}`;
    case "DayOfYear":
      return String(dayOfYear);
    case "DayOfYearZ":
      return String(dayOfYear).padStart(3, "0");
    case "WeekOfYear":
      return String(weekOfYear);
    case "WeekOfYearZ":
      return String(weekOfYear).padStart(2, "0");
    case "dd":
      return dd;
    case "MM":
      return mm;
    case "yy":
      return yy;
    case "yyyy":
      return yyyy;
    default:
      // Fallback: replace common placeholders
      let res = effectiveFormat
        .replace(/yyyy/g, yyyy)
        .replace(/yy/g, yy)
        .replace(/MMMM/g, mmmm)
        .replace(/MMM/g, mmm)
        .replace(/MM/g, mm)
        .replace(/dd/g, dd)
        .replace(/d/g, d);

      if (sep !== " " && effectiveFormat.includes(" ")) {
        res = res.replace(/ /g, sep);
      }
      return res;
  }
}

/**
 * Kiểm tra xem một field có phải là Date field (trường ngày tháng tự động) hay không
 */
export function isDateField(field: CiffField | null | undefined): boolean {
  if (!field) return false;
  if (field.type !== "TEXT_VARIABLE" && field.type !== "TEXT_FIXED")
    return false;
  const tf = field as TextField;
  if (tf.fieldType === "time" || !!tf.timeConfig || tf.id.startsWith("TIME_"))
    return false;
  if (tf.fieldType === "date") return true;
  if (tf.dateConfig) return true;
  if (tf.id.startsWith("DATE_")) return true;
  if (tf.variableConfig?.source === "EXPIRY") return true;
  if (tf.variableConfig?.source === "CLOCK") {
    const fmt = tf.variableConfig.formatString || "";
    if (/[YyDd]/.test(fmt)) return true;
  }
  return false;
}
