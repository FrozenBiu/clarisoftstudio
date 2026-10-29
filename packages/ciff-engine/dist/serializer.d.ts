import { CiffDocument, DateCalculationTemplate, DateCalculationUnit } from './types';
/**
 * Serializer & Parser chuẩn cho định dạng Videojet CLARiSOFT CIFF
 * Hỗ trợ 100% cấu trúc file gốc sinh bởi phần mềm CLARiSOFT (Version 23/24 / UTF-16)
 * cũng như các bản tin xuất từ studio.
 */
/**
 * Phân tích và trích xuất cấu hình DateOffset từ tên/nhãn hoặc danh sách template
 */
export declare function resolveDateCalculation(nameOrLabel: string, existingTemplates?: DateCalculationTemplate[]): {
    offsetValue: number;
    offsetUnit: DateCalculationUnit;
};
export declare class CiffSerializer {
    /**
     * Đóng gói CiffDocument thành chuỗi XML đúng chuẩn Videojet CLARiSOFT CIFF
     */
    static serialize(doc: CiffDocument): string;
    /**
     * Đọc và phân tích cú pháp chuỗi XML CIFF ngược trở lại CiffDocument
     * Tương thích hoàn toàn với file ClariSoft gốc (.ciff) và file nội bộ studio
     */
    static deserialize(xmlContent: string): CiffDocument;
}
