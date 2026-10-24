import {
  CiffField,
  TextField,
  PriceFieldConfig,
  PriceFormatType,
  PriceCurrencyMode,
  PricePromptValue,
  PriceType
} from './types';

export interface CurrencyPreset {
  label: string;
  major: string;
  minor: string;
  defaultDecimals: number;
}

export const CURRENCY_PRESETS: Record<string, CurrencyPreset> = {
  '£p (Pound)': { label: '£p (Pound)', major: '£', minor: 'p', defaultDecimals: 2 },
  '$c (Dollar)': { label: '$c (Dollar)', major: '$', minor: 'c', defaultDecimals: 2 },
  '€c (Euro)': { label: '€c (Euro)', major: '€', minor: 'c', defaultDecimals: 2 },
  '¥ (Yen)': { label: '¥ (Yen)', major: '¥', minor: '', defaultDecimals: 0 },
  '₫ (VND)': { label: '₫ (VND)', major: '₫', minor: '', defaultDecimals: 0 }
};

/**
 * Kiểm tra xem một field có phải là Price Field hay không
 */
export function isPriceField(field: CiffField | null | undefined): boolean {
  if (!field) return false;
  if (field.type !== 'TEXT_FIXED' && field.type !== 'TEXT_VARIABLE') return false;
  const tf = field as TextField;
  return (
    tf.fieldType === 'price' ||
    !!tf.priceConfig ||
    tf.variableConfig?.source === 'PRICE'
  );
}

/**
 * Khởi tạo cấu hình Price mặc định chuẩn Videojet CLARiSOFT
 */
export function getDefaultPriceConfig(): PriceFieldConfig {
  return {
    priceType: 'Fixed Text',
    defaultText: '12.00',
    minPrice: '',
    maxPrice: '',
    currencyMode: 'Selection',
    currencySelection: '£p (Pound)',
    customMajorCurrency: '£',
    customMinorCurrency: 'p',
    decimalPlaces: 2,
    priceFormat: 'Currency+Value',
    promptMessage: '',
    promptValue: 'Default Value',
    dataSource: '',
    fieldToUse: ''
  };
}

/**
 * Lấy ký hiệu tiền tệ Major từ config
 */
export function getMajorCurrency(config: PriceFieldConfig): string {
  if (config.currencyMode === 'Custom Selection') {
    return config.customMajorCurrency || '';
  }
  if (config.currencyMode === 'Current PC Currency') {
    return '$';
  }
  const preset = CURRENCY_PRESETS[config.currencySelection];
  return preset ? preset.major : '£';
}

/**
 * Chuyển chuỗi số thành dạng integer minor units (ví dụ: "12.05" với 2 decimals -> 1205)
 */
export function priceToMinorUnits(valStr: string, decimalPlaces: number): number {
  if (!valStr || valStr.trim() === '') return 0;
  const clean = valStr.replace(/[^0-9.-]/g, '');
  const num = parseFloat(clean);
  if (isNaN(num)) return 0;
  return Math.round(num * Math.pow(10, Math.max(0, decimalPlaces)));
}

/**
 * Chuyển integer minor units thành chuỗi hiển thị số thập phân (ví dụ: 1205 với 2 decimals -> "12.05")
 */
export function minorUnitsToPrice(minorUnits: number, decimalPlaces: number): string {
  const decimals = Math.max(0, decimalPlaces);
  if (decimals === 0) {
    return Math.round(minorUnits).toString();
  }
  const val = minorUnits / Math.pow(10, decimals);
  return val.toFixed(decimals);
}

/**
 * Định dạng chuỗi giá trị (vd: "12.05") thành chuỗi hiển thị hoàn chỉnh (vd: "£12.05")
 */
export function formatPriceValue(valStr: string, config: PriceFieldConfig): string {
  const decimals = Math.max(0, config.decimalPlaces ?? 2);
  const clean = (valStr ?? '').toString().replace(/[^0-9.-]/g, '');
  const num = clean === '' ? 0 : parseFloat(clean);
  const formattedNumber = isNaN(num)
    ? (decimals > 0 ? (0).toFixed(decimals) : '0')
    : (decimals > 0 ? num.toFixed(decimals) : Math.round(num).toString());

  const sym = getMajorCurrency(config);

  switch (config.priceFormat) {
    case 'Currency+Value':
      return `${sym}${formattedNumber}`;
    case 'Value+Currency':
      return `${formattedNumber}${sym}`;
    case 'Value only':
      return formattedNumber;
    case 'Currency+Space+Value':
      return `${sym} ${formattedNumber}`;
    case 'Value+Space+Currency':
      return `${formattedNumber} ${sym}`;
    default:
      return `${sym}${formattedNumber}`;
  }
}

/**
 * Tạo chuỗi Preview cho Price
 */
export function formatPricePreview(config: PriceFieldConfig): string {
  return formatPriceValue(config.defaultText || '0', config);
}

/**
 * Tạo chuỗi HigherFmt cho CIFF XML
 * Ví dụ: '£'P'.'pp hoặc '€'P hoặc '$'P'.'pp
 */
export function buildHigherFmt(
  currencySymbol: string,
  decimalPlaces: number,
  formatType: PriceFormatType
): string {
  const sym = currencySymbol || '';
  const decimals = Math.max(0, decimalPlaces);
  const decPattern = decimals > 0 ? `'.'${'p'.repeat(decimals)}` : '';

  switch (formatType) {
    case 'Currency+Value':
      return sym ? `'${sym}'P${decPattern}` : `P${decPattern}`;
    case 'Value+Currency':
      return sym ? `P${decPattern}'${sym}'` : `P${decPattern}`;
    case 'Value only':
      return `P${decPattern}`;
    case 'Currency+Space+Value':
      return sym ? `'${sym} 'P${decPattern}` : `P${decPattern}`;
    case 'Value+Space+Currency':
      return sym ? `P${decPattern}' ${sym}'` : `P${decPattern}`;
    default:
      return sym ? `'${sym}'P${decPattern}` : `P${decPattern}`;
  }
}

/**
 * Phân tích cú pháp chuỗi HigherFmt trong CIFF XML thành các thuộc tính
 */
export function parseHigherFmt(higherFmt: string): {
  currencySymbol: string;
  decimalPlaces: number;
  priceFormat: PriceFormatType;
} {
  if (!higherFmt) {
    return {
      currencySymbol: '£',
      decimalPlaces: 2,
      priceFormat: 'Currency+Value'
    };
  }

  // Đếm số chữ cái 'p' sau dấu '.' (ví dụ: '.'pp hoặc .pp)
  const decMatch = higherFmt.match(/(?:'\.'|\.)(p+)/i);
  const decimalPlaces = decMatch ? decMatch[1].length : 0;

  // Trích xuất ký hiệu trong dấu nháy đơn trước hoặc sau P
  let currencySymbol = '';
  let priceFormat: PriceFormatType = 'Currency+Value';

  const prefixMatch = higherFmt.match(/^'([^']+)'\s*P/);
  const suffixMatch = higherFmt.match(/P(?:(?:'\.'|\.)p+)?'([^']+)'$/);

  if (prefixMatch) {
    const rawSym = prefixMatch[1];
    if (rawSym.endsWith(' ')) {
      currencySymbol = rawSym.trimEnd();
      priceFormat = 'Currency+Space+Value';
    } else {
      currencySymbol = rawSym;
      priceFormat = 'Currency+Value';
    }
  } else if (suffixMatch) {
    const rawSym = suffixMatch[1];
    if (rawSym.startsWith(' ')) {
      currencySymbol = rawSym.trimStart();
      priceFormat = 'Value+Space+Currency';
    } else {
      currencySymbol = rawSym;
      priceFormat = 'Value+Currency';
    }
  } else if (!higherFmt.includes("'")) {
    currencySymbol = '';
    priceFormat = 'Value only';
  }

  return {
    currencySymbol: currencySymbol || '£',
    decimalPlaces,
    priceFormat
  };
}
