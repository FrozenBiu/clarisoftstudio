/**
 * CIFF Coordinate & Resolution Conversion Helpers
 */
export declare class CiffConverter {
    /**
     * Quy đổi milimet sang đơn vị Hundredths of MM (0.01 mm) của Videojet CIFF
     */
    static mmToHundredths(mm: number): number;
    /**
     * Quy đổi Hundredths of MM (0.01 mm) sang milimet
     */
    static hundredthsToMm(hundredths: number): number;
    /**
     * Quy đổi milimet sang số Dots (điểm ảnh in) theo DPI
     * Công thức: Dots = (mm * DPI) / 25.4
     */
    static mmToDots(mm: number, dpi?: number): number;
    /**
     * Quy đổi số Dots sang milimet theo DPI
     * Công thức: mm = (Dots * 25.4) / DPI
     */
    static dotsToMm(dots: number, dpi?: number): number;
    /**
     * Quy đổi góc quay sang chuỗi Orientation của CIFF
     */
    static rotationToOrientation(rotation: number): string;
    /**
     * Quy đổi chuỗi Orientation sang góc số nguyên
     */
    static orientationToRotation(orient: string | number): 0 | 90 | 180 | 270;
}
