/**
 * GS1 Barcode Calculation Helper
 * Supports Modulo 10 check-digit calculation for EAN-13, EAN-8, UPC-A, ITF-14, SSCC
 */
export declare class Gs1Helper {
    /**
     * Tính check digit theo chuẩn GS1 Modulo 10
     * @param digits Chuỗi các chữ số không bao gồm check digit
     */
    static calculateMod10(digits: string): number;
    /**
     * Xác thực và tự động bổ sung check digit cho EAN-13
     */
    static ensureEan13(digits12or13: string): string;
    /**
     * Đóng gói chuỗi GS1-128 với các Application Identifiers (AI)
     */
    static formatGs1(items: {
        ai: string;
        value: string;
    }[]): string;
}
