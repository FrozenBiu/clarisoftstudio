import React, { useState, useEffect } from "react";
import {
  Settings,
  Sliders,
  Type,
  Barcode,
  Shapes,
  Maximize2,
  AlertTriangle,
  Clock,
  Calendar,
  Hash,
  DollarSign,
} from "lucide-react";
import {
  CiffField,
  TextField,
  BarcodeField,
  GraphicField,
  DateSeparatorType,
  DateFieldType,
  isCounterField,
  isPriceField,
  CODE128_MAGNIFICATION_PRESETS,
  CIJ_CODE128_MAGNIFICATIONS,
  ITF_MAGNIFICATION_PRESETS,
  CIJ_ITF_MAGNIFICATIONS,
  CIJ_EAN128_MAGNIFICATIONS,
  calculateCode128Bounds,
  calculateEan128Bounds,
  calculateItfBounds,
  calculatePdf417Bounds,
  PDF417_MODULE_SIZES,
  getDefaultEan128Config,
  GS1_DATABAR_MAGNIFICATION_PRESETS,
  calculateGs1DatabarBounds,
} from "@claritysoft/ciff-engine";
import { isCijCoder } from "../lib/coderProfiles";
import {
  CIJ_FONTS,
  getCijFontByName,
  calculateCijTextBounds,
  calculateFieldTextBounds,
} from "../lib/cijFonts";
import { useSystemFonts } from "../hooks/useSystemFonts";
import {
  isTimeField,
  formatTime,
  formatTokens,
  TIME_FORMAT_OPTIONS,
  TIME_SEPARATOR_OPTIONS,
  TimeSeparatorType,
} from "../lib/timeFormatter";
import {
  isDateField,
  formatDate,
  formatDateTokens,
  parseDateFormatToTokens,
  normalizeDateTokens,
  DATE_FORMAT_OPTIONS,
  DATE_SEPARATOR_OPTIONS,
  DEFAULT_CALCULATION_TEMPLATES,
  getOffsetDaysForDateConfig,
  getDocumentCalculations,
  DateCalculationTemplate,
} from "../lib/dateFormatter";
import { AdvancedTimeBuilderModal } from "./modals/AdvancedTimeBuilderModal";
import { AdvancedDateBuilderModal } from "./modals/AdvancedDateBuilderModal";
import { DateCalculationManagerModal } from "./modals/DateCalculationManagerModal";

interface PropertyInspectorProps {
  field: CiffField | null;
  onChange: (updated: CiffField) => void;
  onOpenModal: () => void;
  dpi: number;
  coderModel?: string;
  targetPrinter?: {
    model?: string;
    printheadWidthMm: number;
    printheadHeightMm: number;
    orientation?: 0 | 90 | 180 | 270;
  };
  customCalculations?: DateCalculationTemplate[];
  onUpdateCustomCalculations?: (templates: DateCalculationTemplate[]) => void;
}

export const PropertyInspector: React.FC<PropertyInspectorProps> = ({
  field,
  onChange,
  onOpenModal,
  dpi,
  coderModel,
  targetPrinter,
  customCalculations = [],
  onUpdateCustomCalculations,
}) => {
  const systemFonts = useSystemFonts();
  const isPrice = isPriceField(field);
  const isCounter = !isPrice && isCounterField(field);
  const isDate = !isPrice && !isCounter && isDateField(field);
  const isTime = !isPrice && !isCounter && !isDate && isTimeField(field);

  const [, setTick] = useState<number>(0);
  const [isAdvancedTimeOpen, setIsAdvancedTimeOpen] = useState(false);
  const [isAdvancedDateOpen, setIsAdvancedDateOpen] = useState(false);
  const [isCalcManagerOpen, setIsCalcManagerOpen] = useState(false);
  const calculationTemplates = getDocumentCalculations(customCalculations);

  useEffect(() => {
    if (!isTime) return;
    const interval = setInterval(() => {
      setTick((t) => t + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [isTime]);

  if (!field) {
    return (
      <aside className="w-80 bg-[#f8f9fa] border-l border-slate-300 p-6 flex flex-col items-center justify-center text-center text-slate-500 select-none text-[13px]">
        <Settings className="w-12 h-12 mb-3 opacity-30 stroke-[1.5]" />
        <p className="font-semibold text-slate-700 text-[14px]">
          Chưa chọn phần tử
        </p>
        <p className="text-slate-500 mt-1 leading-relaxed text-[12px]">
          Nhấp hoặc nhấp đúp vào bất kỳ phần tử trên bản tin để mở bảng thuộc
          tính chi tiết.
        </p>
      </aside>
    );
  }

  const handleNumChange = (key: keyof CiffField, val: string) => {
    const num = parseFloat(val);
    if (!isNaN(num)) {
      onChange({ ...field, [key]: num } as CiffField);
    }
  };

  const isRotated = field.rotation === 90 || field.rotation === 270;
  const boundW = isRotated ? field.heightMm : field.widthMm;
  const boundH = isRotated ? field.widthMm : field.heightMm;

  const isCij = isCijCoder(coderModel || targetPrinter?.model);
  const isDocRotated = targetPrinter?.orientation === 90 || targetPrinter?.orientation === 270;
  const maxW = isDocRotated ? targetPrinter?.printheadHeightMm : targetPrinter?.printheadWidthMm;
  const maxH = isDocRotated ? targetPrinter?.printheadWidthMm : targetPrinter?.printheadHeightMm;

  const isOutOfBounds =
    !field.nonPrinted &&
    targetPrinter &&
    (field.xMm < -0.05 ||
      field.yMm < -0.05 ||
      (!isCij && field.xMm + boundW > (maxW || 53.33) + 0.05) ||
      (isCij && isDocRotated && field.xMm + boundW > (maxW || 14.39) + 0.05) ||
      (isCij && !isDocRotated && field.yMm + boundH > (maxH || 14.39) + 0.05) ||
      (!isCij && field.yMm + boundH > (maxH || 75.0) + 0.05));

  const isTextField =
    field.type === "TEXT_FIXED" || field.type === "TEXT_VARIABLE";
  const isBarcodeField = field.type === "BARCODE";
  const isDimensionLocked = isTextField || isBarcodeField || isCij;

  const tf = field as TextField;
  const isTimeAdvanced =
    isTime &&
    (!!tf.timeConfig?.isAdvanced || tf.timeConfig?.format === "User Defined");
  const currentTimeFormat = isTimeAdvanced
    ? "User Defined"
    : tf.timeConfig?.format || "HH:mm";
  const currentSeparator: TimeSeparatorType =
    tf.timeConfig?.separator || "Colon(:)";
  const currentTokens = tf.timeConfig?.selectedTokens;
  const currentCustom = tf.timeConfig?.customFormat;

  const livePreview = isTime
    ? isTimeAdvanced && currentTokens && currentTokens.length > 0
      ? formatTokens(currentTokens, new Date())
      : formatTime(
          new Date(),
          currentTimeFormat === "User Defined"
            ? currentCustom || "HH:mm"
            : currentTimeFormat,
          currentSeparator,
          currentCustom,
        )
    : "";

  const isDateAdvanced =
    isDate &&
    (!!tf.dateConfig?.isAdvanced || tf.dateConfig?.format === "User Defined");
  const currentDateType: DateFieldType =
    tf.dateConfig?.dateType || "Current Date";
  const currentDateFormat = isDateAdvanced
    ? "User Defined"
    : tf.dateConfig?.format || "dd MM yyyy";
  const currentDateSeparator: DateSeparatorType =
    tf.dateConfig?.separator || "Space( )";
  const currentDateTokens = tf.dateConfig?.selectedTokens;
  const currentDateCustom = tf.dateConfig?.customFormat;
  const rawDateCalc =
    tf.dateConfig?.calculationToUse || DEFAULT_CALCULATION_TEMPLATES[0].label;
  const currentDateCalc = rawDateCalc.replace(/^\+\s*/, "");
  const dateOffsetDays =
    currentDateType === "Calculated Date"
      ? getOffsetDaysForDateConfig(tf.dateConfig, calculationTemplates)
      : 0;

  const liveDatePreview = isDate
    ? isDateAdvanced && currentDateTokens && currentDateTokens.length > 0
      ? formatDateTokens(
          currentDateTokens,
          new Date(Date.now() + dateOffsetDays * 86400000),
        )
      : formatDate(
          new Date(),
          currentDateFormat === "User Defined"
            ? currentDateCustom || "dd MM yyyy"
            : currentDateFormat,
          currentDateSeparator,
          currentDateCustom,
          dateOffsetDays,
        )
    : "";

  const updateDateFieldConfig = (
    newFormat: string,
    newSep: DateSeparatorType,
    dateType?: DateFieldType,
    calculationToUse?: string,
    isAdvanced?: boolean,
    tokens?: string[],
    customFormat?: string,
  ) => {
    if (!field) return;
    const isCij = isCijCoder(coderModel);
    const currentFont =
      tf.fontFace || (isCij ? "5 high International" : "Arial");
    const currentPtOrDots = isCij ? tf.fontSizeDots || 5 : tf.fontSizePt || 11;
    const widthPct = tf.widthPercentage || 100;

    const nextDateType =
      dateType !== undefined
        ? dateType
        : tf.dateConfig?.dateType || "Current Date";
    const rawCalc =
      calculationToUse !== undefined
        ? calculationToUse
        : tf.dateConfig?.calculationToUse ||
          DEFAULT_CALCULATION_TEMPLATES[0].label;
    const nextCalc = rawCalc.replace(/^\+\s*/, "");

    const nextIsAdvanced =
      isAdvanced !== undefined ? isAdvanced : newFormat === "User Defined";
    const rawTokens =
      tokens !== undefined
        ? tokens
        : nextIsAdvanced
          ? tf.dateConfig?.selectedTokens
          : parseDateFormatToTokens(newFormat, newSep);
    const nextTokens = rawTokens
      ? normalizeDateTokens(rawTokens, newSep)
      : undefined;
    const nextCustom =
      customFormat !== undefined
        ? customFormat
        : nextIsAdvanced
          ? tf.dateConfig?.customFormat
          : undefined;

    const offsetDays =
      nextDateType === "Calculated Date"
        ? getOffsetDaysForDateConfig(
            { dateType: nextDateType, calculationToUse: nextCalc } as any,
            calculationTemplates,
          )
        : 0;

    let newContent: string;
    if (nextIsAdvanced && nextTokens && nextTokens.length > 0) {
      newContent = formatDateTokens(
        nextTokens,
        new Date(Date.now() + offsetDays * 86400000),
      );
    } else if (nextIsAdvanced && nextCustom) {
      newContent = formatDate(
        new Date(),
        nextCustom,
        newSep,
        nextCustom,
        offsetDays,
      );
    } else {
      newContent = formatDate(
        new Date(),
        newFormat === "User Defined" ? "dd MM yyyy" : newFormat,
        newSep,
        undefined,
        offsetDays,
      );
    }

    const bounds = calculateFieldTextBounds(
      newContent,
      currentFont,
      currentPtOrDots,
      isCij,
      !!tf.bold,
      widthPct,
    );

    onChange({
      ...tf,
      content: newContent,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
      dateConfig: {
        format: newFormat,
        separator: newSep,
        dateToUse: "Coder Date",
        dateType: nextDateType,
        language: tf.dateConfig?.language || "English",
        calculationToUse: nextCalc,
        isAdvanced: nextIsAdvanced,
        selectedTokens: nextTokens,
        customFormat: nextCustom,
        userEntered: tf.dateConfig?.userEntered,
      },
      variableConfig: {
        source: nextDateType === "Calculated Date" ? "EXPIRY" : "CLOCK",
        formatString: nextIsAdvanced ? nextCustom || newFormat : newFormat,
        offsetDays,
      },
    } as TextField);
  };

  const updateTimeFieldConfig = (
    newFormat: string,
    newSep: TimeSeparatorType,
    isAdvanced?: boolean,
    tokens?: string[],
    customFormat?: string,
  ) => {
    if (!field) return;
    const isCij = isCijCoder(coderModel);
    const currentFont =
      tf.fontFace || (isCij ? "5 high International" : "Arial");
    const currentPtOrDots = isCij ? tf.fontSizeDots || 5 : tf.fontSizePt || 11;
    const widthPct = tf.widthPercentage || 100;

    const nextIsAdvanced =
      isAdvanced !== undefined ? isAdvanced : newFormat === "User Defined";
    const nextTokens =
      tokens !== undefined
        ? tokens
        : nextIsAdvanced
          ? tf.timeConfig?.selectedTokens
          : undefined;
    const nextCustom =
      customFormat !== undefined
        ? customFormat
        : nextIsAdvanced
          ? tf.timeConfig?.customFormat
          : undefined;

    let newContent: string;
    if (nextIsAdvanced && nextTokens && nextTokens.length > 0) {
      newContent = formatTokens(nextTokens, new Date());
    } else if (nextIsAdvanced && nextCustom) {
      newContent = formatTime(new Date(), nextCustom, newSep, nextCustom);
    } else {
      newContent = formatTime(
        new Date(),
        newFormat === "User Defined" ? "HH:mm" : newFormat,
        newSep,
      );
    }

    const bounds = calculateFieldTextBounds(
      newContent,
      currentFont,
      currentPtOrDots,
      isCij,
      !!tf.bold,
      widthPct,
    );

    onChange({
      ...tf,
      content: newContent,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
      timeConfig: {
        format: newFormat,
        separator: newSep,
        customFormat: nextCustom,
        isAdvanced: nextIsAdvanced,
        selectedTokens: nextTokens,
        timeToUse: "Coder Time",
        timeType: "Current Time",
        language: "English",
      },
      variableConfig: {
        source: "CLOCK",
        formatString: nextIsAdvanced ? nextCustom || newFormat : newFormat,
      },
    } as TextField);
  };

  const handleFontOrStyleChange = (
    newFont?: string,
    newPtOrDots?: number,
    newBold?: boolean,
    newWidthPct?: number,
  ) => {
    if (!field) return;
    const isCij = isCijCoder(coderModel);
    const font =
      newFont !== undefined
        ? newFont
        : tf.fontFace || (isCij ? "5 high International" : "Arial");
    const ptOrDots =
      newPtOrDots !== undefined
        ? newPtOrDots
        : isCij
          ? tf.fontSizeDots || 5
          : tf.fontSizePt || 11;
    const bold = newBold !== undefined ? newBold : !!tf.bold;
    const widthPct =
      newWidthPct !== undefined ? newWidthPct : tf.widthPercentage || 100;

    const textToMeasure = isPrice
      ? tf.content || "£12.00"
      : isCounter
        ? tf.content || "0000"
        : isTime
          ? livePreview || tf.content || "11:29:19"
          : isDate
            ? liveDatePreview || tf.content || "22 10 2026"
            : tf.content || "DefaultText";
    const bounds = calculateFieldTextBounds(
      textToMeasure,
      font,
      ptOrDots,
      isCij,
      bold,
      widthPct,
    );

    onChange({
      ...tf,
      fontFace: font,
      ...(isCij
        ? { fontSizeDots: bounds.dots }
        : { fontSizePt: ptOrDots, pitch: ptOrDots }),
      bold,
      widthPercentage: widthPct,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
    } as TextField);
  };

  const handleBarcodeScaleChange = (
    newMagPercent?: number,
    newBarHeightMm?: number,
  ) => {
    if (!field || field.type !== "BARCODE") return;
    const bf = field as BarcodeField;
    const isCijCoderType = isCijCoder(coderModel || targetPrinter?.model);
    const isEan = bf.symbology === "EAN128";
    const isItf = bf.symbology === "ITF";
    const defaultMag = isCijCoderType ? 84.7 : (isEan || isItf ? 25.0 : 16.7);
    const defaultBarHeight = isCijCoderType ? 10.0 : (isItf ? 10.0 : isEan ? 6.0 : 5.17);
    const mag =
      newMagPercent !== undefined ? newMagPercent : (bf.magPercent || defaultMag);
    const barHeight =
      newBarHeightMm !== undefined
        ? newBarHeightMm
        : (bf.barHeightMm || defaultBarHeight);

    const lockedQuiet = isCijCoderType || !!bf.bearerBars || !!bf.bearerBox || !!bf.hGauges;
    const quietMargins = lockedQuiet
      ? true
      : bf.quietMargins !== undefined
        ? bf.quietMargins
        : true;

    if (isEan) {
      const config = bf.ean128Config || getDefaultEan128Config();
      const bounds = calculateEan128Bounds(
        config,
        mag,
        barHeight,
        bf.humanReadable !== false,
        !isCijCoderType && !!bf.bearerBars,
        !isCijCoderType && !!bf.bearerBox,
        !isCijCoderType && !!bf.hGauges,
        quietMargins,
        isCijCoderType
      );
      onChange({
        ...bf,
        magPercent: mag,
        barHeightMm: barHeight,
        barHeightDots: Math.round(barHeight * 8),
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
      } as BarcodeField);
    } else if (isItf) {
      const bounds = calculateItfBounds(
        bf.dataContent || "05012345123455",
        {
          magPercent: mag,
          barHeightMm: barHeight,
          thickThinRatio: bf.thickThinRatio ?? 2.5,
          humanReadable: bf.humanReadable !== false,
          bearerBars: !isCijCoderType && (bf.bearerBars !== undefined ? bf.bearerBars : true),
          bearerBox: !isCijCoderType && !!bf.bearerBox,
          hGauges: !isCijCoderType && !!bf.hGauges,
          quietMargins,
          isCij: isCijCoderType,
        }
      );
      onChange({
        ...bf,
        magPercent: mag,
        barHeightMm: barHeight,
        barHeightDots: Math.round(barHeight * 8),
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
      } as BarcodeField);
    } else if (bf.symbology === "Code128") {
      const bounds = calculateCode128Bounds(
        bf.dataContent || "DefaultText",
        mag,
        barHeight,
        bf.humanReadable !== false,
        !isCijCoderType && !!bf.bearerBars,
        !isCijCoderType && !!bf.bearerBox,
        !isCijCoderType && !!bf.hGauges,
        quietMargins,
        isCijCoderType
      );
      onChange({
        ...bf,
        magPercent: mag,
        barHeightMm: barHeight,
        barHeightDots: Math.round(barHeight * 8),
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
      } as BarcodeField);
    } else if (bf.symbology === "PDF417") {
      const cfg = bf.pdf417Config;
      const bounds = calculatePdf417Bounds(
        bf.dataContent || "PDF417",
        cfg?.columns ?? bf.columns ?? 4,
        cfg?.rows ?? bf.rows ?? 20,
        barHeight,
        cfg?.moduleSizeMm ?? bf.moduleSizeMm ?? 0.33,
        cfg?.pdf417Type ?? bf.pdf417Type ?? 'Normal',
        cfg?.errorCorrectionLevel ?? bf.errorCorrectionLevel ?? 'Auto'
      );
      onChange({
        ...bf,
        rowHeightMm: barHeight,
        barHeightMm: barHeight,
        barHeightDots: Math.round(barHeight * 8),
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
      } as BarcodeField);
    } else if (bf.symbology === "GS1_DATABAR_EXPANDED") {
      const config = {
        ...(bf.gs1DatabarConfig || {}),
        gs1DatabarType: bf.gs1DatabarType || (bf.gs1DatabarConfig as any)?.symbolType || "RSSExpandedStacked",
        magPercent: mag,
        barHeightMm: barHeight,
        maxSegments: bf.maxSegments || (bf.gs1DatabarConfig as any)?.maxSegments || 10,
        humanReadable: bf.humanReadable !== false,
        compositeRequired: !!bf.compositeRequired || !!bf.gs1DatabarConfig?.compositeRequired,
        compositeBarcodeData: bf.compositeBarcodeData || bf.gs1DatabarConfig?.compositeBarcodeData,
        dataContent: bf.dataContent || (bf.gs1DatabarConfig as any)?.dataContent || "",
      };
      const bounds = calculateGs1DatabarBounds(
        config,
        mag,
        barHeight,
        bf.humanReadable !== false,
      );
      onChange({
        ...bf,
        magPercent: mag,
        barHeightMm: barHeight,
        barHeightDots: Math.round(barHeight * 8),
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
      } as BarcodeField);
    } else {
      onChange({
        ...bf,
        magPercent: mag,
        barHeightMm: barHeight,
        barHeightDots: Math.round(barHeight * 8),
        heightMm: barHeight,
      } as BarcodeField);
    }
  };

  return (
    <aside className="w-80 bg-[#f8f9fa] border-l border-slate-300 flex flex-col h-full text-[13px] z-20 shadow-sm overflow-y-auto font-sans">
      {/* Panel Title */}
      <div className="px-4 py-2.5 border-b border-slate-300 flex items-center justify-between bg-gradient-to-r from-slate-100 to-slate-200">
        <div className="flex items-center gap-2 font-bold text-slate-800 text-[14px]">
          {field.type === "BARCODE" ? (
            <Barcode className="w-4 h-4 text-slate-600" />
          ) : field.type === "GRAPHIC" ? (
            <Shapes className="w-4 h-4 text-slate-600" />
          ) : isPrice ? (
            <DollarSign className="w-4 h-4 text-amber-600" />
          ) : isCounter ? (
            <Hash className="w-4 h-4 text-slate-600" />
          ) : isDate ? (
            <Calendar className="w-4 h-4 text-slate-600" />
          ) : isTime ? (
            <Clock className="w-4 h-4 text-slate-600" />
          ) : (
            <Type className="w-4 h-4 text-slate-600" />
          )}
          <span className="truncate max-w-[140px]">
            {field.name || field.id}
          </span>
        </div>

        <button
          onClick={onOpenModal}
          className="flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 bg-white border border-slate-300 px-2 py-0.5 rounded shadow-sm hover:bg-slate-50 transition-colors"
          title="Mở hộp thoại thuộc tính chuẩn CLARiSOFT"
        >
          <Maximize2 className="w-3 h-3" />
          <span>Properties</span>
        </button>
      </div>

      {/* Out of Bounds Warning Banner */}
      {isOutOfBounds && (
        <div className="bg-red-50 border-b border-red-300 p-2.5 text-red-700 text-[12px] flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>
            Ngoài vùng in của bản tin! Thông tin sẽ bị mất khi nạp máy in.
          </span>
        </div>
      )}

      <div className="p-4 space-y-4">
        {/* Geometry & Coordinates */}
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Sliders className="w-3.5 h-3.5" /> Toạ Độ & Kích Thước (mm)
          </label>
          <div className="grid grid-cols-2 gap-2 mt-1.5">
            <div
              className={`border border-slate-300 rounded px-2.5 py-1 shadow-sm ${isCij ? "bg-slate-100 cursor-not-allowed" : "bg-white"}`}
            >
              <span className="text-[11px] text-slate-400 block font-mono">
                X Position (mm)
              </span>
              <input
                type="number"
                step="0.5"
                value={field.xMm}
                readOnly={isCij}
                disabled={isCij}
                onChange={(e) => handleNumChange("xMm", e.target.value)}
                className={`w-full bg-transparent font-mono font-bold text-[13px] focus:outline-none ${isCij ? "text-slate-500 cursor-not-allowed" : "text-slate-800"}`}
              />
            </div>
            <div
              className={`border border-slate-300 rounded px-2.5 py-1 shadow-sm ${isCij ? "bg-slate-100 cursor-not-allowed" : "bg-white"}`}
            >
              <span className="text-[11px] text-slate-400 block font-mono">
                Y Position (mm)
              </span>
              <input
                type="number"
                step="0.5"
                value={field.yMm}
                readOnly={isCij}
                disabled={isCij}
                onChange={(e) => handleNumChange("yMm", e.target.value)}
                className={`w-full bg-transparent font-mono font-bold text-[13px] focus:outline-none ${isCij ? "text-slate-500 cursor-not-allowed" : "text-slate-800"}`}
              />
            </div>
            <div
              className={`border border-slate-300 rounded px-2.5 py-1 shadow-sm ${isDimensionLocked ? "bg-slate-100 cursor-not-allowed" : "bg-white"}`}
            >
              <span className="text-[11px] text-slate-400 block font-mono">
                Width (mm)
              </span>
              <input
                type="number"
                step="0.5"
                value={field.widthMm}
                readOnly={isDimensionLocked}
                disabled={isDimensionLocked}
                onChange={(e) => handleNumChange("widthMm", e.target.value)}
                className={`w-full bg-transparent font-mono font-bold text-[13px] focus:outline-none ${isDimensionLocked ? "text-slate-500 cursor-not-allowed" : "text-slate-800"}`}
              />
            </div>
            <div
              className={`border border-slate-300 rounded px-2.5 py-1 shadow-sm ${isDimensionLocked ? "bg-slate-100 cursor-not-allowed" : "bg-white"}`}
            >
              <span className="text-[11px] text-slate-400 block font-mono">
                Height (mm)
              </span>
              <input
                type="number"
                step="0.5"
                value={field.heightMm}
                readOnly={isDimensionLocked}
                disabled={isDimensionLocked}
                onChange={(e) => handleNumChange("heightMm", e.target.value)}
                className={`w-full bg-transparent font-mono font-bold text-[13px] focus:outline-none ${isDimensionLocked ? "text-slate-500 cursor-not-allowed" : "text-slate-800"}`}
              />
            </div>
          </div>
        </div>

        {/* Orientation & Inverse */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[12px] text-slate-600 font-medium block mb-1">
              Góc Xoay (Degrees)
            </label>
            <select
              value={field.rotation}
              onChange={(e) =>
                onChange({ ...field, rotation: Number(e.target.value) as any })
              }
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-medium text-slate-800 focus:outline-none text-[13px]"
            >
              <option value={0}>0° (Ngang)</option>
              <option value={90}>90° (Đứng)</option>
              <option value={180}>180° (Ngược)</option>
              <option value={270}>270°</option>
            </select>
          </div>

          <div>
            <label className="text-[12px] text-slate-600 font-medium block mb-1">
              In Âm Bản (Inverse)
            </label>
            <button
              onClick={() => onChange({ ...field, inverse: !field.inverse })}
              className={`w-full py-1.5 px-2 rounded font-medium border text-center transition-colors text-[13px] ${
                field.inverse
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-white text-slate-700 border-slate-300 hover:bg-slate-100"
              }`}
            >
              {field.inverse ? "Bật (Chữ Trắng)" : "Tắt"}
            </button>
          </div>

          <div className="col-span-2">
            <label className="text-[12px] text-slate-600 font-medium block mb-1">
              Trạng Thái In (Print Status)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChange({ ...field, nonPrinted: false })}
                className={`py-1.5 px-2 rounded font-medium border text-center transition-colors text-[12px] ${
                  !field.nonPrinted
                    ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                Printed
              </button>
              <button
                type="button"
                onClick={() => onChange({ ...field, nonPrinted: true })}
                className={`py-1.5 px-2 rounded font-medium border text-center transition-colors text-[12px] ${
                  field.nonPrinted
                    ? "bg-amber-600 text-white border-amber-600 shadow-sm"
                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                }`}
              >
                Non-Printed
              </button>
            </div>
          </div>
        </div>

        {/* Price Field Specific Settings */}
        {isPrice && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Thuộc Tính Giá (Price)
              </label>
              <span className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-800 font-semibold rounded">
                {(field as TextField).priceConfig?.priceType || "Fixed Text"}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[12px] text-slate-600 block">
                  Nội dung hiển thị
                </span>
              </div>
              <input
                type="text"
                readOnly
                disabled
                value={(field as TextField).content || "£12.00"}
                className="w-full bg-slate-100 border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[13px] text-slate-700 cursor-not-allowed font-bold"
              />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Currency</span>
                <span className="font-semibold text-slate-700 truncate block">
                  {(field as TextField).priceConfig?.currencyMode === "Custom Selection"
                    ? (field as TextField).priceConfig?.customMajorCurrency || "Custom"
                    : (field as TextField).priceConfig?.currencySelection || "£p (Pound)"}
                </span>
              </div>
              <div className="p-2 bg-slate-50 rounded border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Decimals</span>
                <span className="font-semibold text-slate-700">
                  {(field as TextField).priceConfig?.decimalPlaces ?? 2}
                </span>
              </div>
            </div>

            {/* Font, Size, Bold controls */}
            {(() => {
              const tf = field as TextField;
              const isCij = isCijCoder(coderModel);
              return (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-2 items-start">
                    <div>
                      <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                        Font
                      </span>
                      <select
                        value={
                          isCij
                            ? tf.fontFace || "5 high International"
                            : tf.fontFace || "Arial"
                        }
                        onChange={(e) =>
                          handleFontOrStyleChange(e.target.value, undefined)
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
                      >
                        {isCij
                          ? CIJ_FONTS.map((cf) => (
                              <option key={cf.name} value={cf.name}>
                                {cf.name}
                              </option>
                            ))
                          : systemFonts.map((sf) => (
                              <option key={sf} value={sf}>
                                {sf}
                              </option>
                            ))}
                      </select>

                      <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-[12px] mt-2 select-none">
                        <input
                          type="checkbox"
                          disabled={isCij}
                          checked={!isCij && !!tf.bold}
                          onChange={(e) =>
                            handleFontOrStyleChange(
                              undefined,
                              undefined,
                              e.target.checked,
                            )
                          }
                          className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                        />
                        <span>Bold</span>
                      </label>
                    </div>

                    <div>
                      <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                        {isCij ? "Chiều cao (dots)" : "Cỡ chữ (pt)"}
                      </span>
                      {isCij ? (
                        <div className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 text-slate-600 text-[12px] h-[30px] flex items-center font-mono font-semibold">
                          {tf.fontSizeDots || 5} dots
                        </div>
                      ) : (
                        <input
                          type="number"
                          min="1"
                          max="144"
                          value={tf.fontSizePt || tf.pitch || 11}
                          onChange={(e) => {
                            const pt = parseFloat(e.target.value) || 1;
                            handleFontOrStyleChange(undefined, pt);
                          }}
                          className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono font-semibold text-slate-800 focus:outline-none text-[12px] h-[30px]"
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            <button
              type="button"
              onClick={onOpenModal}
              className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              <span>Price Properties</span>
            </button>
          </div>
        )}

        {/* Counter Field Specific Settings */}
        {isCounter && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Thuộc Tính Bộ Đếm (Counter)
              </label>
              <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 font-semibold rounded">
                {(field as TextField).counterConfig?.counterType || "Numeric"}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[12px] text-slate-600 block">
                  Nội dung hiển thị
                </span>
              </div>
              <input
                type="text"
                readOnly
                disabled
                value={(field as TextField).content || "0000"}
                className="w-full bg-slate-100 border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[13px] text-slate-700 cursor-not-allowed"
              />
            </div>

            {/* Font, Size, Bold */}
            <div className="grid grid-cols-2 gap-2 items-start">
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font
                </span>
                <select
                  value={
                    (field as TextField).fontFace ||
                    (isCijCoder(coderModel) ? "5 high International" : "Arial")
                  }
                  onChange={(e) => handleFontOrStyleChange(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
                >
                  {isCijCoder(coderModel)
                    ? CIJ_FONTS.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name}
                        </option>
                      ))
                    : (() => {
                        const currentFace = (field as TextField).fontFace;
                        const fontsToRender =
                          currentFace && !systemFonts.includes(currentFace)
                            ? [currentFace, ...systemFonts]
                            : systemFonts;
                        return fontsToRender.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ));
                      })()}
                </select>

                <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-[12px] mt-2 select-none">
                  <input
                    type="checkbox"
                    disabled={isCijCoder(coderModel)}
                    checked={
                      !isCijCoder(coderModel) && !!(field as TextField).bold
                    }
                    onChange={(e) =>
                      handleFontOrStyleChange(
                        undefined,
                        undefined,
                        e.target.checked,
                      )
                    }
                    className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Bold</span>
                </label>
              </div>

              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font size
                </span>
                {isCijCoder(coderModel) ? (
                  <input
                    type="text"
                    disabled
                    value={
                      (field as TextField).fontSizeDots ||
                      getCijFontByName((field as TextField).fontFace).dots
                    }
                    className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 font-mono font-bold text-slate-700 cursor-not-allowed text-[12px] h-[30px]"
                  />
                ) : (
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="144"
                    value={
                      (field as TextField).fontSizePt ||
                      (field as TextField).pitch ||
                      11
                    }
                    onChange={(e) => {
                      const pt = parseFloat(e.target.value) || 1;
                      handleFontOrStyleChange(undefined, pt);
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono font-semibold text-slate-800 focus:outline-none text-[12px] h-[30px]"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Date Field Specific Settings */}
        {isDate && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Thuộc Tính Ngày Tháng (Date)
              </label>
            </div>

            {/* Live Display Preview */}
            <div>
              <span className="text-[12px] text-slate-600 block mb-1">
                Nội dung hiển thị
              </span>
              <input
                type="text"
                readOnly
                disabled
                value={liveDatePreview}
                className="w-full bg-slate-100 border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[13px] text-slate-700 cursor-not-allowed"
              />
            </div>

            {/* Date Format & Separator */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Format
                </span>
                <select
                  value={currentDateFormat}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "User Defined") {
                      if (
                        tf.dateConfig?.selectedTokens &&
                        tf.dateConfig.selectedTokens.length > 0
                      ) {
                        updateDateFieldConfig(
                          "User Defined",
                          currentDateSeparator,
                          currentDateType,
                          currentDateCalc,
                          true,
                        );
                      } else {
                        setIsAdvancedDateOpen(true);
                      }
                    } else {
                      updateDateFieldConfig(
                        val,
                        currentDateSeparator,
                        currentDateType,
                        currentDateCalc,
                        false,
                      );
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px] font-mono"
                >
                  {DATE_FORMAT_OPTIONS.map((opt) => (
                    <option
                      key={opt.id}
                      value={opt.id}
                      disabled={!opt.supported}
                    >
                      {opt.supported ? "✔ " : "❌ "}
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span
                  className={`text-[12px] block mb-1 font-medium ${isDateAdvanced ? "text-slate-400" : "text-slate-600"}`}
                >
                  Separator
                </span>
                <select
                  disabled={isDateAdvanced}
                  value={currentDateSeparator}
                  onChange={(e) =>
                    updateDateFieldConfig(
                      currentDateFormat,
                      e.target.value as DateSeparatorType,
                      currentDateType,
                      currentDateCalc,
                      false,
                    )
                  }
                  className={`w-full border border-slate-300 rounded px-2 py-1 focus:outline-none text-[12px] h-[30px] font-sans ${
                    isDateAdvanced
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                      : "bg-white text-slate-800"
                  }`}
                >
                  {DATE_SEPARATOR_OPTIONS.map((sep) => (
                    <option key={sep} value={sep}>
                      {sep}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Button to Open Advanced Date Builder */}
            <button
              type="button"
              onClick={() => setIsAdvancedDateOpen(true)}
              className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              <span>Advanced Date Builder</span>
            </button>

            {/* Date Type */}
            <div>
              <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                Date Type
              </span>
              <select
                value={currentDateType}
                onChange={(e) =>
                  updateDateFieldConfig(
                    currentDateFormat,
                    currentDateSeparator,
                    e.target.value as DateFieldType,
                    currentDateCalc,
                    isDateAdvanced,
                  )
                }
                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
              >
                <option value="Current Date">
                  Current Date (Ngày hiện tại)
                </option>
                <option value="User Entered Date">
                  User Entered Date (Nhập ngày)
                </option>
                <option value="Calculated Date">
                  Calculated Date (Hạn sử dụng)
                </option>
              </select>
            </div>

            {/* When Calculated Date: Calculation to Use */}
            {currentDateType === "Calculated Date" && (
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Calculation to Use (Offset HSD)
                </span>
                <div className="flex items-center gap-1.5">
                  <select
                    value={currentDateCalc}
                    onChange={(e) =>
                      updateDateFieldConfig(
                        currentDateFormat,
                        currentDateSeparator,
                        currentDateType,
                        e.target.value,
                        isDateAdvanced,
                      )
                    }
                    className="flex-1 bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
                  >
                    {calculationTemplates.map((tmpl) => {
                      const val = tmpl.name || tmpl.label;
                      return (
                        <option key={tmpl.id} value={val}>
                          {val}
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => setIsCalcManagerOpen(true)}
                    title="Mở Date Calculation Manager"
                    className="px-2 py-1 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded text-slate-700 text-xs font-medium h-[30px] shadow-sm whitespace-nowrap"
                  >
                    Manager
                  </button>
                </div>
              </div>
            )}

            {/* Font, Size, Bold for Date Field */}
            <div className="grid grid-cols-2 gap-2 items-start pt-2 border-t border-slate-200">
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font
                </span>
                <select
                  value={
                    tf.fontFace ||
                    (isCijCoder(coderModel) ? "5 high International" : "Arial")
                  }
                  onChange={(e) => handleFontOrStyleChange(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
                >
                  {isCijCoder(coderModel)
                    ? CIJ_FONTS.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name}
                        </option>
                      ))
                    : (() => {
                        const currentFace = tf.fontFace;
                        const fontsToRender =
                          currentFace && !systemFonts.includes(currentFace)
                            ? [currentFace, ...systemFonts]
                            : systemFonts;
                        return fontsToRender.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ));
                      })()}
                </select>

                <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-[12px] mt-2 select-none">
                  <input
                    type="checkbox"
                    disabled={isCijCoder(coderModel)}
                    checked={!isCijCoder(coderModel) && !!tf.bold}
                    onChange={(e) =>
                      handleFontOrStyleChange(
                        undefined,
                        undefined,
                        e.target.checked,
                      )
                    }
                    className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Bold</span>
                </label>
              </div>

              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font size
                </span>
                {isCijCoder(coderModel) ? (
                  <input
                    type="text"
                    disabled
                    value={
                      tf.fontSizeDots || getCijFontByName(tf.fontFace).dots
                    }
                    className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 font-mono font-bold text-slate-700 cursor-not-allowed text-[12px] h-[30px]"
                  />
                ) : (
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="144"
                    value={tf.fontSizePt || tf.pitch || 11}
                    onChange={(e) => {
                      const pt = parseFloat(e.target.value) || 1;
                      handleFontOrStyleChange(undefined, pt);
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono font-semibold text-slate-800 focus:outline-none text-[12px] h-[30px]"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Time Field Specific Settings */}
        {isTime && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Thuộc Tính Thời Gian (Time)
              </label>
            </div>

            {/* Live Display Preview */}
            <div>
              <span className="text-[12px] text-slate-600 block mb-1">
                Nội dung hiển thị
              </span>
              <input
                type="text"
                readOnly
                disabled
                value={livePreview}
                className="w-full bg-slate-100 border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[13px] text-slate-700 cursor-not-allowed"
              />
            </div>

            {/* Format & Separator */}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Format
                </span>
                <select
                  value={currentTimeFormat}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === "User Defined") {
                      if (
                        tf.timeConfig?.selectedTokens &&
                        tf.timeConfig.selectedTokens.length > 0
                      ) {
                        updateTimeFieldConfig(
                          "User Defined",
                          currentSeparator,
                          true,
                        );
                      } else {
                        setIsAdvancedTimeOpen(true);
                      }
                    } else {
                      updateTimeFieldConfig(val, currentSeparator, false);
                    }
                  }}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px] font-mono"
                >
                  {TIME_FORMAT_OPTIONS.map((opt) => (
                    <option
                      key={opt.id}
                      value={opt.id}
                      disabled={!opt.supported}
                    >
                      {opt.supported ? "✔ " : "❌ "}
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span
                  className={`text-[12px] block mb-1 font-medium ${isTimeAdvanced ? "text-slate-400" : "text-slate-600"}`}
                >
                  Separator
                </span>
                <select
                  disabled={isTimeAdvanced}
                  value={currentSeparator}
                  onChange={(e) =>
                    updateTimeFieldConfig(
                      currentTimeFormat,
                      e.target.value as TimeSeparatorType,
                      isTimeAdvanced,
                    )
                  }
                  className={`w-full border border-slate-300 rounded px-2 py-1 focus:outline-none text-[12px] h-[30px] font-sans ${
                    isTimeAdvanced
                      ? "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                      : "bg-white text-slate-800"
                  }`}
                >
                  {TIME_SEPARATOR_OPTIONS.map((sep) => (
                    <option key={sep} value={sep}>
                      {sep}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quick Button to Open Advanced Time Builder */}
            <button
              type="button"
              onClick={() => setIsAdvancedTimeOpen(true)}
              className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm"
            >
              <Sliders className="w-3.5 h-3.5 text-slate-500" />
              <span>Advanced Builder</span>
            </button>

            {/* Font, Size, Bold */}
            <div className="grid grid-cols-2 gap-2 items-start">
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font
                </span>
                <select
                  value={
                    tf.fontFace ||
                    (isCijCoder(coderModel) ? "5 high International" : "Arial")
                  }
                  onChange={(e) => handleFontOrStyleChange(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
                >
                  {isCijCoder(coderModel)
                    ? CIJ_FONTS.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name}
                        </option>
                      ))
                    : (() => {
                        const currentFace = tf.fontFace;
                        const fontsToRender =
                          currentFace && !systemFonts.includes(currentFace)
                            ? [currentFace, ...systemFonts]
                            : systemFonts;
                        return fontsToRender.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ));
                      })()}
                </select>

                <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-[12px] mt-2 select-none">
                  <input
                    type="checkbox"
                    disabled={isCijCoder(coderModel)}
                    checked={!isCijCoder(coderModel) && !!tf.bold}
                    onChange={(e) =>
                      handleFontOrStyleChange(
                        undefined,
                        undefined,
                        e.target.checked,
                      )
                    }
                    className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Bold</span>
                </label>
              </div>

              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font size
                </span>
                {isCijCoder(coderModel) ? (
                  <input
                    type="text"
                    disabled
                    value={
                      tf.fontSizeDots || getCijFontByName(tf.fontFace).dots
                    }
                    className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 font-mono font-bold text-slate-700 cursor-not-allowed text-[12px] h-[30px]"
                  />
                ) : (
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="144"
                    value={tf.fontSizePt || tf.pitch || 11}
                    onChange={(e) => {
                      const pt = parseFloat(e.target.value) || 1;
                      handleFontOrStyleChange(undefined, pt);
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono font-semibold text-slate-800 focus:outline-none text-[12px] h-[30px]"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Regular Text Specific Settings (non-Time, non-Date, non-Counter, non-Price) */}
        {isTextField && !isTime && !isDate && !isCounter && !isPrice && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Thuộc Tính Văn Bản (Text)
              </label>
              {(field as TextField).textCategory && (
                <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 font-semibold rounded">
                  {(field as TextField).textCategory}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[12px] text-slate-600 block">
                  Nội dung hiển thị
                </span>
                {(field as TextField).textCategory === "Merge Field" && (
                  <button
                    onClick={onOpenModal}
                    className="text-[11px] text-blue-600 hover:underline font-medium"
                  >
                    Cấu hình Merge...
                  </button>
                )}
              </div>
              <input
                type="text"
                disabled={(field as TextField).textCategory === "Merge Field"}
                value={(field as TextField).content}
                onChange={(e) => {
                  const newContent = e.target.value.replace(/[\r\n]+/g, " ");
                  const isCij = isCijCoder(coderModel);
                  const currentFont =
                    (field as TextField).fontFace ||
                    (isCij ? "5 high International" : "Arial");
                  const currentPtOrDots = isCij
                    ? (field as TextField).fontSizeDots || 5
                    : (field as TextField).fontSizePt || 11;
                  const widthPct = (field as TextField).widthPercentage || 100;
                  const bounds = calculateFieldTextBounds(
                    newContent,
                    currentFont,
                    currentPtOrDots,
                    isCij,
                    !!(field as TextField).bold,
                    widthPct,
                  );

                  onChange({
                    ...field,
                    content: newContent,
                    defaultText: newContent,
                    widthMm: bounds.widthMm,
                    heightMm: bounds.heightMm,
                    ...(isCij ? { fontSizeDots: bounds.dots } : {}),
                  } as TextField);
                }}
                className={`w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[13px] focus:outline-none ${
                  (field as TextField).textCategory === "Merge Field"
                    ? "bg-slate-100 text-slate-600 cursor-not-allowed"
                    : "bg-white text-slate-800"
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 items-start">
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font
                </span>
                <select
                  value={
                    (field as TextField).fontFace ||
                    (isCijCoder(coderModel) ? "5 high International" : "Arial")
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    const isCij = isCijCoder(coderModel);
                    const currentContent =
                      (field as TextField).content || "DefaultText";
                    const currentPtOrDots = isCij
                      ? (field as TextField).fontSizeDots || 5
                      : (field as TextField).fontSizePt || 11;
                    const widthPct =
                      (field as TextField).widthPercentage || 100;
                    const bounds = calculateFieldTextBounds(
                      currentContent,
                      val,
                      currentPtOrDots,
                      isCij,
                      !!(field as TextField).bold,
                      widthPct,
                    );

                    onChange({
                      ...field,
                      fontFace: val,
                      widthMm: bounds.widthMm,
                      heightMm: bounds.heightMm,
                      ...(isCij ? { fontSizeDots: bounds.dots } : {}),
                    } as TextField);
                  }}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
                >
                  {isCijCoder(coderModel)
                    ? CIJ_FONTS.map((f) => (
                        <option key={f.name} value={f.name}>
                          {f.name}
                        </option>
                      ))
                    : (() => {
                        const currentFace = (field as TextField).fontFace;
                        const fontsToRender =
                          currentFace && !systemFonts.includes(currentFace)
                            ? [currentFace, ...systemFonts]
                            : systemFonts;
                        return fontsToRender.map((f) => (
                          <option key={f} value={f}>
                            {f}
                          </option>
                        ));
                      })()}
                </select>

                {/* Checkbox Bold nằm ở dưới phần chọn font */}
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-[12px] mt-2 select-none">
                  <input
                    type="checkbox"
                    checked={!!(field as TextField).bold}
                    onChange={(e) => {
                      const newBold = e.target.checked;
                      const isCij = isCijCoder(coderModel);
                      const currentContent =
                        (field as TextField).content || "DefaultText";
                      const currentFont =
                        (field as TextField).fontFace || "Arial";
                      const currentPt = (field as TextField).fontSizePt || 11;
                      const bounds = calculateFieldTextBounds(
                        currentContent,
                        currentFont,
                        currentPt,
                        isCij,
                        newBold,
                      );
                      onChange({
                        ...field,
                        bold: newBold,
                        widthMm: bounds.widthMm,
                        heightMm: bounds.heightMm,
                      } as TextField);
                    }}
                    className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Bold</span>
                </label>
              </div>

              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">
                  Font size
                </span>
                {isCijCoder(coderModel) ? (
                  <input
                    type="text"
                    disabled
                    value={
                      (field as TextField).fontSizeDots ||
                      getCijFontByName((field as TextField).fontFace).dots
                    }
                    className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 font-mono font-bold text-slate-700 cursor-not-allowed text-[12px] h-[30px]"
                  />
                ) : (
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="144"
                    value={
                      (field as TextField).fontSizePt ||
                      (field as TextField).pitch ||
                      11
                    }
                    onChange={(e) => {
                      const pt = parseFloat(e.target.value) || 1;
                      const currentContent =
                        (field as TextField).content || "DefaultText";
                      const currentFont =
                        (field as TextField).fontFace || "Arial";
                      const bounds = calculateFieldTextBounds(
                        currentContent,
                        currentFont,
                        pt,
                        false,
                        !!(field as TextField).bold,
                      );
                      onChange({
                        ...field,
                        fontSizePt: pt,
                        pitch: pt,
                        widthMm: bounds.widthMm,
                        heightMm: bounds.heightMm,
                      } as TextField);
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono font-semibold text-slate-800 focus:outline-none text-[12px] h-[30px]"
                  />
                )}
              </div>
            </div>
          </div>
        )}

        {/* Barcode Specific Settings */}
        {field.type === "BARCODE" && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Thuộc Tính Mã Vạch
              </label>
              {(field as BarcodeField).symbology === 'Code128' && (
                <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 font-semibold rounded">
                  Code128
                </span>
              )}
            </div>

            <div>
              <span className="text-[12px] text-slate-600 block mb-1">
                Dữ liệu mã vạch
              </span>
              <input
                type="text"
                value={(field as BarcodeField).dataContent}
                readOnly={
                  (field as BarcodeField).symbology === "EAN128" ||
                  (field as BarcodeField).symbology === "GS1_DATABAR_EXPANDED"
                }
                onChange={(e) => {
                  const bf = field as BarcodeField;
                  const newContent = e.target.value;
                  if (bf.symbology === "ITF") {
                    const bounds = calculateItfBounds(
                      newContent || "05012345123455",
                      {
                        magPercent: bf.magPercent !== undefined ? bf.magPercent : 25.0,
                        barHeightMm: bf.barHeightMm !== undefined ? bf.barHeightMm : 10.0,
                        thickThinRatio: bf.thickThinRatio !== undefined ? bf.thickThinRatio : 2.5,
                        humanReadable: bf.humanReadable !== undefined ? bf.humanReadable : true,
                        bearerBars: bf.bearerBars !== undefined ? bf.bearerBars : true,
                        bearerBox: bf.bearerBox !== undefined ? bf.bearerBox : false,
                        hGauges: bf.hGauges !== undefined ? bf.hGauges : false,
                        quietMargins: bf.quietMargins !== undefined ? bf.quietMargins : true,
                      }
                    );
                    onChange({
                      ...bf,
                      dataContent: newContent,
                      widthMm: bounds.widthMm,
                      heightMm: bounds.heightMm,
                    } as BarcodeField);
                  } else if (bf.symbology === "Code128") {
                    const isCijCoderType = isCijCoder(coderModel || targetPrinter?.model);
                    const mag = bf.magPercent || (isCijCoderType ? 84.7 : 16.7);
                    const barHeight = bf.barHeightMm || (isCijCoderType ? 10.0 : 5.17);
                    const lockedQuiet = isCijCoderType || !!bf.bearerBars || !!bf.bearerBox || !!bf.hGauges;
                    const quietMargins = lockedQuiet ? true : (bf.quietMargins !== undefined ? bf.quietMargins : true);
                    const bounds = calculateCode128Bounds(
                      newContent || "DefaultText",
                      mag,
                      barHeight,
                      bf.humanReadable !== false,
                      !isCijCoderType && !!bf.bearerBars,
                      !isCijCoderType && !!bf.bearerBox,
                      !isCijCoderType && !!bf.hGauges,
                      quietMargins,
                      isCijCoderType
                    );
                    onChange({
                      ...bf,
                      dataContent: newContent,
                      widthMm: bounds.widthMm,
                      heightMm: bounds.heightMm,
                    } as BarcodeField);
                  } else if (bf.symbology === "PDF417") {
                    const isFixed = !bf.barcodeType || bf.barcodeType === 'Fixed Text';
                    const configuredRows = bf.pdf417Config?.rows ?? bf.rows ?? 20;
                    const bounds = calculatePdf417Bounds(
                      newContent || "PDF417",
                      bf.pdf417Config?.columns ?? bf.columns ?? 4,
                      isFixed ? 90 : configuredRows,
                      bf.rowHeightMm || 5,
                      bf.moduleSizeMm || 0.33,
                      bf.pdf417Type || 'Normal',
                      bf.errorCorrectionLevel || 'Auto'
                    );
                    const nextRows = isFixed ? bounds.actualRows : configuredRows;
                    onChange({
                      ...bf,
                      dataContent: newContent,
                      rows: nextRows,
                      widthMm: bounds.widthMm,
                      heightMm: bounds.heightMm,
                      pdf417Config: {
                        ...(bf.pdf417Config || {}),
                        dataContent: newContent,
                        rows: nextRows,
                      }
                    } as BarcodeField);
                  } else {
                    onChange({
                      ...field,
                      dataContent: newContent,
                    } as BarcodeField);
                  }
                }}
                className={`w-full border border-slate-300 rounded p-2 font-mono text-slate-800 text-[13px] focus:outline-none ${
                  (field as BarcodeField).symbology === "EAN128" ||
                  (field as BarcodeField).symbology === "GS1_DATABAR_EXPANDED"
                    ? "bg-slate-100 cursor-not-allowed text-slate-600"
                    : "bg-white"
                }`}
              />
            </div>

            {/* Với các chuẩn Secondary Barcode (Code128, EAN128, ITF, PDF417), loại mã vạch đã được chọn cố định từ đầu nên không hiển thị dropdown thay đổi chuẩn mã vạch */}
            {!(["Code128", "EAN128", "ITF", "PDF417"].includes((field as BarcodeField).symbology)) && (
              <div>
                <span className="text-[12px] text-slate-600 block mb-1">
                  {(field as BarcodeField).symbology === "GS1_DATABAR_EXPANDED" ? "Kiểu biểu tượng (Symbol Type)" : "Chuẩn mã vạch"}
                </span>
                {(field as BarcodeField).symbology === "GS1_DATABAR_EXPANDED" ? (
                  <select
                    value={
                      (field as BarcodeField).gs1DatabarType === "GS1 DataBar Expanded" ||
                      (field as BarcodeField).gs1DatabarType === "RSSExpanded"
                        ? "GS1 DataBar Expanded"
                        : "GS1 DataBar Expanded Stacked"
                    }
                    onChange={(e) => {
                      const newType = e.target.value as "GS1 DataBar Expanded" | "GS1 DataBar Expanded Stacked";
                      const bf = field as BarcodeField;
                      const mag = bf.magPercent !== undefined ? bf.magPercent : 50.5;
                      const barHeight = bf.barHeightMm !== undefined ? bf.barHeightMm : 5.67;
                      const nextCfg = {
                        ...(bf.gs1DatabarConfig || {}),
                        gs1DatabarType: newType,
                        symbolType: newType,
                        dataContent: bf.dataContent,
                        compositeRequired: !!bf.compositeRequired,
                        compositeBarcodeData: bf.compositeBarcodeData,
                      };
                      const bounds = calculateGs1DatabarBounds(
                        nextCfg as any,
                        mag,
                        barHeight,
                        bf.humanReadable !== false
                      );
                      onChange({
                        ...bf,
                        gs1DatabarType: newType,
                        widthMm: bounds.widthMm,
                        heightMm: bounds.heightMm,
                        gs1DatabarConfig: nextCfg as any,
                      } as BarcodeField);
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none font-medium text-[13px]"
                  >
                    <option value="GS1 DataBar Expanded">GS1 DataBar Expanded</option>
                    <option value="GS1 DataBar Expanded Stacked">GS1 DataBar Expanded Stacked</option>
                  </select>
                ) : (
                  <select
                    value={(field as BarcodeField).symbology}
                    onChange={(e) =>
                      onChange({
                        ...field,
                        symbology: e.target.value as any,
                      } as BarcodeField)
                    }
                    className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 focus:outline-none font-medium text-[13px]"
                  >
                    <option value="EAN13">EAN-13 (Tiêu chuẩn bán lẻ)</option>
                    <option value="EAN8">EAN-8</option>
                    <option value="UPCA">UPC-A</option>
                    <option value="Code39">Code 39</option>
                    <option value="DataMatrix">GS1 DataMatrix (Dược phẩm)</option>
                    <option value="QR">QR Code</option>
                  </select>
                )}
              </div>
            )}

            {(field as BarcodeField).symbology === "PDF417" ? (
              <>
                {(() => {
                  const bf = field as BarcodeField;
                  const isFixedText = !bf.barcodeType || bf.barcodeType === 'Fixed Text';
                  const cols = bf.pdf417Config?.columns ?? bf.columns ?? 4;
                  const maxRows = bf.pdf417Config?.rows ?? bf.rows ?? 20;
                  const rowH = bf.pdf417Config?.rowHeightMm ?? bf.rowHeightMm ?? 5;
                  const modSize = bf.pdf417Config?.moduleSizeMm ?? bf.moduleSizeMm ?? 0.33;
                  const type = bf.pdf417Config?.pdf417Type ?? bf.pdf417Type ?? 'Normal';
                  const ec = bf.pdf417Config?.errorCorrectionLevel ?? bf.errorCorrectionLevel ?? 'Auto';

                  const currentBounds = calculatePdf417Bounds(
                    bf.dataContent || 'PDF417',
                    cols,
                    isFixedText ? 90 : maxRows,
                    rowH,
                    modSize,
                    type,
                    ec
                  );
                  const displayRows = isFixedText ? currentBounds.actualRows : maxRows;

                  const updatePdf = (changes: Partial<BarcodeField>) => {
                    const nextCols = changes.columns !== undefined ? changes.columns : cols;
                    const inputRows = changes.rows !== undefined ? changes.rows : maxRows;
                    const nextRowH = changes.rowHeightMm !== undefined ? changes.rowHeightMm : rowH;
                    const nextMod = changes.moduleSizeMm !== undefined ? changes.moduleSizeMm : modSize;
                    const nextType = changes.pdf417Type !== undefined ? changes.pdf417Type : type;
                    const nextEc = changes.errorCorrectionLevel !== undefined ? changes.errorCorrectionLevel : ec;

                    const bounds = calculatePdf417Bounds(
                      bf.dataContent || 'PDF417',
                      nextCols,
                      isFixedText ? 90 : inputRows,
                      nextRowH,
                      nextMod,
                      nextType,
                      nextEc
                    );

                    const nextRows = isFixedText ? bounds.actualRows : inputRows;

                    onChange({
                      ...bf,
                      ...changes,
                      columns: nextCols,
                      rows: nextRows,
                      rowHeightMm: nextRowH,
                      barHeightMm: nextRowH,
                      moduleSizeMm: nextMod,
                      pdf417Type: nextType,
                      errorCorrectionLevel: nextEc,
                      widthMm: bounds.widthMm,
                      heightMm: bounds.heightMm,
                      pdf417Config: {
                        ...(bf.pdf417Config || {}),
                        dataContent: bf.dataContent || 'PDF417',
                        barcodeType: bf.barcodeType || 'Fixed Text',
                        pdf417Type: nextType,
                        columns: nextCols,
                        rows: nextRows,
                        rowHeightMm: nextRowH,
                        moduleSizeMm: nextMod,
                        errorCorrectionLevel: nextEc,
                      }
                    } as BarcodeField);
                  };

                  return (
                    <div className="space-y-2 text-xs">
                      {/* Normal / Truncated */}
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1.5 shadow-sm flex items-center justify-between">
                        <span className="text-slate-700 font-medium">Kiểu mã:</span>
                        <div className="flex items-center gap-3">
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="radio"
                              name="pdfInspectorType"
                              checked={type === 'Normal'}
                              onChange={() => updatePdf({ pdf417Type: 'Normal' })}
                              className="text-blue-600 focus:ring-blue-500"
                            />
                            <span>Normal</span>
                          </label>
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input
                              type="radio"
                              name="pdfInspectorType"
                              checked={type === 'Truncated'}
                              onChange={() => updatePdf({ pdf417Type: 'Truncated' })}
                              className="text-blue-600 focus:ring-blue-500"
                            />
                            <span>Truncated</span>
                          </label>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        {/* Columns */}
                        <div className="bg-white border border-slate-300 rounded px-2 py-1 shadow-sm">
                          <label className="text-[11px] text-slate-400 block font-mono">
                            Số cột (Cols):
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={30}
                            value={cols}
                            onChange={(e) => updatePdf({ columns: Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 1)) })}
                            className="w-full text-slate-800 font-semibold focus:outline-none"
                          />
                        </div>

                        {/* Max Rows */}
                        <div className={`border border-slate-300 rounded px-2 py-1 shadow-sm ${isFixedText ? 'bg-slate-100 dark:bg-neutral-800/60' : 'bg-white'}`}>
                          <label className="text-[11px] text-slate-400 block font-mono">
                            Hàng tối đa (Rows):
                          </label>
                          <input
                            type="number"
                            min={3}
                            max={90}
                            value={displayRows}
                            disabled={isFixedText}
                            onChange={(e) => updatePdf({ rows: Math.max(3, Math.min(90, parseInt(e.target.value, 10) || 3)) })}
                            className={`w-full font-semibold focus:outline-none ${isFixedText ? 'bg-transparent text-slate-500 cursor-not-allowed' : 'text-slate-800'}`}
                          />
                        </div>

                        {/* Row Height */}
                        <div className="bg-white border border-slate-300 rounded px-2 py-1 shadow-sm">
                          <label className="text-[11px] text-slate-400 block font-mono">
                            Cao hàng (mm):
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={50}
                            value={rowH}
                            onChange={(e) => updatePdf({ rowHeightMm: Math.max(1, Math.min(50, parseFloat(e.target.value) || 1)) })}
                            className="w-full text-slate-800 font-semibold focus:outline-none"
                          />
                        </div>

                        {/* Module Size */}
                        <div className="bg-white border border-slate-300 rounded px-2 py-1 shadow-sm">
                          <label className="text-[11px] text-slate-400 block font-mono">
                            Module (mm):
                          </label>
                          <select
                            value={modSize.toFixed(2)}
                            onChange={(e) => updatePdf({ moduleSizeMm: parseFloat(e.target.value) })}
                            className="w-full bg-transparent text-slate-800 font-semibold focus:outline-none font-mono"
                          >
                            {PDF417_MODULE_SIZES.map((size) => (
                              <option key={size} value={size.toFixed(2)}>
                                {size.toFixed(2)}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {/* Error Correction */}
                      <div className="bg-white border border-slate-300 rounded px-2 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Mức sửa lỗi (EC Level):
                        </label>
                        <select
                          value={ec === 'Auto' ? 'Auto' : String(ec)}
                          onChange={(e) => updatePdf({ errorCorrectionLevel: e.target.value === 'Auto' ? 'Auto' : (parseInt(e.target.value, 10) as any) })}
                          className="w-full bg-transparent text-slate-800 font-semibold focus:outline-none"
                        >
                          <option value="Auto">Auto</option>
                          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((l) => (
                            <option key={l} value={l}>Level {l}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  onClick={onOpenModal}
                  className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm mt-1"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  <span>PDF417 Properties</span>
                </button>
              </>
            ) : (field as BarcodeField).symbology === "ITF" ? (
              <>
                {(() => {
                  const bf = field as BarcodeField;
                  const currentMag =
                    bf.magPercent !== undefined ? bf.magPercent : 25.0;
                  const currentBarHeight =
                    bf.barHeightMm !== undefined ? bf.barHeightMm : 10.0;
                  const isCij = isCijCoder(coderModel);
                  const basePresets = isCij
                    ? CIJ_ITF_MAGNIFICATIONS
                    : ITF_MAGNIFICATION_PRESETS;
                  const presets = basePresets.includes(currentMag)
                    ? basePresets
                    : [...basePresets, currentMag].sort((a, b) => a - b);

                  return (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Độ phóng đại:
                        </label>
                        <select
                          value={currentMag}
                          onChange={(e) =>
                            handleBarcodeScaleChange(
                              parseFloat(e.target.value),
                              undefined,
                            )
                          }
                          className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px] cursor-pointer"
                        >
                          {presets.map((preset) => (
                            <option key={preset} value={preset}>
                              {preset.toFixed(1)}%
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Chiều cao vạch:
                        </label>
                        <div className="flex items-center">
                          <input
                            type="number"
                            step="0.1"
                            min="1"
                            max="100"
                            value={currentBarHeight}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              if (!isNaN(val) && val > 0) {
                                handleBarcodeScaleChange(undefined, val);
                              }
                            }}
                            className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px]"
                          />
                          <span className="text-[11px] text-slate-400 font-mono ml-1">
                            mm
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  onClick={onOpenModal}
                  className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm mt-1"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  <span>ITF Properties</span>
                </button>
              </>
            ) : (field as BarcodeField).symbology === "EAN128" ? (
              <>
                {(() => {
                  const bf = field as BarcodeField;
                  const currentMag =
                    bf.magPercent !== undefined ? bf.magPercent : 25.0;
                  const currentBarHeight =
                    bf.barHeightMm !== undefined ? bf.barHeightMm : 6.0;
                  const isCij = isCijCoder(coderModel);
                  const basePresets = isCij
                    ? CIJ_EAN128_MAGNIFICATIONS
                    : CODE128_MAGNIFICATION_PRESETS;
                  const presets = basePresets.includes(currentMag)
                    ? basePresets
                    : [...basePresets, currentMag].sort((a, b) => a - b);

                  return (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Độ phóng đại:
                        </label>
                        <select
                          value={currentMag}
                          onChange={(e) =>
                            handleBarcodeScaleChange(
                              parseFloat(e.target.value),
                              undefined,
                            )
                          }
                          className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px] cursor-pointer"
                        >
                          {presets.map((preset) => (
                            <option key={preset} value={preset}>
                              {preset.toFixed(1)}%
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Chiều cao vạch:
                        </label>
                        <div className="flex items-center">
                          <input
                            type="number"
                            step="0.1"
                            min="1"
                            max="100"
                            value={currentBarHeight}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              if (!isNaN(val) && val > 0) {
                                handleBarcodeScaleChange(undefined, val);
                              }
                            }}
                            className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px]"
                          />
                          <span className="text-[11px] text-slate-400 font-mono ml-1">
                            mm
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  onClick={onOpenModal}
                  className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm mt-1"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  <span>EAN128 Properties</span>
                </button>
              </>
            ) : (field as BarcodeField).symbology === "Code128" ? (
              <>
                {(() => {
                  const bf = field as BarcodeField;
                  const currentMag =
                    bf.magPercent !== undefined ? bf.magPercent : 16.7;
                  const currentBarHeight =
                    bf.barHeightMm !== undefined ? bf.barHeightMm : 5.17;
                  const isCij = isCijCoder(coderModel);
                  const basePresets = isCij
                    ? CIJ_CODE128_MAGNIFICATIONS
                    : CODE128_MAGNIFICATION_PRESETS;
                  const presets = basePresets.includes(currentMag)
                    ? basePresets
                    : [...basePresets, currentMag].sort((a, b) => a - b);

                  return (
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Độ phóng đại:
                        </label>
                        <select
                          value={currentMag}
                          onChange={(e) =>
                            handleBarcodeScaleChange(
                              parseFloat(e.target.value),
                              undefined,
                            )
                          }
                          className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px] cursor-pointer"
                        >
                          {presets.map((preset) => (
                            <option key={preset} value={preset}>
                              {preset.toFixed(1)}%
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Chiều cao vạch:
                        </label>
                        <div className="flex items-center">
                          <input
                            type="number"
                            step="0.1"
                            min="1"
                            max="100"
                            value={currentBarHeight}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              if (!isNaN(val) && val > 0) {
                                handleBarcodeScaleChange(undefined, val);
                              }
                            }}
                            className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px]"
                          />
                          <span className="text-[11px] text-slate-400 font-mono ml-1">
                            mm
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  onClick={onOpenModal}
                  className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm mt-1"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  <span>Code128 Properties</span>
                </button>
              </>
            ) : (field as BarcodeField).symbology === "GS1_DATABAR_EXPANDED" ? (
              <>
                {(() => {
                  const bf = field as BarcodeField;
                  const currentMag = bf.magPercent !== undefined ? bf.magPercent : 50.5;
                  const currentBarHeight = bf.barHeightMm !== undefined ? bf.barHeightMm : 5.67;
                  const currentType = bf.gs1DatabarType || "RSSExpandedStacked";
                  const currentSegments = bf.maxSegments || 10;
                  const isStacked = currentType === "RSSExpandedStacked" || currentType === "GS1 DataBar Expanded Stacked";

                  return (
                    <div className="space-y-2 text-xs">

                      <div className="grid grid-cols-2 gap-2">
                        {/* Magnification */}
                        <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                          <label className="text-[11px] text-slate-400 block font-mono">
                            Độ phóng đại:
                          </label>
                          <select
                            value={currentMag}
                            onChange={(e) => {
                              const mag = parseFloat(e.target.value);
                              const hMap: Record<number, number> = {
                                25.2: 2.83,
                                50.5: 5.67,
                                75.7: 8.50,
                                101.0: 11.34,
                                126.2: 14.18,
                                151.5: 17.01,
                                176.7: 19.85,
                              };
                              const nextH = hMap[mag] ?? currentBarHeight;
                              handleBarcodeScaleChange(mag, nextH);
                            }}
                            className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px] cursor-pointer"
                          >
                            {GS1_DATABAR_MAGNIFICATION_PRESETS.map((p) => (
                              <option key={p} value={p}>
                                {p.toFixed(1)}%
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Bar Height */}
                        <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                          <label className="text-[11px] text-slate-400 block font-mono">
                            Chiều cao vạch:
                          </label>
                          <div className="flex items-center">
                            <input
                              type="number"
                              readOnly
                              value={currentBarHeight.toFixed(2)}
                              className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px] cursor-default"
                            />
                            <span className="text-[11px] text-slate-400 font-mono ml-1">
                              mm
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Maximum Segments */}
                      <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
                        <label className="text-[11px] text-slate-400 block font-mono">
                          Maximum Segments (2..22):
                        </label>
                        <select
                          disabled={!isStacked}
                          value={currentSegments}
                          onChange={(e) => {
                            const seg = parseInt(e.target.value, 10);
                            const nextCfg = {
                              ...(bf.gs1DatabarConfig || {}),
                              maxSegments: seg,
                              dataContent: bf.dataContent,
                              compositeRequired: !!bf.compositeRequired,
                              compositeBarcodeData: bf.compositeBarcodeData,
                            };
                            const bounds = calculateGs1DatabarBounds(
                              nextCfg as any,
                              currentMag,
                              currentBarHeight,
                              bf.humanReadable !== false
                            );
                            onChange({
                              ...bf,
                              maxSegments: seg,
                              widthMm: bounds.widthMm,
                              heightMm: bounds.heightMm,
                              gs1DatabarConfig: nextCfg as any,
                            } as BarcodeField);
                          }}
                          className={`w-full bg-transparent font-medium text-slate-800 focus:outline-none text-[12px] ${!isStacked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                        >
                          {[2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22].map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })()}

                <button
                  type="button"
                  onClick={onOpenModal}
                  className="w-full py-1.5 text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded font-medium transition-colors flex items-center justify-center gap-1.5 shadow-sm mt-1"
                >
                  <Sliders className="w-3.5 h-3.5 text-slate-500" />
                  <span>GS1 DataBar Expanded Properties</span>
                </button>
              </>
            ) : (
              <div className="flex items-center justify-between pt-1">
                <span className="text-[13px] text-slate-700 font-medium">
                  Chữ người đọc (Human Readable)
                </span>
                <input
                  type="checkbox"
                  checked={(field as BarcodeField).humanReadable}
                  onChange={(e) =>
                    onChange({
                      ...field,
                      humanReadable: e.target.checked,
                    } as BarcodeField)
                  }
                  className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Advanced Time Builder Modal */}
      {isTime && (
        <AdvancedTimeBuilderModal
          isOpen={isAdvancedTimeOpen}
          initialTokens={tf.timeConfig?.selectedTokens}
          initialFormat={
            tf.timeConfig?.customFormat || tf.timeConfig?.format || "HH:mm"
          }
          initialSeparator={tf.timeConfig?.separator || "Colon(:)"}
          onClose={() => setIsAdvancedTimeOpen(false)}
          onApply={(tokens, customFormat) => {
            updateTimeFieldConfig(
              "User Defined",
              currentSeparator,
              true,
              tokens,
              customFormat,
            );
            setIsAdvancedTimeOpen(false);
          }}
        />
      )}

      {/* Advanced Date Builder Modal */}
      {isDate && (
        <AdvancedDateBuilderModal
          isOpen={isAdvancedDateOpen}
          initialTokens={tf.dateConfig?.selectedTokens}
          initialFormat={
            tf.dateConfig?.customFormat || tf.dateConfig?.format || "dd MM yyyy"
          }
          initialSeparator={tf.dateConfig?.separator || "Space( )"}
          isAdvanced={tf.dateConfig?.isAdvanced}
          onClose={() => setIsAdvancedDateOpen(false)}
          onApply={(tokens, customFormat) => {
            updateDateFieldConfig(
              "User Defined",
              currentDateSeparator,
              currentDateType,
              currentDateCalc,
              true,
              tokens,
              customFormat,
            );
            setIsAdvancedDateOpen(false);
          }}
        />
      )}

      {/* Date Calculation Manager Modal */}
      {isDate && (
        <DateCalculationManagerModal
          isOpen={isCalcManagerOpen}
          currentCalculation={currentDateCalc}
          customCalculations={customCalculations}
          onClose={() => setIsCalcManagerOpen(false)}
          onApply={(selectedTmpl, _allTemplates, newCustom) => {
            onUpdateCustomCalculations?.(newCustom);
            const chosenName = selectedTmpl.name || selectedTmpl.label;
            updateDateFieldConfig(
              currentDateFormat,
              currentDateSeparator,
              "Calculated Date",
              chosenName,
              isDateAdvanced,
            );
          }}
          onSaveCustomCalculations={onUpdateCustomCalculations}
        />
      )}
    </aside>
  );
};
