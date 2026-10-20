import { CiffDocument } from './types';
/**
 * Serializer & Parser chuẩn cho định dạng Videojet CLARiSOFT CIFF
 */
export declare class CiffSerializer {
    /**
     * Đóng gói CiffDocument thành chuỗi XML đúng chuẩn Videojet CIFF
     */
    static serialize(doc: CiffDocument): string;
    /**
     * Đọc và phân tích cú pháp chuỗi XML CIFF ngược trở lại CiffDocument
     */
    static deserialize(xmlContent: string): CiffDocument;
}
