import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import { CiffConverter } from './converter';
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
export class CiffSerializer {
    /**
     * Đóng gói CiffDocument thành chuỗi XML đúng chuẩn Videojet CLARiSOFT CIFF
     */
    static serialize(doc) {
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
        const maxWidthHMM = CiffConverter.mmToHundredths(doc.targetPrinter.maxImageWidthMm || doc.targetPrinter.printheadWidthMm);
        const maxHeightHMM = CiffConverter.mmToHundredths(doc.targetPrinter.maxImageHeightMm || doc.targetPrinter.printheadHeightMm);
        const dpi = doc.targetPrinter.dpi || 300;
        // XRes trong CIFF biểu diễn bằng số mm trên 1 dot (vd: 0.120000 hoặc 0.084666)
        const xResVal = (25.4 / dpi).toFixed(6);
        const designedFor = doc.header.designedFor || (doc.targetPrinter.model.includes('DataFlex')
            ? `${doc.targetPrinter.model} - Continuous`
            : doc.targetPrinter.model);
        const versionInfo = doc.header.versionInfo ||
            'PyOA!LMe37jF5gGD_OEeQJPAIR3Et2HVCOk4RKDB93Hl9AjBVgIOzL2x64vRUW6NVVIKEV4BRrNNCDVG79QT0sI3l80EVVtASOLQqSDKLL6PArRE10UuH';
        const now = new Date();
        const curD = now.getDate();
        const curM = now.getMonth() + 1;
        const curY = now.getFullYear();
        // 1. Tạo danh sách DateOffset cho Header
        const headerDateOffsets = [];
        // Các template tính ngày custom trong jobMetadata.dateCalculations
        if (doc.jobMetadata?.dateCalculations && doc.jobMetadata.dateCalculations.length > 0) {
            for (const tmpl of doc.jobMetadata.dateCalculations) {
                const offsetVal = tmpl.offsetValue || 0;
                const offsetNode = {};
                if (tmpl.offsetUnit === 'Years')
                    offsetNode.Year = offsetVal;
                else if (tmpl.offsetUnit === 'Months')
                    offsetNode.Month = offsetVal;
                else if (tmpl.offsetUnit === 'Weeks')
                    offsetNode.Day = offsetVal * 7;
                else
                    offsetNode.Day = offsetVal;
                // Tính ngày đích tương ứng
                const targetDate = new Date(now.getTime());
                if (tmpl.offsetUnit === 'Years')
                    targetDate.setFullYear(targetDate.getFullYear() + offsetVal);
                else if (tmpl.offsetUnit === 'Months')
                    targetDate.setMonth(targetDate.getMonth() + offsetVal);
                else
                    targetDate.setDate(targetDate.getDate() + (tmpl.offsetUnit === 'Weeks' ? offsetVal * 7 : offsetVal));
                headerDateOffsets.push({
                    '@_Name': tmpl.name,
                    DefaultOffset: offsetNode,
                    CurrentOffset: {
                        Day: targetDate.getDate(),
                        Month: targetDate.getMonth() + 1,
                        Year: targetDate.getFullYear()
                    }
                });
            }
        }
        // Các trường User Entered Date cần thẻ DateOffset ẩn ở Header
        doc.fields.forEach((field, index) => {
            if (field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') {
                const tf = field;
                if (tf.fieldType === 'date' && tf.dateConfig?.dateType === 'User Entered Date') {
                    const fieldName = field.name || `Field_${index + 1}`;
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
        });
        const xmlFields = doc.fields.map((field, index) => {
            const fieldName = field.name || `Field_${index + 1}`;
            const xHMM = CiffConverter.mmToHundredths(field.xMm);
            const yHMM = CiffConverter.mmToHundredths(field.yMm);
            const wHMM = CiffConverter.mmToHundredths(field.widthMm);
            const hHMM = CiffConverter.mmToHundredths(field.heightMm);
            if (field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') {
                const tf = field;
                const pitch = tf.fontSizePt || tf.pitch || Math.max(Math.round(tf.heightMm * 2.5), 11);
                const isTime = tf.fieldType === 'time' || !!tf.timeConfig;
                const isDate = tf.fieldType === 'date' || !!tf.dateConfig;
                const isUserEnteredText = tf.textCategory === 'User Entered Text' || !!tf.userEnteredConfig;
                let fldType = 'FixedText';
                let dataObject = {
                    '@_Reference': '',
                    DataType: 0,
                    Default: { '__cdata': tf.content }
                };
                if (isTime) {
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
                    dataObject['@_Static'] = '0';
                    dataObject.DataType = 0;
                    const varTextNode = {
                        UserEnterData: { '__cdata': tf.content }
                    };
                    if (tf.userEnteredConfig?.promptValue === 'Blank') {
                        varTextNode.ResetOnSel = 'PromptForValue';
                    }
                    else if (tf.userEnteredConfig?.promptValue === 'Last Value') {
                        varTextNode.ResetOnSel = 'ContinueWithCurrentVal';
                    }
                    dataObject.VarText = varTextNode;
                }
                else if (tf.type === 'TEXT_VARIABLE') {
                    dataObject['@_Static'] = '0';
                    if (tf.variableConfig?.source === 'COUNTER') {
                        dataObject.VarText = {
                            UserEnterData: { '__cdata': tf.content },
                            CounterText: {
                                StartVal: tf.variableConfig.counterConfig?.startVal || 1,
                                StepSize: tf.variableConfig.counterConfig?.stepSize || 1
                            }
                        };
                    }
                    else {
                        dataObject.VarText = {
                            UserEnterData: { '__cdata': tf.content }
                        };
                    }
                }
                else {
                    // FixedText thuần túy
                    dataObject.MaxNoOfChars = Math.max(tf.content.length, 1);
                }
                const fontNode = {
                    Pitch: pitch
                };
                if (tf.bold) {
                    fontNode.Bold = 1;
                }
                return {
                    '@_Name': fieldName,
                    FldType: fldType,
                    ...(tf.nonPrinted ? { Displayed: 0 } : {}),
                    X: xHMM,
                    Y: yHMM,
                    W: wHMM,
                    H: hHMM,
                    Ln: 1,
                    CalcData: { '__cdata': tf.content },
                    Data: {
                        Object: dataObject
                    },
                    Text: {
                        Font: fontNode
                    }
                };
            }
            if (field.type === 'BARCODE') {
                const bf = field;
                return {
                    '@_Name': fieldName,
                    FldType: 'Barcode',
                    ...(bf.nonPrinted ? { Displayed: 0 } : {}),
                    X: xHMM,
                    Y: yHMM,
                    W: wHMM,
                    H: hHMM,
                    Ln: 1,
                    CalcData: { '__cdata': bf.dataContent },
                    Data: {
                        Object: {
                            '@_Reference': '',
                            DataType: 0,
                            Default: { '__cdata': bf.dataContent }
                        }
                    },
                    Barcode: {
                        Symbology: bf.symbology || 'Code128',
                        Mag: bf.mag || 2,
                        BcH: bf.barHeightDots || 50,
                        HR: bf.humanReadable ? 1 : 0,
                        HRPos: bf.humanReadablePos === 'ABOVE' ? 'Above' : 'Below'
                    }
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
                Graphic: {
                    Primitive: {
                        Shape: gf.shape || 'OUTLINE_BOX',
                        LineW: gf.lineWidthDots || 2,
                        GfxW: wHMM,
                        GfxH: hHMM
                    }
                }
            };
        });
        const headerNode = {
            '@_DesignedFor': designedFor,
            ClStVersionInfo: versionInfo
        };
        if (headerDateOffsets.length > 0) {
            headerNode.DateOffset = headerDateOffsets;
        }
        const ciffObject = {
            '?xml': {
                '@_version': '1.0',
                '@_encoding': 'UTF-16'
            },
            ImageDesign: {
                '@_Version': doc.version || '24',
                '@_xml:space': 'default',
                Header: headerNode,
                SubImage: {
                    '@_ImageReference': '1',
                    SubHeader: {
                        '@_FormatName': 'Default',
                        '@_PrinterFormatName': 'Default',
                        ImageWidth: widthHMM,
                        ImageHeight: heightHMM,
                        MaxImageWidth: maxWidthHMM,
                        MaxImageHeight: maxHeightHMM,
                        XRes: xResVal,
                        CurrentOrientation: 0
                    },
                    Field: xmlFields
                },
                GenericSettings: {
                    ImageMapping: {
                        Map: {
                            '@_SubIMageRef': '1',
                            '#text': 1
                        }
                    }
                }
            }
        };
        const builder = new XMLBuilder({
            ignoreAttributes: false,
            attributeNamePrefix: '@_',
            cdataPropName: '__cdata',
            format: true,
            indentBy: '  '
        });
        return builder.build(ciffObject);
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
        const subImage = root.SubImage || {};
        const subHeader = subImage.SubHeader || {};
        // 2. Trích xuất thông số máy in
        const designedFor = header['@_DesignedFor'] || '';
        let printerModel = 'DataFlex 6330(53mm)';
        if (designedFor) {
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
        if (subHeader.XRes) {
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
        // 3. Phân tích các DateOffset trong Header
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
        const rawFields = subImage.Field ? (Array.isArray(subImage.Field) ? subImage.Field : [subImage.Field]) : [];
        const fields = rawFields.map((f, index) => {
            const name = f['@_Name'] || f.Name || `Field_${index + 1}`;
            const id = f['@_Id'] || `${name}_${Date.now()}_${index}`;
            const rawX = f.X !== undefined ? Number(f.X) : (f.Origin?.X !== undefined ? Number(f.Origin.X) : 0);
            const rawY = f.Y !== undefined ? Number(f.Y) : (f.Origin?.Y !== undefined ? Number(f.Origin.Y) : 0);
            const rawW = f.W !== undefined ? Number(f.W) : (f.Text?.BlkW !== undefined ? Number(f.Text.BlkW) : (f.Graphic?.Primitive?.GfxW !== undefined ? Number(f.Graphic.Primitive.GfxW) : 2000));
            const rawH = f.H !== undefined ? Number(f.H) : (f.Text?.BlkH !== undefined ? Number(f.Text.BlkH) : (f.Graphic?.Primitive?.GfxH !== undefined ? Number(f.Graphic.Primitive.GfxH) : 450));
            const xMm = CiffConverter.hundredthsToMm(rawX);
            const yMm = CiffConverter.hundredthsToMm(rawY);
            const widthMm = Math.max(CiffConverter.hundredthsToMm(rawW), 1);
            const heightMm = Math.max(CiffConverter.hundredthsToMm(rawH), 1);
            const orientVal = f.Orientation !== undefined ? f.Orientation : (f.CurrentOrientation !== undefined ? f.CurrentOrientation : 0);
            const rotation = CiffConverter.orientationToRotation(orientVal);
            const fldType = f.FldType || f['@_FldType'] || 'FixedText';
            const isNonPrinted = f.Displayed === '0' || f.Displayed === 0 ||
                f.NonPrinted === '1' || f.NonPrinted === 1 ||
                f.Printed === '0' || f.Printed === 0;
            // Xử lý Barcode
            if (fldType === 'Barcode' || f.Barcode) {
                const bc = f.Barcode || {};
                const content = extractString(f.CalcData) || extractString(f.Data?.Object?.Default) || extractString(f.Data?.Fixed) || '';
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
                    symbology: bc.Symbology || 'Code128',
                    mag: Number(bc.Mag || 2),
                    barHeightDots: Number(bc.BcH || 50),
                    humanReadable: bc.HR === '1' || bc.HR === 1,
                    humanReadablePos: bc.HRPos === 'Above' ? 'ABOVE' : 'BELOW',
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
            const pitch = Number(txt.Font?.Pitch || 11);
            const isBold = txt.Font?.Bold === '1' || txt.Font?.Bold === 1 || txt.Bold === '1' || txt.Bold === 1;
            const fontSizeDots = txt.TTSize ? Number(txt.TTSize) : Math.round(CiffConverter.mmToDots(heightMm, dpi));
            const dataType = objNode.DataType !== undefined ? Number(objNode.DataType) : 0;
            const isStatic0 = objNode['@_Static'] === '0' || objNode['@_Static'] === 0;
            const hasVarText = !!objNode.VarText || !!dataNode.VarText;
            const isTime = fldType === 'TimeText' || dataType === 1;
            const isDate = fldType === 'DateText' ||
                fldType === 'OffsetDateText' ||
                dataType === 2 ||
                dataType === 3 ||
                dataType === 7;
            const tf = {
                id,
                name,
                type: isTime || isDate || isStatic0 || hasVarText ? 'TEXT_VARIABLE' : 'TEXT_FIXED',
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
            if (isTime) {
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
            else {
                // Trường Text thông thường
                tf.fieldType = 'text';
                const varTextNode = objNode.VarText || dataNode.VarText;
                const counterText = varTextNode?.CounterText || dataNode.CounterText;
                if (counterText) {
                    tf.fieldType = 'counter';
                    tf.variableConfig = {
                        source: 'COUNTER',
                        counterConfig: {
                            startVal: Number(counterText.StartVal || 1),
                            endVal: Number(counterText.EndVal || 999999),
                            stepSize: Number(counterText.StepSize || 1),
                            currVal: Number(counterText.CurrVal || 1),
                            padChar: counterText.PadChar || '0',
                            padLength: 6,
                            rollover: counterText.Rollover === '1'
                        }
                    };
                }
                else if (varTextNode && varTextNode.UserEnterData) {
                    tf.textCategory = 'User Entered Text';
                    let promptVal = 'Default Value';
                    const reset = varTextNode.ResetOnSel || '';
                    if (reset === 'PromptForValue')
                        promptVal = 'Blank';
                    else if (reset === 'ContinueWithCurrentVal')
                        promptVal = 'Last Value';
                    tf.userEnteredConfig = {
                        charactersAllowed: 'Any Characters',
                        promptMessage: name,
                        promptValue: promptVal,
                        maxChars: Math.max(content.length, 12)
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
        });
        return {
            version: root['@_Version'] || '24',
            header: {
                units: 'HundredthsOfMM',
                versionInfo: header.ClStVersionInfo || 'Version 24',
                designedFor
            },
            targetPrinter: {
                model: printerModel,
                dpi,
                printheadWidthMm: CiffConverter.hundredthsToMm(maxWidthHMM > 0 ? maxWidthHMM : widthHMM),
                printheadHeightMm: CiffConverter.hundredthsToMm(maxHeightHMM > 0 ? maxHeightHMM : heightHMM),
                maxImageWidthMm: CiffConverter.hundredthsToMm(maxWidthHMM > 0 ? maxWidthHMM : widthHMM),
                maxImageHeightMm: CiffConverter.hundredthsToMm(maxHeightHMM > 0 ? maxHeightHMM : heightHMM)
            },
            jobMetadata: {
                jobCode: header.JobCode || 'SAMPLE_JOB',
                description: `Imported from ${printerModel}`,
                dateCalculations: customCalculations
            },
            fields
        };
    }
}
