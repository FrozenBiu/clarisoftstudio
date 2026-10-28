import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";
import { CiffSerializer, TextField, isPriceField } from "../src";

console.log("--- BẮT ĐẦU KIỂM THỬ TRƯỜNG PRICE TRONG CIFF ENGINE ---");

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const samplePath = path.resolve(
  __dirname,
  "../../../source/jobs/Price_sample.ciff",
);
if (!fs.existsSync(samplePath)) {
  throw new Error(`Không tìm thấy file mẫu tại: ${samplePath}`);
}

const rawUtf16 = fs.readFileSync(samplePath, "utf16le");
console.log(
  "1. Đọc file Price_sample.ciff thành công (kích thước:",
  rawUtf16.length,
  "ký tự)",
);

// 2. Deserialize qua CiffSerializer
const doc = CiffSerializer.deserialize(rawUtf16);
console.log("2. Parse thành công CiffDocument.");
console.log("   - Thiết bị:", doc.targetPrinter.model);
console.log("   - Tổng số trường:", doc.fields.length, "(Kỳ vọng >= 8)");

if (doc.fields.length < 8) {
  throw new Error(`Số lượng trường không đủ: ${doc.fields.length} < 8`);
}

// 3. Kiểm tra chi tiết 8 trường đầu
const expectedFields = [
  {
    name: "Field00",
    type: "Fixed Text",
    currency: "£",
    defaultText: "11.00",
    content: "£11.00",
    promptVal: "Default Value",
  },
  {
    name: "Field01",
    type: "User Entered Text",
    currency: "£",
    defaultText: "12.05",
    content: "£12.05",
    promptVal: "Default Value",
  },
  {
    name: "Field02",
    type: "User Entered Text",
    currency: "£",
    defaultText: "0.00",
    content: "£0.00",
    promptVal: "Blank",
  },
  {
    name: "Field03",
    type: "User Entered Text",
    currency: "£",
    defaultText: "0.00",
    content: "£0.00",
    promptVal: "Last Value",
  },
  {
    name: "Field04",
    type: "User Entered Text",
    currency: "$",
    defaultText: "0.00",
    content: "$0.00",
    promptVal: "Default Value",
  },
  {
    name: "Field05",
    type: "User Entered Text",
    currency: "€",
    defaultText: "0",
    content: "€0",
    promptVal: "Default Value",
  },
  {
    name: "Field06",
    type: "Fixed Text",
    currency: "¥",
    defaultText: "0",
    content: "¥0",
    promptVal: "Default Value",
  },
  {
    name: "Field07",
    type: "User Entered Text",
    currency: "£",
    defaultText: "5.00",
    minPrice: "5.00",
    maxPrice: "100.00",
    content: "£5.00",
    promptVal: "Default Value",
  },
];

expectedFields.forEach((exp, idx) => {
  const f = doc.fields[idx] as TextField;
  if (!isPriceField(f)) {
    throw new Error(`Trường ${f.name} không được nhận diện là Price Field!`);
  }
  const cfg = f.priceConfig!;
  console.log(
    `   - [Trường ${f.name}] Loạt: ${cfg.priceType}, Giá trị: ${f.content}, Currency: ${cfg.customMajorCurrency || cfg.currencySelection}`,
  );

  if (f.name !== exp.name) throw new Error(`${f.name} !== ${exp.name}`);
  if (cfg.priceType !== exp.type)
    throw new Error(`${f.name} priceType: ${cfg.priceType} !== ${exp.type}`);
  if (f.content !== exp.content)
    throw new Error(`${f.name} content: ${f.content} !== ${exp.content}`);
  if (cfg.promptValue !== exp.promptVal)
    throw new Error(
      `${f.name} promptValue: ${cfg.promptValue} !== ${exp.promptVal}`,
    );
  if (exp.minPrice && cfg.minPrice !== exp.minPrice)
    throw new Error(`${f.name} minPrice: ${cfg.minPrice} !== ${exp.minPrice}`);
  if (exp.maxPrice && cfg.maxPrice !== exp.maxPrice)
    throw new Error(`${f.name} maxPrice: ${cfg.maxPrice} !== ${exp.maxPrice}`);
});

// 4. Serialize ngược lại XML và kiểm tra tính toàn vẹn (Round-trip)
const reXml = CiffSerializer.serialize(doc);
console.log("4. Serialize ngược lại Ciff XML thành công.");

if (!reXml.includes("<FldType>Price</FldType>")) {
  throw new Error("Thiếu <FldType>Price</FldType> trong XML xuất ra!");
}
if (!reXml.includes("<DataType>9</DataType>")) {
  throw new Error("Thiếu <DataType>9</DataType> trong XML xuất ra!");
}
if (!reXml.includes('Name="Field00Price"')) {
  throw new Error('Thiếu Header Price Name="Field00Price" trong XML xuất ra!');
}
if (
  !reXml.includes('ResetOnSel="UseBlank"') &&
  !reXml.includes("<ResetOnSel>UseBlank</ResetOnSel>")
) {
  throw new Error("Thiếu ResetOnSel UseBlank trong XML xuất ra!");
}
if (
  !reXml.includes('ResetOnSel="UseCurrent"') &&
  !reXml.includes("<ResetOnSel>UseCurrent</ResetOnSel>")
) {
  throw new Error("Thiếu ResetOnSel UseCurrent trong XML xuất ra!");
}
if (!reXml.includes("500") || !reXml.includes("10000")) {
  throw new Error("Thiếu Min/Max 500/10000 trong XML xuất ra!");
}

// 5. Re-parse XML đã serialize lại
const reDoc = CiffSerializer.deserialize(reXml);
if (reDoc.fields.length !== doc.fields.length) {
  throw new Error(
    `Roundtrip: số lượng trường không khớp ${reDoc.fields.length} !== ${doc.fields.length}`,
  );
}
for (let i = 0; i < doc.fields.length; i++) {
  const f1 = doc.fields[i] as TextField;
  const f2 = reDoc.fields[i] as TextField;
  if (f1.content !== f2.content) {
    throw new Error(
      `Roundtrip: content không khớp ${f1.content} !== ${f2.content}`,
    );
  }
}

// 6. Kiểm tra hàm validatePriceConfig
import { validatePriceConfig } from "../src";
const validCfg = { ...(doc.fields[7] as TextField).priceConfig! }; // defaultText: 5.00, minPrice: 5.00, maxPrice: 100.00
const r1 = validatePriceConfig(validCfg);
if (!r1.valid)
  throw new Error(
    `Kiểm thử validate thất bại cho cấu hình hợp lệ: ${r1.error}`,
  );

// Test: min > max
const rMinMax = validatePriceConfig({
  ...validCfg,
  minPrice: "150",
  maxPrice: "100",
});
if (rMinMax.valid) throw new Error("Cần bắt lỗi khi minPrice > maxPrice");
console.log("   - Đã bắt lỗi đúng khi minPrice > maxPrice:", rMinMax.error);

// Test: default < min
const rDefMin = validatePriceConfig({
  ...validCfg,
  defaultText: "4.00",
  minPrice: "5.00",
  maxPrice: "100.00",
});
if (rDefMin.valid) throw new Error("Cần bắt lỗi khi default < min");
console.log("   - Đã bắt lỗi đúng khi default < min:", rDefMin.error);

// Test: default > max
const rDefMax = validatePriceConfig({
  ...validCfg,
  defaultText: "105.00",
  minPrice: "5.00",
  maxPrice: "100.00",
});
if (rDefMax.valid) throw new Error("Cần bắt lỗi khi default > max");
console.log("   - Đã bắt lỗi đúng khi default > max:", rDefMax.error);

// 7. Kiểm tra dấu phân cách thập phân chuẩn CLARiSOFT (Euro dùng dấu phẩy, các loại khác dùng dấu chấm)
import {
  buildHigherFmt,
  parseHigherFmt,
  priceToMinorUnits,
  minorUnitsToPrice,
  formatPriceValue,
} from "../src";
const euroFmt = buildHigherFmt("€", 2, "Currency+Value");
if (euroFmt !== "'€'P','pp") {
  throw new Error(
    `Định dạng Euro HigherFmt không đúng: ${euroFmt} !== '€'P','pp`,
  );
}
console.log("   - HigherFmt Euro chuẩn:", euroFmt);

const dollarFmt = buildHigherFmt("$", 2, "Currency+Value");
if (dollarFmt !== "'$'P'.'pp") {
  throw new Error(
    `Định dạng Dollar HigherFmt không đúng: ${dollarFmt} !== '$'P'.'pp`,
  );
}
console.log("   - HigherFmt Dollar chuẩn:", dollarFmt);

const parsedEuro = parseHigherFmt("'€'P','pp");
if (parsedEuro.currencySymbol !== "€" || parsedEuro.decimalPlaces !== 2) {
  throw new Error(`Parse HigherFmt Euro lỗi: ${JSON.stringify(parsedEuro)}`);
}
console.log("   - Parse HigherFmt Euro với dấu phẩy thành công:", parsedEuro);

if (
  priceToMinorUnits("12,05", 2) !== 1205 ||
  priceToMinorUnits("12.05", 2) !== 1205
) {
  throw new Error("Chuyển đổi minor units thất bại cho dấu phẩy / dấu chấm");
}
console.log(
  "   - Chuyển đổi 12,05 và 12.05 sang minor units thành công (1205)",
);

const euroVal = formatPriceValue("12,05", {
  ...validCfg,
  currencySelection: "€¢ (Euro)",
  customMajorCurrency: "€",
  decimalPlaces: 2,
});
if (euroVal !== "€12,05") {
  throw new Error(`Format giá trị Euro không đúng: ${euroVal} !== €12,05`);
}
console.log("   - Format giá trị Euro hiển thị chuẩn:", euroVal);

console.log(">>> TẤT CẢ KIỂM THỬ TRƯỜNG PRICE HOÀN TOÀN THÀNH CÔNG 100%! <<<");
