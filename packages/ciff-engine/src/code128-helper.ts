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

export interface CijBarcodeFontInfo {
  fontName: string;
  heightDots: number;
  heightMm: number;
}

/**
 * Khoảng cách giữa đáy thanh vạch và đỉnh Human Readable text trên dòng máy CIJ luôn cố định là 2 dots (~0.85 mm)
 */
export const CIJ_BARCODE_GAP_DOTS = 2;

/**
 * Lấy font chữ Human Readable của mã vạch trên dòng máy in phun liên tục Videojet CIJ theo từng Magnification:
 * - 42.3%: Font 5-high (5 dots = 2.12 mm)
 * - 84.7%: Font 7-high (7 dots = 2.96 mm)
 * - 127.0%: Font 16-high (16 dots = 6.77 mm)
 * - 169.3%: Font 20-high (20 dots = 8.47 mm)
 * - 211.7%: Font 24-high (24 dots = 10.16 mm)
 */
export function getCijBarcodeHumanReadableFont(magPercent: number = 84.7): CijBarcodeFontInfo {
  if (magPercent <= 63.5) {
    return { fontName: '5-high', heightDots: 5, heightMm: 2.12 };
  } else if (magPercent <= 105.8) {
    return { fontName: '7-high', heightDots: 7, heightMm: 2.96 };
  } else if (magPercent <= 148.1) {
    return { fontName: '16-high', heightDots: 16, heightMm: 6.77 };
  } else if (magPercent <= 190.5) {
    return { fontName: '20-high', heightDots: 20, heightMm: 8.47 };
  } else {
    return { fontName: '24-high', heightDots: 24, heightMm: 10.16 };
  }
}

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
  isCij?: boolean;
}

/**
 * Khởi tạo cấu hình Code128 mặc định chuẩn Videojet CLARiSOFT
 */
export const CIJ_DOT_PITCH_MM = 25.4 / 60; // 0.4233333333333333 mm

export function getDefaultCode128Config(isCij: boolean = false): Code128Config {
  return {
    dataContent: 'Code128',
    barcodeType: 'Fixed Text',
    magPercent: isCij ? 84.7 : 25.0,
    barHeightMm: isCij ? 8.04 : 10.0, // Trên CIJ: 19 dots (~8.04mm) + 7-high font (7 dots ~2.96mm) = 26 dots (11.00mm)
    humanReadable: true,
    autoCheckDigit: true,
    bearerBars: false,
    bearerBox: false,
    hGauges: false,
    quietMargins: true,
    isCij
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
  quietMargins?: boolean,
  isCij?: boolean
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
          isCij
        }
      : configOrMagPercent || {};

  const isCijMode =
    config.isCij !== undefined
      ? !!config.isCij
      : isCij !== undefined
      ? !!isCij
      : CIJ_CODE128_MAGNIFICATIONS.some((m) => Math.abs(m - (config.magPercent ?? 0)) < 0.2);

  const content = text || 'Code128';
  const mag = (config.magPercent ?? (isCijMode ? 84.7 : 25.0)) / 100; // ví dụ 0.847 mm/module (CIJ) hoặc 0.25 mm/module
  const barHeight = config.barHeightMm ?? (isCijMode ? 8.04 : 10.0);
  const hasHR = config.humanReadable !== false;
  const hasQuiet = config.quietMargins !== false;
  const hasBearerBars = !isCijMode && !!config.bearerBars;
  const hasBearerBox = !isCijMode && !!config.bearerBox;
  const hasHGauges = !isCijMode && !!config.hGauges;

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
  if (isCijMode) {
    // Trên máy CIJ: Toàn bộ mã vạch (thanh vạch + human readable) phải có kích thước chính xác
    // theo từng dot nguyên vẹn, không bao giờ nằm trên nửa dot.
    const barHeightDots = Math.max(1, Math.round(barHeight / CIJ_DOT_PITCH_MM));
    let totalDots = barHeightDots;
    if (hasHR) {
      const effectiveMag = config.magPercent ?? 84.7;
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
