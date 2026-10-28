import bwipjs from 'bwip-js';
import { Gs1Helper, formatItfHumanReadable, ItfHumanReadableStyle, getCijBarcodeHumanReadableFont, CIJ_BARCODE_GAP_DOTS } from '@claritysoft/ciff-engine';
import { renderCijDotMatrixText } from './cijDotMatrixFont';

export interface BarcodeRenderOptions {
  height?: number;
  mag?: number;
  magPercent?: number;
  barHeightMm?: number;
  widthMm?: number;
  heightMm?: number;
  includetext?: boolean;
  textyoffset?: number;
  bearerBars?: boolean;
  bearerBox?: boolean;
  hGauges?: boolean;
  quietMargins?: boolean;
  thickThinRatio?: number;
  humanReadableStyle?: ItfHumanReadableStyle;
  columns?: number;
  rows?: number;
  rowHeightMm?: number;
  eclevel?: number | string;
  moduleSizeMm?: number;
  truncated?: boolean;
  gs1DatabarType?: 'GS1 DataBar Expanded' | 'GS1 DataBar Expanded Stacked' | 'RSSExpanded' | 'RSSExpandedStacked';
  maxSegments?: number;
  compositeRequired?: boolean;
  compositeBarcodeData?: string;
  isCij?: boolean;
}

let ocrbFontLoaded = false;

export async function ensureOcrbFontLoaded(): Promise<void> {
  if (ocrbFontLoaded || typeof window === 'undefined' || !document?.fonts) {
    return;
  }
  try {
    const hasFont = Array.from(document.fonts).some(f => f.family === 'OCRB');
    if (!hasFont) {
      try {
        const fontFace = new FontFace('OCRB', 'url(/fonts/Ocrb.ttf)');
        const loadedFace = await fontFace.load();
        document.fonts.add(loadedFace);
      } catch {
        try {
          const fontFaceRel = new FontFace('OCRB', 'url(./fonts/Ocrb.ttf)');
          const loadedFaceRel = await fontFaceRel.load();
          document.fonts.add(loadedFaceRel);
        } catch {}
      }
    }
    await document.fonts.load('16px "OCRB"');
    await document.fonts.ready;
    ocrbFontLoaded = true;
  } catch (e) {
    console.warn('ensureOcrbFontLoaded warning:', e);
  }
}

export async function renderBarcodeDataUrl(
  symbology: string,
  text: string,
  options?: BarcodeRenderOptions
): Promise<string> {
  await ensureOcrbFontLoaded();

  const bcidMap: Record<string, string> = {
    Code128: 'code128',
    EAN128: 'gs1-128',
    Code39: 'code39',
    EAN13: 'ean13',
    EAN8: 'ean8',
    UPCA: 'upca',
    UPCE: 'upce',
    ITF: 'interleaved2of5',
    DataMatrix: 'datamatrix',
    QR: 'qrcode',
    PDF417: 'pdf417',
    GS1_DATABAR_EXPANDED: 'databarexpanded',
    RSSExpanded: 'databarexpanded',
    RSSExpandedStacked: 'databarexpandedstacked'
  };

  const bcid = bcidMap[symbology] || (symbology === 'EAN128' ? 'gs1-128' : 'code128');
  let formattedText = text || (symbology === 'EAN128' ? '(01)05012345123455' : 'Code128');
  if (bcid === 'ean13') {
    formattedText = Gs1Helper.ensureEan13(formattedText);
  }

  const canvas = document.createElement('canvas');

  // XỬ LÝ RIÊNG CHO CODE128 / EAN128 (GS1-128) CÓ SBS ĐỂ ĐẢM BẢO CHÍNH XÁC TỪNG DOT VÀ SÁT MÉP
  if (bcid === 'code128' || bcid === 'gs1-128') {
    try {
      const raw = (bwipjs as any).raw({ bcid, text: formattedText });
      if (raw && raw[0] && Array.isArray(raw[0].sbs)) {
        const sbs: number[] = raw[0].sbs;
        const symbolModules = sbs.reduce((a, b) => a + b, 0);

        const isEan128 = (bcid === 'gs1-128');
        const hasQuiet = options?.quietMargins !== false || options?.bearerBars || options?.bearerBox || options?.hGauges;
        const quietModules = hasQuiet ? 10 : 0;
        const bearerBoxModules = (!isEan128 && options?.bearerBox) ? 2 : 0;
        const hGaugeModules = (!isEan128 && options?.hGauges) ? 4 : 0;

        const totalModules = symbolModules + (quietModules * 2) + (bearerBoxModules * 2) + (hGaugeModules * 2);

        // modulePx: Chọn độ phân giải sắc nét tương ứng với magPercent
        const magPercent = options?.magPercent || 25.0;
        const isCij = options?.isCij !== undefined
          ? !!options.isCij
          : (magPercent === 42.3 || magPercent === 84.6 || magPercent === 84.7 || magPercent === 127.0 || magPercent === 169.3 || magPercent === 211.7);

        const CIJ_DOT_PITCH_MM = 25.4 / 60; // 0.4233333 mm
        const dotsPerModule = isCij ? Math.max(1, Math.round(magPercent / 42.3333)) : 1;
        // Đảm bảo modulePx chia hết cho dotsPerModule để mỗi dot là số nguyên pixel
        const baseModulePx = Math.max(3, Math.round((magPercent / 8.3333) * 2));
        const modulePx = isCij ? Math.max(dotsPerModule * 2, Math.round(baseModulePx / dotsPerModule) * dotsPerModule) : baseModulePx;
        const dotPx = isCij ? (modulePx / dotsPerModule) : modulePx;

        const canvasWidth = totalModules * modulePx;

        // Chiều cao vạch
        const barHeightMm = options?.barHeightMm || (isCij ? 8.04 : 6.0);
        let barsHeightPx: number;
        let textHeightPx: number;

        const hasText = options?.includetext !== false;
        const cijFont = getCijBarcodeHumanReadableFont(magPercent);

        if (isCij) {
          // Trên dòng CIJ: Bar Height và Text Height đều tính chính xác theo số dot ma trận nguyên vẹn
          const barHeightDots = Math.max(1, Math.round(barHeightMm / CIJ_DOT_PITCH_MM));
          barsHeightPx = Math.round(barHeightDots * dotPx);
          textHeightPx = hasText ? Math.round(cijFont.heightDots * dotPx) : 0;
        } else {
          const magMm = magPercent / 100; // ví dụ 0.25 mm/module
          barsHeightPx = Math.round((barHeightMm / magMm) * modulePx);
          const hrHeightMm = 1.58;
          textHeightPx = hasText ? Math.round((hrHeightMm / magMm) * modulePx) : 0;
        }

        // Độ dày viền Bearer
        const hasBearer = !isCij && !!(options?.bearerBars || options?.bearerBox);
        const borderThicknessPx = hasBearer
          ? Math.max(3, Math.round(modulePx * 1.5))
          : 0;

        // Khoảng cách chuẩn giữa vạch và chữ trên CIJ: 2 dots
        const gapPx = (isCij && hasText) ? Math.round(CIJ_BARCODE_GAP_DOTS * dotPx) : 0;

        // Chiều cao canvas chuẩn xác 100% theo CLARiSOFT: barsHeightPx + gapPx + textHeightPx
        const canvasHeight = barsHeightPx + gapPx + textHeightPx;

        canvas.width = canvasWidth;
        canvas.height = canvasHeight;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          // 1. Nền trong suốt chuẩn CLARiSOFT
          ctx.clearRect(0, 0, canvasWidth, canvasHeight);

          // 2. Vị trí bắt đầu của thanh vạch
          const startX = (bearerBoxModules + hGaugeModules + quietModules) * modulePx;
          const startY = hasBearer ? borderThicknessPx : 0;
          const actualBarsHeightPx = hasBearer ? Math.max(1, barsHeightPx - borderThicknessPx * 2) : barsHeightPx;

          // 3. Vẽ từng thanh vạch đen
          let curX = startX;
          for (let i = 0; i < sbs.length; i++) {
            const modCount = sbs[i];
            const w = modCount * modulePx;
            const isBar = (i % 2 === 0);
            if (isBar) {
              ctx.fillStyle = '#000000';
              ctx.fillRect(curX, startY, w, actualBarsHeightPx);
            }
            curX += w;
          }

          // 4. Vẽ Human Readable Text (chuẩn xác: cách vạch 2 dots gap trên CIJ và dùng font ma trận chấm sắc nét)
          if (hasText) {
            const textY = barsHeightPx + gapPx;
            const textCenterX = startX + (symbolModules * modulePx) / 2;

            if (isCij) {
              // Font ma trận chấm (Dot Matrix Bitmap Font) chuẩn của Videojet CIJ
              renderCijDotMatrixText(
                ctx,
                formattedText,
                textCenterX,
                textY,
                dotPx,
                cijFont.heightDots,
                '#000000'
              );
            } else {
              const textCenterY = textY + (textHeightPx / 2);
              ctx.fillStyle = '#000000';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              const fontSize = Math.max(12, Math.round(textHeightPx * 0.72));
              ctx.font = `normal ${fontSize}px "OCRB", "OCRB_V8", "OCR-B", "OCR-B 10 Pitch BT", "Lucida Console", "Courier New", Consolas, monospace`;
              try {
                (ctx as any).letterSpacing = `${Math.max(1, Math.round(modulePx * 0.7))}px`;
              } catch {}
              ctx.fillText(formattedText, textCenterX, textCenterY);
            }
          }

          // 5. Vẽ Bearer Bars (2 thanh ngang ở đỉnh và đáy của barsHeightPx)
          if (options?.bearerBars) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, canvasWidth, borderThicknessPx);
            ctx.fillRect(0, barsHeightPx - borderThicknessPx, canvasWidth, borderThicknessPx);
          }

          // 6. Vẽ Bearer Box (khung hộp khép kín ôm trọn barsHeightPx, text nằm phía dưới)
          if (options?.bearerBox) {
            ctx.fillStyle = '#000000';
            // Viền trên
            ctx.fillRect(0, 0, canvasWidth, borderThicknessPx);
            // Viền dưới
            ctx.fillRect(0, barsHeightPx - borderThicknessPx, canvasWidth, borderThicknessPx);
            // Viền trái
            ctx.fillRect(0, 0, borderThicknessPx, barsHeightPx);
            // Viền phải
            ctx.fillRect(canvasWidth - borderThicknessPx, 0, borderThicknessPx, barsHeightPx);
          }

          // 7. Vẽ H-Gauges
          if (options?.hGauges) {
            ctx.fillStyle = '#000000';
            ctx.strokeStyle = '#000000';
            ctx.lineWidth = Math.max(2, Math.round(modulePx * 0.8));
            const hW = Math.max(6, Math.round(modulePx * 2.5));
            const hTop = startY + 2;
            const hBot = startY + actualBarsHeightPx - 2;
            const hMid = (hTop + hBot) / 2;

            // H bên trái
            const leftX = Math.round(startX / 3);
            ctx.beginPath();
            ctx.moveTo(leftX, hTop);
            ctx.lineTo(leftX, hBot);
            ctx.moveTo(leftX + hW, hTop);
            ctx.lineTo(leftX + hW, hBot);
            ctx.moveTo(leftX, hMid);
            ctx.lineTo(leftX + hW, hMid);
            ctx.stroke();

            // H bên phải
            const rightX = canvasWidth - Math.round(startX / 3) - hW;
            ctx.beginPath();
            ctx.moveTo(rightX, hTop);
            ctx.lineTo(rightX, hBot);
            ctx.moveTo(rightX + hW, hTop);
            ctx.lineTo(rightX + hW, hBot);
            ctx.moveTo(rightX, hMid);
            ctx.lineTo(rightX + hW, hMid);
            ctx.stroke();
          }

          return canvas.toDataURL('image/png');
        }
      }
    } catch (e) {
      console.warn('Code128 raw renderer fallback:', e);
    }
  }

  // XỬ LÝ RIÊNG CHO ITF (INTERLEAVED 2 OF 5) CHUẨN XÁC TỶ LỆ DÀY/MỎNG VÀ KHUNG BEARER
  if (symbology === 'ITF' || bcid === 'interleaved2of5') {
    try {
      const cleanDigits = (text || '05012345123455').replace(/\D/g, '') || '05012345123455';
      const digits = cleanDigits.length % 2 === 0 ? cleanDigits : '0' + cleanDigits;
      
      const ratio = options?.thickThinRatio ?? 2.5;
      const magPercent = options?.magPercent ?? 25.0;
      const modulePx = Math.max(2, Math.round((magPercent / 8.3333) * 2));
      const widePx = Math.round(modulePx * ratio);

      // ITF Patterns (0: narrow, 1: wide)
      const ITF_PATTERNS: Record<string, number[]> = {
        '0': [0, 0, 1, 1, 0],
        '1': [1, 0, 0, 0, 1],
        '2': [0, 1, 0, 0, 1],
        '3': [1, 1, 0, 0, 0],
        '4': [0, 0, 1, 0, 1],
        '5': [1, 0, 1, 0, 0],
        '6': [0, 1, 1, 0, 0],
        '7': [0, 0, 0, 1, 1],
        '8': [1, 0, 0, 1, 0],
        '9': [0, 1, 0, 1, 0],
      };

      // Xây dựng mảng các thanh vạch và khoảng trắng: [isBar: boolean, widthPx: number]
      const elements: { isBar: boolean; width: number }[] = [];

      // Start pattern: bar (narrow), space (narrow), bar (narrow), space (narrow)
      elements.push({ isBar: true, width: modulePx });
      elements.push({ isBar: false, width: modulePx });
      elements.push({ isBar: true, width: modulePx });
      elements.push({ isBar: false, width: modulePx });

      // Pairs
      for (let i = 0; i < digits.length; i += 2) {
        const barPat = ITF_PATTERNS[digits[i]] || ITF_PATTERNS['0'];
        const spacePat = ITF_PATTERNS[digits[i + 1]] || ITF_PATTERNS['0'];
        for (let j = 0; j < 5; j++) {
          elements.push({ isBar: true, width: barPat[j] ? widePx : modulePx });
          elements.push({ isBar: false, width: spacePat[j] ? widePx : modulePx });
        }
      }

      // Stop pattern: bar (wide), space (narrow), bar (narrow)
      elements.push({ isBar: true, width: widePx });
      elements.push({ isBar: false, width: modulePx });
      elements.push({ isBar: true, width: modulePx });

      const symbolWidthPx = elements.reduce((acc, el) => acc + el.width, 0);

      const hasBearerBars = options?.bearerBars !== false;
      const hasBearerBox = !!options?.bearerBox;
      const hasHGauges = !!options?.hGauges;
      const hasQuiet = options?.quietMargins !== false || hasBearerBars || hasBearerBox || hasHGauges;

      // Chuẩn CLARiSOFT: ở mag 25%, tổng chiều rộng field trên canvas là 41.58mm
      // Vạch mã vạch ở giữa chiếm ~28.82mm, viền Quiet Margin/Bearer Bar hai bên chiếm ~6.38mm mỗi bên
      const quietPx = (hasBearerBars || hasQuiet) ? Math.round(symbolWidthPx * (6.38 / 28.82)) : 0;
      const bearerBoxPx = hasBearerBox ? Math.round(symbolWidthPx * (0.8 / 28.82)) : 0;
      const hGaugePx = hasHGauges ? Math.round(symbolWidthPx * (0.7 / 28.82)) : 0;

      const canvasWidth = symbolWidthPx + (quietPx * 2) + (bearerBoxPx * 2) + (hGaugePx * 2);

      const isCij = options?.isCij !== undefined
        ? !!options.isCij
        : (magPercent === 42.3 || magPercent === 84.6 || magPercent === 84.7 || magPercent === 127.0);

      const cijFont = getCijBarcodeHumanReadableFont(magPercent);
      const barHeightMm = options?.barHeightMm || 10.0;
      const hasText = options?.includetext !== false;
      const textHeightMm = hasText ? (isCij ? cijFont.heightMm : 1.58) : 0;
      const gapMm = (isCij && hasText) ? Number((CIJ_BARCODE_GAP_DOTS * (25.4 / 60)).toFixed(2)) : 0;
      const totalHeightMm = barHeightMm + gapMm + textHeightMm;

      // Chiều cao canvas tỷ lệ chuẩn theo mm so với canvasWidth (41.58mm ở 25% mag)
      const totalWidthMm = 41.58 * ((options?.magPercent || 25.0) / 25.0);
      const canvasHeight = Math.round(canvasWidth * (totalHeightMm / totalWidthMm));
      const barsHeightPx = Math.round(canvasWidth * (barHeightMm / totalWidthMm));
      const gapPx = (isCij && hasText) ? Math.round(canvasWidth * (gapMm / totalWidthMm)) : 0;
      const textHeightPx = canvasHeight - barsHeightPx - gapPx;

      const borderThicknessPx = (hasBearerBars || hasBearerBox)
        ? Math.max(3, Math.round(canvasHeight * 0.08))
        : 0;

      canvas.width = canvasWidth;
      canvas.height = canvasHeight;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Nền trong suốt chuẩn CLARiSOFT
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);

        const startX = bearerBoxPx + hGaugePx + quietPx;
        const startY = (hasBearerBars || hasBearerBox) ? borderThicknessPx : 0;
        const actualBarsHeightPx = (hasBearerBars || hasBearerBox)
          ? Math.max(1, barsHeightPx - borderThicknessPx * 2)
          : barsHeightPx;

        // Vẽ các thanh vạch đen
        let curX = startX;
        for (const el of elements) {
          if (el.isBar) {
            ctx.fillStyle = '#000000';
            ctx.fillRect(curX, startY, el.width, actualBarsHeightPx);
          }
          curX += el.width;
        }

        // Vẽ Human Readable Text
        if (hasText) {
          const displayString = formatItfHumanReadable(cleanDigits, options?.humanReadableStyle);
          const textY = barsHeightPx + gapPx;
          const textCenterX = startX + (symbolWidthPx / 2);

          if (isCij) {
            const dotPx = textHeightPx / cijFont.heightDots;
            renderCijDotMatrixText(
              ctx,
              displayString,
              textCenterX,
              textY,
              dotPx,
              cijFont.heightDots,
              '#000000'
            );
          } else {
            const textCenterY = textY + (textHeightPx / 2);
            ctx.fillStyle = '#000000';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const fontSize = Math.max(12, Math.round(textHeightPx * 0.72));
            ctx.font = `normal ${fontSize}px "OCRB", "OCRB_V8", "OCR-B", "OCR-B 10 Pitch BT", "Lucida Console", "Courier New", Consolas, monospace`;
            try {
              (ctx as any).letterSpacing = `${Math.max(1, Math.round(modulePx * 0.7))}px`;
            } catch {}
            ctx.fillText(displayString, textCenterX, textCenterY);
          }
        }

        // Vẽ Bearer Bars (2 thanh ngang ở đỉnh và đáy của barsHeightPx)
        if (hasBearerBars && !hasBearerBox) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, canvasWidth, borderThicknessPx);
          ctx.fillRect(0, barsHeightPx - borderThicknessPx, canvasWidth, borderThicknessPx);
        }

        // Vẽ Bearer Box (khung hộp khép kín)
        if (hasBearerBox) {
          ctx.fillStyle = '#000000';
          ctx.fillRect(0, 0, canvasWidth, borderThicknessPx);
          ctx.fillRect(0, barsHeightPx - borderThicknessPx, canvasWidth, borderThicknessPx);
          ctx.fillRect(0, 0, borderThicknessPx, barsHeightPx);
          ctx.fillRect(canvasWidth - borderThicknessPx, 0, borderThicknessPx, barsHeightPx);
        }

        // Vẽ H-Gauges
        if (hasHGauges) {
          ctx.fillStyle = '#000000';
          ctx.strokeStyle = '#000000';
          ctx.lineWidth = Math.max(2, Math.round(modulePx * 0.8));
          const hW = Math.max(6, Math.round(modulePx * 2.5));
          const hTop = startY + 2;
          const hBot = startY + actualBarsHeightPx - 2;
          const hMid = (hTop + hBot) / 2;

          const leftX = Math.round(startX / 3);
          ctx.beginPath();
          ctx.moveTo(leftX, hTop);
          ctx.lineTo(leftX, hBot);
          ctx.moveTo(leftX + hW, hTop);
          ctx.lineTo(leftX + hW, hBot);
          ctx.moveTo(leftX, hMid);
          ctx.lineTo(leftX + hW, hMid);
          ctx.stroke();

          const rightX = canvasWidth - Math.round(startX / 3) - hW;
          ctx.beginPath();
          ctx.moveTo(rightX, hTop);
          ctx.lineTo(rightX, hBot);
          ctx.moveTo(rightX + hW, hTop);
          ctx.lineTo(rightX + hW, hBot);
          ctx.moveTo(rightX, hMid);
          ctx.lineTo(rightX + hW, hMid);
          ctx.stroke();
        }

        return canvas.toDataURL('image/png');
      }
    } catch (e) {
      console.warn('ITF renderer error, falling back:', e);
    }
  }

  // XỬ LÝ RIÊNG CHO PDF417 VỚI COLUMNS, ROWS, ERROR CORRECTION VÀ TRUNCATED
  if (bcid === 'pdf417') {
    try {
      const cols = options?.columns ?? 4;
      const rows = options?.rows ?? 20;
      const rh = options?.rowHeightMm ?? options?.barHeightMm ?? 5;
      const rowheight = Math.max(1, Math.round((rh * 2) / 3));
      const isTrunc = !!options?.truncated;

      const bwipOpts: any = {
        bcid: 'pdf417',
        text: formattedText || 'PDF417',
        scale: 2,
        columns: cols,
        rows: rows,
        rowheight: rowheight,
        truncated: isTrunc,
        monochrome: true,
        paddingwidth: 0,
        paddingheight: 0,
      };

      if (options?.eclevel !== undefined && options.eclevel !== 'Auto') {
        const ec = Number(options.eclevel);
        if (!isNaN(ec) && ec >= 0 && ec <= 8) {
          bwipOpts.eclevel = ec;
        }
      }

      bwipjs.toCanvas(canvas, bwipOpts);
      return canvas.toDataURL('image/png');
    } catch (e) {
      console.warn('PDF417 renderer error, falling back:', e);
    }
  }

  // XỬ LÝ RIÊNG CHO GS1 DATABAR EXPANDED / STACKED & COMPOSITE
  const isGs1Databar =
    symbology === 'GS1_DATABAR_EXPANDED' ||
    symbology === 'RSSExpanded' ||
    symbology === 'RSSExpandedStacked';
  if (isGs1Databar) {
    try {
      const isStacked =
        options?.gs1DatabarType === 'GS1 DataBar Expanded Stacked' ||
        options?.gs1DatabarType === 'RSSExpandedStacked' ||
        symbology === 'RSSExpandedStacked';
      const hasComposite = !!options?.compositeRequired;
      let compText = options?.compositeBarcodeData || '';
      if (hasComposite && !compText) {
        compText = '(10)12312312asdaszzxczxc';
      }

      let databarBcid = isStacked ? 'databarexpandedstacked' : 'databarexpanded';
      if (hasComposite) {
        databarBcid = isStacked
          ? 'databarexpandedstackedcomposite'
          : 'databarexpandedcomposite';
      }

      let inputText = formattedText || '(01)05012345123455';
      if (hasComposite && compText) {
        inputText = `${inputText}|${compText}`;
      }

      const mag = options?.magPercent ?? 50.5;
      const scale = 4; // Độ phân giải siêu cao (300 DPI chuẩn đầu in DataFlex)
      const segments = options?.maxSegments || 10;

      const bwipOpts: any = {
        bcid: databarBcid,
        text: inputText,
        scale,
        includetext: false,
        textxalign: 'center',
        paddingwidth: 0,
        paddingheight: 0,
        monochrome: true,
        dontlint: true
      };

      if (isStacked) {
        bwipOpts.segments = segments;
      }

      const barcodeCanvas = document.createElement('canvas');
      bwipjs.toCanvas(barcodeCanvas, bwipOpts);

      // XỬ LÝ ĐẶC THÙ CHO COMPOSITE 2D (MicroPDF417 CC-A/B) CHUẨN VIDEOJET CLARiSOFT:
      // Mặc định BWIPP tự động thêm lề padding trái (cclpad) để căn giữa cụm Composite Component.
      // Tuy nhiên trong Videojet CLARiSOFT gốc, cụm Composite luôn được CĂN LỀ TRÁI (Left-aligned),
      // xuất phát từ module đầu tiên gióng thẳng hàng với đỉnh của vạch mã vạch Linear.
      if (hasComposite) {
        try {
          const bctx = barcodeCanvas.getContext('2d');
          if (bctx) {
            const w = barcodeCanvas.width;
            const h = barcodeCanvas.height;
            const imgData = bctx.getImageData(0, 0, w, h);
            const data = imgData.data;

            // Tìm độ lệch firstBlackX (padding trái do BWIPP tạo ra)
            let firstBlackX = -1;
            let lastBlackX = -1;
            let startY = 0;
            for (let y = 0; y < Math.min(25, h); y++) {
              for (let x = 0; x < w; x++) {
                const idx = (y * w + x) * 4;
                if (data[idx + 3] > 100 && data[idx] < 100) {
                  if (firstBlackX === -1 || x < firstBlackX) firstBlackX = x;
                  if (x > lastBlackX) lastBlackX = x;
                }
              }
              if (firstBlackX !== -1) {
                startY = y;
                break;
              }
            }

            if (firstBlackX > 10) {
              const shiftX = firstBlackX;
              const ccWidth = lastBlackX - firstBlackX + 1;

              // Tìm chiều cao của vùng CC (các hàng có minX xấp xỉ shiftX)
              let ccBottomY = startY;
              for (let y = startY; y < Math.min(Math.round(h * 0.35), h); y++) {
                let rowMinX = -1;
                for (let x = 0; x < w; x++) {
                  const idx = (y * w + x) * 4;
                  if (data[idx + 3] > 100 && data[idx] < 100) {
                    rowMinX = x;
                    break;
                  }
                }
                if (rowMinX !== -1 && rowMinX >= shiftX - 8) {
                  ccBottomY = y + 1;
                } else if (rowMinX !== -1 && rowMinX < shiftX - 8) {
                  // Đã sang hàng separator hoặc linear barcode
                  break;
                }
              }

              const ccHeight = ccBottomY;
              if (ccHeight > 0 && ccWidth > 0) {
                // Ước tính kích thước 1 module theo pixel
                const approxModulePx = Math.max(1, Math.round(shiftX / 51));
                const destX = approxModulePx; // module 1 thẳng hàng với Linear Barcode
                const totalCleanWidth = destX + ccWidth;

                // Lấy ImageData của vùng CC
                const ccData = bctx.getImageData(shiftX, 0, ccWidth, ccHeight);

                // Xoá dải CC từ y = 0 đến ccHeight thành trong suốt
                bctx.clearRect(0, 0, w, ccHeight);

                // Vẽ lại CC căn lề trái tại destX
                bctx.putImageData(ccData, destX, 0);

                // Đối với hàng separator ngay bên dưới CC (chiều cao khoảng 1 module)
                // Ta cũng xoá sạch phần sau totalCleanWidth thành trong suốt
                const sepHeight = Math.max(1, approxModulePx);
                bctx.clearRect(totalCleanWidth, ccHeight, w - totalCleanWidth, sepHeight);
              }
            }
          }
        } catch (e) {
          console.warn('Could not align composite component to left:', e);
        }
      }

      const hasText = options?.includetext !== false;
      if (!hasText) {
        return barcodeCanvas.toDataURL('image/png');
      }

      // Kích thước thực tế mm từ field
      const widthMm = options?.widthMm || 38.67;
      const heightMm = options?.heightMm || 7.50;

      // Chiều cao chữ theo chuẩn CLARiSOFT: 2.74mm tại 75.7% mag (đồng bộ với calculateGs1DatabarBounds)
      let hrHeightMm = Math.round((mag / 101.0) * 3.66 * 100) / 100;
      if (Math.abs(mag - 50.5) < 0.5) hrHeightMm = 1.83;
      else if (Math.abs(mag - 75.7) < 0.5) hrHeightMm = 2.74;
      else if (Math.abs(mag - 101.0) < 0.5) hrHeightMm = 3.66;

      const barsHeightMm = Math.max(1, heightMm - hrHeightMm);

      // Giữ nguyên 100% pixel gốc của vạch barcode để không bị co dãn nhòe cạnh
      const barsHeightPx = barcodeCanvas.height;
      const textHeightPx = Math.max(20, Math.round(barsHeightPx * (hrHeightMm / barsHeightMm)));

      canvas.width = barcodeCanvas.width;
      canvas.height = barsHeightPx + textHeightPx;

      const ctx = canvas.getContext('2d');
      if (ctx) {
        // Nền trong suốt chuẩn CLARiSOFT
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Vẽ vạch barcode 1-to-1 pixel hoàn hảo không bị nén co dãn
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(barcodeCanvas, 0, 0, canvas.width, barsHeightPx);

        // Chuỗi chữ hiển thị chuẩn GS1 CLARiSOFT: liền mạch không có khoảng cách thừa: (01)05012345123455
        let rawText = (formattedText || '').split('|')[0] || '(01)05012345123455';
        if (!rawText.includes('(') && rawText.startsWith('01') && rawText.length >= 16) {
          rawText = `(01)${rawText.slice(2)}`;
        }
        const displayText = rawText.trim();

        // Font chữ OCR-B chuẩn quốc tế ISO 1073-2 cho GS1 và máy in Videojet CLARiSOFT
        let fontSizePx = Math.max(14, Math.round(textHeightPx * 0.85));
        ctx.font = `normal ${fontSizePx}px "OCRB", "OCRB_V8", "OCR-B", "OCR-B 10 Pitch BT", monospace`;

        // Tự động căn chỉnh font để luôn vừa vặn bề ngang
        const textWidth = ctx.measureText(displayText).width;
        const maxTextWidth = canvas.width * 0.98;
        if (textWidth > maxTextWidth && textWidth > 0) {
          fontSizePx = Math.max(10, Math.floor(fontSizePx * (maxTextWidth / textWidth)));
          ctx.font = `normal ${fontSizePx}px "OCRB", "OCRB_V8", "OCR-B", "OCR-B 10 Pitch BT", monospace`;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.fillStyle = '#000000';

        // Căn giữa chuỗi chữ theo cả trục X và trục Y trong vùng Human Readable
        const metrics = ctx.measureText(displayText);
        const ascent = metrics.actualBoundingBoxAscent || fontSizePx * 0.72;
        const descent = metrics.actualBoundingBoxDescent || 0;
        const textCenterY = barsHeightPx + (textHeightPx / 2);
        const baselineY = Math.round(textCenterY + (ascent - descent) / 2);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillText(displayText, canvas.width / 2, baselineY);

        return canvas.toDataURL('image/png');
      }

      return barcodeCanvas.toDataURL('image/png');
    } catch (e) {
      console.warn('GS1 DataBar Expanded renderer error, falling back:', e);
    }
  }

  // FALLBACK CHO CÁC SYMBOLOGY KHÁC HOẶC KHI RAW KHÔNG KHẢ DỤNG
  try {
    const scale = options?.mag || 2;
    const hasQuiet = options?.quietMargins !== false;
    const paddingWidth = hasQuiet ? 10 : 0;
    const barHeight = options?.barHeightMm || options?.height || 20;

    bwipjs.toCanvas(canvas, {
      bcid,
      text: formattedText,
      scale,
      height: barHeight,
      includetext: options?.includetext !== false,
      textxalign: 'center',
      paddingwidth: paddingWidth,
      paddingheight: 1,
      monochrome: true
    });

    return canvas.toDataURL('image/png');
  } catch (err) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      canvas.width = 150;
      canvas.height = 40;
      ctx.fillStyle = '#fee2e2';
      ctx.fillRect(0, 0, 150, 40);
      ctx.fillStyle = '#991b1b';
      ctx.font = '10px monospace';
      ctx.fillText(`Barcode Err: ${symbology}`, 5, 20);
    }
    return canvas.toDataURL('image/png');
  }
}
