/**
 * Helper hỗ trợ tính toán, định dạng và xử lý mã vạch GS1 DataBar Expanded / Stacked
 * chuẩn Videojet CLARiSOFT
 */
import bwipjs from 'bwip-js';

export interface Gs1DatabarItem {
  ai: string;
  data: string;
  description?: string;
}

export type Gs1DatabarSymbolType =
  | 'GS1 DataBar Expanded'
  | 'GS1 DataBar Expanded Stacked'
  | 'RSSExpanded'
  | 'RSSExpandedStacked';

export interface Gs1DatabarConfig {
  symbolType: Gs1DatabarSymbolType;
  maxSegments: number; // 2..22 (Mặc định 4)
  magPercent: number; // Preset: 25.2, 50.5, 75.7, 101.0, 126.2, 151.5, 176.7
  barHeightMm: number; // Tương ứng theo MagPercent
  humanReadable: boolean;
  compositeRequired: boolean;
  items: Gs1DatabarItem[];
  compositeItems?: Gs1DatabarItem[];
  dataContent?: string;
  compositeBarcodeData?: string;
}

/**
 * Các mức phóng đại Magnification chuẩn của CLARiSOFT cho GS1 DataBar
 */
export const GS1_DATABAR_MAGNIFICATIONS = [
  25.2,
  50.5,
  75.7,
  101.0,
  126.2,
  151.5,
  176.7
] as const;

export const GS1_DATABAR_MAGNIFICATION_PRESETS = GS1_DATABAR_MAGNIFICATIONS;

/**
 * Bảng quy đổi Magnification (%) -> Bar Height (mm) chuẩn Videojet CLARiSOFT
 */
export const GS1_DATABAR_HEIGHT_MAP: Record<number, number> = {
  25.2: 2.83,
  50.5: 5.67,
  75.7: 8.50,
  101.0: 11.34,
  126.2: 14.18,
  151.5: 17.01,
  176.7: 19.85
};

/**
 * Lấy chiều cao vạch (mm) chuẩn theo mức phóng đại (%)
 */
export function getGs1DatabarBarHeightMm(magPercent: number): number {
  const closest = GS1_DATABAR_MAGNIFICATIONS.reduce((prev, curr) =>
    Math.abs(curr - magPercent) < Math.abs(prev - magPercent) ? curr : prev
  );
  return GS1_DATABAR_HEIGHT_MAP[closest] ?? Math.round((magPercent / 100) * 11.23 * 100) / 100;
}

/**
 * Khởi tạo cấu hình GS1 DataBar Expanded mặc định
 */
export function getDefaultGs1DatabarConfig(): Gs1DatabarConfig {
  return {
    symbolType: 'GS1 DataBar Expanded',
    maxSegments: 4,
    magPercent: 75.7,
    barHeightMm: 8.50,
    humanReadable: true,
    compositeRequired: false,
    items: [
      {
        ai: '01',
        data: '05012345123455',
        description: 'Case Code'
      }
    ],
    compositeItems: []
  };
}

/**
 * Định dạng chuỗi hiển thị có ngoặc đơn theo chuẩn GS1: (01)05012345123455(10)abc
 */
export function formatGs1DatabarDisplay(items: Gs1DatabarItem[]): string {
  if (!items || items.length === 0) return '';
  return items.map(it => `(${it.ai})${it.data}`).join('');
}

/**
 * Định dạng chuỗi thô không có ngoặc đơn: 010501234512345510abc
 */
export function formatGs1DatabarRaw(items: Gs1DatabarItem[]): string {
  if (!items || items.length === 0) return '';
  return items.map(it => `${it.ai}${it.data}`).join('');
}

/**
 * Tính toán kích thước (Width / Height) tính theo mm cho GS1 DataBar Expanded
 * chuẩn Videojet CLARiSOFT
 */
export function calculateGs1DatabarBounds(
  config: Partial<Gs1DatabarConfig>,
  overrideMag?: number,
  overrideBarHeight?: number,
  overrideHr?: boolean
): { widthMm: number; heightMm: number; rows: number } {
  const symbolType =
    config.symbolType ||
    ((config as any).gs1DatabarType === 'RSSExpanded'
      ? 'GS1 DataBar Expanded'
      : 'GS1 DataBar Expanded Stacked');
  const mag = overrideMag ?? config.magPercent ?? 50.5;
  const barHeight = overrideBarHeight ?? config.barHeightMm ?? getGs1DatabarBarHeightMm(mag);
  const isStacked =
    symbolType === 'GS1 DataBar Expanded Stacked' ||
    (config as any).gs1DatabarType === 'RSSExpandedStacked';
  const maxSegments = Math.max(2, Math.min(22, config.maxSegments ?? 10));
  const hasComposite = !!config.compositeRequired;
  const humanReadable =
    overrideHr !== undefined ? overrideHr : config.humanReadable !== false;

  // X-dimension chuẩn Videojet CLARiSOFT theo các mức Magnification
  let xDimMm = (mag / 50.5) * (1 / 6);
  if (Math.abs(mag - 75.7) < 0.5) xDimMm = 0.25;
  else if (Math.abs(mag - 25.2) < 0.5) xDimMm = 1 / 12;
  else if (Math.abs(mag - 50.5) < 0.5) xDimMm = 1 / 6;
  else if (Math.abs(mag - 101.0) < 0.5) xDimMm = 1 / 3;
  else if (Math.abs(mag - 126.2) < 0.5) xDimMm = 5 / 12;
  else if (Math.abs(mag - 151.5) < 0.5) xDimMm = 0.5;
  else if (Math.abs(mag - 176.7) < 0.5) xDimMm = 7 / 12;

  // Lấy dữ liệu chuỗi GS1 dạng (AI)Data
  let linearText = '';
  if (config.items && config.items.length > 0) {
    linearText = formatGs1DatabarDisplay(config.items);
  } else if ((config as any).dataContent) {
    linearText = String((config as any).dataContent);
  }
  if (!linearText) {
    linearText = '(01)05012345123455';
  } else if (!linearText.startsWith('(')) {
    if (linearText.startsWith('01') && linearText.length >= 16) {
      const gtin = linearText.slice(2, 16);
      const rest = linearText.slice(16);
      if (rest.startsWith('10')) {
        linearText = `(01)${gtin}(10)${rest.slice(2)}`;
      } else {
        linearText = `(01)${gtin}${rest}`;
      }
    }
  }

  let fullText = linearText;
  if (hasComposite && config.compositeItems && config.compositeItems.length > 0) {
    const compText = formatGs1DatabarDisplay(config.compositeItems);
    if (compText) {
      fullText = `${linearText}|${compText}`;
    }
  } else if (hasComposite && (config as any).compositeBarcodeData) {
    fullText = `${linearText}|${(config as any).compositeBarcodeData}`;
  }

  let databarBcid = isStacked ? 'databarexpandedstacked' : 'databarexpanded';
  if (hasComposite) {
    databarBcid = isStacked ? 'databarexpandedstackedcomposite' : 'databarexpandedcomposite';
  }

  let modules = 232;
  let rows = 1;

  try {
    const bwipOpts: any = {
      bcid: databarBcid,
      text: fullText,
      dontlint: true,
    };
    if (isStacked) {
      bwipOpts.segments = maxSegments;
    }
    const raw = (bwipjs as any).raw(bwipOpts);
    if (raw && raw[0]) {
      if (raw[0].sbs) {
        modules = raw[0].sbs.reduce((a: number, b: number) => a + b, 0);
      } else if (raw[0].pixx) {
        modules = raw[0].pixx;
      }
      if (isStacked && raw[0].pixy) {
        const effectivePixy = hasComposite ? Math.max(34, raw[0].pixy - 11) : raw[0].pixy;
        rows = Math.max(1, Math.round((effectivePixy + 3) / 37));
      }
    }
  } catch {
    // Fallback heuristic nếu chuỗi gõ dở
    const items = config.items || [];
    let dataComponents = 0;
    if (items.length > 0) {
      for (const it of items) {
        if (it.ai === '01') {
          dataComponents += 4;
        } else {
          const val = it.data || '';
          const isNumeric = /^\d+$/.test(val);
          dataComponents += isNumeric
            ? Math.max(1, Math.ceil((val.length + 2) / 3.5))
            : Math.max(1, Math.ceil((val.length + 2) / 2));
        }
      }
    } else {
      const clean = linearText.replace(/[\(\)]/g, '');
      dataComponents =
        clean.startsWith('01') && clean.length >= 16
          ? 4 + Math.ceil((clean.length - 16) / 2.5)
          : Math.ceil(clean.length / 2.5);
    }
    dataComponents = Math.max(4, dataComponents);
    if (dataComponents % 2 !== 0) dataComponents++;
    const totalSegments = Math.min(22, dataComponents);
    const segmentsPerRow = isStacked ? Math.min(maxSegments, totalSegments) : totalSegments;
    rows = isStacked ? Math.max(1, Math.ceil(totalSegments / segmentsPerRow)) : 1;
    modules = Math.max(102, segmentsPerRow * 29);
  }

  const widthMm = Math.round(modules * xDimMm * 100) / 100;

  // Chiều cao chuẩn Videojet CLARiSOFT:
  // - Chiều cao các hàng vạch: rows * barHeight (8.50mm tại 75.7% mag)
  // - Chiều cao Human Readable Text:
  //   + 1.83mm tại 50.5% mag
  //   + 2.74mm tại 75.7% mag
  //   + 3.66mm tại 101.0% mag
  let hrHeightMm = 0;
  if (humanReadable) {
    if (Math.abs(mag - 50.5) < 0.5) hrHeightMm = 1.83;
    else if (Math.abs(mag - 75.7) < 0.5) hrHeightMm = 2.74;
    else if (Math.abs(mag - 101.0) < 0.5) hrHeightMm = 3.66;
    else hrHeightMm = Math.round((mag / 101.0) * 3.66 * 100) / 100;
  }

  // - Phần Composite Component:
  //   + 2.51mm tại 75.7% mag (tổng baseHeight 8.50 + 2.51 + 2.74 = 13.75mm chuẩn xác 100%)
  //   + 4.08mm tại 101.0% mag (tổng baseHeight 22.68 + 4.08 + 3.66 = 30.42mm)
  let compositeExtra = 0;
  if (hasComposite) {
    if (Math.abs(mag - 75.7) < 0.5) compositeExtra = 2.51;
    else if (Math.abs(mag - 101.0) < 0.5) compositeExtra = 4.08;
    else compositeExtra = Math.round((mag / 101.0) * 4.08 * 100) / 100;
  }

  const baseHeight = rows * barHeight;
  const heightMm = Math.round((baseHeight + compositeExtra + hrHeightMm) * 100) / 100;

  return {
    widthMm: Math.max(10, widthMm),
    heightMm: Math.max(3, heightMm),
    rows
  };
}

function extractObjVal(val: any): string {
  if (val === undefined || val === null) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'number') return String(val);
  if (typeof val === 'object') {
    if (val.__cdata !== undefined) return String(val.__cdata);
    if (val['#text'] !== undefined) return String(val['#text']);
  }
  return '';
}

/**
 * Tạo dữ liệu CalcData và danh sách các Object cho thẻ <Data> của GS1 DataBar
 */
export function buildGs1DatabarData(config: Gs1DatabarConfig): {
  calcData: string;
  humanReadableText: string;
  compositeDisplayText: string;
  dataObjects: Array<{ dataType: number; defaultValue: string; index?: number }>;
} {
  const linearRaw = formatGs1DatabarRaw(config.items);
  const compositeRaw = config.compositeRequired && config.compositeItems && config.compositeItems.length > 0
    ? formatGs1DatabarRaw(config.compositeItems)
    : '';

  const calcData = compositeRaw ? `${linearRaw}|${compositeRaw}` : linearRaw;
  const humanReadableText = formatGs1DatabarDisplay(config.items);
  const compositeDisplayText = formatGs1DatabarDisplay(config.compositeItems || []);

  const dataObjects: Array<{ dataType: number; defaultValue: string; index?: number }> = [];

  // Object đầu tiên index 0 (rỗng) theo đúng định dạng CLARiSOFT
  dataObjects.push({ dataType: 0, defaultValue: '' });

  let curIdx = 1;
  for (const item of config.items) {
    dataObjects.push({ dataType: 0, defaultValue: item.ai, index: curIdx++ });
    dataObjects.push({ dataType: 0, defaultValue: item.data, index: curIdx++ });
  }

  if (config.compositeRequired && config.compositeItems && config.compositeItems.length > 0) {
    dataObjects.push({ dataType: 0, defaultValue: '|', index: curIdx++ });
    for (const cItem of config.compositeItems) {
      dataObjects.push({ dataType: 0, defaultValue: cItem.ai, index: curIdx++ });
      dataObjects.push({ dataType: 0, defaultValue: cItem.data, index: curIdx++ });
    }
  }

  return {
    calcData,
    humanReadableText,
    compositeDisplayText,
    dataObjects
  };
}

/**
 * Trích xuất cấu hình Gs1DatabarConfig từ các thẻ Data.Object và Barcode trong file CIFF XML
 */
export function parseGs1DatabarConfigFromObjects(
  rawObjs: any,
  calcData?: string,
  bcNode?: any
): Gs1DatabarConfig {
  const isStacked = bcNode?.RSSExpandedStacked !== undefined;
  const maxSegments = isStacked ? (Number(bcNode?.RSSExpandedStacked?.Columns) || 10) : 4;
  const rawMag = Number(bcNode?.Mag || 757);
  const magPercent = rawMag > 20 ? rawMag / 10 : 75.7;
  const barHeightMm = getGs1DatabarBarHeightMm(magPercent);
  const hrObj = bcNode?.HR;
  const humanReadable = hrObj?.HRDisplayed === '1' || hrObj?.HRDisplayed === 1 || hrObj === '1' || hrObj === 1;

  const items: Gs1DatabarItem[] = [];
  const compositeItems: Gs1DatabarItem[] = [];
  let compositeRequired = false;

  const objArr = Array.isArray(rawObjs) ? rawObjs : (rawObjs ? [rawObjs] : []);
  // Sắp xếp các object theo @_Index tăng dần
  const sortedObjs = [...objArr].sort((a, b) => {
    const idxA = Number(a['@_Index'] ?? 0);
    const idxB = Number(b['@_Index'] ?? 0);
    return idxA - idxB;
  });

  let targetItems = items;
  for (let i = 0; i < sortedObjs.length; i++) {
    const o = sortedObjs[i];
    const val = extractObjVal(o.Default);
    if (!val) continue;

    if (val === '|') {
      compositeRequired = true;
      targetItems = compositeItems;
      continue;
    }

    const ai = val;
    let data = '';
    if (i + 1 < sortedObjs.length) {
      const nextVal = extractObjVal(sortedObjs[i + 1].Default);
      if (nextVal !== '|') {
        data = nextVal || '';
        i++; // đã tiêu thụ object data
      }
    }
    targetItems.push({
      ai,
      data
    });
  }

  // Fallback nếu không có đối tượng Object nào mà có CalcData
  if (items.length === 0 && calcData) {
    const parts = calcData.split('|');
    const linearStr = parts[0] || '';
    const compositeStr = parts[1] || '';

    if (linearStr.startsWith('01') && linearStr.length >= 16) {
      items.push({ ai: '01', data: linearStr.slice(2, 16), description: 'Case Code' });
      if (linearStr.length > 16) {
        items.push({ ai: linearStr.slice(16, 18), data: linearStr.slice(18) });
      }
    } else if (linearStr) {
      items.push({ ai: '01', data: linearStr });
    }

    if (compositeStr) {
      compositeRequired = true;
      compositeItems.push({ ai: compositeStr.slice(0, 2) || '10', data: compositeStr.slice(2) || compositeStr });
    }
  }

  return {
    symbolType: isStacked ? 'GS1 DataBar Expanded Stacked' : 'GS1 DataBar Expanded',
    maxSegments,
    magPercent,
    barHeightMm,
    humanReadable,
    compositeRequired,
    items: items.length > 0 ? items : [{ ai: '01', data: '05012345123455', description: 'Case Code' }],
    compositeItems
  };
}
