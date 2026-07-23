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
    console.log(`   Số trường: ${originalDoc.fields.length} (Kỳ vọng: 15)`);
    originalDoc.fields.forEach((f, idx) => {
      console.log(`     [${idx + 1}] ${f.name} (${f.type}) @ (${f.xMm}, ${f.yMm}) mm -> "${(f as any).content || ''}"${(f as any).bold ? ' [BOLD]' : ''}`);
    });

    if (originalDoc.fields.length !== 15) {
      throw new Error(`Đọc sample_job.ciff thất bại, số trường: ${originalDoc.fields.length} !== 15`);
    }

    const field12 = originalDoc.fields.find(f => f.name === 'Field12') as TextField;
    if (!field12) {
      throw new Error('Không tìm thấy trường Field12 trong sample_job.ciff');
    }
    if (!field12.userEnteredConfig?.fixedLength) {
      throw new Error(`Trường Field12 phải có fixedLength = true, nhưng nhận được: ${field12.userEnteredConfig?.fixedLength}`);
    }
    if (field12.userEnteredConfig?.maxChars !== 11) {
      throw new Error(`Trường Field12 phải có maxChars = 11, nhưng nhận được: ${field12.userEnteredConfig?.maxChars}`);
    }
    if (field12.content !== '123        ') {
      throw new Error(`Trường Field12 phải được bù dấu cách thành 11 ký tự ("123        "), nhưng nhận được: "${field12.content}"`);
    }
    console.log(`   -> Xác nhận trường Field12 đọc thành công với fixedLength = ${field12.userEnteredConfig.fixedLength}, maxChars = ${field12.userEnteredConfig.maxChars}, content = "${field12.content}" (độ dài: ${field12.content.length})`);

    // Kiểm tra serialize lại bản tin gốc
    const reserialized = CiffSerializer.serialize(originalDoc);
    const roundtripDoc = CiffSerializer.deserialize(reserialized);
    if (roundtripDoc.fields.length !== 15) {
      throw new Error(`Roundtrip serialization cho bản tin gốc thất bại, số trường: ${roundtripDoc.fields.length} !== 15`);
    }

    const roundtrip12 = roundtripDoc.fields.find(f => f.name === 'Field12') as TextField;
    if (!roundtrip12 || !roundtrip12.userEnteredConfig?.fixedLength || roundtrip12.userEnteredConfig?.maxChars !== 11 || roundtrip12.content !== '123        ') {
      throw new Error('Roundtrip serialization làm mất thuộc tính fixedLength hoặc bù khoảng trắng của trường Field12!');
    }
    console.log('   -> Roundtrip Serialize & Deserialize file gốc thành công (bảo toàn 100% thuộc tính Fixed Length, MaxNoOfChars & Bù dấu cách)!');
    // 7. Kiểm thử đọc và xuất bản tin đa đầu in TIJ 8520 (sample_job_TIJ_8520_2heads_two-different.ciff)
    const tijSamplePath = path.resolve(process.cwd(), '../../source/jobs/sample_job_TIJ_8520_2heads_two-different.ciff');
    if (fs.existsSync(tijSamplePath)) {
      console.log('\n7. Kiểm thử đọc file TIJ 8520 2 đầu in (sample_job_TIJ_8520_2heads_two-different.ciff):');
      const tijBuffer = fs.readFileSync(tijSamplePath);
      const tijContent = tijBuffer.toString('utf16le');
      const tijDoc = CiffSerializer.deserialize(tijContent);

      console.log(`   Model: ${tijDoc.targetPrinter.model}, DPI: ${tijDoc.targetPrinter.dpi}, Format: ${tijDoc.targetPrinter.formatName}`);
      console.log(`   Số SubImage: ${tijDoc.subImages?.length} (Kỳ vọng: 2)`);
      if (!tijDoc.subImages || tijDoc.subImages.length !== 2) {
        throw new Error(`Số lượng SubImage phải là 2, nhận được: ${tijDoc.subImages?.length}`);
      }
      if (tijDoc.targetPrinter.dpi !== 600) {
        throw new Error(`DPI của VJ8520 phải là 600, nhận được: ${tijDoc.targetPrinter.dpi}`);
      }
      if (tijDoc.subImages[0].widthMm !== 149.99 || tijDoc.subImages[0].heightMm !== 12.7) {
        throw new Error(`Kích thước SubImage 1 phải là 149.99 x 12.7mm, nhận được: ${tijDoc.subImages[0].widthMm} x ${tijDoc.subImages[0].heightMm}`);
      }

      // Serialize lại và kiểm tra tính toàn vẹn
      const tijXml = CiffSerializer.serialize(tijDoc);
      if (!tijXml.includes('Version="23"')) {
        throw new Error('TIJ CIFF XML phải có Version="23"');
      }
      if (!tijXml.includes('<XRes>0.236220</XRes>')) {
        throw new Error('TIJ CIFF XML phải có <XRes>0.236220</XRes>');
      }
      if (!tijXml.includes('<PitchResolution>10</PitchResolution>')) {
        throw new Error('TIJ CIFF XML phải có <PitchResolution>10</PitchResolution>');
      }
      if (!tijXml.includes('<Map SubIMageRef="1">1</Map>') || !tijXml.includes('<Map SubIMageRef="2">2</Map>')) {
        throw new Error('TIJ CIFF XML phải có ImageMapping cho cả 2 SubImage!');
      }

      const reParsedTij = CiffSerializer.deserialize(tijXml);
      if (reParsedTij.subImages?.length !== 2) {
        throw new Error('Roundtrip deserialize mất SubImage!');
      }
      console.log('   -> Roundtrip TIJ 8520 2 đầu in Different thành công (khớp Version 23, XRes, SubImages, Font Pitch Resolution & ImageMapping)!');
    }

    // 8. Kiểm thử phân biệt In Tĩnh (Intermittent) và In Động (Continuous)
    const contFilePath = path.resolve(samplePath, '../6330_Continuous.ciff');
    const intFilePath = path.resolve(samplePath, '../6330_Intermittent.ciff');

    if (fs.existsSync(contFilePath) && fs.existsSync(intFilePath)) {
      console.log('\n8. Kiểm thử phân biệt In Tĩnh (Intermittent) và In Động (Continuous):');
      const contXml = fs.readFileSync(contFilePath, 'utf16le');
      const intXml = fs.readFileSync(intFilePath, 'utf16le');

      const contDoc = CiffSerializer.deserialize(contXml);
      const intDoc = CiffSerializer.deserialize(intXml);

      console.log(`   Continuous Doc Mode: ${contDoc.targetPrinter.mode} (Kỳ vọng: Continuous)`);
      console.log(`   Intermittent Doc Mode: ${intDoc.targetPrinter.mode} (Kỳ vọng: Intermittent)`);

      if (contDoc.targetPrinter.mode !== 'Continuous') {
        throw new Error('Không nhận diện đúng chế độ Continuous!');
      }
      if (intDoc.targetPrinter.mode !== 'Intermittent') {
        throw new Error('Không nhận diện đúng chế độ Intermittent!');
      }

      // Kiểm thử serialize lại chế độ Intermittent
      const reSerializedInt = CiffSerializer.serialize(intDoc);
      if (!reSerializedInt.includes('DesignedFor="DataFlex 6330(53mm) - Intermittent"')) {
        throw new Error('Serialize không bảo toàn DesignedFor Intermittent!');
      }

      // Kiểm thử serialize lại chế độ Continuous
      const reSerializedCont = CiffSerializer.serialize(contDoc);
      if (!reSerializedCont.includes('DesignedFor="DataFlex 6330(53mm) - Continuous"')) {
        throw new Error('Serialize không bảo toàn DesignedFor Continuous!');
      }

      console.log('   -> Kiểm thử phân biệt In Tĩnh và In Động thành công 100%!');
    }
  } else {
    console.log('   (Không tìm thấy sample_job.ciff tại đường dẫn tương đối)');
  }

  console.log('\n>>> TẤT CẢ CÁC BÀI TEST ĐÃ VƯỢT QUA 100%! <<<');
}

runTests();
