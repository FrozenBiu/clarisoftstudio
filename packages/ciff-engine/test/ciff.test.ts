import { CiffDocument, CiffSerializer, CiffConverter, UsbExporter } from '../src';

async function runTests() {
  console.log('--- BẮT ĐẦU KIỂM THỬ CIFF ENGINE ---');

  // 1. Kiểm tra bộ chuyển đổi toạ độ và DPI
  console.log('1. Kiểm thử chuyển đổi toạ độ mm <-> dots (300 DPI):');
  const mm = 25.4; // 1 inch
  const dots = CiffConverter.mmToDots(mm, 300);
  console.log(`   ${mm} mm -> ${dots} dots (Kỳ vọng: 300 dots)`);
  if (dots !== 300) throw new Error('Sai lệch chuyển đổi DPI!');

  const hMM = CiffConverter.mmToHundredths(53.0);
  console.log(`   53 mm -> ${hMM} Hundredths (Kỳ vọng: 5300)`);
  if (hMM !== 5300) throw new Error('Sai lệch Hundredths of MM!');

  // 2. Tạo một bản tin mẫu hoàn chỉnh
  console.log('\n2. Khởi tạo bản tin mẫu CiffDocument:');
  const sampleDoc: CiffDocument = {
    version: '1.0',
    header: {
      units: 'HundredthsOfMM',
      versionInfo: 'Version 4.510 SP20',
      lastDownloaded: new Date().toISOString()
    },
    targetPrinter: {
      model: 'Videojet DataFlex 6320',
      dpi: 300,
      printheadWidthMm: 53.0,
      printheadHeightMm: 100.0
    },
    jobMetadata: {
      jobCode: 'SKU_COFFEE_250G',
      description: 'Cà phê túi 250g Hạn dùng 12 tháng'
    },
    fields: [
      {
        id: 'FLD_FIXED_TITLE',
        name: 'ProductTitle',
        type: 'TEXT_FIXED',
        xMm: 2.0,
        yMm: 2.0,
        widthMm: 45.0,
        heightMm: 6.0,
        rotation: 0,
        fontFace: 'Arial',
        fontSizeDots: 28,
        bold: true,
        content: 'CA PHE NGUYEN CHAT 250G'
      },
      {
        id: 'FLD_EXPIRY_DATE',
        name: 'ExpiryDate',
        type: 'TEXT_VARIABLE',
        xMm: 2.0,
        yMm: 10.0,
        widthMm: 30.0,
        heightMm: 5.0,
        rotation: 0,
        fontFace: 'Courier',
        fontSizeDots: 22,
        content: '{EXPIRY:+365d}',
        variableConfig: {
          source: 'EXPIRY',
          formatString: 'DD/MM/YYYY',
          offsetDays: 365
        }
      },
      {
        id: 'FLD_COUNTER_BATCH',
        name: 'BatchCounter',
        type: 'TEXT_VARIABLE',
        xMm: 2.0,
        yMm: 16.0,
        widthMm: 25.0,
        heightMm: 5.0,
        rotation: 0,
        fontFace: 'Arial',
        fontSizeDots: 20,
        content: '{COUNTER:1}',
        variableConfig: {
          source: 'COUNTER',
          counterConfig: {
            startVal: 1,
            endVal: 999999,
            stepSize: 1,
            currVal: 1,
            padChar: '0',
            padLength: 6,
            rollover: true
          }
        }
      },
      {
        id: 'FLD_BARCODE_EAN13',
        name: 'ProductBarcode',
        type: 'BARCODE',
        xMm: 2.0,
        yMm: 23.0,
        widthMm: 38.0,
        heightMm: 15.0,
        rotation: 0,
        symbology: 'EAN13',
        mag: 2,
        barHeightDots: 60,
        humanReadable: true,
        humanReadablePos: 'BELOW',
        dataContent: '8934567890128'
      },
      {
        id: 'FLD_BOX_FRAME',
        name: 'OutlineFrame',
        type: 'GRAPHIC',
        xMm: 0.5,
        yMm: 0.5,
        widthMm: 52.0,
        heightMm: 40.0,
        rotation: 0,
        shape: 'OUTLINE_BOX',
        lineWidthDots: 2
      }
    ]
  };

  // 3. Serialize thành XML
  console.log('\n3. Đóng gói CIFF XML qua CiffSerializer:');
  const xml = CiffSerializer.serialize(sampleDoc);
  console.log('--- CIFF XML Output (Trích xuất 500 ký tự đầu) ---');
  console.log(xml.slice(0, 500));
  console.log('...\n--- Hết đoạn trích xuất ---');

  if (!xml.includes('<ImageDesign') || !xml.includes('SKU_COFFEE_250G') && !xml.includes('CA PHE NGUYEN CHAT 250G')) {
    throw new Error('XML bị thiếu thẻ gốc hoặc nội dung bản tin!');
  }

  // 4. Parse ngược (Deserialize)
  console.log('\n4. Đọc ngược lại CIFF XML thành CiffDocument:');
  const parsedDoc = CiffSerializer.deserialize(xml);
  console.log(`   DPI: ${parsedDoc.targetPrinter.dpi}`);
  console.log(`   Kích thước đầu in: ${parsedDoc.targetPrinter.printheadWidthMm} x ${parsedDoc.targetPrinter.printheadHeightMm} mm`);
  console.log(`   Tổng số trường phần tử: ${parsedDoc.fields.length} (Kỳ vọng: 5)`);

  if (parsedDoc.fields.length !== 5) {
    throw new Error(`Số lượng trường không khớp: ${parsedDoc.fields.length} !== 5`);
  }

  // 5. Kiểm thử gói xuất USB
  console.log('\n5. Kiểm thử tạo cấu trúc file cho USB:');
  const usbFiles = UsbExporter.generateUsbPackage(sampleDoc);
  console.log(`   Số tệp xuất ra: ${usbFiles.length}`);
  usbFiles.forEach(f => console.log(`   -> File USB: /${f.relativePath} (Kích thước: ${f.content.length} bytes)`));

  if (usbFiles.length < 2 || !usbFiles[0].relativePath.endsWith('.ciff')) {
    throw new Error('Cấu trúc file USB không đúng!');
  }

  // 6. Kiểm thử đọc trực tiếp file mẫu gốc từ CLARiSOFT (sample_job.ciff - UTF16-LE)
  console.log('\n6. Kiểm thử đọc file mẫu CLARiSOFT gốc (source/jobs/sample_job.ciff):');
  const fs = await import('fs');
  const path = await import('path');
  const samplePath = path.resolve(import.meta.dirname, '../../../source/jobs/sample_job.ciff');
  
  if (fs.existsSync(samplePath)) {
    const rawBuf = fs.readFileSync(samplePath);
    let sampleContent = '';
    if (rawBuf[0] === 0xff && rawBuf[1] === 0xfe) {
      sampleContent = rawBuf.toString('utf16le');
    } else {
      sampleContent = rawBuf.toString('utf8');
    }
    const originalDoc = CiffSerializer.deserialize(sampleContent);
    console.log(`   Model: ${originalDoc.targetPrinter.model}`);
    console.log(`   Kích thước: ${originalDoc.targetPrinter.printheadWidthMm} x ${originalDoc.targetPrinter.printheadHeightMm} mm`);
    console.log(`   Số trường: ${originalDoc.fields.length} (Kỳ vọng: 6)`);
    originalDoc.fields.forEach((f, idx) => {
      console.log(`     [${idx + 1}] ${f.name} (${f.type}) @ (${f.xMm}, ${f.yMm}) mm -> "${(f as any).content || ''}"`);
    });

    if (originalDoc.fields.length !== 6) {
      throw new Error(`Đọc sample_job.ciff thất bại, số trường: ${originalDoc.fields.length} !== 6`);
    }

    // Kiểm tra serialize lại bản tin gốc
    const reserialized = CiffSerializer.serialize(originalDoc);
    const roundtripDoc = CiffSerializer.deserialize(reserialized);
    if (roundtripDoc.fields.length !== 6) {
      throw new Error('Roundtrip serialization cho bản tin gốc thất bại!');
    }
    console.log('   -> Roundtrip Serialize & Deserialize file gốc thành công!');
  } else {
    console.log('   (Không tìm thấy sample_job.ciff tại đường dẫn tương đối)');
  }

  console.log('\n>>> TẤT CẢ CÁC BÀI TEST ĐÃ VƯỢT QUA 100%! <<<');
}

runTests();
