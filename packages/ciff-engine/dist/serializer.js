import { XMLBuilder, XMLParser } from 'fast-xml-parser';
import { CiffConverter } from './converter';
/**
 * Serializer & Parser chuẩn cho định dạng Videojet CLARiSOFT CIFF
 */
export class CiffSerializer {
    /**
     * Đóng gói CiffDocument thành chuỗi XML đúng chuẩn Videojet CIFF
     */
    static serialize(doc) {
        const dpi = doc.targetPrinter.dpi;
        const widthHMM = CiffConverter.mmToHundredths(doc.targetPrinter.printheadWidthMm);
        const heightHMM = CiffConverter.mmToHundredths(doc.targetPrinter.printheadHeightMm);
        const xmlFields = doc.fields.map((field, index) => {
            const fieldId = field.id || `Field_${index + 1}`;
            const originX = CiffConverter.mmToHundredths(field.xMm);
            const originY = CiffConverter.mmToHundredths(field.yMm);
            const orient = CiffConverter.rotationToOrientation(field.rotation);
            if (field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') {
                const tf = field;
                const isVar = tf.type === 'TEXT_VARIABLE' && tf.variableConfig;
                let dataNode = {};
                if (isVar && tf.variableConfig?.source === 'EXPIRY') {
                    dataNode = {
                        DataType: 'OffsetDate',
                        OffsetDate: {
                            DefaultOffset: tf.variableConfig.offsetDays || 0,
                            CurrentOffset: tf.variableConfig.offsetDays || 0,
                            DateMask: tf.variableConfig.formatString || 'DD/MM/YYYY',
                            Prompt: '0',
                            ResetOnSel: '0',
                            CalcAtCoder: '1'
                        }
                    };
                }
                else if (isVar && tf.variableConfig?.source === 'COUNTER') {
                    const cc = tf.variableConfig.counterConfig;
                    dataNode = {
                        DataType: 'CounterText',
                        CounterText: {
                            StartVal: cc?.startVal || 1,
                            EndVal: cc?.endVal || 999999,
                            StepSize: cc?.stepSize || 1,
                            CurrVal: cc?.currVal || 1,
                            PadChar: cc?.padChar || '0',
                            PadMode: 'LeftEdge',
                            Rollover: cc?.rollover ? '1' : '0'
                        }
                    };
                }
                else if (isVar && tf.variableConfig?.source === 'CLOCK') {
                    dataNode = {
                        DataType: 'VarText',
                        VarText: {
                            DateMask: tf.variableConfig.formatString || 'HH:NN:SS',
                            AutoUpdate: '1'
                        }
                    };
                }
                else {
                    dataNode = {
                        DataType: 'Fixed',
                        Fixed: tf.content
                    };
                }
                return {
                    '@_FldType': 'Text',
                    '@_Name': tf.name,
                    '@_Id': fieldId,
                    Origin: {
                        X: originX,
                        Y: originY
                    },
                    Orientation: orient,
                    Inverse: tf.inverse ? '1' : '0',
                    Data: dataNode,
                    Text: {
                        Face: tf.fontFace || 'Arial',
                        Bold: tf.bold ? '1' : '0',
                        Italic: tf.italic ? '1' : '0',
                        TTSize: tf.fontSizeDots || 24,
                        BlkW: CiffConverter.mmToHundredths(tf.widthMm),
                        BlkH: CiffConverter.mmToHundredths(tf.heightMm)
                    }
                };
            }
            if (field.type === 'BARCODE') {
                const bf = field;
                return {
                    '@_FldType': 'Barcode',
                    '@_Name': bf.name,
                    '@_Id': fieldId,
                    Origin: {
                        X: originX,
                        Y: originY
                    },
                    Orientation: orient,
                    Data: {
                        DataType: 'Fixed',
                        Fixed: bf.dataContent
                    },
                    Barcode: {
                        Symbology: bf.symbology,
                        Mag: bf.mag || 2,
                        BcH: bf.barHeightDots || 50,
                        HR: bf.humanReadable ? '1' : '0',
                        HRPos: bf.humanReadablePos === 'ABOVE' ? 'Above' : 'Below'
                    }
                };
            }
            // Graphic
            const gf = field;
            return {
                '@_FldType': 'Graphic',
                '@_Name': gf.name,
                '@_Id': fieldId,
                Origin: {
                    X: originX,
                    Y: originY
                },
                Orientation: orient,
                Graphic: {
                    Primitive: {
                        Shape: gf.shape,
                        LineW: gf.lineWidthDots || 2,
                        GfxW: CiffConverter.mmToHundredths(gf.widthMm),
                        GfxH: CiffConverter.mmToHundredths(gf.heightMm)
                    }
                }
            };
        });
        const ciffObject = {
            '?xml': {
                '@_version': '1.0',
                '@_encoding': 'UTF-8'
            },
            ImageDesign: {
                '@_Version': doc.version || '1.0',
                Header: {
                    GenericSettings: {
                        Units: doc.header.units || 'HundredthsOfMM',
                        ErrorLeniency: '0',
                        ClStVersionInfo: doc.header.versionInfo || 'Version 4.510 SP20'
                    }
                },
                SubImage: {
                    '@_Index': '1',
                    SubHeader: {
                        ImageWidth: widthHMM,
                        ImageHeight: heightHMM,
                        ImageRotation: '0',
                        MaxImageWidth: widthHMM,
                        MaxImageHeight: heightHMM,
                        XRes: dpi,
                        YRes: dpi,
                        LastUpdated: new Date().toISOString()
                    },
                    Field: xmlFields
                }
            }
        };
        const builder = new XMLBuilder({
            ignoreAttributes: false,
            attributeNamePrefix: '@_',
            format: true,
            indentBy: '  '
        });
        return builder.build(ciffObject);
    }
    /**
     * Đọc và phân tích cú pháp chuỗi XML CIFF ngược trở lại CiffDocument
     */
    static deserialize(xmlContent) {
        const parser = new XMLParser({
            ignoreAttributes: false,
            attributeNamePrefix: '@_'
        });
        const parsed = parser.parse(xmlContent);
        const root = parsed.ImageDesign || {};
        const header = root.Header || {};
        const subImage = root.SubImage || {};
        const subHeader = subImage.SubHeader || {};
        const dpi = Number(subHeader.XRes || 300);
        const widthHMM = Number(subHeader.ImageWidth || 5300);
        const heightHMM = Number(subHeader.ImageHeight || 10000);
        const rawFields = subImage.Field ? (Array.isArray(subImage.Field) ? subImage.Field : [subImage.Field]) : [];
        const fields = rawFields.map((f) => {
            const fldType = f['@_FldType'] || 'Text';
            const name = f['@_Name'] || 'Field';
            const id = f['@_Id'] || name;
            const xMm = CiffConverter.hundredthsToMm(Number(f.Origin?.X || 0));
            const yMm = CiffConverter.hundredthsToMm(Number(f.Origin?.Y || 0));
            const rotation = CiffConverter.orientationToRotation(f.Orientation || 0);
            if (fldType === 'Barcode') {
                const bc = f.Barcode || {};
                return {
                    id,
                    name,
                    type: 'BARCODE',
                    xMm,
                    yMm,
                    widthMm: 30, // Default estimate
                    heightMm: CiffConverter.dotsToMm(Number(bc.BcH || 50), dpi),
                    rotation,
                    symbology: bc.Symbology || 'Code128',
                    mag: Number(bc.Mag || 2),
                    barHeightDots: Number(bc.BcH || 50),
                    humanReadable: bc.HR === '1',
                    humanReadablePos: bc.HRPos === 'Above' ? 'ABOVE' : 'BELOW',
                    dataContent: f.Data?.Fixed || ''
                };
            }
            if (fldType === 'Graphic') {
                const prim = f.Graphic?.Primitive || {};
                return {
                    id,
                    name,
                    type: 'GRAPHIC',
                    xMm,
                    yMm,
                    widthMm: CiffConverter.hundredthsToMm(Number(prim.GfxW || 1000)),
                    heightMm: CiffConverter.hundredthsToMm(Number(prim.GfxH || 500)),
                    rotation,
                    shape: prim.Shape || 'OUTLINE_BOX',
                    lineWidthDots: Number(prim.LineW || 2)
                };
            }
            // Default: Text
            const txt = f.Text || {};
            const dataNode = f.Data || {};
            const dataType = dataNode.DataType || 'Fixed';
            let content = dataNode.Fixed || '';
            const tf = {
                id,
                name,
                type: dataType === 'Fixed' ? 'TEXT_FIXED' : 'TEXT_VARIABLE',
                xMm,
                yMm,
                widthMm: CiffConverter.hundredthsToMm(Number(txt.BlkW || 2000)),
                heightMm: CiffConverter.hundredthsToMm(Number(txt.BlkH || 500)),
                rotation,
                inverse: f.Inverse === '1',
                fontFace: txt.Face || 'Arial',
                fontSizeDots: Number(txt.TTSize || 24),
                bold: txt.Bold === '1',
                italic: txt.Italic === '1',
                content
            };
            if (dataType === 'OffsetDate') {
                const od = dataNode.OffsetDate || {};
                tf.variableConfig = {
                    source: 'EXPIRY',
                    formatString: od.DateMask || 'DD/MM/YYYY',
                    offsetDays: Number(od.DefaultOffset || 0)
                };
                tf.content = `{EXPIRY:+${od.DefaultOffset || 0}d}`;
            }
            else if (dataType === 'CounterText') {
                const ct = dataNode.CounterText || {};
                tf.variableConfig = {
                    source: 'COUNTER',
                    counterConfig: {
                        startVal: Number(ct.StartVal || 1),
                        endVal: Number(ct.EndVal || 999999),
                        stepSize: Number(ct.StepSize || 1),
                        currVal: Number(ct.CurrVal || 1),
                        padChar: ct.PadChar || '0',
                        padLength: 6,
                        rollover: ct.Rollover === '1'
                    }
                };
                tf.content = `{COUNTER:${ct.StartVal || 1}}`;
            }
            else if (dataType === 'VarText') {
                tf.variableConfig = {
                    source: 'CLOCK',
                    formatString: dataNode.VarText?.DateMask || 'HH:NN:SS'
                };
                tf.content = '{TIME}';
            }
            return tf;
        });
        return {
            version: root['@_Version'] || '1.0',
            header: {
                units: header.GenericSettings?.Units || 'HundredthsOfMM',
                versionInfo: header.GenericSettings?.ClStVersionInfo || 'Version 4.510 SP20'
            },
            targetPrinter: {
                model: 'Videojet DataFlex',
                dpi,
                printheadWidthMm: CiffConverter.hundredthsToMm(widthHMM),
                printheadHeightMm: CiffConverter.hundredthsToMm(heightHMM)
            },
            jobMetadata: {
                jobCode: 'JOB_001',
                description: 'Imported CIFF Document'
            },
            fields
        };
    }
}
