import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { CiffSerializer, TextField, isPriceField } from '../src';

console.log('--- BẮT ĐẦU KIỂM THỬ TRƯỜNG PRICE TRONG CIFF ENGINE ---');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const samplePath = path.resolve(__dirname, '../../../source/jobs/Price_sample.ciff');
if (!fs.existsSync(samplePath)) {
  throw new Error(`Không tìm thấy file mẫu tại: ${samplePath}`);
}

const rawUtf16 = fs.readFileSync(samplePath, 'utf16le');
console.log('1. Đọc file Price_sample.ciff thành công (kích thước:', rawUtf16.length, 'ký tự)');

// 2. Deserialize qua CiffSerializer
const doc = CiffSerializer.deserialize(rawUtf16);
console.log('2. Parse thành công CiffDocument.');
console.log('   - Thiết bị:', doc.targetPrinter.model);
console.log('   - Tổng số trường:', doc.fields.length, '(Kỳ vọng: 8)');

if (doc.fields.length !== 8) {
  throw new Error(`Số lượng trường không khớp: ${doc.fields.length} !== 8`);
}

// 3. Kiểm tra chi tiết 8 trường
const expectedFields = [
  { name: 'Field00', type: 'Fixed Text', currency: '£', defaultText: '12.00', content: '£12.00', promptVal: 'Default Value' },
  { name: 'Field01', type: 'User Entered Text', currency: '£', defaultText: '12.05', content: '£12.05', promptVal: 'Default Value' },
  { name: 'Field02', type: 'User Entered Text', currency: '£', defaultText: '0.00', content: '£0.00', promptVal: 'Blank' },
  { name: 'Field03', type: 'User Entered Text', currency: '£', defaultText: '0.00', content: '£0.00', promptVal: 'Last Value' },
  { name: 'Field04', type: 'User Entered Text', currency: '$', defaultText: '0.00', content: '$0.00', promptVal: 'Default Value' },
  { name: 'Field05', type: 'User Entered Text', currency: '€', defaultText: '0', content: '€0', promptVal: 'Default Value' },
  { name: 'Field06', type: 'Fixed Text', currency: '¥', defaultText: '0', content: '¥0', promptVal: 'Default Value' },
  { name: 'Field07', type: 'User Entered Text', currency: '£', defaultText: '5.00', minPrice: '5.00', maxPrice: '100.00', content: '£5.00', promptVal: 'Default Value' }
];

expectedFields.forEach((exp, idx) => {
  const f = doc.fields[idx] as TextField;
  if (!isPriceField(f)) {
    throw new Error(`Trường ${f.name} không được nhận diện là Price Field!`);
  }
  const cfg = f.priceConfig!;
  console.log(`   - [Trường ${f.name}] Loạt: ${cfg.priceType}, Giá trị: ${f.content}, Currency: ${cfg.customMajorCurrency || cfg.currencySelection}`);

  if (f.name !== exp.name) throw new Error(`${f.name} !== ${exp.name}`);
  if (cfg.priceType !== exp.type) throw new Error(`${f.name} priceType: ${cfg.priceType} !== ${exp.type}`);
  if (f.content !== exp.content) throw new Error(`${f.name} content: ${f.content} !== ${exp.content}`);
  if (cfg.promptValue !== exp.promptVal) throw new Error(`${f.name} promptValue: ${cfg.promptValue} !== ${exp.promptVal}`);
  if (exp.minPrice && cfg.minPrice !== exp.minPrice) throw new Error(`${f.name} minPrice: ${cfg.minPrice} !== ${exp.minPrice}`);
  if (exp.maxPrice && cfg.maxPrice !== exp.maxPrice) throw new Error(`${f.name} maxPrice: ${cfg.maxPrice} !== ${exp.maxPrice}`);
});

// 4. Serialize ngược lại XML và kiểm tra tính toàn vẹn (Round-trip)
const reXml = CiffSerializer.serialize(doc);
console.log('4. Serialize ngược lại Ciff XML thành công.');

if (!reXml.includes('<FldType>Price</FldType>')) {
  throw new Error('Thiếu <FldType>Price</FldType> trong XML xuất ra!');
}
if (!reXml.includes('<DataType>9</DataType>')) {
  throw new Error('Thiếu <DataType>9</DataType> trong XML xuất ra!');
}
if (!reXml.includes('Name="Field00Price"')) {
  throw new Error('Thiếu Header Price Name="Field00Price" trong XML xuất ra!');
}
if (!reXml.includes('ResetOnSel="UseBlank"') && !reXml.includes('<ResetOnSel>UseBlank</ResetOnSel>')) {
  throw new Error('Thiếu ResetOnSel UseBlank trong XML xuất ra!');
}
if (!reXml.includes('ResetOnSel="UseCurrent"') && !reXml.includes('<ResetOnSel>UseCurrent</ResetOnSel>')) {
  throw new Error('Thiếu ResetOnSel UseCurrent trong XML xuất ra!');
}
if (!reXml.includes('500') || !reXml.includes('10000')) {
  throw new Error('Thiếu Min/Max 500/10000 trong XML xuất ra!');
}

// 5. Re-parse XML đã serialize lại
const reDoc = CiffSerializer.deserialize(reXml);
if (reDoc.fields.length !== 8) {
  throw new Error(`Roundtrip: số lượng trường không khớp ${reDoc.fields.length} !== 8`);
}
for (let i = 0; i < 8; i++) {
  const f1 = doc.fields[i] as TextField;
  const f2 = reDoc.fields[i] as TextField;
  if (f1.content !== f2.content) {
    throw new Error(`Roundtrip: content không khớp ${f1.content} !== ${f2.content}`);
  }
}

console.log('>>> TẤT CẢ KIỂM THỬ TRƯỜNG PRICE HOÀN TOÀN THÀNH CÔNG 100%! <<<');
