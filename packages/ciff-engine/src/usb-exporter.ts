import { CiffDocument } from './types';
import { CiffSerializer } from './serializer';

export interface UsbExportFile {
  relativePath: string;
  content: string;
}

export class UsbExporter {
  /**
   * Tạo cấu trúc file và thư mục chuẩn để cắm vào cổng USB máy in Videojet
   * Videojet CLARiTY OS hỗ trợ đọc bản tin trực tiếp từ thư mục gốc hoặc /JOBS/
   */
  static generateUsbPackage(doc: CiffDocument): UsbExportFile[] {
    const filename = `${doc.jobMetadata.jobCode || 'TEMPLATE'}.ciff`;
    const ciffXml = CiffSerializer.serialize(doc);

    return [
      // 1. Lưu tại thư mục gốc của USB
      {
        relativePath: filename,
        content: ciffXml
      },
      // 2. Lưu tại thư mục /JOBS/ (quy chuẩn chuẩn của firmware Videojet DataFlex / 1000 Series)
      {
        relativePath: `JOBS/${filename}`,
        content: ciffXml
      }
    ];
  }
}
