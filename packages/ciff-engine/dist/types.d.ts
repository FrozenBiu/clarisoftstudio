/**
 * Videojet / CLARiSOFT CIFF Data Types
 */
export type FieldRotation = 0 | 90 | 180 | 270;
export type MeasurementUnits = 'HundredthsOfMM' | 'Dots';
export type BarcodeSymbology = 'Code128' | 'Code39' | 'EAN13' | 'EAN8' | 'UPCA' | 'UPCE' | 'ITF' | 'EAN128' | 'DataMatrix' | 'QR' | 'PDF417' | 'RSS14' | 'GS1_DATABAR_EXPANDED' | 'RSSExpanded' | 'RSSExpandedStacked';
export type VariableSource = 'CLOCK' | 'EXPIRY' | 'COUNTER' | 'USER_INPUT' | 'PRICE';
export interface BaseField {
    id: string;
    name: string;
    xMm: number;
    yMm: number;
    widthMm: number;
    heightMm: number;
    rotation: FieldRotation;
    inverse?: boolean;
    nonPrinted?: boolean;
}
export type TextCategoryType = 'Fixed Text' | 'User Entered Text' | 'Merge Field';
export type PromptValueType = 'Default Value' | 'Blank' | 'Last Value';
export interface UserEnteredConfig {
    charactersAllowed?: 'Any Characters' | 'Numeric Only' | 'Alphanumeric Only';
    promptMessage?: string;
    promptValue?: PromptValueType;
    promptAtCoder?: boolean;
    maxChars?: number;
    fixedLength?: boolean;
}
export interface MergeFieldConfig {
    sourceFieldIds: string[];
}
export type TimeSeparatorType = 'Colon(:)' | 'None' | 'Space( )' | 'Full Stop(.)' | 'Comma(,)' | 'Dash(-)' | 'Back Slash(\\)' | 'Slash(/)';
export interface TimeFieldConfig {
    format: string;
    separator: TimeSeparatorType;
    timeToUse?: 'Coder Time' | 'PC Time';
    timeType?: string;
    language?: string;
    calculationToUse?: string;
    isAdvanced?: boolean;
    customFormat?: string;
    selectedTokens?: string[];
}
export type DateSeparatorType = 'Space( )' | 'Slash(/)' | 'Dash(-)' | 'Full Stop(.)' | 'Colon(:)' | 'Comma(,)' | 'None' | 'Back Slash(\\)';
export type DateFieldType = 'Current Date' | 'User Entered Date' | 'Calculated Date';
export type DateOffsetUnit = 'Disabled' | 'Days' | 'Weeks' | 'Months' | 'Years';
export type DateCalculationUnit = 'Days' | 'Weeks' | 'Months' | 'Years';
export interface DateCalculationTemplate {
    id: string;
    name: string;
    label: string;
    referenceDate?: string;
    offsetValue: number;
    offsetUnit: DateCalculationUnit;
    daysOffset: number;
    description?: string;
}
export interface DateFieldConfig {
    format: string;
    separator: DateSeparatorType;
    dateToUse?: 'Coder Date' | 'PC Date';
    dateType: DateFieldType;
    language?: string;
    calculationToUse?: string;
    isAdvanced?: boolean;
    customFormat?: string;
    selectedTokens?: string[];
    userEntered?: {
        offsetUnits?: DateOffsetUnit;
        minOffset?: number;
        maxOffset?: number;
        promptMessage?: string;
        promptValue?: PromptValueType;
    };
}
export type CounterType = 'Numeric' | 'Global Numeric' | 'Alpha' | 'Alpha-Numeric' | 'Numeric-Alpha';
export type CounterPadMode = 'Pad with leading zeros' | 'No Padding' | 'Pad with leading spaces';
export type CounterCaseAllowed = 'Upper Case' | 'Lower Case';
export type CounterStartValueMode = 'Default Value' | 'Last Value' | 'Prompt for Value';
export type CounterPromptWith = 'Blank Value';
export interface CounterSubPartConfig {
    partType: 'Numeric' | 'Alpha';
    digitsOrChars: number;
    pad: boolean;
    padMode?: CounterPadMode;
    padChar?: string;
    startVal: string;
    endVal: string;
    stepSize: number;
    caseAllowed?: CounterCaseAllowed;
}
export interface CounterFieldConfig {
    counterType: CounterType;
    printsPerValue: number;
    restartOnRollover: boolean;
    parentCounterName?: string;
    startValueMode: CounterStartValueMode;
    promptMessage?: string;
    promptWith?: CounterPromptWith;
    numericPart: CounterSubPartConfig;
    globalCounterId?: number | 'None';
    alphaPart: CounterSubPartConfig;
    incrementAlphaBeforeNumeric?: boolean;
    encryption?: 'None' | 'CLARiTY.Encryption.DataFile';
}
export type PriceType = 'Fixed Text' | 'User Entered Text';
export type PriceCurrencyMode = 'Current PC Currency' | 'Selection' | 'Custom Selection';
export type PricePromptValue = 'Default Value' | 'Blank' | 'Last Value';
export type PriceFormatType = 'Currency+Value' | 'Value+Currency' | 'Value only' | 'Currency+Space+Value' | 'Value+Space+Currency';
export interface PriceFieldConfig {
    priceType: PriceType;
    defaultText: string;
    minPrice?: string;
    maxPrice?: string;
    currencyMode: PriceCurrencyMode;
    currencySelection: string;
    customMajorCurrency?: string;
    customMinorCurrency?: string;
    decimalPlaces: number;
    priceFormat: PriceFormatType;
    promptMessage?: string;
    promptValue?: PricePromptValue;
    dataSource?: string;
    fieldToUse?: string;
}
export interface TextField extends BaseField {
    type: 'TEXT_FIXED' | 'TEXT_VARIABLE';
    fieldType?: 'text' | 'time' | 'date' | 'counter' | 'price';
    textCategory?: TextCategoryType;
    fontFace: string;
    fontSizeDots: number;
    fontSizePt?: number;
    pitch?: number;
    bold?: boolean;
    italic?: boolean;
    doubleSpaced?: boolean;
    content: string;
    defaultText?: string;
    widthPercentage?: number;
    userEnteredConfig?: UserEnteredConfig;
    mergeConfig?: MergeFieldConfig;
    timeConfig?: TimeFieldConfig;
    dateConfig?: DateFieldConfig;
    counterConfig?: CounterFieldConfig;
    priceConfig?: PriceFieldConfig;
    variableConfig?: {
        source: VariableSource;
        formatString?: string;
        offsetDays?: number;
        counterConfig?: {
            startVal: number;
            endVal: number;
            stepSize: number;
            currVal: number;
            padChar: string;
            padLength: number;
            rollover?: boolean;
        };
        userInputPrompt?: string;
    };
}
export interface BarcodeField extends BaseField {
    type: 'BARCODE';
    symbology: BarcodeSymbology;
    mag: number;
    barHeightDots: number;
    humanReadable: boolean;
    humanReadablePos: 'BELOW' | 'ABOVE' | 'NONE';
    dataContent: string;
    barcodeType?: 'Fixed Text' | 'User Entered Text' | 'Merge Field' | 'CLARiSOFT Database';
    magPercent?: number;
    barHeightMm?: number;
    bearerBars?: boolean;
    bearerBox?: boolean;
    hGauges?: boolean;
    quietMargins?: boolean;
    autoCheckDigit?: boolean;
    userEnteredConfig?: UserEnteredConfig;
    mergeConfig?: MergeFieldConfig;
    ean128Config?: import('./ean128-helper').Ean128Config;
    thickThinRatio?: number;
    humanReadableStyle?: 'No Formatting' | 'European (ITF14)' | 'US (ITF14)';
    itfConfig?: import('./itf-helper').ItfConfig;
    pdf417Config?: import('./pdf417-helper').Pdf417Config;
    columns?: number;
    rows?: number;
    rowHeightMm?: number;
    moduleSizeMm?: number;
    errorCorrectionLevel?: import('./pdf417-helper').Pdf417ErrorCorrectionLevel;
    pdf417Type?: import('./pdf417-helper').Pdf417Type;
    gs1DatabarConfig?: import('./gs1-databar-helper').Gs1DatabarConfig;
    gs1DatabarType?: import('./gs1-databar-helper').Gs1DatabarSymbolType;
    maxSegments?: number;
    compositeRequired?: boolean;
    compositeBarcodeData?: string;
}
export interface GraphicField extends BaseField {
    type: 'GRAPHIC';
    shape: 'LINE' | 'OUTLINE_BOX' | 'FILLED_BOX' | 'OUTLINE_ELLIPSE' | 'FILLED_ELLIPSE' | 'BITMAP';
    lineWidthDots?: number;
    bitmapBase64?: string;
}
export type CiffField = TextField | BarcodeField | GraphicField;
export interface CiffSubImage {
    id: string;
    imageReference: number;
    formatName: string;
    widthMm: number;
    heightMm: number;
    maxImageWidthMm?: number;
    maxImageHeightMm?: number;
    orientation?: 0 | 90 | 180 | 270;
    inverse?: boolean;
    printHeadAssignment?: number;
    fields: CiffField[];
}
export interface CiffDocument {
    version: string;
    header: {
        units: MeasurementUnits;
        versionInfo: string;
        designedFor?: string;
        lastDownloaded?: string;
    };
    targetPrinter: {
        model: string;
        dpi: 180 | 200 | 300 | 600;
        xRes?: string;
        printheadWidthMm: number;
        printheadHeightMm: number;
        maxImageWidthMm?: number;
        maxImageHeightMm?: number;
        formatName?: string;
        orientation?: 0 | 90 | 180 | 270;
        inverse?: boolean;
        mode?: 'Continuous' | 'Intermittent';
    };
    jobMetadata: {
        jobCode: string;
        description: string;
        useByOffsetDays?: number;
        sellByOffsetDays?: number;
        dateCalculations?: DateCalculationTemplate[];
    };
    subImages?: CiffSubImage[];
    activeSubImageIndex?: number;
    fields: CiffField[];
}
