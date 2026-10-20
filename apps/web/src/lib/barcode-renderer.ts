import bwipjs from 'bwip-js';
import { Gs1Helper } from '@claritysoft/ciff-engine';

export async function renderBarcodeDataUrl(
  symbology: string,
  text: string,
  options?: {
    height?: number;
    mag?: number;
    includetext?: boolean;
    textyoffset?: number;
  }
): Promise<string> {
  const bcidMap: Record<string, string> = {
    Code128: 'code128',
    Code39: 'code39',
    EAN13: 'ean13',
    EAN8: 'ean8',
    UPCA: 'upca',
    UPCE: 'upce',
    ITF: 'interleaved2of5',
    DataMatrix: 'datamatrix',
    QR: 'qrcode',
    PDF417: 'pdf417'
  };

  const bcid = bcidMap[symbology] || 'code128';
  let formattedText = text || '12345678';
  if (bcid === 'ean13') {
    formattedText = Gs1Helper.ensureEan13(formattedText);
  }

  const canvas = document.createElement('canvas');
  try {
    bwipjs.toCanvas(canvas, {
      bcid,
      text: formattedText,
      scale: options?.mag || 2,
      height: options?.height || 15,
      includetext: options?.includetext !== false,
      textxalign: 'center',
      paddingwidth: 2,
      paddingheight: 2
    });
    return canvas.toDataURL('image/png');
  } catch (err) {
    // Return placeholder canvas on error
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
