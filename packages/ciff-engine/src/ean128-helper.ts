import { CiffField, MergeFieldConfig } from './types';
import { Gs1Helper } from './gs1-helper';
import { getCijBarcodeHumanReadableFont, CIJ_BARCODE_GAP_DOTS } from './code128-helper';

/**
 * Danh sách tỷ lệ phóng đại của EAN128 (GS1-128) trên dòng máy in phun liên tục Videojet CIJ
 */
export const CIJ_EAN128_MAGNIFICATIONS = [42.3, 84.6, 127.0, 169.3];

export interface Ean128AiDefinition {
  ai: string;
  name: string;
  label: string; // e.g. "01 - Case Code"
  requirementDesc: string; // e.g. "14 Digit, Numeric Only"
  isDate?: boolean;
  isNumericOnly?: boolean;
  fixedLength?: number;
  minLength?: number;
  maxLength: number;
  isBasic: boolean;
  defaultVal: string;
}

export const EAN128_AI_DEFINITIONS: Ean128AiDefinition[] = [
  {
    ai: '00',
    name: 'SSCC',
    label: '00 - SSCC',
    requirementDesc: '18 Digit, Numeric Only',
    isNumericOnly: true,
    fixedLength: 18,
    maxLength: 18,
    isBasic: true,
    defaultVal: '000000000000000000'
  },
  {
    ai: '01',
    name: 'Case Code',
    label: '01 - Case Code',
    requirementDesc: '14 Digit, Numeric Only',
    isNumericOnly: true,
    fixedLength: 14,
    maxLength: 14,
    isBasic: true,
    defaultVal: '05012345123455'
  },
  {
    ai: '02',
    name: 'Contents Code',
    label: '02 - Contents Code',
    requirementDesc: '14 Digit, Numeric Only',
    isNumericOnly: true,
    fixedLength: 14,
    maxLength: 14,
    isBasic: true,
    defaultVal: '05012345123455'
  },
  {
    ai: '10',
    name: 'Batch/Lot Code',
    label: '10 - Batch/Lot Code',
    requirementDesc: '1-20 Character',
    isNumericOnly: false,
    minLength: 1,
    maxLength: 20,
    isBasic: true,
    defaultVal: 'LOT12345'
  },
  {
    ai: '11',
    name: 'Date of Production',
    label: '11 - Date of Production',
    requirementDesc: '6 Digit',
    isDate: true,
    isNumericOnly: true,
    fixedLength: 6,
    maxLength: 6,
    isBasic: true,
    defaultVal: '261024'
  },
  {
    ai: '13',
    name: 'Date of Packaging',
    label: '13 - Date of Packaging',
    requirementDesc: '6 Digit',
    isDate: true,
    isNumericOnly: true,
    fixedLength: 6,
    maxLength: 6,
    isBasic: true,
    defaultVal: '261024'
  },
  {
    ai: '15',
    name: 'Min Durability Date ("Sell By")',
    label: '15 - Min Durability Date ("Sell By")',
    requirementDesc: '6 Digit',
    isDate: true,
    isNumericOnly: true,
    fixedLength: 6,
    maxLength: 6,
    isBasic: true,
    defaultVal: '261024'
  },
  {
    ai: '17',
    name: 'Max Durability Date ("Use By")',
    label: '17 - Max Durability Date ("Use By")',
    requirementDesc: '6 Digit',
    isDate: true,
    isNumericOnly: true,
    fixedLength: 6,
    maxLength: 6,
    isBasic: true,
    defaultVal: '261024'
  },
  {
    ai: '20',
    name: 'Product Variant',
    label: '20 - Product Variant',
    requirementDesc: '2 Digit, Numeric Only',
    isNumericOnly: true,
    fixedLength: 2,
    maxLength: 2,
    isBasic: true,
    defaultVal: '01'
  },
  {
    ai: '30',
    name: 'Trade Quantity',
    label: '30 - Trade Quantity',
    requirementDesc: '1-8 Digit, Numeric Only',
    isNumericOnly: true,
    minLength: 1,
    maxLength: 8,
    isBasic: true,
    defaultVal: '100'
  },
  {
    ai: '37',
    name: 'Logistics Quantity',
    label: '37 - Logistics Quantity',
    requirementDesc: '1-8 Digit, Numeric Only',
    isNumericOnly: true,
    minLength: 1,
    maxLength: 8,
    isBasic: true,
    defaultVal: '10'
  }
];

export interface Ean128SelectedAiItem {
  id: string; // Unique id cho item trong bảng
  ai: string;
  sourceType: 'user' | 'field';
  value: string;
  sourceFieldName?: string;
  dateFormat?: string; // Mặc định "YYMMDD"
  dateCalculationName?: string;
}

export interface Ean128Config {
  items: Ean128SelectedAiItem[];
  intelligentEan128?: boolean;
  legacyC128Enc?: boolean;
}

/**
 * Trả về cấu hình mặc định cho EAN128 theo mẫu ean128_sample.ciff
 */
export function getDefaultEan128Config(): Ean128Config {
  return {
    items: [
      {
        id: 'AI_01_DEF',
        ai: '01',
        sourceType: 'user',
        value: '05012345123455'
      }
    ],
    intelligentEan128: true,
    legacyC128Enc: false
  };
}

/**
 * Lấy định nghĩa AI theo mã ai (e.g. '01')
 */
export function getEan128AiDef(ai: string): Ean128AiDefinition | undefined {
  return EAN128_AI_DEFINITIONS.find((d) => d.ai === ai);
}

/**
 * Kiểm tra tính hợp lệ dữ liệu cho một item AI
 */
export function validateEan128Item(ai: string, value: string): { valid: boolean; error?: string } {
  const def = getEan128AiDef(ai);
  if (!def) return { valid: true };

  const val = value ? value.trim() : '';

  if (def.isNumericOnly) {
    if (!/^\d+$/.test(val)) {
      return { valid: false, error: `${def.label} yêu cầu chỉ nhập ký tự số (Numeric Only)!` };
    }
  }

  if (def.fixedLength) {
    if (val.length !== def.fixedLength) {
      return { valid: false, error: `${def.label} yêu cầu đúng ${def.fixedLength} ký tự (hiện có: ${val.length})!` };
    }
  }

  if (def.minLength && val.length < def.minLength) {
    return { valid: false, error: `${def.label} yêu cầu tối thiểu ${def.minLength} ký tự!` };
  }

  if (def.maxLength && val.length > def.maxLength) {
    return { valid: false, error: `${def.label} không được vượt quá ${def.maxLength} ký tự!` };
  }

  return { valid: true };
}

export interface Ean128CheckDigitResult {
  hasCheckDigit: boolean;
  isValid: boolean;
  expectedCheckDigit?: string;
  actualCheckDigit?: string;
  correctedValue?: string;
}

/**
 * Kiểm tra Check Digit cho các AI chuẩn GS1 (AI 01, AI 02, AI 00)
 */
export function validateEan128CheckDigit(ai: string, value: string): Ean128CheckDigitResult {
  const val = value ? value.trim() : '';

  // AI 01: Case Code (14 chữ số, số thứ 14 là check digit Modulo 10)
  // AI 02: Contents Code (14 chữ số, số thứ 14 là check digit Modulo 10)
  if (ai === '01' || ai === '02') {
    if (val.length === 14 && /^\d{14}$/.test(val)) {
      const data13 = val.substring(0, 13);
      const expected = String(Gs1Helper.calculateMod10(data13));
      const actual = val.substring(13);
      return {
        hasCheckDigit: true,
        isValid: actual === expected,
        expectedCheckDigit: expected,
        actualCheckDigit: actual,
        correctedValue: data13 + expected
      };
    }
  }

  // AI 00: SSCC (18 chữ số, số thứ 18 là check digit Modulo 10)
  if (ai === '00') {
    if (val.length === 18 && /^\d{18}$/.test(val)) {
      const data17 = val.substring(0, 17);
      const expected = String(Gs1Helper.calculateMod10(data17));
      const actual = val.substring(17);
      return {
        hasCheckDigit: true,
        isValid: actual === expected,
        expectedCheckDigit: expected,
        actualCheckDigit: actual,
        correctedValue: data17 + expected
      };
    }
  }

  return {
    hasCheckDigit: false,
    isValid: true
  };
}

/**
 * Định dạng ngày tháng thành chuỗi 6 ký tự chuẩn GS1 (YYMMDD hoặc YYMM00)
 */
export function formatEan128Date(
  date: Date,
  format: 'YYMMDD' | 'YYMM00' = 'YYMMDD'
): string {
  const yy = String(date.getFullYear()).slice(-2);
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = format === 'YYMM00' ? '00' : String(date.getDate()).padStart(2, '0');
  return `${yy}${mm}${dd}`;
}

/**
 * Phân tích chuỗi 6 ký tự thành Date và format tương ứng
 */
export function parseEan128Date(val: string): { date: Date; format: 'YYMMDD' | 'YYMM00' } {
  const clean = val.replace(/\D/g, '');
  const now = new Date();
  if (clean.length < 4) {
    return { date: now, format: 'YYMMDD' };
  }
  const yy = parseInt(clean.substring(0, 2), 10);
  const mm = parseInt(clean.substring(2, 4), 10);
  const fullYear = 2000 + yy;
  const ddStr = clean.length >= 6 ? clean.substring(4, 6) : '01';
  const isZeroDay = ddStr === '00';
  const dd = isZeroDay ? 1 : Math.min(31, Math.max(1, parseInt(ddStr, 10)));
  const date = new Date(fullYear, Math.max(0, mm - 1), dd);
  return {
    date: isNaN(date.getTime()) ? now : date,
    format: isZeroDay ? 'YYMM00' : 'YYMMDD'
  };
}

/**
 * Xây dựng chuỗi Human Readable, CalcData và Data Objects từ Ean128Config
 */
export function buildEan128Data(
  config: Ean128Config,
  existingFields?: CiffField[]
): {
  humanReadableText: string;
  calcData: string;
  dataObjects: Array<{
    dataType: number;
    defaultValue: string;
    srcFieldName?: string;
  }>;
} {
  const items = config.items || [];
  let humanReadableText = '';
  let calcData = '\u00E6'; // Bắt đầu bằng FNC1 ('æ')

  const dataObjects: Array<{
    dataType: number;
    defaultValue: string;
    srcFieldName?: string;
  }> = [
    { dataType: 0, defaultValue: '\u00E6' } // Object 0: FNC1
  ];

  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const def = getEan128AiDef(item.ai);

    // Lấy giá trị thực tế
    let itemVal = item.value || (def ? def.defaultVal : '');
    let isSrcField = false;

    if (item.sourceType === 'field' && item.sourceFieldName && existingFields) {
      const srcFld = existingFields.find((f) => f.name === item.sourceFieldName);
      if (srcFld) {
        isSrcField = true;
        if ((srcFld as any).content !== undefined) {
          itemVal = (srcFld as any).content;
        } else if ((srcFld as any).defaultText !== undefined) {
          itemVal = (srcFld as any).defaultText;
        }
      }
    }

    // Nếu item trước là biến đổi độ dài (variable length), cần chèn FNC1
    if (idx > 0) {
      const prevItem = items[idx - 1];
      const prevDef = getEan128AiDef(prevItem.ai);
      if (prevDef && !prevDef.fixedLength) {
        calcData += '\u00E6';
        dataObjects.push({ dataType: 0, defaultValue: '\u00E6' });
      }
    }

    // Human Readable: (AI)Value
    humanReadableText += `(${item.ai})${itemVal}`;

    // CalcData: AIdữ_liệu
    calcData += `${item.ai}${itemVal}`;

    // Object mã AI
    dataObjects.push({ dataType: 0, defaultValue: item.ai });

    // Object giá trị
    if (isSrcField) {
      dataObjects.push({
        dataType: 5,
        defaultValue: itemVal,
        srcFieldName: item.sourceFieldName
      });
    } else {
      dataObjects.push({
        dataType: 0,
        defaultValue: itemVal
      });
    }
  }

  return { humanReadableText, calcData, dataObjects };
}

/**
 * Tính toán kích thước Width / Height tính theo mm cho EAN128
 */
export function calculateEan128Bounds(
  config: Ean128Config,
  magPercent?: number,
  barHeightMm?: number,
  humanReadable?: boolean,
  bearerBars?: boolean,
  bearerBox?: boolean,
  hGauges?: boolean,
  quietMargins?: boolean,
  isCij?: boolean
): { widthMm: number; heightMm: number } {
  const isCijMode =
    isCij !== undefined
      ? !!isCij
      : CIJ_EAN128_MAGNIFICATIONS.some((m) => Math.abs(m - (magPercent ?? 0)) < 0.2);

  const mag = (magPercent ?? (isCijMode ? 84.7 : 25.0)) / 100; // ví dụ 0.25 mm/module
  const barHeight = barHeightMm ?? (isCijMode ? 10.0 : 6.0);
  const hasHR = humanReadable !== false;
  const hasQuiet = quietMargins !== false || bearerBars || bearerBox || hGauges;
  const hasBearerBars = !isCijMode && !!bearerBars;
  const hasBearerBox = !isCijMode && !!bearerBox;
  const hasHGauges = !isCijMode && !!hGauges;

  // Tính số modules:
  // Start (11) + FNC1 (11) = 22 modules
  // Checksum (11) + Stop (13) = 24 modules
  let dataModules = 46;

  const items = config.items || [];
  for (let idx = 0; idx < items.length; idx++) {
    const item = items[idx];
    const def = getEan128AiDef(item.ai);
    const val = item.value || (def ? def.defaultVal : '');

    // Nếu trước đó là biến đổi, thêm 11 modules cho FNC1 phân tách
    if (idx > 0) {
      const prevDef = getEan128AiDef(items[idx - 1].ai);
      if (prevDef && !prevDef.fixedLength) {
        dataModules += 11;
      }
    }

    // AI + Val: Nếu toàn là số, nén theo Code C (mỗi 2 số = 11 modules)
    const totalStr = item.ai + val;
    if (/^\d+$/.test(totalStr)) {
      const numPairs = Math.ceil(totalStr.length / 2);
      dataModules += numPairs * 11;
    } else {
      dataModules += totalStr.length * 11;
    }
  }

  let totalModules = dataModules;

  if (hasQuiet) {
    // 10 modules quiet margin mỗi bên = 20 modules
    totalModules += 20;
  }

  let widthMm = totalModules * mag;



  let heightMm = barHeight;
  if (isCijMode) {
    const CIJ_DOT_PITCH_MM = 25.4 / 60;
    const barHeightDots = Math.max(1, Math.round(barHeight / CIJ_DOT_PITCH_MM));
    let totalDots = barHeightDots;
    if (hasHR) {
      const effectiveMag = magPercent ?? 84.7;
      const cijFont = getCijBarcodeHumanReadableFont(effectiveMag);
      totalDots += CIJ_BARCODE_GAP_DOTS + cijFont.heightDots;
    }
    heightMm = Number((totalDots * CIJ_DOT_PITCH_MM).toFixed(2));
  } else {
    if (hasHR) {
      heightMm += 1.58;
    }
    heightMm = Math.round(heightMm * 100) / 100;
  }

  return {
    widthMm: Math.round(widthMm * 100) / 100,
    heightMm
  };
}

/**
 * Phân tích các Data.Object từ CIFF XML thành Ean128Config
 */
export function parseEan128ConfigFromObjects(rawObjs: any): Ean128Config {
  const items: Ean128SelectedAiItem[] = [];
  if (!rawObjs) return { items };

  const objArr = Array.isArray(rawObjs) ? rawObjs : [rawObjs];
  let idx = 0;

  while (idx < objArr.length) {
    const o = objArr[idx];
    const defVal = typeof o.Default === 'object' ? (o.Default?.['#text'] || '') : String(o.Default ?? '');
    
    // Bỏ qua FNC1 marker
    if (defVal === '\u00E6' || defVal === 'æ' || defVal === '\uFFFD') {
      idx++;
      continue;
    }

    // Đối tượng này là mã AI (e.g. "01", "10", "17", ...)
    const aiCode = defVal;
    idx++;

    if (idx < objArr.length) {
      const valObj = objArr[idx];
      const valDef = typeof valObj.Default === 'object' ? (valObj.Default?.['#text'] || '') : String(valObj.Default ?? '');
      const isSrc = valObj.DataType === 5 || valObj.DataType === '5' || !!valObj.SrcField;
      const srcName = valObj.SrcField?.['@_SrcFieldName'] || valObj.SrcField?.SrcFieldName || valObj['@_SrcFieldName'];

      items.push({
        id: `AI_${aiCode}_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        ai: aiCode,
        sourceType: isSrc ? 'field' : 'user',
        value: valDef,
        sourceFieldName: isSrc ? srcName : undefined
      });
      idx++;
    }
  }

  return {
    items,
    intelligentEan128: true,
    legacyC128Enc: false
  };
}
