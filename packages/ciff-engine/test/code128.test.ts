import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { CiffSerializer, BarcodeField } from '../src';

console.log('--- BẮT ĐẦU KIỂM THỬ SECONDARY BARCODE (CODE128) ---');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const samplePath = path.resolve(__dirname, '../../../source/secondaryBarcode/jobs/code128.ciff');
if (!fs.existsSync(samplePath)) {
  throw new Error(`Không tìm thấy file mẫu tại: ${samplePath}`);
}

const rawUtf16 = fs.readFileSync(samplePath, 'utf16le');
console.log('1. Đọc file code128.ciff thành công (kích thước:', rawUtf16.length, 'ký tự)');

// 2. Deserialize qua CiffSerializer
const doc = CiffSerializer.deserialize(rawUtf16);
console.log('2. Parse thành công CiffDocument.');
console.log('   - Thiết bị:', doc.targetPrinter.model);
console.log('   - Tổng số trường:', doc.fields.length, '(Kỳ vọng: 10, gồm 8 Barcode và 2 Default text)');

const barcodeFields = doc.fields.filter((f) => f.type === 'BARCODE') as BarcodeField[];
if (barcodeFields.length !== 8) {
  throw new Error(`Số lượng trường Barcode không khớp: ${barcodeFields.length} !== 8`);
}

// Kiểm tra chi tiết các trường Barcode theo mô tả của người dùng:
// Field00: Type=Fixed Text, Magnification=16.7, Bar Height=6.17, Display Human=false, Bearer Bars=false, Bearer Box=false, HGauges=false, Quiet Margins=false
const f0 = barcodeFields.find((f) => f.name === 'Field00')!;
if (f0.symbology !== 'Code128') throw new Error('Field00 symbology phải là Code128');
if (f0.magPercent !== 16.7) throw new Error(`Field00 magPercent: ${f0.magPercent} !== 16.7`);
if (f0.barHeightMm !== 6.17) throw new Error(`Field00 barHeightMm: ${f0.barHeightMm} !== 6.17`);
if (f0.humanReadable !== false) throw new Error('Field00 humanReadable phải là false');
if (f0.quietMargins !== false) throw new Error('Field00 quietMargins phải là false');
if (f0.bearerBars || f0.bearerBox || f0.hGauges) throw new Error('Field00 không có bearer bars/box/hgauges');
console.log('   - Field00 (Basic Code128, no quiet margins): HỢP LỆ');

// Field01: Display Human=true, Bearer Bars=true, Bearer Box=false, HGauges=false
const f1 = barcodeFields.find((f) => f.name === 'Field01')!;
if (!f1.bearerBars || f1.bearerBox || f1.hGauges) throw new Error('Field01 phải có BearerBars');
if (!f1.humanReadable) throw new Error('Field01 phải có HumanReadable');
console.log('   - Field01 (Bearer Bars = true): HỢP LỆ');

// Field02: Bearer Box=true
const f2 = barcodeFields.find((f) => f.name === 'Field02')!;
if (!f2.bearerBox || f2.bearerBars || f2.hGauges) throw new Error('Field02 phải có BearerBox');
console.log('   - Field02 (Bearer Box = true): HỢP LỆ');

// Field03: HGauges=true
const f3 = barcodeFields.find((f) => f.name === 'Field03')!;
if (!f3.hGauges || f3.bearerBars || f3.bearerBox) throw new Error('Field03 phải có HGauges');
console.log('   - Field03 (HGauges = true): HỢP LỆ');

// Field05: Bearer Bars=true, HGauges=true
const f5 = barcodeFields.find((f) => f.name === 'Field05')!;
if (!f5.bearerBars || !f5.hGauges) throw new Error('Field05 phải có BearerBars + HGauges');
console.log('   - Field05 (BearerBars + HGauges): HỢP LỆ');

// Field06: Bearer Box=true, HGauges=true
const f6 = barcodeFields.find((f) => f.name === 'Field06')!;
if (!f6.bearerBox || !f6.hGauges) throw new Error('Field06 phải có BearerBox + HGauges');
console.log('   - Field06 (BearerBox + HGauges): HỢP LỆ');

// Field07: MergeField (Default1 + Default2)
const f7 = barcodeFields.find((f) => f.name === 'Field07')!;
if (f7.barcodeType !== 'Merge Field') throw new Error(`Field07 barcodeType: ${f7.barcodeType} !== Merge Field`);
if (!f7.mergeConfig?.sourceFieldIds?.includes('Default1') || !f7.mergeConfig?.sourceFieldIds?.includes('Default2')) {
  throw new Error(`Field07 mergeConfig nguồn không đúng: ${JSON.stringify(f7.mergeConfig)}`);
}
console.log('   - Field07 (Merge Field): HỢP LỆ');

// 3. Round-trip serialization
const reXml = CiffSerializer.serialize(doc);
if (!reXml.includes('<BearerBars>1</BearerBars>')) throw new Error('Thiếu BearerBars trong XML xuất ra');
if (!reXml.includes('<BearerBox>1</BearerBox>')) throw new Error('Thiếu BearerBox trong XML xuất ra');
if (!reXml.includes('<HGauge>1</HGauge>')) throw new Error('Thiếu HGauge trong XML xuất ra');
if (!reXml.includes('<QuietMargin>0</QuietMargin>')) throw new Error('Thiếu QuietMargin 0 trong XML xuất ra');
if (!reXml.includes('<Code128')) throw new Error('Thiếu thẻ <Code128 trong XML xuất ra');

// 4. Kiểm thử đặc thù CIJ Coder (Continuous Inkjet)
import { calculateCode128Bounds, getDefaultCode128Config, CIJ_BARCODE_GAP_DOTS, getCijBarcodeHumanReadableFont } from '../src';
const cijConfig = getDefaultCode128Config(true);
if (cijConfig.magPercent !== 84.7) throw new Error(`CIJ magPercent mặc định phải là 84.7, nhưng nhận được: ${cijConfig.magPercent}`);
if (!cijConfig.autoCheckDigit) throw new Error('CIJ phải tự động tích chọn Auto Check Digit');
if (!cijConfig.quietMargins) throw new Error('CIJ phải tự động tích chọn Quiet Margins');
if (cijConfig.bearerBars || cijConfig.bearerBox || cijConfig.hGauges) throw new Error('CIJ không cho phép bật Bearer Bars/Box/HGauges');

// Tính bounds cho Code128 với 84.7% mag và 10mm barHeight trên máy in CIJ
// Text: 'Code128' (gồm 7 ký tự + Start + Check + Stop = 11 symbols, 132 modules gồm quiet margin 20)
// symbolWidth = 112 * 0.847 = 94.864 mm, totalWidth = 132 * 0.847 = 111.8 mm
// Trên CIJ: barHeight 10.0mm -> snap 24 dots (10.16mm) + gap 2 dots (0.85mm) + font 7-high (7 dots = 2.96mm) = 33 dots = 13.97 mm
const cijBounds = calculateCode128Bounds('Code128', 84.7, 10.0, true, false, false, false, true, true);
if (Math.abs(cijBounds.widthMm - 111.8) > 0.1) {
  throw new Error(`Chiều rộng CIJ Code128 tính ra ${cijBounds.widthMm}mm, kỳ vọng 111.8mm`);
}
if (Math.abs(cijBounds.heightMm - 13.97) > 0.05) {
  throw new Error(`Chiều cao CIJ Code128 tính ra ${cijBounds.heightMm}mm (kỳ vọng 13.97mm = 33 dots ma trận nguyên vẹn)`);
}

// Kiểm tra với barHeight 8.04mm (19 dots) + gap 2 dots + font 7-high (7 dots) = 28 dots = 11.85mm
const cijDefaultBounds = calculateCode128Bounds('Code128', 84.7, 8.04, true, false, false, false, true, true);
if (Math.abs(cijDefaultBounds.heightMm - 11.85) > 0.05) {
  throw new Error(`Chiều cao mặc định CIJ tính ra ${cijDefaultBounds.heightMm}mm, kỳ vọng 11.85mm`);
}
console.log('   - CIJ Code128 (font 7-high, gap 2 dots, integer dots rasterization, AutoCheckDigit, QuietMargins): HỢP LỆ (111.8mm x 11.85mm - 28 dots)');

// Kiểm tra 5 mức Magnification tuân thủ 5 cỡ font tương ứng theo chuẩn CLARiSOFT:
// 42.3% -> 5-high (2.12mm)
// 84.7% -> 7-high (2.96mm)
// 127.0% -> 16-high (6.77mm)
// 169.3% -> 20-high (8.47mm)
// 211.7% -> 24-high (10.16mm)
const testMags = [
  { mag: 42.3, expectedFont: '5-high', hrHeight: 2.12 },
  { mag: 84.7, expectedFont: '7-high', hrHeight: 2.96 },
  { mag: 127.0, expectedFont: '16-high', hrHeight: 6.77 },
  { mag: 169.3, expectedFont: '20-high', hrHeight: 8.47 },
  { mag: 211.7, expectedFont: '24-high', hrHeight: 10.16 }
];

for (const tm of testMags) {
  const fontInfo = getCijBarcodeHumanReadableFont(tm.mag);
  if (fontInfo.fontName !== tm.expectedFont) {
    throw new Error(`Mag ${tm.mag}% fontName phải là ${tm.expectedFont}, nhưng nhận được: ${fontInfo.fontName}`);
  }
  if (Math.abs(fontInfo.heightMm - tm.hrHeight) > 0.01) {
    throw new Error(`Mag ${tm.mag}% heightMm phải là ${tm.hrHeight}, nhưng nhận được: ${fontInfo.heightMm}`);
  }
  const barDots = Math.max(1, Math.round(2.12 / (25.4 / 60))); // 5 dots (~2.12mm)
  const b = calculateCode128Bounds('Code128', tm.mag, 2.12, true, false, false, false, true, true);
  const expectedDots = barDots + CIJ_BARCODE_GAP_DOTS + fontInfo.heightDots;
  const expectedTotalH = Number((expectedDots * (25.4 / 60)).toFixed(2));
  if (Math.abs(b.heightMm - expectedTotalH) > 0.05) {
    throw new Error(`Mag ${tm.mag}% với BarHeight 2.12mm (${barDots} dots) + gap (${CIJ_BARCODE_GAP_DOTS} dots) + ${fontInfo.fontName} (${fontInfo.heightDots} dots) = ${expectedDots} dots phải có tổng chiều cao ${expectedTotalH}mm, nhưng nhận được: ${b.heightMm}`);
  }
}
console.log('   - CIJ 5 Magnifications (42.3->5h, 84.7->7h, 127->16h, 169.3->20h, 211.7->24h kèm gap 2 dots): HỢP LỆ 100%');

console.log('>>> TẤT CẢ KIỂM THỬ CODE128 THÀNH CÔNG 100%! <<<');

