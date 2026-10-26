import { BarcodeField, MergeFieldConfig } from './types';

/**
 * Danh sách tỷ lệ phóng đại chuẩn của Code128 trong Videojet CLARiSOFT (bội số của 8.33%)
 */
export const CODE128_MAGNIFICATION_PRESETS = [
  8.3, 16.7, 25.0, 33.3, 41.7, 50.0, 58.3, 66.7, 75.0, 83.3,
  91.7, 100.0, 108.3, 116.7, 125.0, 133.3, 141.7, 150.0, 158.3,
  166.7, 175.0, 183.3, 191.7, 200.0, 208.3
];

/**
 * Danh sách tỷ lệ phóng đại của Code128 trên dòng máy in phun liên tục Videojet CIJ (VJ1880, VJ1860, VJ15x0, VJ16x0)
 */
export const CIJ_CODE128_MAGNIFICATIONS = [42.3, 84.7, 127.0, 169.3, 211.7];

export interface Code128Config {
  dataContent: string;
  barcodeType: 'Fixed Text' | 'Merge Field' | 'CLARiSOFT Database';
  magPercent: number; // Tỷ lệ phóng đại (%)
  barHeightMm: number; // Chiều cao vạch (mm)
  humanReadable: boolean; // Hiển thị số người đọc được
  autoCheckDigit: boolean; // Tự tính check digit
  bearerBars: boolean; // Khung thanh trên dưới
  bearerBox: boolean; // Khung hộp chữ nhật
  hGauges: boolean; // Vạch chữ H ở lề
  quietMargins: boolean; // Vùng trống hai bên
  mergeConfig?: MergeFieldConfig;
}

/**
 * Khởi tạo cấu hình Code128 mặc định chuẩn Videojet CLARiSOFT
 */
export function getDefaultCode128Config(): Code128Config {
  return {
    dataContent: 'Code128',
    barcodeType: 'Fixed Text',
    magPercent: 25.0,
    barHeightMm: 10.0,
    humanReadable: true,
    autoCheckDigit: true,
    bearerBars: false,
    bearerBox: false,
    hGauges: false,
    quietMargins: true
  };
}

/**
 * Tính toán kích thước Width / Height tính theo mm cho Code128
 */
export function calculateCode128Bounds(
  text: string,
  configOrMagPercent?: Partial<Code128Config> | number,
  barHeightMm?: number,
  humanReadable?: boolean,
  bearerBars?: boolean,
  bearerBox?: boolean,
  hGauges?: boolean,
  quietMargins?: boolean
): { widthMm: number; heightMm: number } {
  const config: Partial<Code128Config> =
    typeof configOrMagPercent === 'number'
      ? {
          magPercent: configOrMagPercent,
          barHeightMm,
          humanReadable,
          bearerBars,
          bearerBox,
          hGauges,
          quietMargins,
        }
      : configOrMagPercent || {};

  const content = text || 'Code128';
  const mag = (config.magPercent ?? 25.0) / 100; // ví dụ 0.25 mm/module
  const barHeight = config.barHeightMm ?? 10.0;
  const hasHR = config.humanReadable !== false;
  const hasQuiet = config.quietMargins !== false;
  const hasBearerBars = !!config.bearerBars;
  const hasBearerBox = !!config.bearerBox;
  const hasHGauges = !!config.hGauges;

  // Code128: 1 ký tự = 11 modules. Start(11), Checksum(11), Stop(13).
  // Ước lượng số module dữ liệu (Code B/C): xấp xỉ content.length * 11 + 35
  const symbolModules = Math.max(35, content.length * 11 + 35);
  let totalModules = symbolModules;

  if (hasQuiet || hasBearerBars || hasBearerBox || hasHGauges) {
    // 10 modules quiet margin mỗi bên = 20 modules
    totalModules += 20;
  }

  let widthMm = totalModules * mag;

  // Khung Bearer Box thêm viền bao ngoài
  if (hasBearerBox) {
    widthMm += mag * 5;
  }
  // H-Gauges thêm khoảng lề bên
  if (hasHGauges) {
    widthMm += mag * 8;
  }

  let heightMm = barHeight;
  if (hasHR) {
    // Human readable text tăng thêm khoảng 1.58 mm
    heightMm += 1.58;
  }


  return {
    widthMm: Math.round(widthMm * 100) / 100,
    heightMm: Math.round(heightMm * 100) / 100
  };
}
