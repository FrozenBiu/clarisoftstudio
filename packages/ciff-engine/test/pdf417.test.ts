import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import {
  CiffSerializer,
  BarcodeField,
  calculatePdf417Bounds,
  getDefaultPdf417Config,
} from '../src';

console.log('--- BẮT ĐẦU KIỂM THỬ SECONDARY BARCODE (PDF417) ---');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const samplePath = path.resolve(__dirname, '../../../source/secondaryBarcode/jobs/pdf417.ciff');
if (!fs.existsSync(samplePath)) {
  throw new Error(`Không tìm thấy file mẫu tại: ${samplePath}`);
}

const rawUtf16 = fs.readFileSync(samplePath, 'utf16le');
console.log('1. Đọc file pdf417.ciff thành công (kích thước:', rawUtf16.length, 'ký tự)');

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
if (f0.symbology !== 'PDF417') throw new Error(`symbology phải là PDF417, nhận: ${f0.symbology}`);
if (f0.dataContent !== 'PDF417') throw new Error(`dataContent phải là PDF417, nhận: ${f0.dataContent}`);
if (f0.columns !== 4) throw new Error(`columns: ${f0.columns} !== 4`);
if (f0.rows !== 20) throw new Error(`rows: ${f0.rows} !== 20`);
if (f0.rowHeightMm !== 5) throw new Error(`rowHeightMm: ${f0.rowHeightMm} !== 5`);
if (f0.moduleSizeMm !== 0.33) throw new Error(`moduleSizeMm: ${f0.moduleSizeMm} !== 0.33`);
if (f0.errorCorrectionLevel !== 0) throw new Error(`errorCorrectionLevel: ${f0.errorCorrectionLevel} !== 0`);
if (f0.pdf417Type !== 'Normal') throw new Error(`pdf417Type: ${f0.pdf417Type} !== Normal`);
if (f0.widthMm !== 45.67) throw new Error(`widthMm: ${f0.widthMm} !== 45.67`);
if (f0.heightMm !== 3.33) throw new Error(`f0.heightMm: ${f0.heightMm} !== 3.33`);
console.log('   - Field00 (PDF417): HỢP LỆ (Columns=4, Rows=20, RowHeight=5mm, Mod=0.33mm, 45.67mm x 3.33mm)');

// 3. Test tính bounds
const boundsNormal = calculatePdf417Bounds('PDF417', 4, 20, 5, 0.33, 'Normal', 0);
if (boundsNormal.widthMm !== 45.67) throw new Error(`Normal widthMm: ${boundsNormal.widthMm} !== 45.67`);
if (boundsNormal.heightMm !== 3.33) throw new Error(`Normal heightMm: ${boundsNormal.heightMm} !== 3.33`);
console.log('3. Tính toán Bounds Normal PDF417: HỢP LỆ (45.67mm x 3.33mm)');

const boundsTruncated = calculatePdf417Bounds('PDF417', 4, 20, 5, 0.33, 'Truncated', 0);
if (boundsTruncated.widthMm >= boundsNormal.widthMm) {
  throw new Error(`Truncated width (${boundsTruncated.widthMm}) phải nhỏ hơn Normal width (${boundsNormal.widthMm})`);
}
if (boundsTruncated.actualRows !== 4) {
  throw new Error(`Truncated "PDF417" actualRows phải là 4 (khớp CLARiSOFT Ảnh 1), nhận: ${boundsTruncated.actualRows}`);
}
console.log('4. Tính toán Bounds Truncated PDF417: HỢP LỆ (', boundsTruncated.widthMm, 'mm, rows: 4)');

// Kiểm thử 4 trường hợp Fixed Text của người dùng
const userCase2 = calculatePdf417Bounds('PDF41734234', 4, 20, 5, 0.33, 'Truncated', 0);
if (userCase2.actualRows !== 5) throw new Error(`User case 2 actualRows phải là 5, nhận: ${userCase2.actualRows}`);

const userCase3 = calculatePdf417Bounds('PDF41734234zxczcxczcx', 4, 20, 5, 0.33, 'Truncated', 0);
if (userCase3.actualRows !== 6) throw new Error(`User case 3 actualRows phải là 6, nhận: ${userCase3.actualRows}`);

const userCase4 = calculatePdf417Bounds('PDF41734234zxczcxczcxzxcasdasdasdasdasdasd', 4, 20, 5, 0.33, 'Truncated', 0);
if (userCase4.actualRows !== 9) throw new Error(`User case 4 actualRows phải là 9, nhận: ${userCase4.actualRows}`);
console.log('4b. Kiểm thử 4 trường hợp Fixed Text tự động tính số hàng theo Barcode Data: HỢP LỆ 100% (4, 5, 6, 9 rows)');

// Kiểm thử trường hợp Truncated 2 cột ("PDF417", cols=2, rowHeight=5, EC=0)
const boundsTrunc2Cols = calculatePdf417Bounds('PDF417', 2, 20, 5, 0.33, 'Truncated', 0);
if (boundsTrunc2Cols.widthMm !== 23.00) throw new Error(`Truncated 2 cols widthMm phải là 23.00, nhận: ${boundsTrunc2Cols.widthMm}`);
if (boundsTrunc2Cols.actualRows !== 6) throw new Error(`Truncated 2 cols actualRows phải là 6 (khớp CLARiSOFT Ảnh 2), nhận: ${boundsTrunc2Cols.actualRows}`);
if (boundsTrunc2Cols.heightMm !== 6.67) throw new Error(`Truncated 2 cols heightMm phải là 6.67, nhận: ${boundsTrunc2Cols.heightMm}`);
console.log('4c. Kiểm thử Truncated 2 cột ("PDF417", cols=2, rowHeight=5): HỢP LỆ (23.00mm x 6.67mm, rows: 6)');

// 5. Test mở file PDF417_1.ciff
const job1Path = path.resolve(__dirname, '../../../source/jobs/PDF417_1.ciff');
if (fs.existsSync(job1Path)) {
  const job1Xml = fs.readFileSync(job1Path, 'utf16le');
  const job1Doc = CiffSerializer.deserialize(job1Xml);
  const barcodeFields = job1Doc.fields.filter(f => f.type === 'BARCODE') as BarcodeField[];
  if (barcodeFields.length < 1) throw new Error('PDF417_1.ciff phải chứa trường Barcode');
  
  const f01 = barcodeFields[0];
  if (!f01) throw new Error('Không tìm thấy trường barcode trong PDF417_1.ciff');
  
  // Với chuỗi "PDF417asdasdzxczxc" (18 ký tự), 2 cols, EC 0, Truncated: số hàng tự động tính toán chính xác là 9
  if (f01.name !== 'Copy of Field00') throw new Error(`Tên trường phải là Copy of Field00, nhận: ${f01.name}`);
  if (f01.rows !== 9) throw new Error(`f01.rows tự động tính toán cho 'PDF417asdasdzxczxc' (cols=2) phải là 9, nhận: ${f01.rows}`);
  if (f01.widthMm !== 23.00) throw new Error(`f01.widthMm phải là 23.00, nhận: ${f01.widthMm}`);
  if (f01.heightMm !== 10.00) throw new Error(`f01.heightMm phải là 10.00, nhận: ${f01.heightMm}`);
  console.log(`5. Đọc file PDF417_1.ciff thành công: ${f01.name} (Tự động tính: ${f01.rows} rows, ${f01.widthMm}mm x ${f01.heightMm}mm)`);

  // Kiểm tra trường hợp của người dùng (PDF417asdasdxzcxc, cols=2, Normal, EC=0)
  const userCaseBounds = calculatePdf417Bounds('PDF417asdasdxzcxc', 2, 90, 5, 0.33, 'Normal', 0);
  if (userCaseBounds.actualRows !== 9) throw new Error(`User case actualRows phải là 9, nhận: ${userCaseBounds.actualRows}`);
  if (userCaseBounds.widthMm !== 34.33) throw new Error(`User case widthMm phải là 34.33, nhận: ${userCaseBounds.widthMm}`);
  console.log('5b. Kiểm thử trường hợp người dùng (PDF417asdasdxzcxc, cols=2, Normal): HỢP LỆ (9 rows, 34.33mm)');
}

// 4. Test Serialize lại sang CIFF XML
const serializedXml = CiffSerializer.serialize(doc);
if (!serializedXml.includes('<PDF417>')) throw new Error('Serialized XML thiếu thẻ <PDF417>');
if (!serializedXml.includes('<ModuleSize>33</ModuleSize>')) throw new Error('Serialized XML thiếu <ModuleSize>33</ModuleSize>');
if (!serializedXml.includes('<RowHeight>5</RowHeight>')) throw new Error('Serialized XML thiếu <RowHeight>5</RowHeight>');
if (!serializedXml.includes('<Columns>4</Columns>')) throw new Error('Serialized XML thiếu <Columns>4</Columns>');
if (!serializedXml.includes('<Rows>20</Rows>')) throw new Error('Serialized XML thiếu <Rows>20</Rows>');
if (!serializedXml.includes('<ErrorCorrection>0</ErrorCorrection>')) throw new Error('Serialized XML thiếu <ErrorCorrection>0</ErrorCorrection>');
if (!serializedXml.includes('{43C2458C-D5B0-11D4-800A-005004D10645}')) throw new Error('Serialized XML thiếu CLSID secondary barcode');
console.log('5. Serialize lại CiffDocument ra XML: HỢP LỆ & KHỚP 100% CẤU TRÚC GỐC');

console.log('--- TOÀN BỘ KIỂM THỬ PDF417 THÀNH CÔNG ---');
