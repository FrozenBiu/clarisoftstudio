import { MergeFieldConfig } from './types';
import { getCijBarcodeHumanReadableFont, CIJ_BARCODE_GAP_DOTS } from './code128-helper';

/**
 * Danh sách tỷ lệ phóng đại chuẩn của ITF trong Videojet CLARiSOFT (bội số của 8.33%)
 */
export const ITF_MAGNIFICATION_PRESETS = [
  8.3, 16.6, 25.0, 33.3, 41.6, 50.0, 58.3, 66.6, 75.0, 83.3,
  91.6, 100.0, 108.3, 116.6, 125.0, 133.3, 141.6, 150.0, 158.3,
  166.6, 175.0, 183.3, 191.6, 200.0, 208.3
];

/**
 * Danh sách tỷ lệ phóng đại của ITF trên dòng máy in phun liên tục Videojet CIJ
 */
export const CIJ_ITF_MAGNIFICATIONS = [42.3, 84.6, 127.0];

/**
 * Danh sách tỷ lệ nét dày / nét mỏng (Thick Thin Ratio) của ITF trong CLARiSOFT
 */
export const ITF_THICK_THIN_RATIOS = [
  2.0, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 2.8, 2.9, 3.0
];

export type ItfHumanReadableStyle = 'No Formatting' | 'European (ITF14)' | 'US (ITF14)';

export interface ItfConfig {
  dataContent: string;
  barcodeType: 'Fixed Text' | 'Merge Field' | 'CLARiSOFT Database';
  magPercent: number; // Tỷ lệ phóng đại (%)
  thickThinRatio: number; // Tỷ lệ nét dày/mỏng (2.0 - 3.0, mặc định: 2.5)
  barHeightMm: number; // Chiều cao vạch (mm)
  humanReadable: boolean; // Hiển thị số người đọc được
  humanReadableStyle: ItfHumanReadableStyle; // Định dạng số hiển thị
  autoCheckDigit: boolean; // Tự tính check digit (mặc định: false trong ITF)
  bearerBars: boolean; // Khung thanh trên dưới (mặc định: true trong ITF)
  bearerBox: boolean; // Khung hộp chữ nhật
  hGauges: boolean; // Vạch chữ H ở lề
  quietMargins: boolean; // Vùng trống hai bên (mặc định: true)
  mergeConfig?: MergeFieldConfig;
  isCij?: boolean;
}

/**
 * Khởi tạo cấu hình ITF mặc định chuẩn Videojet CLARiSOFT (ITF-14)
 */
export function getDefaultItfConfig(): ItfConfig {
  return {
    dataContent: '05012345123455',
    barcodeType: 'Fixed Text',
    magPercent: 25.0,
    thickThinRatio: 2.5,
    barHeightMm: 10.0,
    humanReadable: true,
    humanReadableStyle: 'No Formatting',
    autoCheckDigit: false,
    bearerBars: true, // Mặc định trong bản gốc CLARiSOFT là bật BearerBars
    bearerBox: false,
    hGauges: false,
    quietMargins: true,
  };
}

/**
 * Tính toán Modulo 10 Check Digit cho ITF / ITF-14
 */
export function calculateItfCheckDigit(data: string): number {
  const digits = (data || '').replace(/\D/g, '');
  let sum = 0;
  let weight = 3;
  for (let i = digits.length - 1; i >= 0; i--) {
    sum += parseInt(digits[i], 10) * weight;
    weight = weight === 3 ? 1 : 3;
  }
  const rem = sum % 10;
  return rem === 0 ? 0 : 10 - rem;
}

/**
 * Định dạng chuỗi Human Readable cho ITF theo chuẩn CLARiSOFT
 * - No Formatting: 05012345123455
 * - European (ITF14): 050 12345 12345 5 (3 - 5 - 5 - 1)
 * - US (ITF14): 0 50 12345 12345 5 (1 - 2 - 5 - 5 - 1)
 */
export function formatItfHumanReadable(
  data: string,
  style?: ItfHumanReadableStyle
): string {
  const digits = (data || '').trim();
  if (digits.length === 14) {
    if (style === 'European (ITF14)' || (style as string) === 'European') {
      return `${digits.slice(0, 3)} ${digits.slice(3, 8)} ${digits.slice(8, 13)} ${digits.slice(13)}`;
    }
    if (style === 'US (ITF14)' || (style as string) === 'US') {
      return `${digits.slice(0, 1)} ${digits.slice(1, 3)} ${digits.slice(3, 8)} ${digits.slice(8, 13)} ${digits.slice(13)}`;
    }
  }
  return digits;
}

/**
 * Tính toán kích thước Width / Height tính theo mm cho ITF chuẩn Videojet CLARiSOFT
 * - symbolWidthMm: Chiều rộng phần vạch mã vạch (không tính viền lề ngoài) = 41.58mm (ở mag 25%, 14 số)
 * - widthMm: Chiều rộng tổng thể bao gồm khung Bearer Bars / Quiet Margins = 46.42mm (ở mag 25%, 14 số)
 */
export function calculateItfBounds(
  text: string,
  configOrMagPercent?: Partial<ItfConfig> | number,
  barHeightMm?: number,
  humanReadable?: boolean,
  bearerBars?: boolean,
  bearerBox?: boolean,
  hGauges?: boolean,
  quietMargins?: boolean,
  thickThinRatio?: number,
  isCij?: boolean
): { widthMm: number; heightMm: number; symbolWidthMm: number } {
  const config: Partial<ItfConfig> & { isCij?: boolean } =
    typeof configOrMagPercent === 'number'
      ? {
          magPercent: configOrMagPercent,
          barHeightMm,
          humanReadable,
          bearerBars,
          bearerBox,
          hGauges,
          quietMargins,
          thickThinRatio,
          isCij
        }
      : configOrMagPercent || {};

  const isCijMode =
    config.isCij !== undefined
      ? !!config.isCij
      : isCij !== undefined
      ? !!isCij
      : CIJ_ITF_MAGNIFICATIONS.some((m) => Math.abs(m - (config.magPercent ?? 0)) < 0.2);

  const content = (text || '05012345123455').replace(/\D/g, '') || '05012345123455';
  const magPercent = config.magPercent ?? (isCijMode ? 84.7 : 25.0);
  const ratio = config.thickThinRatio ?? 2.5;
  const barHeight = config.barHeightMm ?? 10.0;
  const hasHR = config.humanReadable !== false;
  const hasBearerBars = !isCijMode && (config.bearerBars !== undefined ? !!config.bearerBars : true);
  const hasBearerBox = !isCijMode && !!config.bearerBox;
  const hasHGauges = !isCijMode && !!config.hGauges;
  const hasQuiet = config.quietMargins !== false || hasBearerBars || hasBearerBox || hasHGauges;

  // ITF mã hóa theo từng cặp 2 chữ số (interleaved)
  // Nếu số ký tự lẻ, bù thêm '0' ở đầu để thành cặp
  const numDigits = content.length % 2 === 0 ? content.length : content.length + 1;
  const numPairs = numDigits / 2;

  // Mỗi cặp số gồm 5 thanh vạch (2 dày, 3 mỏng) và 5 khoảng trắng (2 dày, 3 mỏng)
  // Tổng số narrow units mỗi cặp = (2*R + 3) + (2*R + 3) = 4*R + 6
  const pairUnits = 4 * ratio + 6;
  const startUnits = 4;
  const stopUnits = ratio + 2;
  const symbolUnits = startUnits + (numPairs * pairUnits) + stopUnits;

  // Chiều rộng chuẩn của CLARiSOFT trên Canvas và file CIFF: ở 25.0% mag và ratio 2.5, 14 số ITF = 41.58mm
  const unitMm = (41.58 / 120.5) * (magPercent / 25.0) * (ratio / 2.5);
  const widthMm = Math.round(symbolUnits * unitMm * 100) / 100;

  // Chiều cao: barHeight + human readable (theo font CIJ tương ứng hoặc 1.58mm cho DataFlex)
  let heightMm = barHeight;
  if (isCijMode) {
    const CIJ_DOT_PITCH_MM = 25.4 / 60;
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
    widthMm,
    heightMm,
    symbolWidthMm: widthMm,
  };
}
