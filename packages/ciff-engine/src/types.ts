/**
 * Videojet / CLARiSOFT CIFF Data Types
 */

export type FieldRotation = 0 | 90 | 180 | 270;

export type MeasurementUnits = 'HundredthsOfMM' | 'Dots';

export type BarcodeSymbology =
  | 'Code128'
  | 'Code39'
  | 'EAN13'
  | 'EAN8'
  | 'UPCA'
  | 'UPCE'
  | 'ITF'
  | 'EAN128'
  | 'DataMatrix'
  | 'QR'
  | 'PDF417'
  | 'RSS14'
  | 'GS1_DATABAR_EXPANDED'
  | 'RSSExpanded'
  | 'RSSExpandedStacked';

export type VariableSource = 'CLOCK' | 'EXPIRY' | 'COUNTER' | 'USER_INPUT' | 'PRICE';

export interface BaseField {
  id: string;
  name: string;
  xMm: number; // Tọa độ X tính theo mm
  yMm: number; // Tọa độ Y tính theo mm
  widthMm: number;
  heightMm: number;
  rotation: FieldRotation;
  inverse?: boolean;
  nonPrinted?: boolean; // Nếu true: trường không in (Non-Printed), dùng làm trường trung gian/dữ liệu nguồn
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

export type TimeSeparatorType =
  | 'Colon(:)'
  | 'None'
  | 'Space( )'
  | 'Full Stop(.)'
  | 'Comma(,)'
  | 'Dash(-)'
  | 'Back Slash(\\)'
  | 'Slash(/)';

export interface TimeFieldConfig {
  format: string; // e.g. "HH:mm", "HH:mm:ss", "MinuteOfDay", etc.
  separator: TimeSeparatorType; // e.g. "Colon(:)"
  timeToUse?: 'Coder Time' | 'PC Time';
  timeType?: string; // 'Current Time'
  language?: string; // 'English'
  calculationToUse?: string;
  isAdvanced?: boolean;
  customFormat?: string;
  selectedTokens?: string[];
}

export type DateSeparatorType =
  | 'Space( )'
  | 'Slash(/)'
  | 'Dash(-)'
  | 'Full Stop(.)'
  | 'Colon(:)'
  | 'Comma(,)'
  | 'None'
  | 'Back Slash(\\)';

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
  format: string; // e.g. "dd MM yyyy", "dd/MM/yyyy", "dd-MM-yyyy", "User Defined", etc.
  separator: DateSeparatorType; // e.g. "Space( )", "Slash(/)"
  dateToUse?: 'Coder Date' | 'PC Date'; // Mặc định 'Coder Date'
  dateType: DateFieldType;
  language?: string; // 'English'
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

export type CounterType =
  | 'Numeric'
  | 'Global Numeric'
  | 'Alpha'
  | 'Alpha-Numeric'
  | 'Numeric-Alpha';

export type CounterPadMode = 'Pad with leading zeros' | 'No Padding' | 'Pad with leading spaces';
export type CounterCaseAllowed = 'Upper Case' | 'Lower Case';
export type CounterStartValueMode = 'Default Value' | 'Last Value' | 'Prompt for Value';
export type CounterPromptWith = 'Blank Value';

export interface CounterSubPartConfig {
  partType: 'Numeric' | 'Alpha';
  digitsOrChars: number; // NoOfChars (ví dụ: 4 digits, 2 chars...)
  pad: boolean; // true = đệm, false = No Padding
  padMode?: CounterPadMode;
  padChar?: string; // 'A', 'a', '0', ' '
  startVal: string; // '0', 'A', 'd'...
  endVal: string; // '9999', 'ZZ', 'zzz'...
  stepSize: number; // 1, 2...
  caseAllowed?: CounterCaseAllowed; // 'Upper Case' | 'Lower Case'
}

export interface CounterFieldConfig {
  counterType: CounterType;
  printsPerValue: number; // Mặc định 1
  restartOnRollover: boolean; // Mặc định true
  parentCounterName?: string; // 'No Parent Counter' hoặc tên counter
  startValueMode: CounterStartValueMode; // 'Default Value' | 'Last Value' | 'Prompt for Value'
  promptMessage?: string;
  promptWith?: CounterPromptWith;
  numericPart: CounterSubPartConfig;
  globalCounterId?: number | 'None'; // 1..14 hoặc 'None'
  alphaPart: CounterSubPartConfig;
  incrementAlphaBeforeNumeric?: boolean; // Mặc định true
  encryption?: 'None' | 'CLARiTY.Encryption.DataFile';
}

export type PriceType = 'Fixed Text' | 'User Entered Text';

export type PriceCurrencyMode = 'Current PC Currency' | 'Selection' | 'Custom Selection';

export type PricePromptValue = 'Default Value' | 'Blank' | 'Last Value';

export type PriceFormatType =
  | 'Currency+Value'
  | 'Value+Currency'
  | 'Value only'
  | 'Currency+Space+Value'
  | 'Value+Space+Currency';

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
  fontFace: string; // e.g. "Arial", "Courier", "Swiss 721"
  fontSizeDots: number; // Kích thước font theo dots (chiều cao ma trận chấm cho CIJ)
  fontSizePt?: number; // Cỡ chữ theo pt cho TTO/TIJ (ví dụ: 11)
  pitch?: number; // Pitch font trong ClariSoft (tương đương fontSizePt, ví dụ: 11)
  bold?: boolean;
  italic?: boolean;
  doubleSpaced?: boolean;
  content: string; // Nội dung tĩnh hoặc chuỗi định dạng
  defaultText?: string;
  widthPercentage?: number; // Tỷ lệ phóng to chiều rộng (%) (Mặc định 100)
  userEnteredConfig?: UserEnteredConfig;
  mergeConfig?: MergeFieldConfig;
  timeConfig?: TimeFieldConfig;
  dateConfig?: DateFieldConfig;
  counterConfig?: CounterFieldConfig;
  priceConfig?: PriceFieldConfig;
  variableConfig?: {
    source: VariableSource;
    formatString?: string; // e.g. "DD/MM/YYYY" hoặc "HH:NN:SS" hoặc "JJJ"
    offsetDays?: number; // Số ngày bù cộng dồn cho hạn dùng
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
  mag: number; // Độ dày nét module (magnification / dots)
  barHeightDots: number;
  humanReadable: boolean;
  humanReadablePos: 'BELOW' | 'ABOVE' | 'NONE';
  dataContent: string;
  // Các tuỳ chọn mở rộng cho Secondary Barcode (Code128, etc.) theo chuẩn CLARiSOFT:
  barcodeType?: 'Fixed Text' | 'User Entered Text' | 'Merge Field' | 'CLARiSOFT Database';
  magPercent?: number; // % độ phóng đại (ví dụ: 25.0)
  barHeightMm?: number; // Chiều cao vạch theo mm (ví dụ: 10.00)
  bearerBars?: boolean; // Khung thanh ngang trên và dưới
  bearerBox?: boolean; // Khung hộp chữ nhật bao quanh toàn bộ
  hGauges?: boolean; // Vạch chữ H ở lề
  quietMargins?: boolean; // Vùng trống hai bên (mặc định: true)
  autoCheckDigit?: boolean; // Tự tính check digit (mặc định: true)
  userEnteredConfig?: UserEnteredConfig; // Dữ liệu khi barcodeType === 'User Entered Text'
  mergeConfig?: MergeFieldConfig; // Dữ liệu ghép trường khi barcodeType === 'Merge Field'
  ean128Config?: import('./ean128-helper').Ean128Config; // Cấu hình EAN128 GS1 Application Identifiers
  thickThinRatio?: number; // Tỷ lệ nét dày/mỏng cho ITF (ví dụ: 2.5)
  humanReadableStyle?: 'No Formatting' | 'European (ITF14)' | 'US (ITF14)'; // Định dạng số người đọc cho ITF
  itfConfig?: import('./itf-helper').ItfConfig; // Cấu hình ITF
  pdf417Config?: import('./pdf417-helper').Pdf417Config; // Cấu hình PDF417
  columns?: number; // Số cột PDF417
  rows?: number; // Số hàng tối đa PDF417
  rowHeightMm?: number; // Chiều cao hàng PDF417 (mm)
  moduleSizeMm?: number; // Kích thước module PDF417 (mm)
  errorCorrectionLevel?: import('./pdf417-helper').Pdf417ErrorCorrectionLevel; // Mức sửa lỗi PDF417
  pdf417Type?: import('./pdf417-helper').Pdf417Type; // Normal hoặc Truncated
  gs1DatabarConfig?: import('./gs1-databar-helper').Gs1DatabarConfig; // Cấu hình GS1 DataBar Expanded
  gs1DatabarType?: import('./gs1-databar-helper').Gs1DatabarSymbolType;
  maxSegments?: number; // Maximum Segments (2..22)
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
  id: string; // '1', '2', '3', '4'
  imageReference: number; // 1, 2, 3, 4
  formatName: string; // '1 Head', 'Default', ...
  widthMm: number;
  heightMm: number;
  maxImageWidthMm?: number;
  maxImageHeightMm?: number;
  orientation?: 0 | 90 | 180 | 270;
  inverse?: boolean;
  printHeadAssignment?: number; // Đầu in tương ứng (1..4)
  fields: CiffField[];
}

export interface CiffDocument {
  version: string;
  header: {
    units: MeasurementUnits;
    versionInfo: string;
    designedFor?: string; // Coder mục tiêu từ ClariSoft, vd: "DataFlex 6330(53mm) - Intermittent"
    lastDownloaded?: string;
  };
  targetPrinter: {
    model: string;
    dpi: 180 | 200 | 300 | 600;
    xRes?: string; // Hardware dot pitch (mm/dot) theo chuẩn CoderCapabilities gốc
    printheadWidthMm: number;
    printheadHeightMm: number;
    maxImageWidthMm?: number;
    maxImageHeightMm?: number;
    formatName?: string;
    orientation?: 0 | 90 | 180 | 270;
    inverse?: boolean;
    mode?: 'Continuous' | 'Intermittent'; // Chế độ in: In động (Continuous) hoặc In tĩnh (Intermittent)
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

