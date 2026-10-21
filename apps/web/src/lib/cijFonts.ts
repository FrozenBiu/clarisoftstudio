export interface CijFontItem {
  name: string;
  dots: number;
}

export const CIJ_FONTS: CijFontItem[] = [
  // 5 Dots
  { name: '5 high International', dots: 5 },
  { name: '5 high International Narrow', dots: 5 },
  { name: '5 high Chinese', dots: 5 },
  { name: '5 high Traditional Chinese', dots: 5 },
  { name: '5 high Tower', dots: 5 },
  { name: '5 high European', dots: 5 },
  { name: '5 high Arabic', dots: 5 },
  { name: '5 high Asian', dots: 5 },
  { name: '5 high Japanese', dots: 5 },
  { name: '5 high Korean', dots: 5 },
  { name: '5 High Speed FH', dots: 5 },
  { name: '5 High Speed FH (West)', dots: 5 },
  { name: '5 Narrow FH', dots: 5 },
  { name: '5 FH (Caps)', dots: 5 },

  // 6 Dots
  { name: '6 High Speed FH', dots: 6 },
  { name: '6 High Speed FH (West)', dots: 6 },
  { name: '6 Narrow FH', dots: 6 },

  // 7 Dots
  { name: '7 high International', dots: 7 },
  { name: '7 high International Narrow', dots: 7 },
  { name: '7 high Chinese', dots: 7 },
  { name: '7 high Traditional Chinese', dots: 7 },
  { name: '7 high Tower', dots: 7 },
  { name: '7 high European', dots: 7 },
  { name: '7 high Arabic', dots: 7 },
  { name: '7 high Asian', dots: 7 },
  { name: '7 high Japanese', dots: 7 },
  { name: '7 high Korean', dots: 7 },
  { name: '7 High Speed FH', dots: 7 },
  { name: '7 High Speed FH (West)', dots: 7 },
  { name: '7 Narrow FH', dots: 7 },
  { name: '7 OCR-A', dots: 7 },
  { name: '7 OCR-B', dots: 7 },
  { name: '7 Standard FH', dots: 7 },
  { name: '7 FH (Caps)', dots: 7 },

  // 8 Dots
  { name: '8 High Speed FH', dots: 8 },
  { name: '8 High Speed FH (West)', dots: 8 },
  { name: '8 Standard FH', dots: 8 },

  // 9 Dots
  { name: '9 high International', dots: 9 },
  { name: '9 high Chinese', dots: 9 },
  { name: '9 high Chinese Narrow', dots: 9 },
  { name: '9 high Traditional Chinese', dots: 9 },
  { name: '9 high European', dots: 9 },
  { name: '9 high Arabic', dots: 9 },
  { name: '9 high Asian', dots: 9 },
  { name: '9 high Japanese', dots: 9 },
  { name: '9 high Korean', dots: 9 },
  { name: '9 High Speed FH', dots: 9 },
  { name: '9 High Speed FH (West)', dots: 9 },
  { name: '9 High Speed', dots: 9 },
  { name: '9 Standard FH', dots: 9 },
  { name: '9 Standard', dots: 9 },

  // 10 Dots
  { name: '10 high Japanese', dots: 10 },

  // 12 Dots
  { name: '12 high International', dots: 12 },
  { name: '12 high Chinese', dots: 12 },
  { name: '12 high Traditional Chinese', dots: 12 },
  { name: '12 high European', dots: 12 },
  { name: '12 high Arabic', dots: 12 },
  { name: '12 high Asian', dots: 12 },
  { name: '12 high Japanese', dots: 12 },
  { name: '12 high Korean', dots: 12 },
  { name: '12 High Speed FH', dots: 12 },
  { name: '12 Standard FH', dots: 12 },
  { name: '12 Standard', dots: 12 },

  // 15 Dots
  { name: '15 High Speed', dots: 15 },
  { name: '15 High Speed FH', dots: 15 },

  // 16 Dots
  { name: '16 high International', dots: 16 },
  { name: '16 high Chinese', dots: 16 },
  { name: '16 high Traditional Chinese', dots: 16 },
  { name: '16 high European', dots: 16 },
  { name: '16 high Arabic', dots: 16 },
  { name: '16 high Asian', dots: 16 },
  { name: '16 high Japanese', dots: 16 },
  { name: '16 high Korean', dots: 16 },
  { name: '16 OCR-A', dots: 16 },
  { name: '16 OCR-B', dots: 16 },
  { name: '16 Standard FH', dots: 16 },
  { name: '16 Standard', dots: 16 },
  { name: '16 FH (Caps)', dots: 16 },

  // 18 Dots
  { name: '18 Standard FH', dots: 18 },
  { name: '18 Standard', dots: 18 },

  // 21 Dots
  { name: '21 Standard FH', dots: 21 },
  { name: '21 Standard', dots: 21 },

  // 23 Dots
  { name: '23 High Speed FH', dots: 23 },

  // 24 Dots
  { name: '24 high International', dots: 24 },
  { name: '24 high Chinese', dots: 24 },
  { name: '24 high Traditional Chinese', dots: 24 },
  { name: '24 high European', dots: 24 },
  { name: '24 high Arabic', dots: 24 },
  { name: '24 high Asian', dots: 24 },
  { name: '24 high Japanese', dots: 24 },
  { name: '24 high Korean', dots: 24 },

  // 25 Dots
  { name: '25 Standard FH', dots: 25 },
  { name: '25 Standard', dots: 25 },

  // 32 Dots
  { name: '32 High Speed FH', dots: 32 },

  // 34 Dots
  { name: '34 high International', dots: 34 },
  { name: '34 high Chinese', dots: 34 },
  { name: '34 high Traditional Chinese', dots: 34 },
  { name: '34 high European', dots: 34 },
  { name: '34 high Arabic', dots: 34 },
  { name: '34 high Asian', dots: 34 },
  { name: '34 high Japanese', dots: 34 },
  { name: '34 high Korean', dots: 34 },
  { name: '34 Standard FH', dots: 34 },
  { name: '34 Standard', dots: 34 },
];

export function getCijFontByName(fontName?: string): CijFontItem {
  if (!fontName) return CIJ_FONTS[0];
  const found = CIJ_FONTS.find(f => f.name.toLowerCase() === fontName.toLowerCase());
  if (found) return found;

  // Cố gắng phân tích số dot từ tiền tố nếu không tìm thấy chính xác
  const match = fontName.match(/^(\d+)/);
  if (match) {
    return { name: fontName, dots: parseInt(match[1]) || 5 };
  }
  return CIJ_FONTS[0];
}

export function calculateCijTextBounds(content: string, fontName?: string): { widthMm: number; heightMm: number; dots: number } {
  const fontItem = getCijFontByName(fontName);
  const dots = fontItem.dots;

  // Chiều cao chuẩn theo số dot ma trận Videojet CIJ
  let heightMm: number;
  switch (dots) {
    case 5: heightMm = 2.12; break;
    case 6: heightMm = 2.54; break;
    case 7: heightMm = 2.96; break;
    case 8: heightMm = 3.39; break;
    case 9: heightMm = 3.81; break;
    case 10: heightMm = 4.23; break;
    case 12: heightMm = 5.08; break;
    case 15: heightMm = 6.35; break;
    case 16: heightMm = 6.77; break;
    case 18: heightMm = 7.62; break;
    case 21: heightMm = 8.89; break;
    case 23: heightMm = 9.74; break;
    case 24: heightMm = 10.16; break;
    case 25: heightMm = 10.58; break;
    case 32: heightMm = 13.55; break;
    case 34: heightMm = 14.39; break;
    default: heightMm = Number((dots * 0.423).toFixed(2));
  }

  // Chiều rộng ôm khít theo từng ký tự (tỷ lệ font ma trận ~0.70x chiều cao)
  const len = Math.max(1, content ? content.length : 1);
  const charWidthMm = heightMm * 0.70;
  const widthMm = Number((len * charWidthMm).toFixed(2));

  return { widthMm, heightMm, dots };
}

let measureCanvas: HTMLCanvasElement | null = null;
let measureCtx: CanvasRenderingContext2D | null = null;

function getMeasureContext(): CanvasRenderingContext2D | null {
  if (typeof document !== 'undefined') {
    if (!measureCtx) {
      measureCanvas = document.createElement('canvas');
      measureCtx = measureCanvas.getContext('2d');
    }
    return measureCtx;
  }
  return null;
}

/**
 * Đo chiều rộng chính xác của chuỗi văn bản theo mili-mét (mm)
 */
export function measureTextWidthMm(
  text: string,
  fontFace: string = 'Arial',
  fontSizePt: number = 11,
  bold: boolean = false
): number {
  if (!text) return 1;
  const ctx = getMeasureContext();
  if (ctx) {
    // 1 pt = 96 / 72 px trên màn hình CSS chuẩn (1.33333 px)
    const px = fontSizePt * (96 / 72);
    ctx.font = `${bold ? 'bold ' : 'normal '}${px}px "${fontFace}", Arial, sans-serif`;
    const metrics = ctx.measureText(text);
    // 1 px = 25.4 / 96 mm
    const widthMm = metrics.width * (25.4 / 96);
    return Number(widthMm.toFixed(2));
  }

  // Fallback nếu không có canvas DOM
  const mmPerPt = 25.4 / 72;
  const isCourier = fontFace?.toLowerCase().includes('courier');
  const factor = isCourier ? 0.60 : (bold ? 0.50 : 0.488);
  const len = Math.max(1, text.length);
  return Number((len * fontSizePt * mmPerPt * factor).toFixed(2));
}

/**
 * Tính toán kích thước ôm sát (bounds) cho cả máy in CIJ và máy in TrueType (DataFlex, TIJ, Laser)
 */
export function calculateFieldTextBounds(
  content: string,
  fontFace?: string,
  fontSizePtOrDots?: number,
  isCij?: boolean,
  bold: boolean = false,
  widthPercentage: number = 100
): { widthMm: number; heightMm: number; dots?: number } {
  const scale = (widthPercentage && widthPercentage > 0 ? widthPercentage : 100) / 100;

  if (isCij) {
    const cijBounds = calculateCijTextBounds(content, fontFace);
    return {
      ...cijBounds,
      widthMm: Math.max(1, Number((cijBounds.widthMm * scale).toFixed(2)))
    };
  }

  // Đối với máy TrueType (DataFlex 6330, TT, Laser...)
  const pt = fontSizePtOrDots && fontSizePtOrDots > 0 ? fontSizePtOrDots : 11;
  const mmPerPt = 25.4 / 72;
  // Tỷ lệ 1.147 chuẩn xác với phần mềm gốc CLARiSOFT (20pt -> 8.09mm)
  const heightMm = Number((pt * mmPerPt * 1.147).toFixed(2));

  const baseWidthMm = measureTextWidthMm(content, fontFace || 'Arial', pt, bold);
  const widthMm = Number((baseWidthMm * scale).toFixed(2));

  return {
    widthMm: Math.max(1, widthMm),
    heightMm: Math.max(0.8, heightMm),
    dots: Math.round(pt * (200 / 72))
  };
}
