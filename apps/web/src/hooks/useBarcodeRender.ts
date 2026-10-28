import { useState, useEffect } from 'react';
import { CiffField, BarcodeField } from '@claritysoft/ciff-engine';
import { renderBarcodeDataUrl } from '../lib/barcode-renderer';

export function useBarcodeRender(fields: CiffField[] | undefined, isCij?: boolean) {
  const [barcodeImages, setBarcodeImages] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!fields || fields.length === 0) {
      setBarcodeImages({});
      return;
    }

    let isMounted = true;

    const renderAll = async () => {
      const urls: Record<string, string> = {};
      for (const f of fields) {
        if (f.type === 'BARCODE') {
          const bf = f as BarcodeField;
          urls[bf.id] = await renderBarcodeDataUrl(bf.symbology, bf.dataContent, {
            mag: bf.mag,
            magPercent: bf.magPercent !== undefined ? bf.magPercent : (isCij ? 84.7 : 25.0),
            barHeightMm: bf.barHeightMm !== undefined ? bf.barHeightMm : (bf.barHeightDots ? bf.barHeightDots / 8 : (isCij ? 10.0 : 6.0)),
            widthMm: bf.widthMm,
            heightMm: bf.heightMm,
            includetext: bf.humanReadable !== false,
            bearerBars: isCij ? false : bf.bearerBars,
            bearerBox: isCij ? false : bf.bearerBox,
            hGauges: isCij ? false : bf.hGauges,
            quietMargins: isCij ? true : bf.quietMargins,
            thickThinRatio: bf.thickThinRatio,
            humanReadableStyle: bf.humanReadableStyle,
            columns: bf.pdf417Config?.columns ?? bf.columns,
            rows: bf.pdf417Config?.rows ?? bf.rows,
            rowHeightMm: bf.pdf417Config?.rowHeightMm ?? bf.rowHeightMm,
            eclevel: bf.pdf417Config?.errorCorrectionLevel ?? bf.errorCorrectionLevel,
            moduleSizeMm: bf.pdf417Config?.moduleSizeMm ?? bf.moduleSizeMm,
            truncated: (bf.pdf417Config?.pdf417Type ?? bf.pdf417Type) === 'Truncated',
            gs1DatabarType: bf.gs1DatabarConfig?.symbolType ?? bf.gs1DatabarType,
            maxSegments: bf.gs1DatabarConfig?.maxSegments ?? bf.maxSegments,
            compositeRequired: bf.compositeRequired ?? bf.gs1DatabarConfig?.compositeRequired,
            compositeBarcodeData: bf.compositeBarcodeData ?? bf.gs1DatabarConfig?.compositeBarcodeData,
            isCij
          });
        }
      }
      if (isMounted) {
        setBarcodeImages(urls);
      }
    };

    renderAll();

    return () => {
      isMounted = false;
    };
  }, [fields]);

  return barcodeImages;
}
