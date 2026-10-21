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
/**
 * Serializer & Parser chuẩn cho định dạng Videojet CLARiSOFT CIFF
 * Hỗ trợ 100% cấu trúc file gốc sinh bởi phần mềm CLARiSOFT (Version 23 / UTF-16)
 * cũng như các bản tin xuất từ studio.
 */
export class CiffSerializer {
    /**
     * Đóng gói CiffDocument thành chuỗi XML đúng chuẩn Videojet CLARiSOFT CIFF
     */
    static serialize(doc) {
        const dpi = doc.targetPrinter.dpi || 300;
        const widthHMM = CiffConverter.mmToHundredths(doc.targetPrinter.printheadWidthMm);
        const heightHMM = CiffConverter.mmToHundredths(doc.targetPrinter.printheadHeightMm);
        const maxWidthHMM = CiffConverter.mmToHundredths(doc.targetPrinter.maxImageWidthMm || doc.targetPrinter.printheadWidthMm);
        const maxHeightHMM = CiffConverter.mmToHundredths(doc.targetPrinter.maxImageHeightMm || Math.max(doc.targetPrinter.printheadHeightMm, 20.0));
        // XRes trong CIFF biểu diễn bằng số mm trên 1 dot (vd: 0.120000 hoặc 0.084666)
        const xResVal = (25.4 / dpi).toFixed(6);
        const designedFor = doc.header.designedFor || (doc.targetPrinter.model.includes('DataFlex')
            ? `${doc.targetPrinter.model} - Intermittent`
            : doc.targetPrinter.model);
        const versionInfo = doc.header.versionInfo ||
            'PyOA!LMe37jF5gGD_OEeQJPAIR3Et2HVCOk4RKDB93Hl9AjBVgIOzL2x64vRUW6NVVIKEV4BRrNNCDVG79QT0sI3l80EVVtASOLQqSDKLL6PArRE10UuH';
        const xmlFields = doc.fields.map((field, index) => {
            const fieldName = field.name || `Field_${index + 1}`;
            const xHMM = CiffConverter.mmToHundredths(field.xMm);
            const yHMM = CiffConverter.mmToHundredths(field.yMm);
            const wHMM = CiffConverter.mmToHundredths(field.widthMm);
            const hHMM = CiffConverter.mmToHundredths(field.heightMm);
            if (field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') {
                const tf = field;
                const isVar = tf.type === 'TEXT_VARIABLE';
                const pitch = tf.fontSizePt || tf.pitch || Math.max(Math.round(tf.heightMm * 2.5), 11);
                let dataObject = {
                    '@_Reference': '',
                    DataType: 0,
                    Default: { '__cdata': tf.content }
                };
                if (isVar) {
                    dataObject['@_Static'] = '0';
                    if (tf.variableConfig?.source === 'EXPIRY') {
                        dataObject.VarText = {
                            UserEnterData: { '__cdata': tf.content },
                            OffsetDate: {
                                DefaultOffset: tf.variableConfig.offsetDays || 0,
                                DateMask: tf.variableConfig.formatString || 'DD/MM/YYYY'
                            }
                        };
                    }
                    else if (tf.variableConfig?.source === 'COUNTER') {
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
                    FldType: 'FixedText',
                    X: xHMM,
                    Y: yHMM,
                    W: wHMM,
                    H: hHMM,
                    Ln: 1,
                    ...(tf.nonPrinted ? { NonPrinted: 1 } : {}),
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
                    X: xHMM,
                    Y: yHMM,
                    W: wHMM,
                    H: hHMM,
                    Ln: 1,
                    ...(bf.nonPrinted ? { NonPrinted: 1 } : {}),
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
                X: xHMM,
                Y: yHMM,
                W: wHMM,
                H: hHMM,
                Ln: 1,
                ...(gf.nonPrinted ? { NonPrinted: 1 } : {}),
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
        const ciffObject = {
            '?xml': {
                '@_version': '1.0',
                '@_encoding': 'UTF-16'
            },
            ImageDesign: {
                '@_Version': doc.version || '23',
                '@_xml:space': 'default',
                Header: {
                    '@_DesignedFor': designedFor,
                    ClStVersionInfo: versionInfo
                },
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
                // Lấy phần tên trước dấu gạch ngang nếu có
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
        const rawFields = subImage.Field ? (Array.isArray(subImage.Field) ? subImage.Field : [subImage.Field]) : [];
        const fields = rawFields.map((f, index) => {
            const name = f['@_Name'] || f.Name || `Field_${index + 1}`;
            const id = f['@_Id'] || name;
            // Hỗ trợ cả tọa độ thẻ con <X>, <Y> (ClariSoft chuẩn) và <Origin><X> (cấu trúc cũ)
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
            const isNonPrinted = f.NonPrinted === '1' || f.NonPrinted === 1 || f.Printed === '0' || f.Printed === 0;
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
            // Mặc định: Text (FixedText hoặc VariableText)
            const txt = f.Text || {};
            const dataNode = f.Data || {};
            const objNode = dataNode.Object || {};
            const content = extractString(f.CalcData) ||
                extractString(objNode.Default) ||
                extractString(objNode.VarText?.UserEnterData) ||
                extractString(dataNode.Fixed) || '';
            const pitch = Number(txt.Font?.Pitch || 11);
            const isBold = txt.Font?.Bold === '1' || txt.Font?.Bold === 1 || txt.Bold === '1' || txt.Bold === 1;
            const fontSizeDots = txt.TTSize ? Number(txt.TTSize) : Math.round(CiffConverter.mmToDots(heightMm, dpi));
            const isStatic0 = objNode['@_Static'] === '0' || objNode['@_Static'] === 0;
            const hasVarText = !!objNode.VarText || !!dataNode.VarText;
            const isVariable = fldType === 'VariableText' || isStatic0 || hasVarText;
            const tf = {
                id,
                name,
                type: isVariable ? 'TEXT_VARIABLE' : 'TEXT_FIXED',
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
            // Xử lý biến số (Offset Date, Counter, Time, User Input)
            if (isVariable) {
                const offsetDate = objNode.VarText?.OffsetDate || dataNode.OffsetDate;
                const counterText = objNode.VarText?.CounterText || dataNode.CounterText;
                if (offsetDate) {
                    tf.variableConfig = {
                        source: 'EXPIRY',
                        formatString: offsetDate.DateMask || 'DD/MM/YYYY',
                        offsetDays: Number(offsetDate.DefaultOffset || 0)
                    };
                }
                else if (counterText) {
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
                else {
                    tf.variableConfig = {
                        source: 'USER_INPUT',
                        userInputPrompt: name
                    };
                }
            }
            return tf;
        });
        return {
            version: root['@_Version'] || '23',
            header: {
                units: 'HundredthsOfMM',
                versionInfo: header.ClStVersionInfo || 'Version 23',
                designedFor
            },
            targetPrinter: {
                model: printerModel,
                dpi,
                printheadWidthMm: CiffConverter.hundredthsToMm(widthHMM),
                printheadHeightMm: CiffConverter.hundredthsToMm(heightHMM),
                maxImageWidthMm: CiffConverter.hundredthsToMm(maxWidthHMM),
                maxImageHeightMm: CiffConverter.hundredthsToMm(maxHeightHMM)
            },
            jobMetadata: {
                jobCode: 'SAMPLE_JOB',
                description: `Imported from ${printerModel}`
            },
            fields
        };
    }
}
