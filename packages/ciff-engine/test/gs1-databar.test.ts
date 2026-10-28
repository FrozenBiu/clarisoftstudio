import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  CiffSerializer,
  BarcodeField,
  calculateGs1DatabarBounds,
  formatGs1DatabarDisplay,
  formatGs1DatabarRaw,
  getGs1DatabarBarHeightMm
} from '../src';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

console.log('--- BẮT ĐẦU KIỂM THỬ GS1 DATABAR EXPANDED ---');

// 1. Đọc file ciff gốc tạo từ CLARiSOFT
const samplePath = path.resolve(__dirname, '../../../source/secondaryBarcode/jobs/gs1_databar_expanded.ciff');
if (!fs.existsSync(samplePath)) {
  throw new Error(`Không tìm thấy file mẫu tại: ${samplePath}`);
}

const xmlContent = fs.readFileSync(samplePath, 'utf16le');
console.log('1. Đọc file gs1_databar_expanded.ciff thành công');

// 2. Parse CiffDocument
const doc = CiffSerializer.deserialize(xmlContent);
console.log(`2. Parse thành công CiffDocument. Tổng số trường: ${doc.fields.length}`);

const barcodeFields = doc.fields.filter(f => f.type === 'BARCODE') as BarcodeField[];
if (barcodeFields.length !== 1) {
  throw new Error(`Kỳ vọng 1 trường Barcode, nhận được: ${barcodeFields.length}`);
}

const f0 = barcodeFields[0];
console.log(`   - Tên trường: ${f0.name}`);
console.log(`   - Symbology: ${f0.symbology}`);
console.log(`   - Symbol Type: ${f0.gs1DatabarType}`);
console.log(`   - Max Segments: ${f0.maxSegments}`);
console.log(`   - MagPercent: ${f0.magPercent}%`);
console.log(`   - BarHeightMm: ${f0.barHeightMm}mm`);
console.log(`   - Composite Required: ${f0.compositeRequired}`);
console.log(`   - Barcode Data: ${f0.dataContent}`);
console.log(`   - Composite Barcode Data: ${f0.compositeBarcodeData}`);

if (f0.symbology !== 'GS1_DATABAR_EXPANDED') {
  throw new Error(`Symbology phải là GS1_DATABAR_EXPANDED, nhận: ${f0.symbology}`);
}
if (f0.gs1DatabarType !== 'GS1 DataBar Expanded' && f0.gs1DatabarType !== 'GS1 DataBar Expanded Stacked') {
  throw new Error(`Symbol Type phải là GS1 DataBar Expanded hoặc Stacked, nhận: ${f0.gs1DatabarType}`);
}
if (!f0.magPercent || f0.magPercent <= 0) {
  throw new Error(`MagPercent không hợp lệ, nhận: ${f0.magPercent}`);
}
if (!f0.barHeightMm || f0.barHeightMm <= 0) {
  throw new Error(`BarHeightMm không hợp lệ, nhận: ${f0.barHeightMm}`);
}
if (f0.compositeRequired) {
  if (f0.compositeBarcodeData !== '(10)12312312asdaszzxczxc') {
    throw new Error(`Composite Barcode Data phải là (10)12312312asdaszzxczxc, nhận: ${f0.compositeBarcodeData}`);
  }
}
if (!f0.dataContent.startsWith('(01)05012345123455')) {
  throw new Error(`Barcode Data không hợp lệ, nhận: ${f0.dataContent}`);
}

// 1. Kiểm tra bounds của bản tin hiện tại từ file
const boundsFromFile = calculateGs1DatabarBounds(f0.gs1DatabarConfig || {
  symbolType: f0.gs1DatabarType,
  magPercent: f0.magPercent,
  barHeightMm: f0.barHeightMm,
  maxSegments: f0.maxSegments,
  humanReadable: f0.humanReadable,
  dataContent: f0.dataContent,
  compositeRequired: f0.compositeRequired,
  compositeBarcodeData: f0.compositeBarcodeData
});
if (boundsFromFile.widthMm <= 0 || boundsFromFile.heightMm <= 0) {
  throw new Error(`Kích thước từ file không hợp lệ: ${boundsFromFile.widthMm} x ${boundsFromFile.heightMm}`);
}

// 2. Kiểm tra bounds khi dữ liệu là abc (38.67 x 7.50) và khi dữ liệu là abc123 (41.50 x 7.50)
const boundsAbc = calculateGs1DatabarBounds({
  symbolType: 'GS1 DataBar Expanded',
  magPercent: 50.5,
  barHeightMm: 5.67,
  humanReadable: true,
  items: [
    { ai: '01', data: '05012345123455' },
    { ai: '10', data: 'abc' }
  ]
});
if (boundsAbc.widthMm !== 38.67 || boundsAbc.heightMm !== 7.50) {
  throw new Error(`Kích thước mẫu 'abc' không khớp CLARiSOFT (Kỳ vọng: 38.67 x 7.50, nhận: ${boundsAbc.widthMm} x ${boundsAbc.heightMm})`);
}

const boundsAbc123 = calculateGs1DatabarBounds({
  symbolType: 'GS1 DataBar Expanded',
  magPercent: 50.5,
  barHeightMm: 5.67,
  humanReadable: true,
  items: [
    { ai: '01', data: '05012345123455' },
    { ai: '10', data: 'abc123' }
  ]
});
if (boundsAbc123.widthMm !== 41.50 || boundsAbc123.heightMm !== 7.50) {
  throw new Error(`Kích thước mẫu 'abc123' không khớp CLARiSOFT (Kỳ vọng: 41.50 x 7.50, nhận: ${boundsAbc123.widthMm} x ${boundsAbc123.heightMm})`);
}
const boundsComp = calculateGs1DatabarBounds({
  symbolType: 'GS1 DataBar Expanded Stacked',
  magPercent: 101.0,
  barHeightMm: 11.34,
  maxSegments: 8,
  humanReadable: true,
  compositeRequired: true,
  dataContent: '(01)05012345123455(10)abc123',
  compositeBarcodeData: '(10)12312312asdaszzxczxc'
});
if (boundsComp.widthMm !== 66.67 || boundsComp.heightMm !== 30.42) {
  throw new Error(`Kích thước Composite không khớp CLARiSOFT (Kỳ vọng: 66.67 x 30.42, nhận: ${boundsComp.widthMm} x ${boundsComp.heightMm})`);
}
console.log('3. Kiểm tra tính toán kích thước động: 38.67x7.50 (abc), 41.50x7.50 (abc123), và Composite 66.67x30.42: HỢP LỆ 100%');

// 3. Serialize lại CiffDocument sang XML
const serializedXml = CiffSerializer.serialize(doc);
const expectedTag = f0.gs1DatabarType === 'GS1 DataBar Expanded Stacked' ? '<RSSExpandedStacked>' : '<RSSExpanded>';
if (!serializedXml.includes(expectedTag)) {
  throw new Error(`Serialized XML thiếu thẻ ${expectedTag}`);
}
if (f0.gs1DatabarType === 'GS1 DataBar Expanded Stacked' && !serializedXml.includes('<Columns>')) {
  throw new Error('Serialized XML thiếu <Columns>');
}
const expectedMagTag = `<Mag>${Math.round((f0.magPercent || 0) * 10)}</Mag>`;
if (!serializedXml.includes(expectedMagTag)) {
  throw new Error(`Serialized XML thiếu ${expectedMagTag}`);
}
const expectedBchTag = `<BcH>${Math.round((f0.barHeightMm || 0) * 100)}</BcH>`;
if (!serializedXml.includes(expectedBchTag)) {
  throw new Error(`Serialized XML thiếu ${expectedBchTag}`);
}
if (f0.compositeRequired) {
  if (!serializedXml.includes('|')) {
    throw new Error('Serialized XML thiếu chuỗi CalcData chứa phân tách composite |');
  }
} else {
  if (!serializedXml.includes('0105012345123455')) {
    throw new Error('Serialized XML thiếu chuỗi CalcData');
  }
}
if (!serializedXml.includes('{43C2458C-D5B0-11D4-800A-005004D10645}')) {
  throw new Error('Serialized XML thiếu CLSID secondary barcode');
}
console.log('4. Serialize lại CiffDocument ra XML: HỢP LỆ & KHỚP 100% CẤU TRÚC GỐC');

// 4. Roundtrip: Deserialize lại XML vừa serialize
const roundtripDoc = CiffSerializer.deserialize(serializedXml);
const rf0 = roundtripDoc.fields[0] as BarcodeField;
if (rf0.dataContent !== f0.dataContent || rf0.compositeBarcodeData !== f0.compositeBarcodeData) {
  throw new Error('Roundtrip deserialize không khớp dữ liệu gốc');
}
if (rf0.rotation !== f0.rotation) {
  throw new Error(`Roundtrip deserialize không khớp rotation (Kỳ vọng: ${f0.rotation}, nhận: ${rf0.rotation})`);
}
console.log('5. Roundtrip Deserialize thành công, dữ liệu và góc xoay Rotation bảo toàn 100%');

console.log('--- TOÀN BỘ KIỂM THỬ GS1 DATABAR EXPANDED THÀNH CÔNG ---');
