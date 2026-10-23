import {
  CounterFieldConfig,
  CounterSubPartConfig,
  TextField,
  CiffField
} from './types';

/**
 * Kiểm tra xem một field có phải là Counter Field hay không
 */
export function isCounterField(field: CiffField | null | undefined): boolean {
  if (!field) return false;
  if (field.type !== 'TEXT_FIXED' && field.type !== 'TEXT_VARIABLE') return false;
  const tf = field as TextField;
  return (
    tf.fieldType === 'counter' ||
    !!tf.counterConfig ||
    tf.variableConfig?.source === 'COUNTER'
  );
}

/**
 * Khởi tạo cấu hình Counter mặc định chuẩn Videojet CLARiSOFT
 */
export function getDefaultCounterConfig(): CounterFieldConfig {
  return {
    counterType: 'Numeric',
    printsPerValue: 1,
    restartOnRollover: true,
    parentCounterName: 'No Parent Counter',
    startValueMode: 'Default Value',
    promptMessage: '',
    promptWith: 'Blank Value',
    globalCounterId: 'None',
    encryption: 'None',
    numericPart: {
      partType: 'Numeric',
      digitsOrChars: 4,
      pad: true,
      padMode: 'Pad with leading zeros',
      padChar: '0',
      startVal: '0',
      endVal: '9999',
      stepSize: 1
    },
    alphaPart: {
      partType: 'Alpha',
      digitsOrChars: 2,
      pad: true,
      padMode: 'Pad with leading zeros',
      padChar: 'A',
      startVal: 'A',
      endVal: 'ZZ',
      stepSize: 1,
      caseAllowed: 'Upper Case'
    },
    incrementAlphaBeforeNumeric: true
  };
}

/**
 * Định dạng giá trị hiển thị ban đầu cho một SubPart (Numeric hoặc Alpha)
 */
export function formatSingleCounterPartValue(part: CounterSubPartConfig): string {
  const digits = Math.max(1, part.digitsOrChars || 1);
  const rawStart = part.startVal !== undefined && part.startVal !== null ? String(part.startVal) : '';

  if (part.partType === 'Numeric') {
    if (!part.pad || part.padMode === 'No Padding') {
      return rawStart || '0';
    }
    const padChar = part.padMode === 'Pad with leading spaces' ? ' ' : '0';
    return rawStart.padStart(digits, padChar);
  } else {
    // Alpha
    if (!part.pad) {
      return rawStart || (part.caseAllowed === 'Lower Case' ? 'a' : 'A');
    }
    const padChar = part.padChar || (part.caseAllowed === 'Lower Case' ? 'a' : 'A');
    return rawStart.padStart(digits, padChar);
  }
}

/**
 * Tính toán giá trị khởi đầu đầy đủ cho toàn bộ bộ đếm (dùng cho CalcData và Default text)
 */
export function formatCounterInitialValue(config: CounterFieldConfig): string {
  const numVal = formatSingleCounterPartValue(config.numericPart);
  const alphaVal = formatSingleCounterPartValue(config.alphaPart);

  switch (config.counterType) {
    case 'Numeric':
    case 'Global Numeric':
      return numVal;
    case 'Alpha':
      return alphaVal;
    case 'Alpha-Numeric':
      return `${alphaVal}${numVal}`;
    case 'Numeric-Alpha':
      return `${numVal}${alphaVal}`;
    default:
      return numVal;
  }
}

/**
 * Tính giá trị kế tiếp của một chuỗi Alpha theo stepSize và bảng ký tự
 */
function incrementAlpha(val: string, step: number, isLower: boolean): string {
  const base = isLower ? 'a'.charCodeAt(0) : 'A'.charCodeAt(0);
  const chars = val.split('');
  let carry = step;

  for (let i = chars.length - 1; i >= 0 && carry > 0; i--) {
    const code = chars[i].charCodeAt(0) - base;
    const nextCode = code + carry;
    chars[i] = String.fromCharCode(base + (nextCode % 26));
    carry = Math.floor(nextCode / 26);
  }
  return chars.join('');
}

/**
 * Sinh chuỗi xem trước (Preview) chuẩn như trên hộp thoại CLARiSOFT gốc
 * Ví dụ:
 *  - Numeric: "0000,0001,...,9999"
 *  - Alpha: "AA,AB,...,ZZ"
 *  - Alpha-Numeric: "AA0000,AB0000,...,ZZ0000,AA0001,AB0001,...,ZZ9999"
 */
export function formatCounterPreview(config: CounterFieldConfig): string {
  const numPart = config.numericPart;
  const alphaPart = config.alphaPart;

  const formatNum = (v: number): string => {
    const s = String(v);
    if (!numPart.pad || numPart.padMode === 'No Padding') return s;
    const padChar = numPart.padMode === 'Pad with leading spaces' ? ' ' : '0';
    return s.padStart(numPart.digitsOrChars, padChar);
  };

  const formatAlpha = (raw: string): string => {
    if (!alphaPart.pad) return raw;
    const pChar = alphaPart.padChar || (alphaPart.caseAllowed === 'Lower Case' ? 'a' : 'A');
    return raw.padStart(alphaPart.digitsOrChars, pChar);
  };

  if (config.counterType === 'Numeric' || config.counterType === 'Global Numeric') {
    const startNum = parseInt(numPart.startVal, 10) || 0;
    const endNum = parseInt(numPart.endVal, 10) || Math.pow(10, numPart.digitsOrChars) - 1;
    const step = Math.max(1, numPart.stepSize || 1);

    const v1 = formatNum(startNum);
    const v2 = formatNum(Math.min(endNum, startNum + step));
    const vEnd = formatNum(endNum);

    if (startNum >= endNum) return v1;
    if (startNum + step >= endNum) return `${v1},${vEnd}`;
    return `${v1},${v2},...,${vEnd}`;
  }

  if (config.counterType === 'Alpha') {
    const isLower = alphaPart.caseAllowed === 'Lower Case';
    const v1 = formatAlpha(alphaPart.startVal);
    const step = Math.max(1, alphaPart.stepSize || 1);
    const v2 = formatAlpha(incrementAlpha(v1, step, isLower));
    const vEnd = formatAlpha(alphaPart.endVal);

    if (v1 === vEnd) return v1;
    return `${v1},${v2},...,${vEnd}`;
  }

  if (config.counterType === 'Alpha-Numeric') {
    const isLower = alphaPart.caseAllowed === 'Lower Case';
    const startNum = parseInt(numPart.startVal, 10) || 0;
    const endNum = parseInt(numPart.endVal, 10) || Math.pow(10, numPart.digitsOrChars) - 1;
    const step = Math.max(1, alphaPart.stepSize || 1);

    const a1 = formatAlpha(alphaPart.startVal);
    const a2 = formatAlpha(incrementAlpha(a1, step, isLower));
    const aEnd = formatAlpha(alphaPart.endVal);

    const n1 = formatNum(startNum);
    const nEnd = formatNum(endNum);

    if (config.incrementAlphaBeforeNumeric) {
      // Alpha tăng trước Numeric: AA0000, AB0000, ..., ZZ0000, AA0001, ..., ZZ9999
      return `${a1}${n1},${a2}${n1},...,${aEnd}${n1},${a1}${formatNum(startNum + 1)},...,${aEnd}${nEnd}`;
    } else {
      // Numeric tăng trước Alpha: AA0000, AA0001, ..., AA9999, AB0000, ..., ZZ9999
      return `${a1}${n1},${a1}${formatNum(startNum + 1)},...,${a1}${nEnd},${a2}${n1},...,${aEnd}${nEnd}`;
    }
  }

  if (config.counterType === 'Numeric-Alpha') {
    const isLower = alphaPart.caseAllowed === 'Lower Case';
    const startNum = parseInt(numPart.startVal, 10) || 0;
    const endNum = parseInt(numPart.endVal, 10) || Math.pow(10, numPart.digitsOrChars) - 1;
    const step = Math.max(1, alphaPart.stepSize || 1);

    const a1 = formatAlpha(alphaPart.startVal);
    const a2 = formatAlpha(incrementAlpha(a1, step, isLower));
    const aEnd = formatAlpha(alphaPart.endVal);

    const n1 = formatNum(startNum);
    const nEnd = formatNum(endNum);

    if (config.incrementAlphaBeforeNumeric) {
      // Alpha tăng trước: 0000AA, 0000AB, ..., 0000ZZ, 0001AA, ..., 9999ZZ
      return `${n1}${a1},${n1}${a2},...,${n1}${aEnd},${formatNum(startNum + 1)}${a1},...,${nEnd}${aEnd}`;
    } else {
      // Numeric tăng trước: 0000AA, 0001AA, ..., 9999AA, 0000AB, ..., 9999ZZ
      return `${n1}${a1},${formatNum(startNum + 1)}${a1},...,${nEnd}${a1},${n1}${a2},...,${nEnd}${aEnd}`;
    }
  }

  return formatCounterInitialValue(config);
}

/**
 * Kiểm tra tính hợp lệ và bắt lỗi chi tiết các thông số của bộ Counter
 */
export function validateCounterConfig(config: CounterFieldConfig): { valid: boolean; error?: string } {
  // 1. Kiểm tra Prints per Counter Value
  if (!config.printsPerValue || config.printsPerValue < 1) {
    return { valid: false, error: 'Prints per Counter Value phải là số nguyên lớn hơn hoặc bằng 1.' };
  }

  const isNumeric =
    config.counterType === 'Numeric' ||
    config.counterType === 'Global Numeric' ||
    config.counterType === 'Alpha-Numeric' ||
    config.counterType === 'Numeric-Alpha';

  const isAlpha =
    config.counterType === 'Alpha' ||
    config.counterType === 'Alpha-Numeric' ||
    config.counterType === 'Numeric-Alpha';

  // 2. Ràng buộc phần Numeric
  if (isNumeric) {
    const n = config.numericPart.digitsOrChars;
    if (!n || n < 1 || n > 9) {
      return { valid: false, error: 'Number of Digits phải nằm trong khoảng từ 1 đến 9.' };
    }

    const maxAllowed = Math.pow(10, n) - 1;
    const startValNum = parseInt(config.numericPart.startVal, 10);
    const endValNum = parseInt(config.numericPart.endVal, 10);

    if (isNaN(startValNum) || startValNum < 0) {
      return { valid: false, error: 'Start Value của phần số phải là số nguyên không âm.' };
    }
    if (isNaN(endValNum)) {
      return { valid: false, error: 'End Value của phần số không được để trống.' };
    }
    if (endValNum > maxAllowed) {
      return {
        valid: false,
        error: `End Value (${endValNum}) vượt quá giá trị tối đa cho phép (${maxAllowed}) với ${n} chữ số.`
      };
    }
    if (startValNum >= endValNum) {
      return { valid: false, error: 'Start Value phải nhỏ hơn End Value trong phần Numeric.' };
    }

    const step = config.numericPart.stepSize;
    if (!step || step < 1) {
      return { valid: false, error: 'Step Size của phần số phải là số nguyên lớn hơn hoặc bằng 1.' };
    }
    if (step > (endValNum - startValNum)) {
      return { valid: false, error: 'Step Size không được lớn hơn khoảng cách giữa Start Value và End Value.' };
    }
  }

  // 3. Ràng buộc phần Alpha
  if (isAlpha) {
    const m = config.alphaPart.digitsOrChars;
    if (!m || m < 1 || m > 6) {
      return { valid: false, error: 'Number of Characters phải nằm trong khoảng từ 1 đến 6.' };
    }

    const isLower = config.alphaPart.caseAllowed === 'Lower Case';
    const regex = isLower ? /^[a-z]+$/ : /^[A-Z]+$/;
    const caseName = isLower ? 'chữ thường (a-z)' : 'chữ hoa (A-Z)';

    const sVal = (config.alphaPart.startVal || '').trim();
    const eVal = (config.alphaPart.endVal || '').trim();

    if (!sVal) {
      return { valid: false, error: 'Start Value của phần Alpha không được để trống.' };
    }
    if (!eVal) {
      return { valid: false, error: 'End Value của phần Alpha không được để trống.' };
    }
    if (!regex.test(sVal)) {
      return { valid: false, error: `Start Value chỉ được chứa các ký tự ${caseName}.` };
    }
    if (!regex.test(eVal)) {
      return { valid: false, error: `End Value chỉ được chứa các ký tự ${caseName}.` };
    }
    if (sVal.length > m) {
      return { valid: false, error: `Độ dài Start Value (${sVal.length}) vượt quá Number of Characters (${m}).` };
    }
    if (eVal.length > m) {
      return { valid: false, error: `Độ dài End Value (${eVal.length}) vượt quá Number of Characters (${m}).` };
    }
    if (sVal.localeCompare(eVal) >= 0) {
      return { valid: false, error: 'Start Value phải đứng trước End Value theo thứ tự bảng chữ cái.' };
    }

    if (config.alphaPart.pad) {
      const pChar = config.alphaPart.padChar;
      if (!pChar || pChar.length !== 1 || !regex.test(pChar)) {
        return { valid: false, error: `Pad Character phải là đúng 1 ký tự thuộc bảng ${caseName}.` };
      }
    }

    const step = config.alphaPart.stepSize;
    if (!step || step < 1) {
      return { valid: false, error: 'Step Size của phần Alpha phải lớn hơn hoặc bằng 1.' };
    }
  }

  // 4. Ràng buộc Prompt Message khi Prompt for Value
  if (config.startValueMode === 'Prompt for Value') {
    if (!config.promptMessage || !config.promptMessage.trim()) {
      return { valid: false, error: 'Vui lòng nhập Prompt Message khi chọn Prompt for Value.' };
    }
  }

  return { valid: true };
}
