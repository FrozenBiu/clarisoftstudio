import { MergeFieldConfig, UserEnteredConfig } from './types';

/**
 * Danh sách kích thước Module chuẩn của PDF417 trong Videojet CLARiSOFT (bội số của 1/12 mm)
 */
export const PDF417_MODULE_SIZES = [
  0.08, 0.17, 0.25, 0.33, 0.42, 0.50, 0.58, 0.67, 0.75, 0.83, 0.92,
  1.00, 1.08, 1.17, 1.25, 1.33, 1.42, 1.50, 1.58, 1.67, 1.75, 1.83, 1.92, 2.00
];

export type Pdf417ErrorCorrectionLevel = 'Auto' | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
export type Pdf417Type = 'Normal' | 'Truncated';

export interface Pdf417Config {
  dataContent: string;
  barcodeType: 'Fixed Text' | 'User Entered Text' | 'Merge Field' | 'CLARiSOFT Database';
  pdf417Type: Pdf417Type;
  columns: number; // 1..30 (Mặc định: 4)
  rows: number; // Số hàng tối đa 3..90 (Mặc định: 20)
  rowHeightMm: number; // Chiều cao hàng (mm) (Mặc định: 5 hoặc 3)
  moduleSizeMm: number; // Kích thước module (mm) (Mặc định: 0.33)
  errorCorrectionLevel: Pdf417ErrorCorrectionLevel; // Mặc định: 'Auto' hoặc 0
  userEnteredConfig?: UserEnteredConfig;
  mergeConfig?: MergeFieldConfig;
}

/**
 * Khởi tạo cấu hình PDF417 mặc định chuẩn Videojet CLARiSOFT
 */
export function getDefaultPdf417Config(): Pdf417Config {
  return {
    dataContent: 'PDF417',
    barcodeType: 'Fixed Text',
    pdf417Type: 'Normal',
    columns: 4,
    rows: 20,
    rowHeightMm: 5,
    moduleSizeMm: 0.33,
    errorCorrectionLevel: 'Auto',
  };
}

/**
 * Chuyển đổi giá trị ModuleSize hiển thị sang đơn vị mm chính xác
 */
export function getPdf417ExactModuleMm(moduleSizeMm: number): number {
  const index = PDF417_MODULE_SIZES.findIndex(m => Math.abs(m - moduleSizeMm) < 0.02);
  if (index >= 0) {
    return (index + 1) / 12.0;
  }
  return moduleSizeMm;
}

/**
 * Tính số lượng codeword sửa lỗi ứng với level
 */
export function getPdf417ErrorCorrectionCodewords(level: Pdf417ErrorCorrectionLevel, dataLength: number = 6): number {
  if (level === 'Auto') {
    if (dataLength <= 40) return 4; // level 1
    if (dataLength <= 160) return 8; // level 2
    if (dataLength <= 320) return 16; // level 3
    if (dataLength <= 863) return 32; // level 4
    return 64; // level 5
  }
  const numericLevel = Number(level);
  if (numericLevel <= 0) return 2;
  return Math.pow(2, numericLevel + 1);
}

/**
 * Tính toán kích thước Width / Height tính theo mm cho PDF417 chuẩn Videojet CLARiSOFT
 */
export function calculatePdf417Bounds(
  text: string,
  configOrColumns?: Partial<Pdf417Config> | number,
  rows?: number,
  rowHeightMm?: number,
  moduleSizeMm?: number,
  pdf417Type?: Pdf417Type,
  errorCorrectionLevel?: Pdf417ErrorCorrectionLevel
): { widthMm: number; heightMm: number; columns: number; actualRows: number; neededRows: number } {
  const config: Partial<Pdf417Config> =
    typeof configOrColumns === 'number'
      ? {
          columns: configOrColumns,
          rows,
          rowHeightMm,
          moduleSizeMm,
          pdf417Type,
          errorCorrectionLevel,
        }
      : configOrColumns || {};

  const content = text || config.dataContent || 'PDF417';
  const columns = Math.max(1, Math.min(30, config.columns ?? 4));
  const maxRows = Math.max(3, Math.min(90, config.rows ?? 20));
  const rowHeight = config.rowHeightMm ?? 5;
  const modSize = config.moduleSizeMm ?? 0.33;
  const isTruncated = config.pdf417Type === 'Truncated';
  const ecLevel = config.errorCorrectionLevel ?? 'Auto';

  // Số lượng module theo chiều ngang:
  // Normal: Start pattern (17) + Left row indicator (17) + Columns * 17 + Right row indicator (17) + Stop pattern (18)
  // = 17 * (Columns + 4) + 1
  // Truncated: Start pattern (17) + Left row indicator (17) + Columns * 17 + Stop bar (1)
  // = 17 * (Columns + 2) + 1
  const symbolModules = isTruncated
    ? 17 * (columns + 2) + 1
    : 17 * (columns + 4) + 1;

  const exactModMm = getPdf417ExactModuleMm(modSize);
  const widthMm = Math.round(symbolModules * exactModMm * 100) / 100;

  // Tính toán số hàng (actualRows) theo thuật toán reverse-engineered từ CLARiSOFT (CLCSBarcodeField.dll):
  // - Khi ErrorCorrectionLevel = 'Auto': sử dụng bảng phân bổ codeword theo dải độ dài
  // - Khi ErrorCorrectionLevel số (0..8): tổng codeword tối thiểu là 12 (khiến cols=2 -> 6 rows, cols=4 -> 3 rows)
  // - Truncated và Normal PDF417 dùng chung công thức codeword và số hàng; Truncated có minRows = 4 theo chuẩn ISO/IEC 15438 & CLARiSOFT (Normal minRows = 3)
  const minRows = isTruncated ? 4 : 3;
  let neededRows: number;
  if (ecLevel === 'Auto') {
    let ecCodewords = 8;
    if (content.length > 320) ecCodewords = 32;
    else if (content.length > 160) ecCodewords = 16;
    else if (content.length > 40) ecCodewords = 12;

    const dataCodewords = Math.ceil(content.length / 2.0) + 2;
    const totalCodewords = dataCodewords + ecCodewords + 4;
    const baseRows = Math.ceil(totalCodewords / columns);
    neededRows = Math.max(minRows, baseRows);
  } else {
    const ecNum = Number(ecLevel);
    const ecCodewords = ecNum <= 0 ? 2 : Math.pow(2, ecNum + 1);
    const len = content.length;
    let base: number;
    if (len <= 6) {
      base = 12;
    } else if (len <= 11) {
      base = 17;
    } else if (len <= 18) {
      base = 18;
    } else {
      base = 18 + Math.ceil((len - 18) * 0.67);
    }
    const totalCodewords = Math.max(12, base + (ecCodewords - 2));
    const normalRows = Math.ceil(totalCodewords / columns);
    neededRows = Math.max(minRows, normalRows);
  }
  const actualRows = Math.min(maxRows, neededRows);

  const rowHeightRatio = (rowHeight * 2) / 3;
  const rowHeightMmValue = rowHeightRatio * exactModMm;
  const heightMm = Math.round(actualRows * rowHeightMmValue * 100) / 100;

  return {
    widthMm,
    heightMm,
    columns,
    actualRows,
    neededRows: Math.min(90, neededRows)
  };
}
