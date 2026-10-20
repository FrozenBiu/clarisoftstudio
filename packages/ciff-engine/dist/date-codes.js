/**
 * Videojet / CLARiCOM Industrial Date & Time Security Codes
 * Extracted directly from Claricom.INI [minutecodes], [hourcodes], [monthcodes], [dayofweekcodes]
 */
export const MINUTE_CODES = {
    0: 'AG', 1: 'AH', 2: 'AI', 3: 'AJ', 4: 'AK', 5: 'AL', 6: 'AM', 7: 'AN', 8: 'AO', 9: 'AP',
    10: 'BG', 11: 'BH', 12: 'BI', 13: 'BJ', 14: 'BK', 15: 'BL', 16: 'BM', 17: 'BN', 18: 'BO', 19: 'BP',
    20: 'CG', 21: 'CH', 22: 'CI', 23: 'CJ', 24: 'CK', 25: 'CL', 26: 'CM', 27: 'CN', 28: 'CO', 29: 'CP',
    30: 'DG', 31: 'DH', 32: 'DI', 33: 'DJ', 34: 'DK', 35: 'DL', 36: 'DM', 37: 'DN', 38: 'DO', 39: 'DP',
    40: 'EG', 41: 'EH', 42: 'EI', 43: 'EJ', 44: 'EK', 45: 'EL', 46: 'EM', 47: 'EN', 48: 'EO', 49: 'EP',
    50: 'FG', 51: 'FH', 52: 'FI', 53: 'FJ', 54: 'FK', 55: 'FL', 56: 'FM', 57: 'FN', 58: 'FO', 59: 'FP'
};
export const HOUR_CODES = {
    0: 'A', 1: 'B', 2: 'C', 3: 'D', 4: 'E', 5: 'F', 6: 'G', 7: 'H',
    8: 'J', 9: 'K', 10: 'L', 11: 'M', 12: 'N', 13: 'P', 14: 'Q', 15: 'R',
    16: 'S', 17: 'T', 18: 'U', 19: 'V', 20: 'W', 21: 'X', 22: 'Y', 23: 'Z'
};
export const MONTH_CODES = {
    1: 'JA', 2: 'FE', 3: 'MR', 4: 'AL', 5: 'MA', 6: 'JN',
    7: 'JL', 8: 'AU', 9: 'SE', 10: 'OC', 11: 'NO', 12: 'DE'
};
export const DAY_OF_WEEK_CODES = {
    1: 'A', // Monday
    2: 'B', // Tuesday
    3: 'C', // Wednesday
    4: 'D', // Thursday
    5: 'E', // Friday
    6: 'X', // Saturday
    0: 'S' // Sunday
};
export const YEAR_OF_DECADE_CODES = {
    0: 'A', 1: 'B', 2: 'C', 3: 'D', 4: 'E', 5: 'F', 6: 'G', 7: 'H', 8: 'J', 9: 'K'
};
export class DateCodeCalculator {
    /**
     * Tính ngày bù hạn dùng (Offset Days)
     */
    static calculateOffset(baseDate, offsetDays) {
        const result = new Date(baseDate.getTime());
        result.setDate(result.getDate() + offsetDays);
        return result;
    }
    /**
     * Lấy mã phút 2 ký tự (0-59 -> AG-FP)
     */
    static getMinuteCode(minute) {
        return MINUTE_CODES[minute % 60] || 'AG';
    }
    /**
     * Lấy mã giờ 1 ký tự (0-23 -> A-Z, không gồm I, O)
     */
    static getHourCode(hour) {
        return HOUR_CODES[hour % 24] || 'A';
    }
    /**
     * Lấy mã tháng 2 ký tự (1-12 -> JA-DE)
     */
    static getMonthCode(month1Based) {
        return MONTH_CODES[month1Based] || 'JA';
    }
    /**
     * Lấy mã thứ trong tuần (0=Chủ nhật -> S, 1=Thứ 2 -> A...)
     */
    static getDayOfWeekCode(dayOfWeek) {
        return DAY_OF_WEEK_CODES[dayOfWeek] || 'A';
    }
    /**
     * Lấy mã năm của thập kỷ (ví dụ năm 2026 -> 6 -> G)
     */
    static getYearOfDecadeCode(year) {
        const lastDigit = year % 10;
        return YEAR_OF_DECADE_CODES[lastDigit] || 'A';
    }
    /**
     * Tính ngày Julian trong năm (Day of Year 1-366)
     */
    static getJulianDay(date) {
        const start = new Date(date.getFullYear(), 0, 0);
        const diff = date.getTime() - start.getTime();
        const oneDay = 1000 * 60 * 60 * 24;
        const day = Math.floor(diff / oneDay);
        return day.toString().padStart(3, '0');
    }
    /**
     * Định dạng chuỗi ngày giờ theo định dạng CLARiSOFT
     */
    static format(date, pattern) {
        const d = date.getDate().toString().padStart(2, '0');
        const m = (date.getMonth() + 1).toString().padStart(2, '0');
        const yyyy = date.getFullYear().toString();
        const yy = yyyy.slice(-2);
        const hh = date.getHours().toString().padStart(2, '0');
        const nn = date.getMinutes().toString().padStart(2, '0');
        const ss = date.getSeconds().toString().padStart(2, '0');
        return pattern
            .replace(/DD/g, d)
            .replace(/MM/g, m)
            .replace(/YYYY/g, yyyy)
            .replace(/YY/g, yy)
            .replace(/HH/g, hh)
            .replace(/NN/g, nn)
            .replace(/SS/g, ss)
            .replace(/JJJ/g, this.getJulianDay(date))
            .replace(/\{MIN_CODE\}/g, this.getMinuteCode(date.getMinutes()))
            .replace(/\{HR_CODE\}/g, this.getHourCode(date.getHours()))
            .replace(/\{MTH_CODE\}/g, this.getMonthCode(date.getMonth() + 1));
    }
}
