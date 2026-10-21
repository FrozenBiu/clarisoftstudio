import { useState, useEffect } from 'react';
import { CiffField, BarcodeField } from '@claritysoft/ciff-engine';
import { renderBarcodeDataUrl } from '../lib/barcode-renderer';

export function useBarcodeRender(fields: CiffField[] | undefined) {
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
            height: Math.round(bf.barHeightDots / 3.2),
            includetext: bf.humanReadable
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
