export interface CoderProfile {
  id: string;
  category: 'DataFlex' | 'Large Character' | 'CIJ' | 'TIJ';
  model: string;
  mode?: 'Continuous' | 'Intermittent';
  defaultWidthMm: number;
  defaultHeightMm: number;
  dpi: 180 | 200 | 300 | 600;
  xRes?: string;
  maxSpeedMpm?: number;
}

export const CODER_CATALOG: CoderProfile[] = [
  // 1. Dòng máy in nhiệt DataFlex (TTO) - Có 2 chế độ: Continuous (In động) & Intermittent (In tĩnh)
  { id: 'df6530_53_c', category: 'DataFlex', model: 'DataFlex 6530(53mm)', mode: 'Continuous', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6530_53_i', category: 'DataFlex', model: 'DataFlex 6530(53mm)', mode: 'Intermittent', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6530_107_c', category: 'DataFlex', model: 'DataFlex 6530(107mm)', mode: 'Continuous', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6530_107_i', category: 'DataFlex', model: 'DataFlex 6530(107mm)', mode: 'Intermittent', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6420_53_c', category: 'DataFlex', model: 'DataFlex 6420(53mm)', mode: 'Continuous', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6420_53_i', category: 'DataFlex', model: 'DataFlex 6420(53mm)', mode: 'Intermittent', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6420_107_c', category: 'DataFlex', model: 'DataFlex 6420(107mm)', mode: 'Continuous', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6420_107_i', category: 'DataFlex', model: 'DataFlex 6420(107mm)', mode: 'Intermittent', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6330_53_c', category: 'DataFlex', model: 'DataFlex 6330(53mm)', mode: 'Continuous', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6330_53_i', category: 'DataFlex', model: 'DataFlex 6330(53mm)', mode: 'Intermittent', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6330_32_c', category: 'DataFlex', model: 'DataFlex 6330(32mm)', mode: 'Continuous', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6330_32_i', category: 'DataFlex', model: 'DataFlex 6330(32mm)', mode: 'Intermittent', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6320_53_c', category: 'DataFlex', model: 'DataFlex 6320(53mm)', mode: 'Continuous', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6320_53_i', category: 'DataFlex', model: 'DataFlex 6320(53mm)', mode: 'Intermittent', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6320_32_c', category: 'DataFlex', model: 'DataFlex 6320(32mm)', mode: 'Continuous', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6320_32_i', category: 'DataFlex', model: 'DataFlex 6320(32mm)', mode: 'Intermittent', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300, xRes: '0.120000' },
  { id: 'df6230_32_c', category: 'DataFlex', model: 'DataFlex 6230(32mm)', mode: 'Continuous', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300, xRes: '0.080000' },
  { id: 'df6230_32_i', category: 'DataFlex', model: 'DataFlex 6230(32mm)', mode: 'Intermittent', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300, xRes: '0.080000' },
  { id: 'df_classic_53_c', category: 'DataFlex', model: 'DataFlex', mode: 'Continuous', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'df_classic_53_i', category: 'DataFlex', model: 'DataFlex', mode: 'Intermittent', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'df_classic_107_c', category: 'DataFlex', model: 'DataFlex(107mm)', mode: 'Continuous', defaultWidthMm: 106.67, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'df_classic_107_i', category: 'DataFlex', model: 'DataFlex(107mm)', mode: 'Intermittent', defaultWidthMm: 106.67, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },

  // 2. Large Character Case Coders
  { id: 'vj2380', category: 'Large Character', model: 'VJ2380', defaultWidthMm: 100.0, defaultHeightMm: 70.0, dpi: 180, xRes: '0.070900' },
  { id: 'vj9550', category: 'Large Character', model: 'Videojet 9550', defaultWidthMm: 120.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'vj9550_160', category: 'Large Character', model: 'Videojet 9550 160', defaultWidthMm: 160.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'vj9560', category: 'Large Character', model: 'Videojet 9560', defaultWidthMm: 120.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'vj9560_160', category: 'Large Character', model: 'Videojet 9560 160', defaultWidthMm: 160.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },
  { id: 'vj9560pl', category: 'Large Character', model: 'Videojet 9560PL', defaultWidthMm: 160.0, defaultHeightMm: 100.0, dpi: 300, xRes: '0.120000' },

  // 3. CIJ Continuous Inkjet - Định dạng theo khung dot in phun (Mặc định 5-high: 84.67 x 2.12mm)
  { id: 'vj1240', category: 'CIJ', model: 'VJ1240', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1280', category: 'CIJ', model: 'VJ1280', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1550', category: 'CIJ', model: 'VJ1550', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.020000' },
  { id: 'vj1560', category: 'CIJ', model: 'VJ1560', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.020000' },
  { id: 'vj1580', category: 'CIJ', model: 'VJ1580', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1580_1620', category: 'CIJ', model: 'VJ1580 (1620 mode)', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1580_plus', category: 'CIJ', model: 'VJ1580 +', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1580_plus_1620', category: 'CIJ', model: 'VJ1580 + (1620 mode)', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1580c', category: 'CIJ', model: 'VJ1580 C', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1580c_1620', category: 'CIJ', model: 'VJ1580 C (1620 mode)', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1650', category: 'CIJ', model: 'VJ1650', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.020000' },
  { id: 'vj1660', category: 'CIJ', model: 'VJ1660', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.020000' },
  { id: 'vj1650_uhs', category: 'CIJ', model: 'VJ1650 UHS', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.020000' },
  { id: 'vj1650_hr', category: 'CIJ', model: 'VJ1650 HR', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.020000' },
  { id: 'vj1860', category: 'CIJ', model: 'VJ1860', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1860_1620', category: 'CIJ', model: 'VJ1860 (1620 mode)', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1880', category: 'CIJ', model: 'VJ1880', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1880_plus', category: 'CIJ', model: 'VJ1880 +', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1880_plus_1620', category: 'CIJ', model: 'VJ1880 + (1620 mode)', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1880_uhs', category: 'CIJ', model: 'VJ1880 UHS', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1880_uhs_1620', category: 'CIJ', model: 'VJ1880 UHS (1620 mode)', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1880_hr', category: 'CIJ', model: 'VJ1880 HR', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },
  { id: 'vj1880_hr_1620', category: 'CIJ', model: 'VJ1880 HR (1620 mode)', defaultWidthMm: 84.67, defaultHeightMm: 2.12, dpi: 200, xRes: '0.023622' },

  // 4. TIJ Thermal Inkjet & Case
  { id: 'vj6250', category: 'TIJ', model: 'VJ6250', defaultWidthMm: 53.0, defaultHeightMm: 75.0, dpi: 300, xRes: '0.120000' },
  { id: 'vj8510', category: 'TIJ', model: 'VJ8510', defaultWidthMm: 149.99, defaultHeightMm: 12.70, dpi: 600, xRes: '0.236220' },
  { id: 'vj8520', category: 'TIJ', model: 'VJ8520', defaultWidthMm: 149.99, defaultHeightMm: 12.70, dpi: 600, xRes: '0.236220' },
  { id: 'vj8610', category: 'TIJ', model: 'VJ8610', defaultWidthMm: 149.99, defaultHeightMm: 12.70, dpi: 600, xRes: '0.094490' }
];

export interface CijFormatProfile {
  id: string;
  name: string;
  heightDots: number;
  heightMm: number;
  widthMm: number;
}

export const CIJ_FORMATS: CijFormatProfile[] = [
  { id: '5-high', name: '5-high', heightDots: 5, heightMm: 2.12, widthMm: 84.67 },
  { id: '7-high', name: '7-high', heightDots: 7, heightMm: 2.96, widthMm: 84.67 },
  { id: '9-high', name: '9-high', heightDots: 9, heightMm: 3.81, widthMm: 84.67 },
  { id: '12-high', name: '12-high', heightDots: 12, heightMm: 5.08, widthMm: 84.67 },
  { id: '16-high', name: '16-high', heightDots: 16, heightMm: 6.77, widthMm: 84.67 },
  { id: '20-high', name: '20-high', heightDots: 20, heightMm: 8.47, widthMm: 84.67 },
  { id: '24-high', name: '24-high', heightDots: 24, heightMm: 10.16, widthMm: 84.67 },
  { id: '25-high', name: '25-high', heightDots: 25, heightMm: 10.58, widthMm: 84.67 },
  { id: '26-high', name: '26-high', heightDots: 26, heightMm: 11.01, widthMm: 84.67 },
  { id: '34-high', name: '34-high', heightDots: 34, heightMm: 14.39, widthMm: 84.67 },
  { id: '2x5 dedicated', name: '2x5 dedicated', heightDots: 10, heightMm: 4.23, widthMm: 84.67 },
  { id: '2x7 dedicated', name: '2x7 dedicated', heightDots: 14, heightMm: 5.93, widthMm: 84.67 },
  { id: '2x9 dedicated', name: '2x9 dedicated', heightDots: 18, heightMm: 7.62, widthMm: 84.67 },
  { id: '3x5 dedicated', name: '3x5 dedicated', heightDots: 15, heightMm: 6.35, widthMm: 84.67 },
  { id: '3x7 dedicated', name: '3x7 dedicated', heightDots: 21, heightMm: 8.89, widthMm: 84.67 }
];

export const TIJ_TEMPLATES = [
  { id: '1h_single', label: 'One Head - One Single Head Image', heads: 1, defaultHeightMm: 12.70 },
  { id: '2h_combined', label: 'Two Heads - One Combined Image', heads: 2, defaultHeightMm: 25.40 },
  { id: '2h_diff', label: 'Two Heads - Two Different Images', heads: 2, defaultHeightMm: 12.70 },
  { id: '2h_like1', label: 'Two Heads - All like Head 1', heads: 2, defaultHeightMm: 12.70 },
  { id: '3h_combined', label: 'Three Heads - One Combined Image', heads: 3, defaultHeightMm: 38.10 },
  { id: '3h_diff', label: 'Three Heads - Three Different Images', heads: 3, defaultHeightMm: 12.70 },
  { id: '3h_like1', label: 'Three Heads - All like Head 1', heads: 3, defaultHeightMm: 12.70 },
  { id: '4h_combined', label: 'Four Heads - One Combined Image', heads: 4, defaultHeightMm: 50.80 },
  { id: '4h_diff', label: 'Four Heads - Four Different Images', heads: 4, defaultHeightMm: 12.70 },
  { id: '4h_like1', label: 'Four Heads - All like Head 1', heads: 4, defaultHeightMm: 12.70 },
  { id: '4h_like12', label: 'Four Heads - Heads 3 and 4 like Heads 1 and 2', heads: 4, defaultHeightMm: 12.70 }
] as const;

export function isTijMultiHeadCoder(modelOrCategory?: string): boolean {
  if (!modelOrCategory) return false;
  const m = modelOrCategory.toUpperCase();
  return m.includes('8510') || m.includes('8520') || m.includes('8610');
}

export const ZOOM_LEVELS = [
  { label: '25%', value: 0.25 },
  { label: '50%', value: 0.5 },
  { label: '80%', value: 0.8 },
  { label: '100%', value: 1.0 },
  { label: '130%', value: 1.3 },
  { label: '150%', value: 1.5 },
  { label: '180%', value: 1.8 },
  { label: '200%', value: 2.0 },
  { label: '230%', value: 2.3 },
  { label: '250%', value: 2.5 },
  { label: '280%', value: 2.8 },
  { label: '300%', value: 3.0 },
  { label: '350%', value: 3.5 },
  { label: '400%', value: 4.0 },
  { label: '450%', value: 4.5 },
  { label: '500%', value: 5.0 }
];

export function isDataFlexCoder(modelOrCategory?: string): boolean {
  if (!modelOrCategory) return false;
  return modelOrCategory.toLowerCase().startsWith('dataflex');
}

export function isCijCoder(coderModelOrCategory?: string): boolean {
  if (!coderModelOrCategory) return false;
  const s = coderModelOrCategory.toUpperCase();
  return s.includes('CIJ') || s.startsWith('VJ1') || s.startsWith('15') || s.startsWith('16') || s.startsWith('18');
}

export function isTtoOrTijCoder(coderModelOrCategory?: string): boolean {
  return !isCijCoder(coderModelOrCategory);
}
