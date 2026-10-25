import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  CiffSerializer,
  BarcodeField,
  calculateItfBounds,
  calculateItfCheckDigit,
  formatItfHumanReadable,
} from '../src';

console.log('--- BẮT ĐẦU KIỂM THỬ SECONDARY BARCODE (ITF) ---');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const samplePath = path.resolve(__dirname, '../../../source/secondaryBarcode/jobs/itf.ciff');
if (!fs.existsSync(samplePath)) {
  throw new Error(`Không tìm thấy file mẫu tại: ${samplePath}`);
}

const rawUtf16 = fs.readFileSync(samplePath, 'utf16le');
console.log('1. Đọc file itf.ciff thành công (kích thước:', rawUtf16.length, 'ký tự)');

// 2. Deserialize qua CiffSerializer
const doc = CiffSerializer.deserialize(rawUtf16);
console.log('2. Parse thành công CiffDocument.');
console.log('   - Thiết bị:', doc.targetPrinter.model);
console.log('   - Tổng số trường:', doc.fields.length);

const barcodeFields = doc.fields.filter((f) => f.type === 'BARCODE') as BarcodeField[];
if (barcodeFields.length !== 1) {
  throw new Error(`Số lượng trường Barcode không khớp: ${barcodeFields.length} !== 1`);
}

const f0 = barcodeFields[0];
if (f0.symbology !== 'ITF') throw new Error(`symbology phải là ITF, nhận: ${f0.symbology}`);
if (f0.dataContent !== '05012345123455') throw new Error(`dataContent phải là 05012345123455, nhận: ${f0.dataContent}`);
if (f0.magPercent !== 25) throw new Error(`magPercent: ${f0.magPercent} !== 25`);
if (f0.barHeightMm !== 10) throw new Error(`barHeightMm: ${f0.barHeightMm} !== 10`);
if (f0.thickThinRatio !== 2.5) throw new Error(`thickThinRatio: ${f0.thickThinRatio} !== 2.5`);
if (!f0.bearerBars) throw new Error('f0 phải có bearerBars');
if (f0.widthMm !== 41.58) throw new Error(`widthMm: ${f0.widthMm} !== 41.58`);
if (f0.heightMm !== 11.58) throw new Error(`heightMm: ${f0.heightMm} !== 11.58`);
console.log('   - Field00 (ITF-14): HỢP LỆ (41.58mm x 11.58mm)');

// 3. Test Check Digit & Formatting
const checkDigit = calculateItfCheckDigit('0501234512345');
if (checkDigit !== 5) throw new Error(`Check digit: ${checkDigit} !== 5`);
console.log('3. Tính toán Check Digit (Mod 10): HỢP LỆ');

const euroFormatted = formatItfHumanReadable('05012345123455', 'European (ITF14)');
if (euroFormatted !== '050 12345 12345 5') throw new Error(`European formatting: ${euroFormatted}`);

const usFormatted = formatItfHumanReadable('05012345123455', 'US (ITF14)');
if (usFormatted !== '0 50 12345 12345 5') throw new Error(`US formatting: ${usFormatted}`);
console.log('4. Định dạng Human Readable (European & US): HỢP LỆ');

// 5. Test bounds calculation
const calculated = calculateItfBounds('05012345123455', {
  magPercent: 25,
  barHeightMm: 10,
  thickThinRatio: 2.5,
  humanReadable: true,
  bearerBars: true,
  bearerBox: false,
  hGauges: false,
  quietMargins: true,
});
if (calculated.widthMm !== 41.58 || calculated.heightMm !== 11.58) {
  throw new Error(`Bounds calculation sai: ${JSON.stringify(calculated)}`);
}
console.log('5. Tính toán kích thước (calculateItfBounds): HỢP LỆ (41.58mm x 11.58mm)');

// 6. Test Serialize
const serialized = CiffSerializer.serialize(doc);
if (!serialized.includes('<ITF>')) throw new Error('Serialized thiếu thẻ <ITF>');
if (!serialized.includes('<BearerBars>1</BearerBars>')) throw new Error('Serialized thiếu <BearerBars>1</BearerBars>');
if (!serialized.includes('<W>4158</W>')) throw new Error('Serialized thiếu thẻ <W>4158</W>');
console.log('6. Serialize CIFF với thẻ <ITF> và <W>4158</W>: HỢP LỆ');

console.log('--- TẤT CẢ KIỂM THỬ ITF THÀNH CÔNG ---');
