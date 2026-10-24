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

console.log('>>> TẤT CẢ KIỂM THỬ CODE128 THÀNH CÔNG 100%! <<<');
