export interface CoderProfile {
  id: string;
  category: 'DataFlex' | 'Large Character' | 'CIJ' | 'TIJ';
  model: string;
  mode?: 'Continuous' | 'Intermittent';
  defaultWidthMm: number;
  defaultHeightMm: number;
  dpi: 180 | 200 | 300 | 600;
  maxSpeedMpm?: number;
}

export const CODER_CATALOG: CoderProfile[] = [
  // 1. Dòng máy in nhiệt DataFlex (TTO) - Có 2 chế độ: Continuous (In động) & Intermittent (In tĩnh)
  { id: 'df6530_53_c', category: 'DataFlex', model: 'DataFlex 6530(53mm)', mode: 'Continuous', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6530_53_i', category: 'DataFlex', model: 'DataFlex 6530(53mm)', mode: 'Intermittent', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6530_107_c', category: 'DataFlex', model: 'DataFlex 6530(107mm)', mode: 'Continuous', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6530_107_i', category: 'DataFlex', model: 'DataFlex 6530(107mm)', mode: 'Intermittent', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6420_53_c', category: 'DataFlex', model: 'DataFlex 6420(53mm)', mode: 'Continuous', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6420_53_i', category: 'DataFlex', model: 'DataFlex 6420(53mm)', mode: 'Intermittent', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6420_107_c', category: 'DataFlex', model: 'DataFlex 6420(107mm)', mode: 'Continuous', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6420_107_i', category: 'DataFlex', model: 'DataFlex 6420(107mm)', mode: 'Intermittent', defaultWidthMm: 107.0, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6330_53_c', category: 'DataFlex', model: 'DataFlex 6330(53mm)', mode: 'Continuous', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6330_53_i', category: 'DataFlex', model: 'DataFlex 6330(53mm)', mode: 'Intermittent', defaultWidthMm: 53.33, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df6330_32_c', category: 'DataFlex', model: 'DataFlex 6330(32mm)', mode: 'Continuous', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300 },
  { id: 'df6330_32_i', category: 'DataFlex', model: 'DataFlex 6330(32mm)', mode: 'Intermittent', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300 },
  { id: 'df6320_53_c', category: 'DataFlex', model: 'DataFlex 6320(53mm)', mode: 'Continuous', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'df6320_53_i', category: 'DataFlex', model: 'DataFlex 6320(53mm)', mode: 'Intermittent', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'df6320_32_c', category: 'DataFlex', model: 'DataFlex 6320(32mm)', mode: 'Continuous', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300 },
  { id: 'df6320_32_i', category: 'DataFlex', model: 'DataFlex 6320(32mm)', mode: 'Intermittent', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300 },
  { id: 'df6230_32_c', category: 'DataFlex', model: 'DataFlex 6230(32mm)', mode: 'Continuous', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300 },
  { id: 'df6230_32_i', category: 'DataFlex', model: 'DataFlex 6230(32mm)', mode: 'Intermittent', defaultWidthMm: 32.0, defaultHeightMm: 47.0, dpi: 300 },
  { id: 'df_classic_53_c', category: 'DataFlex', model: 'DataFlex', mode: 'Continuous', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'df_classic_53_i', category: 'DataFlex', model: 'DataFlex', mode: 'Intermittent', defaultWidthMm: 53.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'df_classic_107_c', category: 'DataFlex', model: 'DataFlex(107mm)', mode: 'Continuous', defaultWidthMm: 106.67, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'df_classic_107_i', category: 'DataFlex', model: 'DataFlex(107mm)', mode: 'Intermittent', defaultWidthMm: 106.67, defaultHeightMm: 75.0, dpi: 300 },

  // 2. Large Character Case Coders - Không có Continuous/Intermittent
  { id: 'vj2310', category: 'Large Character', model: 'Videojet 2310', defaultWidthMm: 50.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2320', category: 'Large Character', model: 'Videojet 2320', defaultWidthMm: 70.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2330', category: 'Large Character', model: 'Videojet 2330', defaultWidthMm: 100.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2340', category: 'Large Character', model: 'Videojet 2340', defaultWidthMm: 120.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2350', category: 'Large Character', model: 'Videojet 2350', defaultWidthMm: 140.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2351', category: 'Large Character', model: 'Videojet 2351', defaultWidthMm: 140.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2360', category: 'Large Character', model: 'Videojet 2360', defaultWidthMm: 160.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2361', category: 'Large Character', model: 'Videojet 2361', defaultWidthMm: 160.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj2380', category: 'Large Character', model: 'VJ2380', defaultWidthMm: 100.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'vj9550', category: 'Large Character', model: 'Videojet 9550', defaultWidthMm: 120.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'vj9550_160', category: 'Large Character', model: 'Videojet 9550 160', defaultWidthMm: 160.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'vj9560', category: 'Large Character', model: 'Videojet 9560', defaultWidthMm: 120.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'vj9560_160', category: 'Large Character', model: 'Videojet 9560 160', defaultWidthMm: 160.0, defaultHeightMm: 100.0, dpi: 300 },
  { id: 'vj9560pl', category: 'Large Character', model: 'Videojet 9560PL', defaultWidthMm: 160.0, defaultHeightMm: 100.0, dpi: 300 },

  // 3. CIJ Continuous Inkjet - Không có Continuous/Intermittent
  { id: 'vj1240', category: 'CIJ', model: 'VJ1240', defaultWidthMm: 40.0, defaultHeightMm: 60.0, dpi: 200 },
  { id: 'vj1280', category: 'CIJ', model: 'VJ1280', defaultWidthMm: 40.0, defaultHeightMm: 60.0, dpi: 200 },
  { id: 'vj1550', category: 'CIJ', model: 'VJ1550', defaultWidthMm: 40.0, defaultHeightMm: 60.0, dpi: 200 },
  { id: 'vj1560', category: 'CIJ', model: 'VJ1560', defaultWidthMm: 40.0, defaultHeightMm: 60.0, dpi: 200 },
  { id: 'vj1580', category: 'CIJ', model: 'VJ1580', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1580_1620', category: 'CIJ', model: 'VJ1580 (1620 mode)', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1580_plus', category: 'CIJ', model: 'VJ1580 +', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1580_plus_1620', category: 'CIJ', model: 'VJ1580 + (1620 mode)', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1580c', category: 'CIJ', model: 'VJ1580 C', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1580c_1620', category: 'CIJ', model: 'VJ1580 C (1620 mode)', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1650', category: 'CIJ', model: 'VJ1650', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1660', category: 'CIJ', model: 'VJ1660', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1650_uhs', category: 'CIJ', model: 'VJ1650 UHS', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1650_hr', category: 'CIJ', model: 'VJ1650 HR', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1860', category: 'CIJ', model: 'VJ1860', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1860_1620', category: 'CIJ', model: 'VJ1860 (1620 mode)', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1880', category: 'CIJ', model: 'VJ1880', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1880_plus', category: 'CIJ', model: 'VJ1880 +', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1880_plus_1620', category: 'CIJ', model: 'VJ1880 + (1620 mode)', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1880_uhs', category: 'CIJ', model: 'VJ1880 UHS', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1880_uhs_1620', category: 'CIJ', model: 'VJ1880 UHS (1620 mode)', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1880_hr', category: 'CIJ', model: 'VJ1880 HR', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj1880_hr_1620', category: 'CIJ', model: 'VJ1880 HR (1620 mode)', defaultWidthMm: 400.0, defaultHeightMm: 70.52, dpi: 200 },
  { id: 'vj2120_basic', category: 'CIJ', model: 'VJ2120 (Basic Driver)', defaultWidthMm: 100.0, defaultHeightMm: 60.0, dpi: 200 },
  { id: 'vj2120_full', category: 'CIJ', model: 'VJ2120 (Full Driver)', defaultWidthMm: 100.0, defaultHeightMm: 60.0, dpi: 200 },

  // 4. TIJ Thermal Inkjet & Case
  { id: 'vj6210_basic', category: 'TIJ', model: 'VJ6210 (Basic Driver)', defaultWidthMm: 32.0, defaultHeightMm: 40.0, dpi: 300 },
  { id: 'vj6210_full', category: 'TIJ', model: 'VJ6210 (Full Driver)', defaultWidthMm: 32.0, defaultHeightMm: 40.0, dpi: 300 },
  { id: 'vj6220_basic', category: 'TIJ', model: 'VJ6220 (Basic Driver)', defaultWidthMm: 53.0, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'vj6220_full', category: 'TIJ', model: 'VJ6220 (Full Driver)', defaultWidthMm: 53.0, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'vj6250', category: 'TIJ', model: 'VJ6250', defaultWidthMm: 53.0, defaultHeightMm: 75.0, dpi: 300 },
  { id: 'vj8510', category: 'TIJ', model: 'VJ8510', defaultWidthMm: 19.43, defaultHeightMm: 25.91, dpi: 600 },
  { id: 'vj8520', category: 'TIJ', model: 'VJ8520', defaultWidthMm: 19.43, defaultHeightMm: 25.91, dpi: 600 },
  { id: 'vj8610', category: 'TIJ', model: 'VJ8610', defaultWidthMm: 19.43, defaultHeightMm: 25.91, dpi: 600 },
  { id: 'marsh1100', category: 'TIJ', model: 'Marsh 1100', defaultWidthMm: 50.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'marsh2100', category: 'TIJ', model: 'Marsh 2100', defaultWidthMm: 50.0, defaultHeightMm: 70.0, dpi: 180 },
  { id: 'marsh3100', category: 'TIJ', model: 'Marsh 3100', defaultWidthMm: 50.0, defaultHeightMm: 70.0, dpi: 180 }
];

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
