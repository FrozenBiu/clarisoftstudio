/**
 * GS1 Barcode Calculation Helper
 * Supports Modulo 10 check-digit calculation for EAN-13, EAN-8, UPC-A, ITF-14, SSCC
 */
export class Gs1Helper {
    /**
     * Tính check digit theo chuẩn GS1 Modulo 10
     * @param digits Chuỗi các chữ số không bao gồm check digit
     */
    static calculateMod10(digits) {
        const cleanDigits = digits.replace(/\D/g, '');
        let sum = 0;
        // Bắt đầu từ phải qua trái: chữ số cuối cùng nhân 3, trước đó nhân 1, luân phiên
        let multiplier = 3;
        for (let i = cleanDigits.length - 1; i >= 0; i--) {
            sum += parseInt(cleanDigits[i], 10) * multiplier;
            multiplier = multiplier === 3 ? 1 : 3;
        }
        const remainder = sum % 10;
        return remainder === 0 ? 0 : 10 - remainder;
    }
    /**
     * Xác thực và tự động bổ sung check digit cho EAN-13
     */
    static ensureEan13(digits12or13) {
        const clean = digits12or13.replace(/\D/g, '');
        if (clean.length === 12) {
            return clean + this.calculateMod10(clean);
        }
        if (clean.length === 13) {
            const data12 = clean.slice(0, 12);
            const expected = this.calculateMod10(data12);
            return data12 + expected;
        }
        return clean;
    }
    /**
     * Đóng gói chuỗi GS1-128 với các Application Identifiers (AI)
     */
    static formatGs1(items) {
        return items.map(it => `(${it.ai})${it.value}`).join('');
    }
}
