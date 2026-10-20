/**
 * Videojet / CLARiCOM Industrial Date & Time Security Codes
 * Extracted directly from Claricom.INI [minutecodes], [hourcodes], [monthcodes], [dayofweekcodes]
 */
export declare const MINUTE_CODES: Record<number, string>;
export declare const HOUR_CODES: Record<number, string>;
export declare const MONTH_CODES: Record<number, string>;
export declare const DAY_OF_WEEK_CODES: Record<number, string>;
export declare const YEAR_OF_DECADE_CODES: Record<number, string>;
export declare class DateCodeCalculator {
    /**
     * Tính ngày bù hạn dùng (Offset Days)
     */
    static calculateOffset(baseDate: Date, offsetDays: number): Date;
    /**
     * Lấy mã phút 2 ký tự (0-59 -> AG-FP)
     */
    static getMinuteCode(minute: number): string;
    /**
     * Lấy mã giờ 1 ký tự (0-23 -> A-Z, không gồm I, O)
     */
    static getHourCode(hour: number): string;
    /**
     * Lấy mã tháng 2 ký tự (1-12 -> JA-DE)
     */
    static getMonthCode(month1Based: number): string;
    /**
     * Lấy mã thứ trong tuần (0=Chủ nhật -> S, 1=Thứ 2 -> A...)
     */
    static getDayOfWeekCode(dayOfWeek: number): string;
    /**
     * Lấy mã năm của thập kỷ (ví dụ năm 2026 -> 6 -> G)
     */
    static getYearOfDecadeCode(year: number): string;
    /**
     * Tính ngày Julian trong năm (Day of Year 1-366)
     */
    static getJulianDay(date: Date): string;
    /**
     * Định dạng chuỗi ngày giờ theo định dạng CLARiSOFT
     */
    static format(date: Date, pattern: string): string;
}
