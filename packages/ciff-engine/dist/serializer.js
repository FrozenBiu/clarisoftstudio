import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import { CiffConverter } from './converter';
import { isCounterField, getDefaultCounterConfig, formatCounterInitialValue } from './counter-helper';
import { isPriceField, getDefaultPriceConfig, formatPriceValue, getMajorCurrency, buildHigherFmt, parseHigherFmt, priceToMinorUnits, minorUnitsToPrice } from './price-helper';
import { buildEan128Data, getDefaultEan128Config, parseEan128ConfigFromObjects } from './ean128-helper';
import { calculateItfBounds } from './itf-helper';
import { calculatePdf417Bounds } from './pdf417-helper';
import { calculateGs1DatabarBounds, buildGs1DatabarData, parseGs1DatabarConfigFromObjects, getDefaultGs1DatabarConfig, formatGs1DatabarDisplay } from './gs1-databar-helper';
function extractString(val) {
    if (val === undefined || val === null)
        return '';
    if (typeof val === 'string')
        return val;
    if (typeof val === 'number')
        return String(val);
    if (typeof val === 'object') {
        if (val.__cdata !== undefined)
            return String(val.__cdata);
        if (val['#text'] !== undefined)
            return String(val['#text']);
    }
    return '';
}
const DATE_SEP_CHAR_MAP = {
    'Space( )': ' ',
    'Slash(/)': '/',
    'Dash(-)': '-',
    'Full Stop(.)': '.',
    'Colon(:)': ':',
    'Comma(,)': ',',
    'None': '',
    'Back Slash(\\)': '\\',
};
const TIME_SEP_CHAR_MAP = {
    'Colon(:)': ':',
    'None': '',
    'Space( )': ' ',
    'Full Stop(.)': '.',
    'Comma(,)': ',',
    'Dash(-)': '-',
    'Back Slash(\\)': '\\',
    'Slash(/)': '/',
};
/**
 * Xây dựng chuỗi format mask chuẩn CLARiSOFT CIFF cho trường Date
 * Ví dụ: format 'dd MM yyyy', separator 'Slash(/)' -> "dd'/'MM'/'yyyy"
 */
function buildClariSoftDateMask(config) {
    if (!config)
        return "dd'/'MM'/'yyyy";
    if (config.isAdvanced && config.customFormat) {
        // Với custom format, bọc các ký tự phân cách trong nháy đơn
        return config.customFormat.replace(/([\/\:\-\.\,\s\\])/g, "'$1'");
    }
    const format = config.format || 'dd MM yyyy';
    const sep = config.separator || 'Space( )';
    const sepChar = DATE_SEP_CHAR_MAP[sep] ?? ' ';
    if (sep === 'None') {
        return format.replace(/\s+/g, '');
    }
    // Tách theo khoảng trắng giữa các token rồi nối lại bằng ký tự bọc trong nháy
    const tokens = format.split(/\s+/).filter(Boolean);
    if (tokens.length <= 1) {
        return format;
    }
    return tokens.join(`'${sepChar}'`);
}
/**
 * Phân tích chuỗi format mask từ file CIFF thành format và separator
 * Ví dụ: "dd'/'MM'/'yyyy" -> { format: "dd MM yyyy", separator: "Slash(/)" }
 */
function parseClariSoftDateMask(mask) {
    if (!mask)
        return { format: 'dd MM yyyy', separator: 'Slash(/)' };
    // Tìm ký tự phân cách nằm trong nháy đơn: '...'
    const match = mask.match(/'([^']+)'/);
    const sepChar = match ? match[1] : '';
    let separator = 'None';
    if (sepChar === '/')
        separator = 'Slash(/)';
    else if (sepChar === '-')
        separator = 'Dash(-)';
    else if (sepChar === '.')
        separator = 'Full Stop(.)';
    else if (sepChar === ':')
        separator = 'Colon(:)';
    else if (sepChar === ' ')
        separator = 'Space( )';
    else if (sepChar === ',')
        separator = 'Comma(,)';
    else if (sepChar === '\\')
        separator = 'Back Slash(\\)';
    // Bỏ toàn bộ nháy đơn để lấy chuỗi định dạng sạch
    const clean = mask.replace(/'/g, '');
    let format = clean;
    if (sepChar && separator !== 'None') {
        format = clean.split(sepChar).join(' ');
    }
    return { format, separator };
}
/**
 * Xây dựng chuỗi format mask chuẩn CLARiSOFT CIFF cho trường Time
 * Ví dụ: format 'HH:mm', separator 'Colon(:)' -> "HH':'mm"
 */
function buildClariSoftTimeMask(config) {
    if (!config)
        return "HH':'mm";
    if (config.isAdvanced && config.customFormat) {
        return config.customFormat.replace(/([\/\:\-\.\,\s\\])/g, "'$1'");
    }
    const format = config.format || 'HH:mm';
    const sep = config.separator || 'Colon(:)';
    const sepChar = TIME_SEP_CHAR_MAP[sep] ?? ':';
    if (sep === 'None') {
        return format.replace(/[\:\-\.\,\s\/\\]/g, '');
    }
    if (format === 'HH:mm')
        return `HH'${sepChar}'mm`;
    if (format === 'HH:mm:ss')
        return `HH'${sepChar}'mm'${sepChar}'ss`;
    if (format === 'hh:mm tt')
        return `hh'${sepChar}'mm' 'tt`;
    if (format === 'hh:mm:ss tt')
        return `hh'${sepChar}'mm'${sepChar}'ss' 'tt`;
    return format.replace(/([\/\:\-\.\,\s\\])/g, "'$1'");
}
/**
 * Phân tích chuỗi format mask Time từ file CIFF
 * Ví dụ: "HH':'mm" -> { format: "HH:mm", separator: "Colon(:)" }
 */
function parseClariSoftTimeMask(mask) {
    if (!mask)
        return { format: 'HH:mm', separator: 'Colon(:)' };
    const match = mask.match(/'([^']+)'/);
    const sepChar = match ? match[1] : ':';
    let separator = 'Colon(:)';
    if (sepChar === ':')
        separator = 'Colon(:)';
    else if (sepChar === '.')
        separator = 'Full Stop(.)';
    else if (sepChar === '-')
        separator = 'Dash(-)';
    else if (sepChar === '/')
        separator = 'Slash(/)';
    else if (sepChar === ' ')
        separator = 'Space( )';
    else if (sepChar === ',')
        separator = 'Comma(,)';
    else if (sepChar === '\\')
        separator = 'Back Slash(\\)';
    const clean = mask.replace(/'/g, '');
    let format = 'HH:mm';
    if (clean.includes('ss')) {
        format = clean.includes('tt') ? 'hh:mm:ss tt' : 'HH:mm:ss';
    }
    else {
        format = clean.includes('tt') ? 'hh:mm tt' : 'HH:mm';
    }
    return { format, separator };
}
/**
 * Serializer & Parser chuẩn cho định dạng Videojet CLARiSOFT CIFF
 * Hỗ trợ 100% cấu trúc file gốc sinh bởi phần mềm CLARiSOFT (Version 23/24 / UTF-16)
 * cũng như các bản tin xuất từ studio.
 */
/**
 * Phân tích và trích xuất cấu hình DateOffset từ tên/nhãn hoặc danh sách template
 */
export function resolveDateCalculation(nameOrLabel, existingTemplates) {
    if (existingTemplates && existingTemplates.length > 0) {
        const found = existingTemplates.find((t) => t.name === nameOrLabel || t.label === nameOrLabel || t.id === nameOrLabel);
        if (found) {
            return { offsetValue: found.offsetValue || 0, offsetUnit: found.offsetUnit || 'Days' };
        }
    }
    const s = (nameOrLabel || '').trim().toLowerCase();
    // Presets phổ biến theo ngày / tháng / năm
    if (s.includes('180') || s.includes('6 th') || s.includes('6 m')) {
        return { offsetValue: 180, offsetUnit: 'Days' };
    }
    if (s.includes('365') || s.includes('1 nam') || s.includes('1 năm') || s.includes('1 year') || s.includes('1 y')) {
        return { offsetValue: 1, offsetUnit: 'Years' };
    }
    if (s.includes('2 nam') || s.includes('2 năm') || s.includes('2 year') || s.includes('2 y')) {
        return { offsetValue: 2, offsetUnit: 'Years' };
    }
    if (s.includes('90') || s.includes('3 th') || s.includes('3 m')) {
        return { offsetValue: 90, offsetUnit: 'Days' };
    }
    if (s.includes('60') || s.includes('2 th') || s.includes('2 m')) {
        return { offsetValue: 60, offsetUnit: 'Days' };
    }
    if (s.includes('30') || s.includes('1 th') || s.includes('1 m')) {
        return { offsetValue: 30, offsetUnit: 'Days' };
    }
    // Regex tổng quát: ví dụ "45 Days", "10 Weeks", "3 Months", "2 Years", "10 ngay", "5 nam"
    const match = s.match(/(\d+)\s*([a-zA-Z\u00C0-\u1EF9]+)?/);
    if (match) {
        const val = parseInt(match[1], 10);
        const unitPart = (match[2] || '').toLowerCase();
        if (unitPart.startsWith('y') || unitPart.includes('nam') || unitPart.includes('năm')) {
            return { offsetValue: val, offsetUnit: 'Years' };
        }
        if (unitPart.startsWith('m') || unitPart.includes('thang') || unitPart.includes('tháng')) {
            return { offsetValue: val, offsetUnit: 'Months' };
        }
        if (unitPart.startsWith('w') || unitPart.includes('tuan') || unitPart.includes('tuần')) {
            return { offsetValue: val, offsetUnit: 'Weeks' };
        }
        return { offsetValue: val, offsetUnit: 'Days' };
    }
    return { offsetValue: 30, offsetUnit: 'Days' };
}
/**
 * Tạo cấu trúc đối tượng DateOffset cho phần Header của file CIFF
 */
function buildDateOffsetNode(name, offsetValue, offsetUnit, baseDate) {
    const offsetNode = {};
    if (offsetUnit === 'Years')
        offsetNode.Year = offsetValue;
    else if (offsetUnit === 'Months')
        offsetNode.Month = offsetValue;
    else if (offsetUnit === 'Weeks')
        offsetNode.Day = offsetValue * 7;
    else
        offsetNode.Day = offsetValue;
    const targetDate = new Date(baseDate.getTime());
    if (offsetUnit === 'Years')
        targetDate.setFullYear(targetDate.getFullYear() + offsetValue);
    else if (offsetUnit === 'Months')
        targetDate.setMonth(targetDate.getMonth() + offsetValue);
    else
        targetDate.setDate(targetDate.getDate() + (offsetUnit === 'Weeks' ? offsetValue * 7 : offsetValue));
    return {
        '@_Name': name,
        DefaultOffset: offsetNode,
        CurrentOffset: {
            Day: targetDate.getDate(),
            Month: targetDate.getMonth() + 1,
            Year: targetDate.getFullYear()
        }
    };
}
export class CiffSerializer {
    /**
     * Đóng gói CiffDocument thành chuỗi XML đúng chuẩn Videojet CLARiSOFT CIFF
     */
    static serialize(doc) {
        let designedFor = doc.header.designedFor;
        const targetMode = doc.targetPrinter.mode;
        if (!designedFor) {
            if (doc.targetPrinter.model.includes('DataFlex')) {
                designedFor = `${doc.targetPrinter.model} - ${targetMode || 'Continuous'}`;
            }
            else {
                designedFor = doc.targetPrinter.model;
            }
        }
        else if (doc.targetPrinter.model.includes('DataFlex') && targetMode) {
            if (targetMode === 'Intermittent' && designedFor.includes('Continuous')) {
                designedFor = designedFor.replace('Continuous', 'Intermittent');
            }
            else if (targetMode === 'Continuous' && designedFor.includes('Intermittent')) {
                designedFor = designedFor.replace('Intermittent', 'Continuous');
            }
            else if (!designedFor.includes('Continuous') && !designedFor.includes('Intermittent')) {
                designedFor = `${designedFor} - ${targetMode}`;
            }
        }
        const modelUpper = (doc.targetPrinter.model + ' ' + designedFor).toUpperCase();
        const isTij = modelUpper.includes('8510') || modelUpper.includes('8520') || modelUpper.includes('8610') || modelUpper.includes('TIJ');
        const isCij = modelUpper.includes('CIJ') || modelUpper.includes('VJ1') || modelUpper.includes('15') || modelUpper.includes('16') || modelUpper.includes('18');
        // 1. Xác định phiên bản CIFF schema chuẩn Videojet
        let ciffVersion = doc.version;
        if (!ciffVersion || ciffVersion === '1.0') {
            ciffVersion = (isTij || isCij) ? '23' : '24';
        }
        const dpi = doc.targetPrinter.dpi || (isTij ? 600 : 300);
        // XRes trong CIFF: Độ phân giải phần cứng chuẩn trích xuất từ CLZipherBCP2.dll
        let xResVal;
        if (doc.targetPrinter.xRes) {
            xResVal = parseFloat(doc.targetPrinter.xRes).toFixed(6);
        }
        else if (modelUpper.includes('6230')) {
            xResVal = '0.080000';
        }
        else if (modelUpper.includes('6330') || modelUpper.includes('6530') || modelUpper.includes('6420') || modelUpper.includes('6320') || modelUpper.includes('6210') || modelUpper.includes('6410') || modelUpper.includes('6510')) {
            xResVal = '0.120000';
        }
        else if (isTij) {
            xResVal = '0.236220';
        }
        else if (isCij) {
            xResVal = (modelUpper.includes('1550') || modelUpper.includes('1650')) ? '0.020000' : '0.023622';
        }
        else if (modelUpper.includes('2380') || modelUpper.includes('CASE')) {
            xResVal = '0.070900';
        }
        else {
            xResVal = (25.4 / dpi).toFixed(6);
        }
        const versionInfo = (doc.header.versionInfo && doc.header.versionInfo.startsWith('PyOA!'))
            ? doc.header.versionInfo
            : 'PyOA!LMe37jF5gGD_OEeQJPAIR3Et2HVCOk4RKDB93Hl9AjBVgIOzL2x64vRUW8LPDPLLM!86mAHEGQDPM2OGeI9!L7qTB5LNJDUQ2RkLDXCKMCN_3KNGKyL3c1U36Rk7CzEDy9F89VfOSnEHU3RPR9UN3_CKvR8qDSEOOt9NjKM!NOi22ePM956D8Q_N7cGNBST87RkQKg98aC';
        const now = new Date();
        const curD = now.getDate();
        const curM = now.getMonth() + 1;
        const curY = now.getFullYear();
        // 2. Tạo danh sách DateOffset cho Header
        const headerDateOffsets = [];
        const seenOffsetNames = new Set();
        if (doc.jobMetadata?.dateCalculations && doc.jobMetadata.dateCalculations.length > 0) {
            for (const tmpl of doc.jobMetadata.dateCalculations) {
                if (!tmpl.name || seenOffsetNames.has(tmpl.name))
                    continue;
                seenOffsetNames.add(tmpl.name);
                const offsetVal = tmpl.offsetValue || 0;
                const offsetUnit = tmpl.offsetUnit || 'Days';
                headerDateOffsets.push(buildDateOffsetNode(tmpl.name, offsetVal, offsetUnit, now));
            }
        }
        // Thu thập tất cả các trường từ SubImages (hoặc doc.fields) để trích xuất DateOffset ẩn và Calculated Date
        const allFieldsForOffsets = doc.subImages && doc.subImages.length > 0
            ? doc.subImages.flatMap((s) => s.fields)
            : doc.fields;
        allFieldsForOffsets.forEach((field, index) => {
            if (field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') {
                const tf = field;
                if (tf.fieldType === 'date') {
                    if (tf.dateConfig?.dateType === 'User Entered Date') {
                        const fieldName = field.name || `Field_${index + 1}`;
                        if (!seenOffsetNames.has(fieldName)) {
                            seenOffsetNames.add(fieldName);
                            const promptVal = tf.dateConfig.userEntered?.promptValue || 'Default Value';
                            const node = {
                                '@_Name': fieldName,
                                '@_StaticDate': '1',
                                '@_Type': 'Hidden',
                                DefaultOffset: {
                                    Day: curD,
                                    Month: curM,
                                    Year: curY
                                }
                            };
                            if (promptVal === 'Blank') {
                                node.ResetOnSel = 'PromptForOffset';
                            }
                            else if (promptVal === 'Last Value') {
                                node.ResetOnSel = 'ContinueWithCurrentOffset';
                            }
                            node.CurrentOffset = {
                                Day: curD,
                                Month: curM,
                                Year: curY
                            };
                            headerDateOffsets.push(node);
                        }
                    }
                    else if (tf.dateConfig?.dateType === 'Calculated Date') {
                        const calcName = tf.dateConfig.calculationToUse || '30 Days (1 tháng)';
                        if (!seenOffsetNames.has(calcName)) {
                            seenOffsetNames.add(calcName);
                            const { offsetValue, offsetUnit } = resolveDateCalculation(calcName, doc.jobMetadata?.dateCalculations);
                            headerDateOffsets.push(buildDateOffsetNode(calcName, offsetValue, offsetUnit, now));
                        }
                    }
                }
            }
            else if (field.type === 'BARCODE') {
                const bf = field;
                if (bf.ean128Config?.items) {
                    for (const item of bf.ean128Config.items) {
                        if (item.dateCalculationName && !seenOffsetNames.has(item.dateCalculationName)) {
                            seenOffsetNames.add(item.dateCalculationName);
                            const { offsetValue, offsetUnit } = resolveDateCalculation(item.dateCalculationName, doc.jobMetadata?.dateCalculations);
                            headerDateOffsets.push(buildDateOffsetNode(item.dateCalculationName, offsetValue, offsetUnit, now));
                        }
                    }
                }
            }
        });
        const headerPrices = [];
        allFieldsForOffsets.forEach((field, index) => {
            if (field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') {
                const tf = field;
                if (isPriceField(tf)) {
                    const fieldName = field.name || `Field_${index + 1}`;
                    const cfg = tf.priceConfig || getDefaultPriceConfig();
                    const decimals = cfg.decimalPlaces !== undefined ? cfg.decimalPlaces : 2;
                    const minorUnits = priceToMinorUnits(cfg.defaultText || '0', decimals);
                    const priceNode = {
                        '@_Name': `${fieldName}Price`
                    };
                    if (cfg.priceType === 'User Entered Text') {
                        priceNode['@_Type'] = 'User';
                    }
                    if (cfg.minPrice && cfg.minPrice.trim() !== '') {
                        priceNode.Min = {
                            '@_Used': '1',
                            '#text': priceToMinorUnits(cfg.minPrice, decimals)
                        };
                    }
                    if (cfg.maxPrice && cfg.maxPrice.trim() !== '') {
                        priceNode.Max = {
                            '@_Used': '1',
                            '#text': priceToMinorUnits(cfg.maxPrice, decimals)
                        };
                    }
                    priceNode.Current = minorUnits;
                    priceNode.Default = minorUnits;
                    if (cfg.promptValue === 'Blank') {
                        priceNode.ResetOnSel = 'UseBlank';
                    }
                    else if (cfg.promptValue === 'Last Value') {
                        priceNode.ResetOnSel = 'UseCurrent';
                    }
                    if (decimals !== 2) {
                        priceNode.DecimalPlaces = decimals;
                    }
                    headerPrices.push(priceNode);
                }
            }
        });
        const serializeSingleField = (field, index) => {
            const fieldName = field.name || `Field_${index + 1}`;
            const xHMM = CiffConverter.mmToHundredths(field.xMm);
            const yHMM = CiffConverter.mmToHundredths(field.yMm);
            const wHMM = CiffConverter.mmToHundredths(field.widthMm);
            const hHMM = CiffConverter.mmToHundredths(field.heightMm);
            if (field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') {
                const tf = field;
                const pitchVal = tf.fontSizePt || tf.pitch || Math.max(Math.round(tf.heightMm * 2.5), 11);
                const isPrice = isPriceField(tf);
                const isCounter = !isPrice && isCounterField(tf);
                const isTime = !isPrice && !isCounter && (tf.fieldType === 'time' || !!tf.timeConfig);
                const isDate = !isPrice && !isCounter && (tf.fieldType === 'date' || !!tf.dateConfig);
                const isUserEnteredText = !isPrice && !isCounter && !isTime && !isDate && (tf.textCategory === 'User Entered Text' || !!tf.userEnteredConfig);
                let fldType = 'FixedText';
                let dataObject = {
                    '@_Reference': '',
                    DataType: 0,
                    Default: { '__cdata': tf.content }
                };
                let isLoggedField = false;
                if (isPrice) {
                    fldType = 'Price';
                    const cfg = tf.priceConfig || getDefaultPriceConfig();
                    const isUser = cfg.priceType === 'User Entered Text';
                    if (isUser) {
                        dataObject['@_Static'] = '0';
                    }
                    dataObject.DataType = 9;
                    const formattedVal = formatPriceValue(cfg.defaultText || '0', cfg);
                    dataObject.Default = { '__cdata': formattedVal };
                    const higherFmt = buildHigherFmt(getMajorCurrency(cfg), cfg.decimalPlaces !== undefined ? cfg.decimalPlaces : 2, cfg.priceFormat || 'Currency+Value');
                    dataObject.PriceData = {
                        '@_SrcPrice': `${fieldName}Price`,
                        HigherFmt: { '__cdata': higherFmt }
                    };
                }
                else if (isCounter) {
                    fldType = 'CounterText';
                    dataObject['@_Static'] = '0';
                    dataObject.DataType = 4;
                    const cfg = tf.counterConfig || getDefaultCounterConfig();
                    if (cfg.encryption && cfg.encryption !== 'None') {
                        dataObject.Encryption = cfg.encryption;
                        isLoggedField = true;
                    }
                    const initialVal = formatCounterInitialValue(cfg) || tf.content || '0000';
                    dataObject.Default = { '__cdata': initialVal };
                    const counterTextNode = {};
                    if (cfg.startValueMode === 'Last Value') {
                        counterTextNode.ResetOnSel = 'ContinueWithCurrentVal';
                    }
                    else if (cfg.startValueMode === 'Prompt for Value') {
                        counterTextNode.ResetOnSel = 'PromptForValue';
                    }
                    const subCntList = [];
                    if (cfg.counterType === 'Numeric' || cfg.counterType === 'Global Numeric') {
                        const num = cfg.numericPart;
                        const subNode = {
                            '@_Significance': '0'
                        };
                        if (cfg.counterType === 'Global Numeric' && cfg.globalCounterId && cfg.globalCounterId !== 'None') {
                            subNode['@_Global'] = String(cfg.globalCounterId);
                        }
                        subNode.NoOfChars = num.digitsOrChars;
                        if (!num.pad || num.padMode === 'No Padding') {
                            subNode.LeadingChars = 0;
                        }
                        if (num.startVal && num.startVal !== '0') {
                            subNode.StartVal = { '__cdata': String(num.startVal) };
                        }
                        if (num.endVal && num.endVal !== String(Math.pow(10, num.digitsOrChars) - 1)) {
                            subNode.EndVal = { '__cdata': String(num.endVal) };
                        }
                        if (num.stepSize && num.stepSize > 1) {
                            subNode.StepSize = num.stepSize;
                        }
                        subNode.ClrStCntType = '';
                        subCntList.push(subNode);
                    }
                    else if (cfg.counterType === 'Alpha') {
                        const alpha = cfg.alphaPart;
                        const subNode = {
                            '@_Significance': '0',
                            '@_AlphaNum': '1',
                            '@_LeadChar': alpha.pad ? (alpha.padChar || (alpha.caseAllowed === 'Lower Case' ? 'a' : 'A')) : ''
                        };
                        subNode.NoOfChars = alpha.digitsOrChars;
                        if (!alpha.pad) {
                            subNode.LeadingChars = 0;
                        }
                        if (alpha.startVal) {
                            subNode.StartVal = { '__cdata': String(alpha.startVal) };
                        }
                        if (alpha.endVal) {
                            subNode.EndVal = { '__cdata': String(alpha.endVal) };
                        }
                        if (alpha.stepSize && alpha.stepSize > 1) {
                            subNode.StepSize = alpha.stepSize;
                        }
                        subNode.IncableChars = { '__cdata': alpha.caseAllowed === 'Lower Case' ? 'a-z' : 'A-Z' };
                        subNode.ClrStCntType = '';
                        subCntList.push(subNode);
                    }
                    else if (cfg.counterType === 'Alpha-Numeric' || cfg.counterType === 'Numeric-Alpha') {
                        counterTextNode.Rollover = 0;
                        isLoggedField = true;
                        const alpha = cfg.alphaPart;
                        const num = cfg.numericPart;
                        const alphaNode = {
                            '@_AlphaNum': '1',
                            '@_LeadChar': alpha.pad ? (alpha.padChar || (alpha.caseAllowed === 'Lower Case' ? 'a' : 'A')) : '',
                            NoOfChars: alpha.digitsOrChars,
                            ClrStCntType: ''
                        };
                        if (!alpha.pad)
                            alphaNode.LeadingChars = 0;
                        if (alpha.startVal)
                            alphaNode.StartVal = { '__cdata': String(alpha.startVal) };
                        if (alpha.endVal)
                            alphaNode.EndVal = { '__cdata': String(alpha.endVal) };
                        if (alpha.stepSize && alpha.stepSize > 1)
                            alphaNode.StepSize = alpha.stepSize;
                        alphaNode.IncableChars = { '__cdata': alpha.caseAllowed === 'Lower Case' ? 'a-z' : 'A-Z' };
                        const numNode = {
                            NoOfChars: num.digitsOrChars,
                            ClrStCntType: ''
                        };
                        if (!num.pad || num.padMode === 'No Padding')
                            numNode.LeadingChars = 0;
                        if (num.startVal && num.startVal !== '0')
                            numNode.StartVal = { '__cdata': String(num.startVal) };
                        if (num.endVal)
                            numNode.EndVal = { '__cdata': String(num.endVal) };
                        if (num.stepSize && num.stepSize > 1)
                            numNode.StepSize = num.stepSize;
                        if (cfg.counterType === 'Alpha-Numeric') {
                            if (cfg.incrementAlphaBeforeNumeric) {
                                alphaNode['@_Significance'] = '0';
                                numNode['@_Significance'] = '1';
                                subCntList.push(alphaNode, numNode);
                            }
                            else {
                                numNode['@_Significance'] = '0';
                                alphaNode['@_Significance'] = '1';
                                subCntList.push(alphaNode, numNode);
                            }
                        }
                        else {
                            // Numeric-Alpha
                            if (cfg.incrementAlphaBeforeNumeric) {
                                alphaNode['@_Significance'] = '1';
                                numNode['@_Significance'] = '0';
                                subCntList.push(numNode, alphaNode);
                            }
                            else {
                                numNode['@_Significance'] = '0';
                                alphaNode['@_Significance'] = '1';
                                subCntList.push(numNode, alphaNode);
                            }
                        }
                    }
                    counterTextNode.SubCnt = subCntList.length === 1 ? subCntList[0] : subCntList;
                    dataObject.CounterText = counterTextNode;
                }
                else if (isTime) {
                    fldType = 'TimeText';
                    dataObject['@_Static'] = '0';
                    dataObject['@_Parse'] = '1';
                    dataObject.DataType = 1;
                    const mask = buildClariSoftTimeMask(tf.timeConfig);
                    dataObject.Default = { '__cdata': mask };
                }
                else if (isDate) {
                    const dateType = tf.dateConfig?.dateType || 'Current Date';
                    dataObject['@_Static'] = '0';
                    dataObject['@_Parse'] = '1';
                    const mask = buildClariSoftDateMask(tf.dateConfig);
                    dataObject.Default = { '__cdata': mask };
                    if (dateType === 'Current Date') {
                        fldType = 'DateText';
                        dataObject.DataType = 2;
                    }
                    else if (dateType === 'Calculated Date') {
                        fldType = 'OffsetDateText';
                        dataObject.DataType = 3;
                        const src = tf.dateConfig?.calculationToUse || '30 Days (1 tháng)';
                        dataObject.OffsetDate = {
                            '@_SrcOffset': src
                        };
                    }
                    else if (dateType === 'User Entered Date') {
                        fldType = 'OffsetDateText';
                        dataObject.DataType = 7;
                        dataObject.OffsetDate = {
                            '@_SrcOffset': fieldName
                        };
                    }
                }
                else if (isUserEnteredText) {
                    fldType = 'FixedText';
                    const isFixedLen = !!tf.userEnteredConfig?.fixedLength;
                    const maxChars = tf.userEnteredConfig?.maxChars || tf.content.length || 1;
                    const contentToSerialize = isFixedLen && tf.content.length < maxChars
                        ? tf.content.padEnd(maxChars, ' ')
                        : tf.content;
                    const varTextNode = {
                        UserEnterData: { '__cdata': contentToSerialize }
                    };
                    if (tf.userEnteredConfig?.promptValue === 'Blank') {
                        varTextNode.ResetOnSel = 'PromptForValue';
                    }
                    else if (tf.userEnteredConfig?.promptValue === 'Last Value') {
                        varTextNode.ResetOnSel = 'ContinueWithCurrentVal';
                    }
                    dataObject = {
                        '@_Static': '0',
                        '@_Reference': '',
                        DataType: 0,
                        ...(isFixedLen ? { MaxNoOfChars: maxChars } : {}),
                        Default: { '__cdata': contentToSerialize },
                        ...(isFixedLen ? { FixedLen: '' } : {}),
                        VarText: varTextNode
                    };
                }
                else if (tf.type === 'TEXT_VARIABLE') {
                    dataObject['@_Static'] = '0';
                    dataObject.VarText = {
                        UserEnterData: { '__cdata': tf.content }
                    };
                }
                else {
                    // FixedText thuần túy
                    dataObject.MaxNoOfChars = Math.max(tf.content.length, 1);
                }
                const fontNode = {};
                if (isTij) {
                    fontNode.Pitch = Math.round(pitchVal * 10);
                    fontNode.PitchResolution = 10;
                }
                else {
                    fontNode.Pitch = pitchVal;
                }
                const textNode = {
                    Font: fontNode
                };
                if (tf.bold) {
                    textNode.Bold = {
                        '@_Weight': '2',
                        '#text': 1
                    };
                }
                let calcDataContent = tf.content;
                if (isPrice) {
                    const cfg = tf.priceConfig || getDefaultPriceConfig();
                    calcDataContent = formatPriceValue(cfg.defaultText || '0', cfg);
                }
                else if (isUserEnteredText && tf.userEnteredConfig?.fixedLength) {
                    calcDataContent = (tf.content || '').padEnd(tf.userEnteredConfig.maxChars || 1, ' ');
                }
                else if (isCounter) {
                    const cfg = tf.counterConfig || getDefaultCounterConfig();
                    if (cfg.encryption && cfg.encryption !== 'None' && tf.content && tf.content !== '0000') {
                        calcDataContent = tf.content; // Giữ chuỗi đã mã hóa
                    }
                    else {
                        calcDataContent = formatCounterInitialValue(cfg);
                    }
                }
                const isPriceFixed = isPrice && tf.priceConfig?.priceType === 'Fixed Text';
                const fieldResult = {
                    '@_Name': fieldName,
                    FldType: fldType,
                    ...(tf.nonPrinted ? { Displayed: 0 } : {}),
                    X: xHMM,
                    Y: yHMM,
                    W: wHMM,
                    H: hHMM,
                    ...(!isPriceFixed ? { Ln: 1 } : {}),
                    ...(tf.rotation ? { Orientation: tf.rotation } : {}),
                    CalcData: { '__cdata': calcDataContent }
                };
                if (isLoggedField) {
                    fieldResult.LoggedField = '';
                }
                fieldResult.Data = {
                    Object: dataObject
                };
                fieldResult.Text = textNode;
                return fieldResult;
            }
            if (field.type === 'BARCODE') {
                const bf = field;
                const isCode128 = !bf.symbology || bf.symbology === 'Code128';
                const isEan128 = bf.symbology === 'EAN128';
                const isItf = bf.symbology === 'ITF';
                const isPdf417 = bf.symbology === 'PDF417';
                const isGs1Databar = bf.symbology === 'GS1_DATABAR_EXPANDED' ||
                    bf.symbology === 'RSSExpanded' ||
                    bf.symbology === 'RSSExpandedStacked';
                const isMerge = bf.barcodeType === 'Merge Field' && bf.mergeConfig?.sourceFieldIds?.length;
                let dataNode;
                let calcDataString = bf.dataContent || '';
                if (isGs1Databar) {
                    const cfg = bf.gs1DatabarConfig || getDefaultGs1DatabarConfig();
                    const built = buildGs1DatabarData(cfg);
                    calcDataString = built.calcData;
                    const objs = built.dataObjects.map((dObj) => {
                        const obj = {
                            '@_Reference': '',
                            DataType: dObj.dataType
                        };
                        if (dObj.index !== undefined) {
                            obj['@_Index'] = String(dObj.index);
                        }
                        if (dObj.defaultValue !== '') {
                            obj.Default = { '__cdata': dObj.defaultValue };
                        }
                        return obj;
                    });
                    dataNode = { Object: objs };
                }
                else if (isEan128) {
                    const eanConfig = bf.ean128Config || getDefaultEan128Config();
                    const built = buildEan128Data(eanConfig, allFieldsForOffsets);
                    calcDataString = built.calcData;
                    const objs = built.dataObjects.map((dObj, idx) => {
                        const obj = {
                            '@_Reference': '',
                            DataType: dObj.dataType,
                            Default: { '__cdata': dObj.defaultValue }
                        };
                        if (idx > 0) {
                            obj['@_Index'] = String(idx);
                        }
                        if (dObj.srcFieldName) {
                            obj.SrcField = { '@_SrcFieldName': dObj.srcFieldName };
                        }
                        return obj;
                    });
                    dataNode = { Object: objs };
                }
                else if (isMerge) {
                    const objs = bf.mergeConfig.sourceFieldIds.map((srcId, idx) => {
                        const srcField = allFieldsForOffsets.find((fld) => fld.id === srcId || fld.name === srcId);
                        const srcName = srcField ? srcField.name : srcId;
                        const srcContent = (srcField && 'content' in srcField ? srcField.content : '') || srcName;
                        const obj = {
                            '@_Reference': '',
                            DataType: 5,
                            Default: { '__cdata': srcContent },
                            SrcField: { '@_SrcFieldName': srcName }
                        };
                        if (idx > 0) {
                            obj['@_Index'] = String(idx);
                        }
                        return obj;
                    });
                    dataNode = { Object: objs };
                }
                else if (bf.barcodeType === 'User Entered Text') {
                    const defaultTxt = bf.dataContent || '';
                    dataNode = {
                        Object: {
                            '@_Static': '0',
                            '@_Reference': '',
                            DataType: 0,
                            MaxNoOfChars: defaultTxt.length || 20,
                            Default: { '__cdata': defaultTxt },
                            VarText: {
                                UserEnterData: { '__cdata': defaultTxt }
                            }
                        }
                    };
                }
                else {
                    dataNode = {
                        Object: {
                            '@_Reference': '',
                            DataType: 0,
                            Default: { '__cdata': bf.dataContent || '' }
                        }
                    };
                }
                let magVal = Math.round(bf.magPercent ? bf.magPercent * 10 : (bf.mag ? bf.mag * 83.3 : 250));
                let bcHVal = Math.round(bf.barHeightMm !== undefined
                    ? bf.barHeightMm * 100
                    : (bf.barHeightDots ? bf.barHeightDots * 8.47 : 617));
                if (isPdf417) {
                    const cfg = bf.pdf417Config;
                    const modMm = cfg?.moduleSizeMm ?? bf.moduleSizeMm ?? 0.33;
                    const modSizeVal = Math.round(modMm * 100);
                    const rowHeightVal = cfg?.rowHeightMm ?? bf.rowHeightMm ?? 5;
                    magVal = Math.round(modSizeVal * 20);
                    bcHVal = Math.round(rowHeightVal * 500);
                }
                else if (isGs1Databar) {
                    const cfg = bf.gs1DatabarConfig;
                    const mag = cfg?.magPercent ?? bf.magPercent ?? 75.7;
                    const barH = cfg?.barHeightMm ?? bf.barHeightMm ?? 8.50;
                    magVal = Math.round(mag * 10);
                    bcHVal = Math.round(barH * 100);
                }
                const barcodeNode = {
                    Mag: magVal,
                    BcH: bcHVal,
                    HR: {
                        ...(!isPdf417 && bf.humanReadable !== false ? { HRDisplayed: 1 } : {}),
                        HRFont: {
                            Family: 'DontCare',
                            Pitch: 20
                        }
                    },
                    ...(!isPdf417 ? { CheckDigit: 1 } : {})
                };
                if (isPdf417 || bf.quietMargins === false) {
                    barcodeNode.QuietMargin = 0;
                }
                if (isEan128) {
                    const eanNode = {
                        IntelligentEan128: 1,
                        LegacyC128Enc: 0
                    };
                    if (bf.bearerBars) {
                        eanNode.BearerBars = 1;
                    }
                    else if (bf.bearerBox) {
                        eanNode.BearerBox = 1;
                    }
                    if (bf.hGauges) {
                        eanNode.HGauge = 1;
                    }
                    barcodeNode.EAN128 = eanNode;
                }
                else if (isItf) {
                    const itfNode = {};
                    if (bf.bearerBars !== false) {
                        itfNode.BearerBars = 1;
                    }
                    else if (bf.bearerBox) {
                        itfNode.BearerBox = 1;
                    }
                    if (bf.hGauges) {
                        itfNode.HGauge = 1;
                    }
                    if (bf.thickThinRatio && bf.thickThinRatio !== 2.5) {
                        itfNode.Ratio = bf.thickThinRatio;
                    }
                    barcodeNode.ITF = itfNode;
                }
                else if (isCode128) {
                    const c128Node = {};
                    if (bf.bearerBars) {
                        c128Node.BearerBars = 1;
                    }
                    else if (bf.bearerBox) {
                        c128Node.BearerBox = 1;
                    }
                    if (bf.hGauges) {
                        c128Node.HGauge = 1;
                    }
                    barcodeNode.Code128 = c128Node;
                }
                else if (isPdf417) {
                    const cfg = bf.pdf417Config;
                    const modMm = cfg?.moduleSizeMm ?? bf.moduleSizeMm ?? 0.33;
                    const modSizeVal = Math.round(modMm * 100);
                    const rowHeightVal = cfg?.rowHeightMm ?? bf.rowHeightMm ?? 5;
                    const colsVal = cfg?.columns ?? bf.columns ?? 4;
                    const rowsVal = cfg?.rows ?? bf.rows ?? 20;
                    const rawEc = cfg?.errorCorrectionLevel ?? bf.errorCorrectionLevel ?? 0;
                    const ecVal = rawEc === 'Auto' ? 0 : Number(rawEc);
                    const isTruncated = (cfg?.pdf417Type ?? bf.pdf417Type) === 'Truncated';
                    const pdfNode = {
                        ModuleSize: modSizeVal,
                        RowHeight: rowHeightVal,
                        Columns: colsVal,
                        Rows: rowsVal,
                        ErrorCorrection: ecVal,
                        ...(isTruncated ? { Type: 'Truncated' } : {})
                    };
                    barcodeNode.PDF417 = pdfNode;
                }
                else if (isGs1Databar) {
                    const cfg = bf.gs1DatabarConfig;
                    const isStacked = (cfg?.symbolType ?? bf.gs1DatabarType) === 'GS1 DataBar Expanded Stacked';
                    if (isStacked) {
                        barcodeNode.RSSExpandedStacked = {
                            Columns: cfg?.maxSegments ?? bf.maxSegments ?? 10
                        };
                    }
                    else {
                        barcodeNode.RSSExpanded = {};
                    }
                }
                else if (bf.symbology) {
                    barcodeNode[bf.symbology] = {};
                }
                let outWidthHMM = wHMM;
                let outHeightHMM = hHMM;
                if (isItf) {
                    const bounds = calculateItfBounds(calcDataString, bf.magPercent ?? 25.0, bf.barHeightMm ?? 10.0, bf.humanReadable !== false, bf.bearerBars !== undefined ? bf.bearerBars : true, !!bf.bearerBox, !!bf.hGauges, bf.quietMargins !== false, bf.thickThinRatio ?? 2.5);
                    outWidthHMM = Math.round(bounds.symbolWidthMm * 100);
                }
                else if (isPdf417) {
                    const cfg = bf.pdf417Config;
                    const bounds = calculatePdf417Bounds(calcDataString, cfg?.columns ?? bf.columns ?? 4, cfg?.rows ?? bf.rows ?? 20, cfg?.rowHeightMm ?? bf.rowHeightMm ?? 5, cfg?.moduleSizeMm ?? bf.moduleSizeMm ?? 0.33, cfg?.pdf417Type ?? bf.pdf417Type ?? 'Normal', cfg?.errorCorrectionLevel ?? bf.errorCorrectionLevel ?? 'Auto');
                    outWidthHMM = Math.round(bounds.widthMm * 100);
                }
                else if (isGs1Databar) {
                    const cfg = bf.gs1DatabarConfig || getDefaultGs1DatabarConfig();
                    const bounds = calculateGs1DatabarBounds(cfg);
                    outWidthHMM = Math.round(bounds.widthMm * 100);
                    outHeightHMM = Math.round(bounds.heightMm * 100);
                }
                return {
                    '@_Name': fieldName,
                    FldType: 'Barcode',
                    ...(isCode128 || isEan128 || isItf || isPdf417 || isGs1Databar ? { CLSID: '{43C2458C-D5B0-11D4-800A-005004D10645}' } : {}),
                    ...(bf.nonPrinted ? { Displayed: 0 } : {}),
                    X: xHMM,
                    Y: yHMM,
                    W: outWidthHMM,
                    H: outHeightHMM,
                    Ln: 1,
                    ...(bf.rotation ? { Orientation: bf.rotation } : {}),
                    CalcData: { '__cdata': calcDataString },
                    Data: dataNode,
                    Barcode: barcodeNode
                };
            }
            // Graphic
            const gf = field;
            return {
                '@_Name': fieldName,
                FldType: 'Graphic',
                ...(gf.nonPrinted ? { Displayed: 0 } : {}),
                X: xHMM,
                Y: yHMM,
                W: wHMM,
                H: hHMM,
                Ln: 1,
                ...(gf.rotation ? { Orientation: gf.rotation } : {}),
                Graphic: {
                    Primitive: {
                        Shape: gf.shape || 'OUTLINE_BOX',
                        LineW: gf.lineWidthDots || 2,
                        GfxW: wHMM,
                        GfxH: hHMM
                    }
                }
            };
        };
        const headerNode = {
            '@_DesignedFor': designedFor,
            ClStVersionInfo: versionInfo
        };
        if (headerPrices.length > 0) {
            headerNode.Price = headerPrices;
        }
        if (headerDateOffsets.length > 0) {
            headerNode.DateOffset = headerDateOffsets;
        }
        // 3. Xây dựng SubImage & ImageMapping
        const hasMultiSub = !!(doc.subImages && doc.subImages.length > 1);
        let subImageNodes;
        let mappingNodes;
        if (hasMultiSub && doc.subImages) {
            subImageNodes = doc.subImages.map((sub, sIdx) => {
                const refStr = String(sub.imageReference || (sIdx + 1));
                let subMaxRight = 0;
                let subMaxBottom = 0;
                for (const f of sub.fields) {
                    if (f.nonPrinted)
                        continue;
                    const isRot = f.rotation === 90 || f.rotation === 270;
                    const bw = isRot ? f.heightMm : f.widthMm;
                    const bh = isRot ? f.widthMm : f.heightMm;
                    const r = CiffConverter.mmToHundredths(f.xMm + bw);
                    const b = CiffConverter.mmToHundredths(f.yMm + bh);
                    if (r > subMaxRight)
                        subMaxRight = r;
                    if (b > subMaxBottom)
                        subMaxBottom = b;
                }
                const sMaxWidthHMM = Math.round(CiffConverter.mmToHundredths(sub.maxImageWidthMm || sub.widthMm || 149.99));
                const sMaxHeightHMM = Math.round(CiffConverter.mmToHundredths(sub.maxImageHeightMm || sub.heightMm || 12.70));
                const sWidthHMM = subMaxRight > 0 ? subMaxRight : sMaxWidthHMM;
                const sHeightHMM = subMaxBottom > 0 ? subMaxBottom : sMaxHeightHMM;
                const subXmlFields = sub.fields.map((f, fIdx) => serializeSingleField(f, fIdx));
                const subOrient = sub.orientation !== undefined ? sub.orientation : (doc.targetPrinter.orientation || 0);
                const subInverse = sub.inverse !== undefined ? sub.inverse : !!doc.targetPrinter.inverse;
                const isSubRot = subOrient === 90 || subOrient === 270;
                const subHeaderObj = {
                    '@_FormatName': sub.formatName || '1 Head',
                    ImageWidth: isSubRot ? sHeightHMM : sWidthHMM,
                    ImageHeight: isSubRot ? sWidthHMM : sHeightHMM,
                    ImageRotation: subOrient * 10,
                    MaxImageWidth: sMaxWidthHMM,
                    MaxImageHeight: sMaxHeightHMM,
                    XRes: xResVal,
                    CurrentOrientation: subOrient
                };
                if (subInverse) {
                    subHeaderObj.Inverse = 1;
                }
                const subImageObj = {
                    '@_ImageReference': refStr,
                    SubHeader: subHeaderObj
                };
                if (subXmlFields.length > 0) {
                    subImageObj.Field = subXmlFields;
                }
                return subImageObj;
            });
            mappingNodes = doc.subImages.map((sub, sIdx) => {
                const refStr = String(sub.imageReference || (sIdx + 1));
                return {
                    '@_SubIMageRef': refStr,
                    '#text': sub.printHeadAssignment ? String(sub.printHeadAssignment) : refStr
                };
            });
        }
        else {
            // 1 SubImage
            let maxFieldRightHMM = 0;
            let maxFieldBottomHMM = 0;
            for (const f of doc.fields) {
                if (f.nonPrinted)
                    continue;
                const isRotated = f.rotation === 90 || f.rotation === 270;
                const bw = isRotated ? f.heightMm : f.widthMm;
                const bh = isRotated ? f.widthMm : f.heightMm;
                const right = CiffConverter.mmToHundredths(f.xMm + bw);
                const bottom = CiffConverter.mmToHundredths(f.yMm + bh);
                if (right > maxFieldRightHMM)
                    maxFieldRightHMM = right;
                if (bottom > maxFieldBottomHMM)
                    maxFieldBottomHMM = bottom;
            }
            const widthHMM = maxFieldRightHMM > 0 ? maxFieldRightHMM : CiffConverter.mmToHundredths(doc.targetPrinter.printheadWidthMm);
            const heightHMM = maxFieldBottomHMM > 0 ? maxFieldBottomHMM : CiffConverter.mmToHundredths(doc.targetPrinter.printheadHeightMm);
            const maxWidthHMM = Math.max(widthHMM, CiffConverter.mmToHundredths(doc.targetPrinter.maxImageWidthMm || doc.targetPrinter.printheadWidthMm));
            const maxHeightHMM = CiffConverter.mmToHundredths(doc.targetPrinter.maxImageHeightMm || doc.targetPrinter.printheadHeightMm);
            const formatName = doc.targetPrinter.formatName || 'Default';
            let subHeaderFormatName = 'Default';
            let mapValue = '1';
            if (isTij) {
                const fmtLower = formatName.toLowerCase();
                if (fmtLower.includes('combined')) {
                    const heads = fmtLower.includes('two') || fmtLower.includes('2') ? 2
                        : fmtLower.includes('three') || fmtLower.includes('3') ? 3
                            : fmtLower.includes('four') || fmtLower.includes('4') ? 4 : 2;
                    subHeaderFormatName = `${heads} Heads`;
                    mapValue = '1';
                }
                else if (fmtLower.includes('like head 1') || fmtLower.includes('like1')) {
                    subHeaderFormatName = '1 Head';
                    const heads = fmtLower.includes('two') || fmtLower.includes('2') ? 2
                        : fmtLower.includes('three') || fmtLower.includes('3') ? 3
                            : fmtLower.includes('four') || fmtLower.includes('4') ? 4 : 2;
                    mapValue = heads === 2 ? '12' : heads === 3 ? '123' : '1234';
                }
                else if (fmtLower.includes('heads 3 and 4 like')) {
                    subHeaderFormatName = '2 Heads';
                    mapValue = '12';
                }
                else {
                    subHeaderFormatName = '1 Head';
                    mapValue = '1';
                }
            }
            else {
                subHeaderFormatName = doc.targetPrinter.formatName || 'Default';
                mapValue = '1';
            }
            const xmlFields = doc.fields.map((f, fIdx) => serializeSingleField(f, fIdx));
            const docOrient = doc.targetPrinter.orientation || 0;
            const docInverse = !!doc.targetPrinter.inverse;
            const isDocRot = docOrient === 90 || docOrient === 270;
            const subHeaderObj = {
                '@_FormatName': subHeaderFormatName,
                '@_PrinterFormatName': subHeaderFormatName,
                ImageWidth: isDocRot ? heightHMM : widthHMM,
                ImageHeight: isDocRot ? widthHMM : heightHMM,
                ImageRotation: docOrient * 10,
                MaxImageWidth: maxWidthHMM,
                MaxImageHeight: maxHeightHMM,
                XRes: xResVal,
                CurrentOrientation: docOrient
            };
            if (docInverse) {
                subHeaderObj.Inverse = 1;
            }
            const subImageObj = {
                '@_ImageReference': '1',
                SubHeader: subHeaderObj
            };
            if (xmlFields.length > 0) {
                subImageObj.Field = xmlFields;
            }
            subImageNodes = subImageObj;
            mappingNodes = [
                {
                    '@_SubIMageRef': '1',
                    '#text': mapValue
                }
            ];
        }
        const ciffObject = {
            ImageDesign: {
                '@_Version': ciffVersion,
                '@_xml:space': 'default',
                Header: headerNode,
                SubImage: subImageNodes,
                GenericSettings: {
                    ImageMapping: {
                        Map: mappingNodes.length === 1 ? mappingNodes[0] : mappingNodes
                    }
                }
            }
        };
        const builder = new XMLBuilder({
            ignoreAttributes: false,
            attributeNamePrefix: '@_',
            cdataPropName: '__cdata',
            format: false
        });
        const xmlBody = builder.build(ciffObject);
        return `<?xml version="1.0" encoding="UTF-16"?>\r\n${xmlBody}\r\n`;
    }
    /**
     * Đọc và phân tích cú pháp chuỗi XML CIFF ngược trở lại CiffDocument
     * Tương thích hoàn toàn với file ClariSoft gốc (.ciff) và file nội bộ studio
     */
    static deserialize(xmlContent) {
        // 1. Loại bỏ BOM character (U+FEFF) nếu có ở đầu chuỗi
        let cleanXml = xmlContent.trim();
        if (cleanXml.charCodeAt(0) === 0xFEFF) {
            cleanXml = cleanXml.slice(1);
        }
        const parser = new XMLParser({
            ignoreAttributes: false,
            attributeNamePrefix: '@_',
            parseTagValue: false
        });
        const parsed = parser.parse(cleanXml);
        const root = parsed.ImageDesign || {};
        const header = root.Header || {};
        const rawSubImages = root.SubImage
            ? (Array.isArray(root.SubImage) ? root.SubImage : [root.SubImage])
            : [];
        const firstSubImage = rawSubImages[0] || {};
        const subHeader = firstSubImage.SubHeader || {};
        // 2. Trích xuất thông số máy in
        const designedFor = header['@_DesignedFor'] || '';
        let printerModel = 'DataFlex 6330(53mm)';
        let printMode = undefined;
        if (designedFor) {
            if (designedFor.toLowerCase().includes('intermittent')) {
                printMode = 'Intermittent';
            }
            else if (designedFor.toLowerCase().includes('continuous')) {
                printMode = 'Continuous';
            }
            if (designedFor.includes('6330(53mm)'))
                printerModel = 'DataFlex 6330(53mm)';
            else if (designedFor.includes('6330(32mm)'))
                printerModel = 'DataFlex 6330(32mm)';
            else if (designedFor.includes('6530(53mm)'))
                printerModel = 'DataFlex 6530(53mm)';
            else if (designedFor.includes('6530(107mm)'))
                printerModel = 'DataFlex 6530(107mm)';
            else if (designedFor.includes('6420(53mm)'))
                printerModel = 'DataFlex 6420(53mm)';
            else if (designedFor.includes('6420(107mm)'))
                printerModel = 'DataFlex 6420(107mm)';
            else if (designedFor.includes('6230(32mm)'))
                printerModel = 'DataFlex 6230(32mm)';
            else {
                printerModel = designedFor.split('-')[0].trim();
            }
        }
        // Phân tích độ phân giải XRes (mm/dot hoặc trực tiếp DPI)
        let dpi = 300;
        if (designedFor.includes('VJ8520') || designedFor.includes('8510') || designedFor.includes('8610') || printerModel.includes('VJ8520')) {
            dpi = 600;
        }
        else if (subHeader.XRes) {
            const xResNum = parseFloat(subHeader.XRes);
            if (xResNum > 50) {
                dpi = Number(xResNum);
            }
            else if (xResNum > 0) {
                const calculatedDpi = Math.round(25.4 / xResNum);
                if (Math.abs(calculatedDpi - 300) < 50)
                    dpi = 300;
                else if (Math.abs(calculatedDpi - 200) < 50)
                    dpi = 200;
                else if (Math.abs(calculatedDpi - 180) < 30)
                    dpi = 180;
                else
                    dpi = 300;
            }
        }
        const widthHMM = Number(subHeader.ImageWidth || 5283);
        const heightHMM = Number(subHeader.ImageHeight || 1542);
        const maxWidthHMM = subHeader.MaxImageWidth ? Number(subHeader.MaxImageWidth) : widthHMM;
        const maxHeightHMM = subHeader.MaxImageHeight ? Number(subHeader.MaxImageHeight) : heightHMM;
        // 3. Phân tích các Price trong Header
        const rawPrices = header.Price
            ? Array.isArray(header.Price)
                ? header.Price
                : [header.Price]
            : [];
        const headerPricesMap = new Map();
        for (const p of rawPrices) {
            const pName = p['@_Name'] || p.Name || '';
            if (pName) {
                headerPricesMap.set(pName, p);
            }
        }
        // 4. Phân tích các DateOffset trong Header
        const rawOffsets = header.DateOffset
            ? Array.isArray(header.DateOffset)
                ? header.DateOffset
                : [header.DateOffset]
            : [];
        const customCalculations = [];
        const hiddenDateOffsetsMap = new Map();
        for (const o of rawOffsets) {
            const name = o['@_Name'] || o.Name || '';
            const isStatic = o['@_StaticDate'] === '1' || o.StaticDate === '1';
            const type = o['@_Type'] || o.Type || '';
            if (type === 'Hidden' || isStatic) {
                hiddenDateOffsetsMap.set(name, o);
            }
            else {
                let offsetVal = 0;
                let offsetUnit = 'Days';
                const def = o.DefaultOffset || {};
                if (def.Year !== undefined) {
                    offsetVal = Number(def.Year);
                    offsetUnit = 'Years';
                }
                else if (def.Month !== undefined) {
                    offsetVal = Number(def.Month);
                    offsetUnit = 'Months';
                }
                else if (def.Day !== undefined) {
                    offsetVal = Number(def.Day);
                    offsetUnit = 'Days';
                }
                customCalculations.push({
                    id: `calc_${name.toLowerCase().replace(/\s+/g, '_')}`,
                    name,
                    label: name,
                    referenceDate: 'Current Date',
                    offsetValue: offsetVal,
                    offsetUnit,
                    daysOffset: offsetUnit === 'Years'
                        ? offsetVal * 365
                        : offsetUnit === 'Months'
                            ? offsetVal * 30
                            : offsetVal,
                    description: `Hạn dùng ${name}`
                });
            }
        }
        const parseSingleField = (f, index) => {
            const name = f['@_Name'] || f.Name || `Field_${index + 1}`;
            const id = f['@_Id'] || `${name}_${Date.now()}_${index}`;
            const rawX = f.X !== undefined ? Number(f.X) : (f.Origin?.X !== undefined ? Number(f.Origin.X) : 0);
            const rawY = f.Y !== undefined ? Number(f.Y) : (f.Origin?.Y !== undefined ? Number(f.Origin.Y) : 0);
            const rawW = f.W !== undefined ? Number(f.W) : (f.Text?.BlkW !== undefined ? Number(f.Text.BlkW) : (f.Graphic?.Primitive?.GfxW !== undefined ? Number(f.Graphic.Primitive.GfxW) : 2000));
            const rawH = f.H !== undefined ? Number(f.H) : (f.Text?.BlkH !== undefined ? Number(f.Text.BlkH) : (f.Graphic?.Primitive?.GfxH !== undefined ? Number(f.Graphic.Primitive.GfxH) : 450));
            const xMm = CiffConverter.hundredthsToMm(rawX);
            const yMm = CiffConverter.hundredthsToMm(rawY);
            let widthMm = Math.max(CiffConverter.hundredthsToMm(rawW), 1);
            let heightMm = Math.max(CiffConverter.hundredthsToMm(rawH), 1);
            const orientVal = f.Orientation !== undefined ? f.Orientation : (f.CurrentOrientation !== undefined ? f.CurrentOrientation : 0);
            const rotation = CiffConverter.orientationToRotation(orientVal);
            const fldType = f.FldType || f['@_FldType'] || 'FixedText';
            const isNonPrinted = f.Displayed === '0' || f.Displayed === 0 ||
                f.NonPrinted === '1' || f.NonPrinted === 1 ||
                f.Printed === '0' || f.Printed === 0;
            // Xử lý Barcode
            if (fldType === 'Barcode' || f.Barcode) {
                const bc = f.Barcode || {};
                const dataNode = f.Data || {};
                let content = extractString(f.CalcData) || '';
                // Xác định symbology
                let symbology = 'Code128';
                if (bc.RSSExpandedStacked !== undefined) {
                    symbology = 'GS1_DATABAR_EXPANDED';
                }
                else if (bc.RSSExpanded !== undefined) {
                    symbology = 'GS1_DATABAR_EXPANDED';
                }
                else if (bc.EAN128 !== undefined) {
                    symbology = 'EAN128';
                }
                else if (bc.ITF !== undefined) {
                    symbology = 'ITF';
                }
                else if (bc.Code128 !== undefined) {
                    symbology = 'Code128';
                }
                else if (bc.PDF417 !== undefined) {
                    symbology = 'PDF417';
                }
                else if (bc.EAN13 !== undefined) {
                    symbology = 'EAN13';
                }
                else if (bc.EAN8 !== undefined) {
                    symbology = 'EAN8';
                }
                else if (bc.UPCA !== undefined) {
                    symbology = 'UPCA';
                }
                else if (bc.UPCE !== undefined) {
                    symbology = 'UPCE';
                }
                else if (bc.Code39 !== undefined) {
                    symbology = 'Code39';
                }
                else if (bc.DataMatrix !== undefined) {
                    symbology = 'DataMatrix';
                }
                else if (bc.QR !== undefined) {
                    symbology = 'QR';
                }
                else if (bc.Symbology) {
                    symbology = bc.Symbology;
                }
                else if (f.CLSID === '{43C2458C-D5B0-11D4-800A-005004D10645}') {
                    symbology = 'Code128';
                }
                // Tỷ lệ phóng đại (Mag)
                const rawMag = Number(bc.Mag || 250);
                let magPercent = 25.0;
                let mag = 2;
                if (rawMag > 20) {
                    magPercent = rawMag / 10;
                    mag = Math.max(1, Math.round(magPercent / 12.5));
                }
                else {
                    mag = rawMag;
                    magPercent = mag * 12.5;
                }
                // Chiều cao vạch (BcH)
                const rawBcH = Number(bc.BcH || 617);
                let barHeightMm = 10.0;
                let barHeightDots = 118;
                if (rawBcH > 80) {
                    barHeightMm = rawBcH / 100;
                    barHeightDots = Math.round(CiffConverter.mmToDots(barHeightMm, dpi));
                }
                else {
                    barHeightDots = rawBcH;
                    barHeightMm = CiffConverter.dotsToMm(barHeightDots, dpi);
                }
                // Human readable
                const hrObj = bc.HR;
                const humanReadable = hrObj?.HRDisplayed === '1' ||
                    hrObj?.HRDisplayed === 1 ||
                    hrObj === '1' ||
                    hrObj === 1;
                // Quiet Margin (nếu QuietMargin = 0 thì là false, ngược lại mặc định true)
                const quietMargins = bc.QuietMargin !== '0' && bc.QuietMargin !== 0;
                // Các thuộc tính viền Code128 / EAN128 / ITF
                const c128 = bc.Code128 || {};
                const eanNode = bc.EAN128 || {};
                const itfNode = bc.ITF || {};
                const bearerBars = c128.BearerBars === '1' || c128.BearerBars === 1 ||
                    eanNode.BearerBars === '1' || eanNode.BearerBars === 1 ||
                    itfNode.BearerBars === '1' || itfNode.BearerBars === 1;
                const bearerBox = c128.BearerBox === '1' || c128.BearerBox === 1 ||
                    eanNode.BearerBox === '1' || eanNode.BearerBox === 1 ||
                    itfNode.BearerBox === '1' || itfNode.BearerBox === 1;
                const hGauges = c128.HGauge === '1' || c128.HGauge === 1 ||
                    eanNode.HGauge === '1' || eanNode.HGauge === 1 ||
                    itfNode.HGauge === '1' || itfNode.HGauge === 1;
                const thickThinRatio = itfNode.Ratio !== undefined ? Number(itfNode.Ratio) : 2.5;
                // Kiểm tra Merge Field (Data.Object là mảng hoặc có DataType = 5 / SrcField)
                let barcodeType = 'Fixed Text';
                let mergeConfig;
                let ean128Config;
                const rawObjs = dataNode.Object;
                if (symbology === 'EAN128') {
                    ean128Config = parseEan128ConfigFromObjects(rawObjs);
                    if (!ean128Config.items || ean128Config.items.length === 0) {
                        ean128Config = getDefaultEan128Config();
                    }
                    const built = buildEan128Data(ean128Config);
                    content = built.humanReadableText;
                }
                else if (rawObjs) {
                    const objArr = Array.isArray(rawObjs) ? rawObjs : [rawObjs];
                    const isMerge = objArr.some((o) => o.DataType === 5 || o.DataType === '5' || o.SrcField);
                    const isUserEnter = objArr.some((o) => o.VarText?.UserEnterData !== undefined);
                    if (isMerge) {
                        barcodeType = 'Merge Field';
                        const sourceFieldIds = [];
                        objArr.forEach((o) => {
                            const srcName = o.SrcField?.['@_SrcFieldName'] || o.SrcField?.SrcFieldName || o['@_SrcFieldName'];
                            if (srcName)
                                sourceFieldIds.push(srcName);
                        });
                        mergeConfig = { sourceFieldIds };
                    }
                    else if (isUserEnter) {
                        barcodeType = 'User Entered Text';
                    }
                    if (!content) {
                        content = objArr.map((o) => extractString(o.Default) || '').join('');
                    }
                }
                if (!content) {
                    content = extractString(f.Data?.Fixed) || (symbology === 'EAN128' ? '(01)05012345123455' : 'Code128');
                }
                if (symbology === 'ITF') {
                    const itfBounds = calculateItfBounds(content, magPercent, barHeightMm, humanReadable, bearerBars, bearerBox, hGauges, quietMargins, thickThinRatio);
                    widthMm = itfBounds.widthMm;
                    heightMm = itfBounds.heightMm;
                }
                const pdf417Node = bc.PDF417;
                let pdf417Config;
                let pdfColumns;
                let pdfRows;
                let pdfRowHeightMm;
                let pdfModuleSizeMm;
                let pdfErrorCorrectionLevel;
                let pdf417Type;
                if (pdf417Node || symbology === 'PDF417') {
                    const rawModSize = pdf417Node?.ModuleSize !== undefined ? Number(pdf417Node.ModuleSize) : 33;
                    pdfModuleSizeMm = rawModSize > 0 ? (rawModSize <= 2 ? rawModSize : rawModSize / 100) : 0.33;
                    pdfRowHeightMm = pdf417Node?.RowHeight !== undefined ? Number(pdf417Node.RowHeight) : 3;
                    pdfColumns = pdf417Node?.Columns !== undefined ? Number(pdf417Node.Columns) : 4;
                    pdfRows = pdf417Node?.Rows !== undefined ? Number(pdf417Node.Rows) : 20;
                    const rawEc = pdf417Node?.ErrorCorrection;
                    pdfErrorCorrectionLevel = rawEc !== undefined ? (rawEc === 'Auto' ? 'Auto' : Number(rawEc)) : 0;
                    const isTrunc = pdf417Node?.Truncated === '1' ||
                        pdf417Node?.Truncated === 1 ||
                        pdf417Node?.Truncated === true ||
                        pdf417Node?.Type === 'Truncated';
                    pdf417Type = isTrunc ? 'Truncated' : 'Normal';
                    const isFixed = !barcodeType || barcodeType === 'Fixed Text';
                    const pdfBounds = calculatePdf417Bounds(content, pdfColumns, isFixed ? 90 : pdfRows, pdfRowHeightMm, pdfModuleSizeMm, pdf417Type, pdfErrorCorrectionLevel);
                    widthMm = pdfBounds.widthMm;
                    heightMm = pdfBounds.heightMm;
                    if (isFixed) {
                        pdfRows = pdfBounds.actualRows;
                    }
                    pdf417Config = {
                        dataContent: content,
                        barcodeType: barcodeType,
                        pdf417Type,
                        columns: pdfColumns,
                        rows: pdfRows,
                        rowHeightMm: pdfRowHeightMm,
                        moduleSizeMm: pdfModuleSizeMm,
                        errorCorrectionLevel: pdfErrorCorrectionLevel ?? 'Auto',
                        mergeConfig
                    };
                }
                let gs1DatabarConfig;
                let gs1DatabarType;
                let maxSegments;
                let compositeRequired;
                let compositeBarcodeData;
                if (symbology === 'GS1_DATABAR_EXPANDED' ||
                    symbology === 'RSSExpanded' ||
                    symbology === 'RSSExpandedStacked' ||
                    bc.RSSExpandedStacked !== undefined ||
                    bc.RSSExpanded !== undefined) {
                    symbology = 'GS1_DATABAR_EXPANDED';
                    gs1DatabarConfig = parseGs1DatabarConfigFromObjects(rawObjs, content, bc);
                    gs1DatabarType = gs1DatabarConfig.symbolType;
                    maxSegments = gs1DatabarConfig.maxSegments;
                    compositeRequired = gs1DatabarConfig.compositeRequired;
                    compositeBarcodeData = gs1DatabarConfig.compositeRequired
                        ? formatGs1DatabarDisplay(gs1DatabarConfig.compositeItems || [])
                        : undefined;
                    // content hiển thị là humanReadableText của linear
                    content = formatGs1DatabarDisplay(gs1DatabarConfig.items);
                    const gs1Bounds = calculateGs1DatabarBounds(gs1DatabarConfig);
                    widthMm = gs1Bounds.widthMm;
                    heightMm = gs1Bounds.heightMm;
                }
                return {
                    id,
                    name,
                    type: 'BARCODE',
                    xMm,
                    yMm,
                    widthMm,
                    heightMm,
                    rotation,
                    nonPrinted: isNonPrinted,
                    symbology,
                    mag,
                    magPercent,
                    barHeightMm,
                    barHeightDots,
                    humanReadable,
                    humanReadablePos: 'BELOW',
                    bearerBars,
                    bearerBox,
                    hGauges,
                    quietMargins,
                    thickThinRatio,
                    barcodeType,
                    mergeConfig,
                    ean128Config,
                    pdf417Config,
                    columns: pdfColumns,
                    rows: pdfRows,
                    rowHeightMm: pdfRowHeightMm,
                    moduleSizeMm: pdfModuleSizeMm,
                    errorCorrectionLevel: pdfErrorCorrectionLevel,
                    pdf417Type,
                    gs1DatabarConfig,
                    gs1DatabarType,
                    maxSegments,
                    compositeRequired,
                    compositeBarcodeData,
                    dataContent: content
                };
            }
            // Xử lý Graphic
            if (fldType === 'Graphic' || f.Graphic) {
                const prim = f.Graphic?.Primitive || {};
                return {
                    id,
                    name,
                    type: 'GRAPHIC',
                    xMm,
                    yMm,
                    widthMm,
                    heightMm,
                    rotation,
                    nonPrinted: isNonPrinted,
                    shape: prim.Shape || 'OUTLINE_BOX',
                    lineWidthDots: Number(prim.LineW || 2)
                };
            }
            // Xử lý Text, Date, Time
            const txt = f.Text || {};
            const dataNode = f.Data || {};
            const objNode = dataNode.Object || {};
            const content = extractString(f.CalcData) ||
                extractString(objNode.Default) ||
                extractString(objNode.VarText?.UserEnterData) ||
                extractString(dataNode.Fixed) ||
                '';
            const rawPitch = Number(txt.Font?.Pitch || 11);
            const pitchRes = txt.Font?.PitchResolution ? Number(txt.Font.PitchResolution) : 1;
            const pitch = pitchRes > 1 ? Math.round(rawPitch / pitchRes) : rawPitch;
            const rawBold = txt.Bold !== undefined ? txt.Bold : txt.Font?.Bold;
            const boldStr = extractString(rawBold);
            const isBold = rawBold === true ||
                rawBold === 1 ||
                rawBold === '1' ||
                boldStr === '1' ||
                boldStr.toLowerCase() === 'true';
            const fontSizeDots = txt.TTSize ? Number(txt.TTSize) : Math.round(CiffConverter.mmToDots(heightMm, dpi));
            const dataType = objNode.DataType !== undefined ? Number(objNode.DataType) : 0;
            const isStatic0 = objNode['@_Static'] === '0' || objNode['@_Static'] === 0;
            const hasVarText = !!objNode.VarText || !!dataNode.VarText;
            const isCounter = fldType === 'CounterText' ||
                dataType === 4 ||
                !!objNode.CounterText ||
                !!dataNode.CounterText ||
                !!objNode.VarText?.CounterText;
            const isTime = !isCounter && (fldType === 'TimeText' || dataType === 1);
            const isDate = !isCounter &&
                (fldType === 'DateText' ||
                    fldType === 'OffsetDateText' ||
                    dataType === 2 ||
                    dataType === 3 ||
                    dataType === 7);
            const isPrice = !isCounter &&
                !isTime &&
                (fldType === 'Price' ||
                    dataType === 9 ||
                    !!objNode.PriceData ||
                    !!dataNode.PriceData);
            const tf = {
                id,
                name,
                type: isCounter || isTime || isDate || (isPrice && isStatic0) || isStatic0 || hasVarText ? 'TEXT_VARIABLE' : 'TEXT_FIXED',
                xMm,
                yMm,
                widthMm,
                heightMm,
                rotation,
                inverse: f.Inverse === '1' || f.Inverse === 1,
                nonPrinted: isNonPrinted,
                fontFace: txt.Face || 'Arial',
                fontSizeDots,
                fontSizePt: pitch,
                pitch,
                bold: isBold,
                italic: txt.Italic === '1' || txt.Italic === 1,
                content
            };
            if (isCounter) {
                tf.fieldType = 'counter';
                const counterConfig = getDefaultCounterConfig();
                const counterTextNode = objNode.CounterText || dataNode.CounterText || objNode.VarText?.CounterText || {};
                const reset = counterTextNode.ResetOnSel || objNode.VarText?.ResetOnSel || '';
                if (reset === 'ContinueWithCurrentVal') {
                    counterConfig.startValueMode = 'Last Value';
                }
                else if (reset === 'PromptForValue') {
                    counterConfig.startValueMode = 'Prompt for Value';
                }
                else {
                    counterConfig.startValueMode = 'Default Value';
                }
                const enc = objNode.Encryption || dataNode.Encryption || '';
                if (enc === 'CLARiTY.Encryption.DataFile') {
                    counterConfig.encryption = 'CLARiTY.Encryption.DataFile';
                }
                const rawSub = counterTextNode.SubCnt;
                const subCnts = Array.isArray(rawSub) ? rawSub : (rawSub ? [rawSub] : []);
                const parseSub = (node) => {
                    const isAlpha = node['@_AlphaNum'] === '1' || node['@_AlphaNum'] === 1 || node.AlphaNum === '1';
                    const noOfChars = Number(node.NoOfChars || (isAlpha ? 2 : 4));
                    const hasLeadingChars0 = node.LeadingChars === 0 || node.LeadingChars === '0';
                    const leadChar = node['@_LeadChar'] !== undefined ? String(node['@_LeadChar']) : '';
                    const pad = !hasLeadingChars0 && (isAlpha ? leadChar !== '' : true);
                    const incableChars = extractString(node.IncableChars);
                    const isLower = incableChars === 'a-z';
                    const stepSize = Number(node.StepSize || 1);
                    const startVal = extractString(node.StartVal) || (isAlpha ? (leadChar || (isLower ? 'a' : 'A')) : '0');
                    const endVal = extractString(node.EndVal) || (isAlpha ? (isLower ? 'z'.repeat(noOfChars) : 'Z'.repeat(noOfChars)) : String(Math.pow(10, noOfChars) - 1));
                    return {
                        isAlpha,
                        noOfChars,
                        pad,
                        padChar: leadChar || (isLower ? 'a' : 'A'),
                        startVal,
                        endVal,
                        stepSize,
                        caseAllowed: (isLower ? 'Lower Case' : 'Upper Case'),
                        globalId: node['@_Global'] !== undefined ? Number(node['@_Global']) : undefined,
                        significance: node['@_Significance'] !== undefined ? Number(node['@_Significance']) : 0
                    };
                };
                if (subCnts.length === 1) {
                    const p0 = parseSub(subCnts[0]);
                    if (p0.isAlpha) {
                        counterConfig.counterType = 'Alpha';
                        counterConfig.alphaPart.digitsOrChars = p0.noOfChars;
                        counterConfig.alphaPart.pad = p0.pad;
                        counterConfig.alphaPart.padChar = p0.padChar;
                        counterConfig.alphaPart.startVal = p0.startVal;
                        counterConfig.alphaPart.endVal = p0.endVal;
                        counterConfig.alphaPart.stepSize = p0.stepSize;
                        counterConfig.alphaPart.caseAllowed = p0.caseAllowed;
                    }
                    else {
                        if (p0.globalId !== undefined) {
                            counterConfig.counterType = 'Global Numeric';
                            counterConfig.globalCounterId = p0.globalId;
                        }
                        else {
                            counterConfig.counterType = 'Numeric';
                        }
                        counterConfig.numericPart.digitsOrChars = p0.noOfChars;
                        counterConfig.numericPart.pad = p0.pad;
                        counterConfig.numericPart.padMode = p0.pad ? 'Pad with leading zeros' : 'No Padding';
                        counterConfig.numericPart.startVal = p0.startVal;
                        counterConfig.numericPart.endVal = p0.endVal;
                        counterConfig.numericPart.stepSize = p0.stepSize;
                    }
                }
                else if (subCnts.length >= 2) {
                    const p0 = parseSub(subCnts[0]);
                    const p1 = parseSub(subCnts[1]);
                    if (p0.isAlpha) {
                        counterConfig.counterType = 'Alpha-Numeric';
                        counterConfig.alphaPart = {
                            partType: 'Alpha',
                            digitsOrChars: p0.noOfChars,
                            pad: p0.pad,
                            padChar: p0.padChar,
                            startVal: p0.startVal,
                            endVal: p0.endVal,
                            stepSize: p0.stepSize,
                            caseAllowed: p0.caseAllowed
                        };
                        counterConfig.numericPart = {
                            partType: 'Numeric',
                            digitsOrChars: p1.noOfChars,
                            pad: p1.pad,
                            padMode: p1.pad ? 'Pad with leading zeros' : 'No Padding',
                            padChar: '0',
                            startVal: p1.startVal,
                            endVal: p1.endVal,
                            stepSize: p1.stepSize
                        };
                        counterConfig.incrementAlphaBeforeNumeric = p0.significance === 0;
                    }
                    else {
                        counterConfig.counterType = 'Numeric-Alpha';
                        counterConfig.numericPart = {
                            partType: 'Numeric',
                            digitsOrChars: p0.noOfChars,
                            pad: p0.pad,
                            padMode: p0.pad ? 'Pad with leading zeros' : 'No Padding',
                            padChar: '0',
                            startVal: p0.startVal,
                            endVal: p0.endVal,
                            stepSize: p0.stepSize
                        };
                        counterConfig.alphaPart = {
                            partType: 'Alpha',
                            digitsOrChars: p1.noOfChars,
                            pad: p1.pad,
                            padChar: p1.padChar,
                            startVal: p1.startVal,
                            endVal: p1.endVal,
                            stepSize: p1.stepSize,
                            caseAllowed: p1.caseAllowed
                        };
                        counterConfig.incrementAlphaBeforeNumeric = p1.significance === 0;
                    }
                }
                tf.counterConfig = counterConfig;
                tf.variableConfig = {
                    source: 'COUNTER',
                    counterConfig: {
                        startVal: Number(counterConfig.numericPart.startVal || 0),
                        endVal: Number(counterConfig.numericPart.endVal || 9999),
                        stepSize: Number(counterConfig.numericPart.stepSize || 1),
                        currVal: Number(counterConfig.numericPart.startVal || 0),
                        padChar: '0',
                        padLength: counterConfig.numericPart.digitsOrChars || 4,
                        rollover: counterConfig.restartOnRollover
                    }
                };
            }
            else if (isTime) {
                tf.fieldType = 'time';
                const rawMask = extractString(objNode.Default) || extractString(f.CalcData) || "HH':'mm";
                const { format, separator } = parseClariSoftTimeMask(rawMask);
                tf.timeConfig = {
                    format,
                    separator,
                    timeToUse: 'Coder Time',
                    timeType: 'Current Time',
                    language: 'English'
                };
                tf.variableConfig = {
                    source: 'CLOCK',
                    formatString: format
                };
            }
            else if (isDate) {
                tf.fieldType = 'date';
                const rawMask = extractString(objNode.Default) || extractString(f.CalcData) || "dd'/'MM'/'yyyy";
                const { format, separator } = parseClariSoftDateMask(rawMask);
                let dateType = 'Current Date';
                let calculationToUse;
                let userEntered = undefined;
                if (fldType === 'DateText' || dataType === 2) {
                    dateType = 'Current Date';
                }
                else if (dataType === 3) {
                    dateType = 'Calculated Date';
                    const srcOffset = objNode.OffsetDate?.['@_SrcOffset'] || objNode.OffsetDate?.SrcOffset || '';
                    calculationToUse = srcOffset || '30 Days (1 tháng)';
                }
                else if (dataType === 7 || fldType === 'OffsetDateText') {
                    dateType = 'User Entered Date';
                    let promptVal = 'Default Value';
                    const hidden = hiddenDateOffsetsMap.get(name);
                    if (hidden) {
                        const reset = hidden.ResetOnSel || '';
                        if (reset === 'PromptForOffset')
                            promptVal = 'Blank';
                        else if (reset === 'ContinueWithCurrentOffset')
                            promptVal = 'Last Value';
                    }
                    userEntered = {
                        offsetUnits: 'Days',
                        minOffset: 0,
                        maxOffset: 3650,
                        promptMessage: name,
                        promptValue: promptVal
                    };
                }
                tf.dateConfig = {
                    format,
                    separator,
                    dateToUse: 'Coder Date',
                    dateType,
                    calculationToUse,
                    language: 'English',
                    userEntered
                };
                tf.variableConfig = {
                    source: dateType === 'Calculated Date' ? 'EXPIRY' : 'CLOCK',
                    formatString: format
                };
            }
            else if (isPrice) {
                tf.fieldType = 'price';
                const priceDataNode = objNode.PriceData || dataNode.PriceData || {};
                const srcPrice = priceDataNode['@_SrcPrice'] || `${name}Price`;
                const headerPrice = headerPricesMap.get(srcPrice) || headerPricesMap.get(name) || {};
                const isUser = headerPrice['@_Type'] === 'User' || headerPrice.Type === 'User' || isStatic0;
                const higherFmt = extractString(priceDataNode.HigherFmt) || '';
                const parsedFmt = parseHigherFmt(higherFmt);
                let decPlaces = parsedFmt.decimalPlaces;
                if (headerPrice.DecimalPlaces !== undefined) {
                    decPlaces = Number(headerPrice.DecimalPlaces);
                }
                let minPrice = '';
                const curSym = parsedFmt.currencySymbol;
                if (headerPrice.Min) {
                    const rawMin = typeof headerPrice.Min === 'object' ? (headerPrice.Min['#text'] ?? headerPrice.Min) : headerPrice.Min;
                    if (rawMin !== undefined && rawMin !== '') {
                        minPrice = minorUnitsToPrice(Number(rawMin), decPlaces, curSym);
                    }
                }
                let maxPrice = '';
                if (headerPrice.Max) {
                    const rawMax = typeof headerPrice.Max === 'object' ? (headerPrice.Max['#text'] ?? headerPrice.Max) : headerPrice.Max;
                    if (rawMax !== undefined && rawMax !== '') {
                        maxPrice = minorUnitsToPrice(Number(rawMax), decPlaces, curSym);
                    }
                }
                let defaultText = '';
                if (headerPrice.Default !== undefined) {
                    defaultText = minorUnitsToPrice(Number(headerPrice.Default), decPlaces, curSym);
                }
                else if (headerPrice.Current !== undefined) {
                    defaultText = minorUnitsToPrice(Number(headerPrice.Current), decPlaces, curSym);
                }
                else {
                    let numOnly = content.trim();
                    if (numOnly.includes(',') && !numOnly.includes('.')) {
                        numOnly = numOnly.replace(',', '.');
                    }
                    else {
                        numOnly = numOnly.replace(/,/g, '');
                    }
                    numOnly = numOnly.replace(/[^0-9.-]/g, '');
                    defaultText = numOnly || (decPlaces > 0 ? (0).toFixed(decPlaces) : '0');
                }
                let promptVal = 'Default Value';
                const resetOnSel = headerPrice.ResetOnSel || '';
                if (resetOnSel === 'UseBlank') {
                    promptVal = 'Blank';
                }
                else if (resetOnSel === 'UseCurrent') {
                    promptVal = 'Last Value';
                }
                let currencySelection = '£p (Pound)';
                let currencyMode = 'Selection';
                let customMajor = parsedFmt.currencySymbol;
                let customMinor = '';
                if (parsedFmt.currencySymbol === '£') {
                    currencySelection = '£p (Pound)';
                    customMinor = 'p';
                }
                else if (parsedFmt.currencySymbol === '$') {
                    currencySelection = '$¢ (Dollar)';
                    customMinor = '¢';
                }
                else if (parsedFmt.currencySymbol === '€') {
                    currencySelection = '€¢ (Euro)';
                    customMinor = '¢';
                }
                else if (parsedFmt.currencySymbol === '¥') {
                    currencySelection = '¥ (Yen)';
                    customMinor = '';
                }
                else if (parsedFmt.currencySymbol === '₫') {
                    currencySelection = '₫ (VND)';
                    customMinor = '';
                }
                else {
                    currencyMode = 'Custom Selection';
                    customMajor = parsedFmt.currencySymbol;
                }
                const priceConfig = {
                    priceType: isUser ? 'User Entered Text' : 'Fixed Text',
                    defaultText,
                    minPrice,
                    maxPrice,
                    currencyMode,
                    currencySelection,
                    customMajorCurrency: customMajor,
                    customMinorCurrency: customMinor,
                    decimalPlaces: decPlaces,
                    priceFormat: parsedFmt.priceFormat,
                    promptMessage: '',
                    promptValue: promptVal,
                    dataSource: '',
                    fieldToUse: ''
                };
                tf.priceConfig = priceConfig;
                tf.content = content || formatPriceValue(defaultText, priceConfig);
                tf.variableConfig = {
                    source: 'PRICE'
                };
            }
            else {
                // Trường Text thông thường
                tf.fieldType = 'text';
                const varTextNode = objNode.VarText || dataNode.VarText;
                if (varTextNode && varTextNode.UserEnterData) {
                    tf.textCategory = 'User Entered Text';
                    let promptVal = 'Default Value';
                    const reset = varTextNode.ResetOnSel || '';
                    if (reset === 'PromptForValue')
                        promptVal = 'Blank';
                    else if (reset === 'ContinueWithCurrentVal')
                        promptVal = 'Last Value';
                    const hasFixedLen = objNode.FixedLen !== undefined || dataNode.FixedLen !== undefined;
                    const rawMax = objNode.MaxNoOfChars !== undefined ? objNode.MaxNoOfChars : dataNode.MaxNoOfChars;
                    const parsedMaxChars = rawMax !== undefined ? Number(rawMax) : Math.max(content.length, 12);
                    tf.userEnteredConfig = {
                        charactersAllowed: 'Any Characters',
                        promptMessage: name,
                        promptValue: promptVal,
                        fixedLength: hasFixedLen,
                        maxChars: parsedMaxChars
                    };
                    tf.variableConfig = {
                        source: 'USER_INPUT',
                        userInputPrompt: name
                    };
                }
                else {
                    tf.textCategory = 'Fixed Text';
                }
            }
            return tf;
        };
        const hasMultiSub = rawSubImages.length > 1;
        let subImages = undefined;
        if (hasMultiSub) {
            subImages = rawSubImages.map((si, sIdx) => {
                const sh = si.SubHeader || {};
                const sRawFields = si.Field ? (Array.isArray(si.Field) ? si.Field : [si.Field]) : [];
                const sWidthHMM = Number(sh.ImageWidth || widthHMM);
                const sHeightHMM = Number(sh.ImageHeight || heightHMM);
                const sMaxWidthHMM = Number(sh.MaxImageWidth ? Number(sh.MaxImageWidth) : (maxWidthHMM > 0 ? maxWidthHMM : sWidthHMM));
                const sMaxHeightHMM = Number(sh.MaxImageHeight ? Number(sh.MaxImageHeight) : (maxHeightHMM > 0 ? maxHeightHMM : sHeightHMM));
                const refNum = si['@_ImageReference'] ? Number(si['@_ImageReference']) : (sIdx + 1);
                const rawSubRot = sh.ImageRotation !== undefined ? Math.round(Number(sh.ImageRotation) / 10) : undefined;
                const subOrient = CiffConverter.orientationToRotation(rawSubRot !== undefined ? rawSubRot : (sh.CurrentOrientation ?? 0));
                const subInverse = sh.Inverse === '1' || sh.Inverse === 1;
                return {
                    id: String(refNum),
                    imageReference: refNum,
                    formatName: sh['@_FormatName'] || sh.FormatName || '1 Head',
                    widthMm: CiffConverter.hundredthsToMm(sMaxWidthHMM > 0 ? sMaxWidthHMM : sWidthHMM),
                    heightMm: CiffConverter.hundredthsToMm(sMaxHeightHMM > 0 ? sMaxHeightHMM : sHeightHMM),
                    maxImageWidthMm: CiffConverter.hundredthsToMm(sMaxWidthHMM > 0 ? sMaxWidthHMM : sWidthHMM),
                    maxImageHeightMm: CiffConverter.hundredthsToMm(sMaxHeightHMM > 0 ? sMaxHeightHMM : sHeightHMM),
                    orientation: subOrient,
                    inverse: subInverse,
                    printHeadAssignment: refNum,
                    fields: sRawFields.map((f, fIdx) => parseSingleField(f, fIdx))
                };
            });
        }
        const firstSubRawFields = firstSubImage.Field ? (Array.isArray(firstSubImage.Field) ? firstSubImage.Field : [firstSubImage.Field]) : [];
        const fields = subImages ? subImages[0].fields : firstSubRawFields.map((f, index) => parseSingleField(f, index));
        // Trích xuất mapping từ GenericSettings
        const rawMaps = root.GenericSettings?.ImageMapping?.Map
            ? (Array.isArray(root.GenericSettings.ImageMapping.Map)
                ? root.GenericSettings.ImageMapping.Map
                : [root.GenericSettings.ImageMapping.Map])
            : [];
        const firstMapVal = rawMaps.length > 0 ? extractString(rawMaps[0]) : '1';
        let detectedFormatName = subHeader['@_FormatName'] || subHeader.FormatName || 'Default';
        if (hasMultiSub) {
            const numWords = { 2: 'Two', 3: 'Three', 4: 'Four' };
            const word = numWords[rawSubImages.length] || String(rawSubImages.length);
            detectedFormatName = `${rawSubImages.length} Heads - ${word} Different Images`;
        }
        else if (printerModel.includes('VJ8520') || printerModel.includes('8510') || printerModel.includes('8610') || designedFor.includes('VJ8520')) {
            const shFmt = subHeader['@_FormatName'] || subHeader.FormatName || '';
            if (shFmt === '2 Heads' && firstMapVal === '12') {
                detectedFormatName = 'Four Heads - Heads 3 and 4 like Heads 1 and 2';
            }
            else if (shFmt === '2 Heads' && firstMapVal === '1') {
                detectedFormatName = 'Two Heads - One Combined Image';
            }
            else if (shFmt === '3 Heads' && firstMapVal === '1') {
                detectedFormatName = 'Three Heads - One Combined Image';
            }
            else if (shFmt === '4 Heads' && firstMapVal === '1') {
                detectedFormatName = 'Four Heads - One Combined Image';
            }
            else if (firstMapVal === '12') {
                detectedFormatName = 'Two Heads - All like Head 1';
            }
            else if (firstMapVal === '123') {
                detectedFormatName = 'Three Heads - All like Head 1';
            }
            else if (firstMapVal === '1234') {
                detectedFormatName = 'Four Heads - All like Head 1';
            }
            else {
                detectedFormatName = 'One Head - One Single Head Image';
            }
        }
        const rawDocRot = subHeader.ImageRotation !== undefined ? Math.round(Number(subHeader.ImageRotation) / 10) : undefined;
        const docOrient = CiffConverter.orientationToRotation(rawDocRot !== undefined ? rawDocRot : (subHeader.CurrentOrientation ?? 0));
        const docInverse = subHeader.Inverse === '1' || subHeader.Inverse === 1;
        return {
            version: root['@_Version'] || '24',
            header: {
                units: 'HundredthsOfMM',
                versionInfo: header.ClStVersionInfo || 'Version 24',
                designedFor
            },
            targetPrinter: {
                model: printerModel,
                mode: printMode,
                dpi,
                printheadWidthMm: CiffConverter.hundredthsToMm(maxWidthHMM > 0 ? maxWidthHMM : widthHMM),
                printheadHeightMm: CiffConverter.hundredthsToMm(maxHeightHMM > 0 ? maxHeightHMM : heightHMM),
                maxImageWidthMm: CiffConverter.hundredthsToMm(maxWidthHMM > 0 ? maxWidthHMM : widthHMM),
                maxImageHeightMm: CiffConverter.hundredthsToMm(maxHeightHMM > 0 ? maxHeightHMM : heightHMM),
                formatName: detectedFormatName,
                orientation: docOrient,
                inverse: docInverse
            },
            jobMetadata: {
                jobCode: header.JobCode || 'SAMPLE_JOB',
                description: `Imported from ${printerModel}`,
                dateCalculations: customCalculations
            },
            subImages,
            activeSubImageIndex: subImages ? 0 : undefined,
            fields
        };
    }
}
