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
  '$¢ (Dollar)': { label: '$¢ (Dollar)', major: '$', minor: '¢', defaultDecimals: 2 },
  '€¢ (Euro)': { label: '€¢ (Euro)', major: '€', minor: '¢', defaultDecimals: 2 },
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
  let sel = config.currencySelection;
  if (sel === '$c (Dollar)') sel = '$¢ (Dollar)';
  if (sel === '€c (Euro)') sel = '€¢ (Euro)';
  const preset = CURRENCY_PRESETS[sel];
  return preset ? preset.major : (config.customMajorCurrency || '£');
}

/**
 * Lấy dấu phân cách thập phân chuẩn CLARiSOFT theo ký hiệu tiền tệ:
 * - Euro (€): sử dụng dấu phẩy ',' (0x2C)
 * - Các loại tiền tệ khác (£, $, ¥, ...): sử dụng dấu chấm '.' (0x2E)
 */
export function getDecimalSeparator(currencySymbol: string): string {
  if (currencySymbol === '€') {
    return ',';
  }
  return '.';
}

/**
 * Chuyển chuỗi số thành dạng integer minor units (ví dụ: "12.05" hoặc "12,05" với 2 decimals -> 1205)
 */
export function priceToMinorUnits(valStr: string, decimalPlaces: number): number {
  if (!valStr || valStr.trim() === '') return 0;
  let clean = valStr.trim();
  if (clean.includes(',') && !clean.includes('.')) {
    clean = clean.replace(',', '.');
  } else {
    clean = clean.replace(/,/g, '');
  }
  clean = clean.replace(/[^0-9.-]/g, '');
  const num = parseFloat(clean);
  if (isNaN(num)) return 0;
  return Math.round(num * Math.pow(10, Math.max(0, decimalPlaces)));
}

/**
 * Chuyển integer minor units thành chuỗi hiển thị số thập phân (ví dụ: 1205 với 2 decimals -> "12.05" hoặc "12,05")
 */
export function minorUnitsToPrice(
  minorUnits: number,
  decimalPlaces: number,
  currencySymbol?: string
): string {
  const decimals = Math.max(0, decimalPlaces);
  if (decimals === 0) {
    return Math.round(minorUnits).toString();
  }
  const val = minorUnits / Math.pow(10, decimals);
  const formatted = val.toFixed(decimals);
  if (currencySymbol === '€') {
    return formatted.replace('.', ',');
  }
  return formatted;
}

/**
 * Định dạng chuỗi giá trị (vd: "12.05" hoặc "12,05") thành chuỗi hiển thị hoàn chỉnh (vd: "£12.05" hoặc "€12,05")
 */
export function formatPriceValue(valStr: string, config: PriceFieldConfig): string {
  const decimals = Math.max(0, config.decimalPlaces ?? 2);
  let clean = (valStr ?? '').toString().trim();
  if (clean.includes(',') && !clean.includes('.')) {
    clean = clean.replace(',', '.');
  } else {
    clean = clean.replace(/,/g, '');
  }
  clean = clean.replace(/[^0-9.-]/g, '');
  const num = clean === '' ? 0 : parseFloat(clean);
  let numStr = isNaN(num)
    ? (decimals > 0 ? (0).toFixed(decimals) : '0')
    : (decimals > 0 ? num.toFixed(decimals) : Math.round(num).toString());

  const sym = getMajorCurrency(config);
  const sep = getDecimalSeparator(sym);
  if (sep === ',' && decimals > 0) {
    numStr = numStr.replace('.', ',');
  }

  switch (config.priceFormat) {
    case 'Currency+Value':
      return `${sym}${numStr}`;
    case 'Value+Currency':
      return `${numStr}${sym}`;
    case 'Value only':
      return numStr;
    case 'Currency+Space+Value':
      return `${sym} ${numStr}`;
    case 'Value+Space+Currency':
      return `${numStr} ${sym}`;
    default:
      return `${sym}${numStr}`;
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
 * - Euro (€): sử dụng dấu phẩy, ví dụ: '€'P','pp
 * - Bảng Anh (£): ví dụ: '£'P'.'pp
 * - Đô la ($): ví dụ: '$'P'.'pp
 */
export function buildHigherFmt(
  currencySymbol: string,
  decimalPlaces: number,
  formatType: PriceFormatType
): string {
  const sym = currencySymbol || '';
  const decimals = Math.max(0, decimalPlaces);
  const sep = getDecimalSeparator(sym);
  const decPattern = decimals > 0 ? `'${sep}'${'p'.repeat(decimals)}` : '';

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
 * Hỗ trợ cả định dạng '.'pp và ','pp (Euro trong CLARiSOFT)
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

  // Đếm số chữ cái 'p' sau dấu '.' hoặc ',' (ví dụ: '.'pp hoặc ','pp hoặc .pp)
  const decMatch = higherFmt.match(/(?:'[.,]'|[.,])(p+)/i);
  const decimalPlaces = decMatch ? decMatch[1].length : 0;

  // Trích xuất ký hiệu trong dấu nháy đơn trước hoặc sau P
  let currencySymbol = '';
  let priceFormat: PriceFormatType = 'Currency+Value';

  const prefixMatch = higherFmt.match(/^'([^']+)'\s*P/);
  const suffixMatch = higherFmt.match(/P(?:(?:'[.,]'|[.,])p+)?'([^']+)'$/);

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

/**
 * Kiểm tra tính hợp lệ và ràng buộc cho cấu hình trường Price
 * - Giá trị Default phải nằm trong khoảng Minimum -> Maximum
 * - Minimum <= Maximum, Maximum >= Minimum
 * - Hỗ trợ cả dấu phẩy ',' và dấu chấm '.'
 */
export function validatePriceConfig(config: PriceFieldConfig): { valid: boolean; error?: string } {
  const isUserEntered = config.priceType === 'User Entered Text';

  let cleanDefault = (config.defaultText ?? '').toString().trim();
  if (cleanDefault.includes(',') && !cleanDefault.includes('.')) {
    cleanDefault = cleanDefault.replace(',', '.');
  } else {
    cleanDefault = cleanDefault.replace(/,/g, '');
  }
  cleanDefault = cleanDefault.replace(/[^0-9.-]/g, '');

  if (cleanDefault === '' || isNaN(parseFloat(cleanDefault))) {
    return { valid: false, error: 'Giá trị Default Text phải là một số hợp lệ.' };
  }
  const defaultVal = parseFloat(cleanDefault);

  if (!isUserEntered) {
    return { valid: true };
  }

  const hasMin = config.minPrice !== undefined && config.minPrice !== null && config.minPrice.trim() !== '';
  const hasMax = config.maxPrice !== undefined && config.maxPrice !== null && config.maxPrice.trim() !== '';

  let minVal: number | null = null;
  let maxVal: number | null = null;

  if (hasMin) {
    let cleanMin = config.minPrice!.trim();
    if (cleanMin.includes(',') && !cleanMin.includes('.')) {
      cleanMin = cleanMin.replace(',', '.');
    } else {
      cleanMin = cleanMin.replace(/,/g, '');
    }
    cleanMin = cleanMin.replace(/[^0-9.-]/g, '');
    if (cleanMin === '' || isNaN(parseFloat(cleanMin))) {
      return { valid: false, error: 'Minimum Price phải là một số hợp lệ.' };
    }
    minVal = parseFloat(cleanMin);
  }

  if (hasMax) {
    let cleanMax = config.maxPrice!.trim();
    if (cleanMax.includes(',') && !cleanMax.includes('.')) {
      cleanMax = cleanMax.replace(',', '.');
    } else {
      cleanMax = cleanMax.replace(/,/g, '');
    }
    cleanMax = cleanMax.replace(/[^0-9.-]/g, '');
    if (cleanMax === '' || isNaN(parseFloat(cleanMax))) {
      return { valid: false, error: 'Maximum Price phải là một số hợp lệ.' };
    }
    maxVal = parseFloat(cleanMax);
  }

  // Ràng buộc Minimum <= Maximum (và ngược lại Maximum >= Minimum)
  if (minVal !== null && maxVal !== null) {
    if (minVal > maxVal) {
      return {
        valid: false,
        error: `Minimum Price (${minVal}) phải nhỏ hơn hoặc bằng Maximum Price (${maxVal}).`
      };
    }
  }

  // Ràng buộc Default phải nằm trong khoảng Minimum -> Maximum
  if (minVal !== null && defaultVal < minVal) {
    return {
      valid: false,
      error: `Giá trị Default (${defaultVal}) phải lớn hơn hoặc bằng Minimum Price (${minVal}).`
    };
  }

  if (maxVal !== null && defaultVal > maxVal) {
    return {
      valid: false,
      error: `Giá trị Default (${defaultVal}) phải nhỏ hơn hoặc bằng Maximum Price (${maxVal}).`
    };
  }

  return { valid: true };
}
