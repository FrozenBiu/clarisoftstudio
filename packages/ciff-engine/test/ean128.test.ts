import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  CiffSerializer,
  BarcodeField,
  calculateEan128Bounds,
  buildEan128Data,
  getDefaultEan128Config
} from '../src';

console.log('--- BẮT ĐẦU KIỂM THỬ SECONDARY BARCODE (EAN128 / GS1-128) ---');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const samplePath = path.resolve(__dirname, '../../../source/secondaryBarcode/jobs/ean128_sample.ciff');
if (!fs.existsSync(samplePath)) {
  throw new Error(`Không tìm thấy file mẫu tại: ${samplePath}`);
}

const rawUtf16 = fs.readFileSync(samplePath, 'utf16le');
console.log('1. Đọc file ean128_sample.ciff thành công (kích thước:', rawUtf16.length, 'ký tự)');

// 2. Deserialize qua CiffSerializer
const doc = CiffSerializer.deserialize(rawUtf16);
console.log('2. Parse thành công CiffDocument.');
console.log('   - Thiết bị:', doc.targetPrinter.model);
console.log('   - Tổng số trường:', doc.fields.length);

const barcodeFields = doc.fields.filter((f) => f.type === 'BARCODE') as BarcodeField[];
if (barcodeFields.length !== 1) {
  throw new Error(`Số lượng trường Barcode không khớp: ${barcodeFields.length} !== 1`);
}

const f0 = barcodeFields.find((f) => f.name === 'Field00')!;
if (!f0) throw new Error('Không tìm thấy Field00');

console.log('3. Kiểm tra thuộc tính Field00:');
console.log('   - symbology:', f0.symbology, '(Kỳ vọng: EAN128)');
if (f0.symbology !== 'EAN128') throw new Error(`symbology không phải EAN128: ${f0.symbology}`);

console.log('   - magPercent:', f0.magPercent, '(Kỳ vọng: 25)');
if (f0.magPercent !== 25) throw new Error(`magPercent không khớp: ${f0.magPercent}`);

console.log('   - barHeightMm:', f0.barHeightMm, '(Kỳ vọng: 6)');
if (f0.barHeightMm !== 6) throw new Error(`barHeightMm không khớp: ${f0.barHeightMm}`);

console.log('   - quietMargins:', f0.quietMargins, '(Kỳ vọng: false)');
if (f0.quietMargins !== false) throw new Error(`quietMargins không khớp: ${f0.quietMargins}`);

console.log('   - humanReadable:', f0.humanReadable, '(Kỳ vọng: true)');
if (f0.humanReadable !== true) throw new Error(`humanReadable không khớp: ${f0.humanReadable}`);

console.log('   - dataContent:', f0.dataContent, '(Kỳ vọng: (01)05012345123455)');
if (f0.dataContent !== '(01)05012345123455') throw new Error(`dataContent không khớp: ${f0.dataContent}`);

if (!f0.ean128Config || !f0.ean128Config.items || f0.ean128Config.items.length !== 1) {
  throw new Error(`ean128Config items không hợp lệ: ${JSON.stringify(f0.ean128Config)}`);
}
const item0 = f0.ean128Config.items[0];
if (item0.ai !== '01' || item0.value !== '05012345123455') {
  throw new Error(`AI item 0 không khớp: ai=${item0.ai}, val=${item0.value}`);
}
console.log('   - ean128Config items: HỢP LỆ (AI 01, val: 05012345123455)');

// 4. Kiểm tra calculateEan128Bounds
const bounds = calculateEan128Bounds(
  f0.ean128Config,
  f0.magPercent,
  f0.barHeightMm,
  f0.humanReadable,
  f0.bearerBars,
  f0.bearerBox,
  f0.hGauges,
  f0.quietMargins
);
console.log('4. Kiểm tra kích thước tính toán:');
console.log(`   - Width: ${bounds.widthMm}mm (Gốc trong file: ${f0.widthMm}mm)`);
console.log(`   - Height: ${bounds.heightMm}mm (Gốc trong file: ${f0.heightMm}mm)`);
if (Math.abs(bounds.widthMm - f0.widthMm) > 0.05) {
  throw new Error(`Width tính toán lệch: ${bounds.widthMm} vs ${f0.widthMm}`);
}
if (Math.abs(bounds.heightMm - f0.heightMm) > 0.05) {
  throw new Error(`Height tính toán lệch: ${bounds.heightMm} vs ${f0.heightMm}`);
}

// 5. Serialize sang XML và Round-trip kiểm tra
console.log('5. Serialize lại sang XML...');
const xmlOut = CiffSerializer.serialize(doc);

if (!xmlOut.includes('<EAN128>')) {
  throw new Error('XML xuất ra không có thẻ <EAN128>');
}
if (!xmlOut.includes('<IntelligentEan128>1</IntelligentEan128>')) {
  throw new Error('XML xuất ra không có thẻ <IntelligentEan128>1</IntelligentEan128>');
}
if (!xmlOut.includes('05012345123455')) {
  throw new Error('XML xuất ra không chứa giá trị 05012345123455');
}

// 6. Kiểm tra quy tắc tính Check Digit cho Case Code (AI 01)
console.log('6. Kiểm tra quy tắc tính Check Digit (GS1 Modulo 10):');
import { validateEan128CheckDigit, formatEan128Date, parseEan128Date } from '../src';

// Chuỗi đúng: 05012345123455
const cdOk = validateEan128CheckDigit('01', '05012345123455');
if (!cdOk.isValid) throw new Error('05012345123455 phải hợp lệ');
console.log('   - 05012345123455: Hợp lệ (Check digit = 5)');

// Chuỗi sai số cuối: 05012345123412 (ảnh người dùng gửi) -> Check digit đúng là 7
const cdErr = validateEan128CheckDigit('01', '05012345123412');
if (cdErr.isValid) throw new Error('05012345123412 không được coi là hợp lệ');
if (cdErr.expectedCheckDigit !== '7') throw new Error(`Check digit kỳ vọng là 7 nhưng nhận ${cdErr.expectedCheckDigit}`);
if (cdErr.correctedValue !== '05012345123417') throw new Error(`Corrected value kỳ vọng 05012345123417 nhưng nhận ${cdErr.correctedValue}`);
console.log(`   - 05012345123412: Đã bắt lỗi đúng! Check digit tính được: ${cdErr.expectedCheckDigit}, Đề xuất sửa: ${cdErr.correctedValue}`);

// 7. Kiểm tra định dạng ngày tháng (YYMMDD vs YYMM00)
console.log('7. Kiểm tra định dạng Date AI (YYMMDD / YYMM00):');
const testDate = new Date(2026, 9, 24); // 24 tháng 10 năm 2026
const d1 = formatEan128Date(testDate, 'YYMMDD');
if (d1 !== '261024') throw new Error(`format YYMMDD lệch: ${d1}`);
console.log('   - Format YYMMDD: 261024 - HỢP LỆ');

const d2 = formatEan128Date(testDate, 'YYMM00');
if (d2 !== '261000') throw new Error(`format YYMM00 lệch: ${d2}`);
console.log('   - Format YYMM00: 261000 - HỢP LỆ');

console.log('--- TẤT CẢ KIỂM THỬ EAN128 ĐÃ THÀNH CÔNG 100%! ---');
