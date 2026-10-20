import { CiffDocument } from './types';
export interface UsbExportFile {
    relativePath: string;
    content: string;
}
export declare class UsbExporter {
    /**
     * Tạo cấu trúc file và thư mục chuẩn để cắm vào cổng USB máy in Videojet
     * Videojet CLARiTY OS hỗ trợ đọc bản tin trực tiếp từ thư mục gốc hoặc /JOBS/
     */
    static generateUsbPackage(doc: CiffDocument): UsbExportFile[];
}
