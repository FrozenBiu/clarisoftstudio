/**
 * CIFF Coordinate & Resolution Conversion Helpers
 */
export class CiffConverter {
    /**
     * Quy đổi milimet sang đơn vị Hundredths of MM (0.01 mm) của Videojet CIFF
     */
    static mmToHundredths(mm) {
        return Math.round(mm * 100);
    }
    /**
     * Quy đổi Hundredths of MM (0.01 mm) sang milimet
     */
    static hundredthsToMm(hundredths) {
        return Number((hundredths / 100).toFixed(2));
    }
    /**
     * Quy đổi milimet sang số Dots (điểm ảnh in) theo DPI
     * Công thức: Dots = (mm * DPI) / 25.4
     */
    static mmToDots(mm, dpi = 300) {
        return Math.round((mm * dpi) / 25.4);
    }
    /**
     * Quy đổi số Dots sang milimet theo DPI
     * Công thức: mm = (Dots * 25.4) / DPI
     */
    static dotsToMm(dots, dpi = 300) {
        return Number(((dots * 25.4) / dpi).toFixed(2));
    }
    /**
     * Quy đổi góc quay sang chuỗi Orientation của CIFF
     */
    static rotationToOrientation(rotation) {
        switch (rotation) {
            case 90:
                return '90';
            case 180:
                return '180';
            case 270:
                return '270';
            default:
                return '0';
        }
    }
    /**
     * Quy đổi chuỗi Orientation sang góc số nguyên
     */
    static orientationToRotation(orient) {
        const val = Number(orient);
        if (val === 90 || val === 180 || val === 270)
            return val;
        return 0;
    }
}
