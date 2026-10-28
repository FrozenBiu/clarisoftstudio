import React, { useState, useEffect, useRef } from "react";
import {
  CiffField,
  TextField,
  BarcodeField,
  GraphicField,
  TextCategoryType,
  PromptValueType,
  TimeSeparatorType,
  DateSeparatorType,
  DateFieldType,
  DateOffsetUnit,
  calculateCode128Bounds,
  calculateItfBounds,
} from "@claritysoft/ciff-engine";
import { Code128PropertiesTab } from "./Code128PropertiesTab";
import { Ean128PropertiesTab } from "./Ean128PropertiesTab";
import { ItfPropertiesTab } from "./ItfPropertiesTab";
import { Pdf417PropertiesTab } from "./Pdf417PropertiesTab";
import { Gs1DatabarPropertiesTab } from "./Gs1DatabarPropertiesTab";
import { isCijCoder } from "../../lib/coderProfiles";
import {
  CIJ_FONTS,
  getCijFontByName,
  calculateCijTextBounds,
  calculateFieldTextBounds,
} from "../../lib/cijFonts";
import { isFieldNameDuplicate, evaluateMergeField } from "../../lib/fieldUtils";
import {
  isTimeField,
  formatTime,
  formatTokens,
  TIME_FORMAT_OPTIONS,
  TIME_SEPARATOR_OPTIONS,
} from "../../lib/timeFormatter";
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
} from "../../lib/dateFormatter";
import {
  isCounterField,
  validateCounterConfig,
  getDefaultCounterConfig,
  formatCounterInitialValue,
  isPriceField,
  validatePriceConfig,
  getDefaultPriceConfig,
} from "@claritysoft/ciff-engine";
import { CounterPropertiesTab } from "./CounterPropertiesTab";
import { PricePropertiesTab } from "./PricePropertiesTab";
import { FieldMergerModal } from "./FieldMergerModal";
import { AdvancedTimeBuilderModal } from "./AdvancedTimeBuilderModal";
import { AdvancedDateBuilderModal } from "./AdvancedDateBuilderModal";
import { DateCalculationManagerModal } from "./DateCalculationManagerModal";
import { useSystemFonts } from "../../hooks/useSystemFonts";
import { useModalEscHandler } from "../../hooks/useModalEscHandler";
import { toast } from "sonner";

interface FieldPropertiesModalProps {
  isOpen: boolean;
  field: CiffField | null;
  onClose: () => void;
  onSave: (updated: CiffField) => void;
  coderModel?: string;
  existingFields?: CiffField[];
  customCalculations?: DateCalculationTemplate[];
  onUpdateCustomCalculations?: (templates: DateCalculationTemplate[]) => void;
}

export const FieldPropertiesModal: React.FC<FieldPropertiesModalProps> = ({
  isOpen,
  field,
  onClose,
  onSave,
  coderModel,
  existingFields = [],
  customCalculations = [],
  onUpdateCustomCalculations,
}) => {
  const [activeTab, setActiveTab] = useState<
    "text" | "font" | "general" | "barcode"
  >("text");
  const [draftField, setDraftField] = useState<CiffField | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null,
  );
  const [isMergerOpen, setIsMergerOpen] = useState<boolean>(false);
  const [isAdvancedTimeOpen, setIsAdvancedTimeOpen] = useState<boolean>(false);
  const [isAdvancedDateOpen, setIsAdvancedDateOpen] = useState<boolean>(false);
  const [isCalcManagerOpen, setIsCalcManagerOpen] = useState<boolean>(false);
  const calculationTemplates = getDocumentCalculations(customCalculations);
  const isCij = isCijCoder(coderModel);
  const modalRef = useRef<HTMLDivElement>(null);
  const prevFieldIdRef = useRef<string | null>(null);
  const prevIsOpenRef = useRef<boolean>(false);
  const systemFonts = useSystemFonts();

  useEffect(() => {
    if (isOpen && field) {
      const isJustOpened = !prevIsOpenRef.current;
      const isDifferentField = prevFieldIdRef.current !== field.id;

      if (isJustOpened || isDifferentField) {
        setDraftField({ ...field });
        setActiveTab(field.type === "BARCODE" ? "barcode" : "text");
        prevFieldIdRef.current = field.id;
      } else {
        // Đang mở cùng một field (ví dụ sau khi bấm Apply), cập nhật dữ liệu nhưng giữ nguyên tab hiện tại
        setDraftField({ ...field });
      }
    } else if (!isOpen) {
      prevFieldIdRef.current = null;
    }
    prevIsOpenRef.current = isOpen;
  }, [field, isOpen]);

  // Khởi tạo vị trí ban đầu (chếch về góc phải như bản gốc CLARiSOFT để không che canvas)
  useEffect(() => {
    if (isOpen) {
      if (!position) {
        const modalWidth = 490;
        const modalHeight = 560;
        let initialX: number;
        let initialY: number;

        if (window.innerWidth >= 950) {
          initialX = Math.max(20, window.innerWidth - modalWidth - 40);
          initialY = Math.max(
            20,
            Math.min(80, (window.innerHeight - modalHeight) / 2),
          );
        } else {
          initialX = Math.max(10, (window.innerWidth - modalWidth) / 2);
          initialY = Math.max(10, (window.innerHeight - modalHeight) / 2);
        }
        setPosition({ x: initialX, y: initialY });
      }
    }
  }, [isOpen]);

  // Phím tắt Escape thông minh:
  // - Nếu đang ở trong ô input / textarea / select (dropdown) -> chỉ blur bỏ target khỏi ô đó
  // - Nếu không focus vào ô nhập liệu / dropdown nào -> đóng hộp thoại
  useModalEscHandler({ isOpen, onClose });

  // Xử lý kéo thả (drag & drop) hộp thoại theo Title Bar
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startPosX =
      position?.x ?? Math.max(10, (window.innerWidth - 490) / 2);
    const startPosY =
      position?.y ?? Math.max(10, (window.innerHeight - 560) / 2);

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startMouseX;
      const dy = moveEvent.clientY - startMouseY;

      const modalWidth = modalRef.current?.offsetWidth || 490;
      const modalHeight = modalRef.current?.offsetHeight || 560;

      // Giới hạn trong viewport không để dialog trượt khỏi màn hình
      const minX = 0;
      const maxX = Math.max(0, window.innerWidth - modalWidth);
      const minY = 0;
      const maxY = Math.max(0, window.innerHeight - 40);

      const nextX = Math.min(Math.max(minX, startPosX + dx), maxX);
      const nextY = Math.min(Math.max(minY, startPosY + dy), maxY);

      setPosition({ x: nextX, y: nextY });
    };

    const onMouseUp = () => {
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  if (!isOpen || !draftField) return null;

  const isPrice = isPriceField(draftField);
  const isCounter = !isPrice && isCounterField(draftField);
  const isDate = !isPrice && !isCounter && isDateField(draftField);
  const isTime = !isPrice && !isCounter && !isDate && isTimeField(draftField);
  const isText =
    (draftField.type === "TEXT_FIXED" || draftField.type === "TEXT_VARIABLE") &&
    !isTime &&
    !isDate &&
    !isCounter &&
    !isPrice;
  const isTextOrTime = isText || isTime || isDate || isCounter || isPrice;
  const isBarcode = draftField.type === "BARCODE";
  const isCode128 = isBarcode && (draftField as BarcodeField)?.symbology === "Code128";
  const isEan128 = isBarcode && (draftField as BarcodeField)?.symbology === "EAN128";
  const isItf = isBarcode && (draftField as BarcodeField)?.symbology === "ITF";
  const isPdf417 = isBarcode && (draftField as BarcodeField)?.symbology === "PDF417";
  const isGs1Databar = isBarcode && (draftField as BarcodeField)?.symbology === "GS1_DATABAR_EXPANDED";

  // Helper cập nhật Time Field và tính toán lại Bounds ôm sát
  const updateTimeField = (
    newFormat: string,
    newSep: TimeSeparatorType,
    customFormat?: string,
    timeToUse?: "Coder Time" | "PC Time",
    isAdvanced?: boolean,
    selectedTokens?: string[],
  ) => {
    if (!draftField) return;
    const tf = draftField as TextField;
    const isCij = isCijCoder(coderModel);
    const currentFont =
      tf.fontFace || (isCij ? "5 high International" : "Arial");
    const currentPtOrDots = isCij ? tf.fontSizeDots || 5 : tf.fontSizePt || 11;
    const widthPct = tf.widthPercentage || 100;

    const nextIsAdvanced =
      isAdvanced !== undefined ? isAdvanced : !!tf.timeConfig?.isAdvanced;
    const nextTokens =
      selectedTokens !== undefined
        ? selectedTokens
        : tf.timeConfig?.selectedTokens;
    const nextCustom =
      customFormat !== undefined ? customFormat : tf.timeConfig?.customFormat;

    let newContent: string;
    if (nextIsAdvanced && nextTokens && nextTokens.length > 0) {
      newContent = formatTokens(nextTokens, new Date());
    } else if (nextIsAdvanced && nextCustom) {
      newContent = formatTime(new Date(), nextCustom, newSep, nextCustom);
    } else {
      newContent = formatTime(new Date(), newFormat, newSep);
    }

    const bounds = calculateFieldTextBounds(
      newContent,
      currentFont,
      currentPtOrDots,
      isCij,
      !!tf.bold,
      widthPct,
    );

    setDraftField({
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
    });
  };

  // Helper cập nhật Date Field và tính toán lại Bounds ôm sát
  const updateDateField = (
    newFormat: string,
    newSep: DateSeparatorType,
    dateType?: DateFieldType,
    calculationToUse?: string,
    userEnteredUpdates?: Partial<
      NonNullable<TextField["dateConfig"]>["userEntered"]
    >,
    customFormat?: string,
    isAdvanced?: boolean,
    selectedTokens?: string[],
    newLanguage?: string,
  ) => {
    if (!draftField) return;
    const tf = draftField as TextField;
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
      selectedTokens !== undefined
        ? selectedTokens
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
        newFormat,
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

    const currentUserEntered = tf.dateConfig?.userEntered || {
      offsetUnits: "Disabled",
      minOffset: 0,
      maxOffset: 0,
      promptMessage: "",
      promptValue: "Default Value",
    };

    setDraftField({
      ...tf,
      content: newContent,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
      dateConfig: {
        format: newFormat,
        separator: newSep,
        dateToUse: "Coder Date",
        dateType: nextDateType,
        language:
          newLanguage !== undefined
            ? newLanguage
            : tf.dateConfig?.language || "English",
        calculationToUse: nextCalc,
        customFormat: nextCustom,
        isAdvanced: nextIsAdvanced,
        selectedTokens: nextTokens,
        userEntered: {
          ...currentUserEntered,
          ...userEnteredUpdates,
        },
      },
      variableConfig: {
        source: nextDateType === "Calculated Date" ? "EXPIRY" : "CLOCK",
        formatString: nextIsAdvanced ? nextCustom || newFormat : newFormat,
        offsetDays,
      },
    });
  };

  // Kiểm tra tính hợp lệ của trường
  const validateField = (): boolean => {
    if (!draftField) return false;
    const trimmed = draftField.name ? draftField.name.trim() : "";
    if (!trimmed) {
      toast.error("Tên trường (Field Name) không được để trống!");
      return false;
    }
    if (isFieldNameDuplicate(trimmed, draftField.id, existingFields)) {
      toast.error(
        `Tên trường "${trimmed}" đã tồn tại trong bản tin. Vui lòng nhập tên khác!`,
      );
      return false;
    }

    if (isCounter) {
      const tf = draftField as TextField;
      const cfg = tf.counterConfig || getDefaultCounterConfig();
      const res = validateCounterConfig(cfg);
      if (!res.valid) {
        toast.error(res.error || "Cấu hình Counter không hợp lệ!");
        return false;
      }
    }

    if (isPrice) {
      const tf = draftField as TextField;
      const cfg = tf.priceConfig || getDefaultPriceConfig();
      const res = validatePriceConfig(cfg);
      if (!res.valid) {
        toast.error(res.error || "Cấu hình Price không hợp lệ!");
        return false;
      }
    }

    if (isText) {
      const tf = draftField as TextField;
      if (
        tf.textCategory === "User Entered Text" &&
        tf.userEnteredConfig?.fixedLength
      ) {
        const maxChars = tf.userEnteredConfig.maxChars || 12;
        const currentLen = (tf.content || "").length;
        if (currentLen > maxChars) {
          toast.error(
            "Length of entered text exceeds maximum length for Default Text",
          );
          return false;
        }
      }
    }

    return true;
  };

  const getSanitizedField = (): CiffField | null => {
    if (!draftField) return null;
    let sanitized: CiffField = { ...draftField, name: draftField.name.trim() };
    if (isCounter) {
      const tf = sanitized as TextField;
      const cfg = tf.counterConfig || getDefaultCounterConfig();
      const initVal = formatCounterInitialValue(cfg);
      const isCij = isCijCoder(coderModel);
      const currentFont =
        tf.fontFace || (isCij ? "5 high International" : "Arial");
      const currentPtOrDots = isCij
        ? tf.fontSizeDots || 5
        : tf.fontSizePt || 11;
      const bounds = calculateFieldTextBounds(
        initVal,
        currentFont,
        currentPtOrDots,
        isCij,
        !!tf.bold,
        tf.widthPercentage || 100,
      );
      sanitized = {
        ...tf,
        content: initVal,
        defaultText: initVal,
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        ...(isCij ? { fontSizeDots: bounds.dots } : {}),
      } as TextField;
    } else if (isText) {
      const tf = sanitized as TextField;
      if (
        tf.textCategory === "User Entered Text" &&
        tf.userEnteredConfig?.fixedLength
      ) {
        const maxChars = tf.userEnteredConfig.maxChars || 12;
        const padded = (tf.content || "").padEnd(maxChars, " ");
        const isCij = isCijCoder(coderModel);
        const currentFont =
          tf.fontFace || (isCij ? "5 high International" : "Arial");
        const currentPtOrDots = isCij
          ? tf.fontSizeDots || 5
          : tf.fontSizePt || 11;
        const bounds = calculateFieldTextBounds(
          padded,
          currentFont,
          currentPtOrDots,
          isCij,
          !!tf.bold,
          tf.widthPercentage || 100,
        );
        sanitized = {
          ...tf,
          content: padded,
          defaultText: padded,
          widthMm: bounds.widthMm,
          heightMm: bounds.heightMm,
        } as TextField;
      }
    }
    return sanitized;
  };

  const handleApply = () => {
    if (!validateField()) return;
    const sanitized = getSanitizedField();
    if (!sanitized) return;
    setDraftField(sanitized);
    onSave(sanitized);
    toast.success(`Đã cập nhật thuộc tính: ${sanitized.name}`);
  };

  const handleOk = () => {
    if (!validateField()) return;
    const sanitized = getSanitizedField();
    if (!sanitized) return;
    onSave(sanitized);
    toast.success(`Đã cập nhật thuộc tính: ${sanitized.name}`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 pointer-events-none select-none text-[14px]">
      <div
        ref={modalRef}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: "50%", top: "50%", transform: "translate(-50%, -50%)" }
        }
        className="fixed pointer-events-auto bg-[#f0f0f0] border-2 border-white shadow-[0_12px_40px_rgba(0,0,0,0.35)] rounded-lg w-[520px] max-w-[95vw] overflow-hidden flex flex-col font-sans"
      >
        {/* Title Bar - Drag handle */}
        <div
          onMouseDown={handleTitleMouseDown}
          className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between cursor-move select-none active:cursor-grabbing"
        >
          <span className="font-semibold text-slate-800 text-[13px] pointer-events-none">
            {isPrice
              ? "Price Properties"
              : isCounter
                ? "Counter Properties"
                : isTime
                  ? "Time Properties"
                  : isDate
                    ? "Date Properties"
                    : isText
                      ? "Text Properties"
                      : isBarcode
                        ? isGs1Databar
                          ? "GS1 DataBar Expanded Properties"
                          : isPdf417
                            ? "PDF417 Properties"
                            : isItf
                              ? "ITF Properties"
                              : isEan128
                                ? "EAN128 Properties"
                                : isCode128
                                  ? "Code128 Properties"
                                  : "Barcode Properties"
                        : "Graphic Properties"}
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
            title="Đóng (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Tab Header */}
        <div className="flex border-b border-slate-300 bg-slate-200 px-2 pt-1 gap-1 text-[13px]">
          {isTextOrTime && (
            <>
              <button
                onClick={() => setActiveTab("text")}
                className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
                  activeTab === "text"
                    ? "bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]"
                    : "bg-slate-200 border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                {isCounter ? "Counter" : isTime ? "Time" : "Text"}
              </button>
              <button
                onClick={() => setActiveTab("font")}
                className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
                  activeTab === "font"
                    ? "bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]"
                    : "bg-slate-200 border-transparent text-slate-600 hover:text-slate-900"
                }`}
              >
                Font
              </button>
            </>
          )}

          {isBarcode && (
            <button
              onClick={() => setActiveTab("barcode")}
              className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
                activeTab === "barcode"
                  ? "bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]"
                  : "bg-slate-200 border-transparent text-slate-600 hover:text-slate-900"
              }`}
            >
              {isGs1Databar ? "GS1 DataBar Expanded" : isEan128 ? "EAN128" : isCode128 ? "Code128" : "Barcode"}
            </button>
          )}

          <button
            onClick={() => setActiveTab("general")}
            className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
              activeTab === "general"
                ? "bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]"
                : "bg-slate-200 border-transparent text-slate-600 hover:text-slate-900"
            }`}
          >
            General
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 bg-[#f8f9fa] min-h-[380px] max-h-[75vh] overflow-y-auto text-[13px] space-y-3">
          {/* PRICE PROPERTIES TAB */}
          {activeTab === "text" && isPrice && (
            <PricePropertiesTab
              field={draftField as TextField}
              onChange={(updated) => setDraftField(updated)}
              existingFields={existingFields}
              coderModel={coderModel}
            />
          )}

          {/* COUNTER PROPERTIES TAB */}
          {activeTab === "text" && isCounter && (
            <CounterPropertiesTab
              field={draftField as TextField}
              onChange={(updated) => setDraftField(updated)}
              existingFields={existingFields}
              coderModel={coderModel}
            />
          )}

          {/* TIME PROPERTIES TAB (Screenshots 1, 2, 3) */}
          {activeTab === "text" &&
            isTime &&
            (() => {
              const tf = draftField as TextField;
              const isAdvanced =
                !!tf.timeConfig?.isAdvanced ||
                tf.timeConfig?.format === "User Defined";
              const currentFormat = isAdvanced
                ? "User Defined"
                : tf.timeConfig?.format || "HH:mm";
              const currentSeparator = tf.timeConfig?.separator || "Colon(:)";
              const currentCustom = tf.timeConfig?.customFormat;
              const selectedTokens = tf.timeConfig?.selectedTokens;

              const previewText =
                isAdvanced && selectedTokens && selectedTokens.length > 0
                  ? formatTokens(selectedTokens, new Date())
                  : formatTime(
                      new Date(),
                      currentFormat === "User Defined"
                        ? currentCustom || "HH:mm"
                        : currentFormat,
                      currentSeparator,
                      currentCustom,
                    );

              return (
                <div className="space-y-4">
                  {/* Preview Box */}
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Preview
                    </span>
                    <div className="w-full bg-slate-100 border border-slate-300 p-2 font-mono text-[15px] font-bold text-slate-800 rounded min-h-[40px] flex items-center overflow-x-auto whitespace-nowrap shadow-inner">
                      {previewText}
                    </div>
                  </div>

                  {/* Format, Separator, Advanced Button */}
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <span className="text-slate-600 text-xs block mb-1">
                        Format
                      </span>
                      <select
                        value={
                          isAdvanced ? "User Defined" : currentFormat || "HH:mm"
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "User Defined") {
                            if (selectedTokens && selectedTokens.length > 0) {
                              updateTimeField(
                                "User Defined",
                                currentSeparator,
                                currentCustom,
                                undefined,
                                true,
                                selectedTokens,
                              );
                            } else {
                              setIsAdvancedTimeOpen(true);
                            }
                          } else {
                            updateTimeField(
                              val,
                              currentSeparator,
                              undefined,
                              undefined,
                              false,
                              undefined,
                            );
                          }
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono bg-white text-slate-800"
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

                    <div className="w-36">
                      <span
                        className={`text-xs block mb-1 ${isAdvanced ? "text-slate-400" : "text-slate-600"}`}
                      >
                        Separator
                      </span>
                      <select
                        disabled={isAdvanced}
                        value={currentSeparator}
                        onChange={(e) =>
                          updateTimeField(
                            isAdvanced ? "User Defined" : currentFormat,
                            e.target.value as TimeSeparatorType,
                            currentCustom,
                            undefined,
                            isAdvanced,
                            selectedTokens,
                          )
                        }
                        className={`w-full border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans ${
                          isAdvanced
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

                    <div>
                      <button
                        type="button"
                        onClick={() => setIsAdvancedTimeOpen(true)}
                        className="px-3 py-1.5 border border-slate-300 bg-white hover:bg-slate-50 active:bg-slate-200 text-slate-800 rounded text-xs font-medium shadow-sm transition-colors"
                      >
                        Advanced
                      </button>
                    </div>
                  </div>

                  {/* Time Type & Language */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">
                        Time Type
                      </span>
                      <select
                        disabled
                        value="Current Time"
                        className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 text-xs text-slate-700 cursor-not-allowed select-none"
                      >
                        <option value="Current Time">Current Time</option>
                      </select>
                    </div>
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">
                        Language
                      </span>
                      <select
                        disabled
                        value="English"
                        className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 text-xs text-slate-700 cursor-not-allowed select-none"
                      >
                        <option value="English">English</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculation to Use */}
                  <div>
                    <span className="text-slate-400 text-xs block mb-1">
                      Calculation to Use
                    </span>
                    <select
                      disabled
                      className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 text-xs text-slate-400 cursor-not-allowed select-none"
                    >
                      <option value=""></option>
                    </select>
                  </div>
                </div>
              );
            })()}

          {/* DATE PROPERTIES TAB (Screenshots 1 & 2) */}
          {activeTab === "text" &&
            isDate &&
            (() => {
              const tf = draftField as TextField;
              const isAdvanced =
                !!tf.dateConfig?.isAdvanced ||
                tf.dateConfig?.format === "User Defined";
              const currentFormat = isAdvanced
                ? "User Defined"
                : tf.dateConfig?.format || "dd MM yyyy";
              const currentSeparator = tf.dateConfig?.separator || "Space( )";
              const currentDateType = tf.dateConfig?.dateType || "Current Date";
              const currentLanguage = tf.dateConfig?.language || "English";
              const rawCalc =
                tf.dateConfig?.calculationToUse ||
                DEFAULT_CALCULATION_TEMPLATES[0].label;
              const currentCalc = rawCalc.replace(/^\+\s*/, "");
              const currentCustom = tf.dateConfig?.customFormat;
              const selectedTokens = tf.dateConfig?.selectedTokens;

              const isUserEntered = currentDateType === "User Entered Date";
              const isCalculated = currentDateType === "Calculated Date";

              const offsetDays = isCalculated
                ? getOffsetDaysForDateConfig(
                    tf.dateConfig,
                    calculationTemplates,
                  )
                : 0;

              const previewText =
                isAdvanced && selectedTokens && selectedTokens.length > 0
                  ? formatDateTokens(
                      selectedTokens,
                      new Date(Date.now() + offsetDays * 86400000),
                    )
                  : formatDate(
                      new Date(),
                      currentFormat === "User Defined"
                        ? currentCustom || "dd MM yyyy"
                        : currentFormat,
                      currentSeparator,
                      currentCustom,
                      offsetDays,
                    );

              const userConf = tf.dateConfig?.userEntered || {
                offsetUnits: "Disabled",
                minOffset: 0,
                maxOffset: 0,
                promptMessage: "",
                promptValue: "Default Value",
              };

              return (
                <div className="space-y-3.5">
                  {/* Preview Box */}
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Preview
                    </span>
                    <div className="w-full bg-slate-100 border border-slate-300 p-2 font-mono text-[15px] font-bold text-slate-800 rounded min-h-[40px] flex items-center overflow-x-auto whitespace-nowrap shadow-inner">
                      {previewText}
                    </div>
                  </div>

                  {/* Format, Separator, Advanced Button */}
                  <div className="flex items-end gap-3">
                    <div className="flex-1">
                      <span className="text-slate-600 text-xs block mb-1">
                        Date Format
                      </span>
                      <select
                        value={
                          isAdvanced
                            ? "User Defined"
                            : currentFormat || "dd MM yyyy"
                        }
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === "User Defined") {
                            if (selectedTokens && selectedTokens.length > 0) {
                              updateDateField(
                                "User Defined",
                                currentSeparator,
                                currentDateType,
                                currentCalc,
                                undefined,
                                currentCustom,
                                true,
                                selectedTokens,
                              );
                            } else {
                              setIsAdvancedDateOpen(true);
                            }
                          } else {
                            updateDateField(
                              val,
                              currentSeparator,
                              currentDateType,
                              currentCalc,
                              undefined,
                              undefined,
                              false,
                              undefined,
                            );
                          }
                        }}
                        className="w-full border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono bg-white text-slate-800"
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

                    <div className="w-36">
                      <span
                        className={`text-xs block mb-1 ${isAdvanced ? "text-slate-400" : "text-slate-600"}`}
                      >
                        Separator
                      </span>
                      <select
                        disabled={isAdvanced}
                        value={currentSeparator}
                        onChange={(e) =>
                          updateDateField(
                            currentFormat,
                            e.target.value as DateSeparatorType,
                            currentDateType,
                            currentCalc,
                            undefined,
                            undefined,
                            false,
                            undefined,
                          )
                        }
                        className={`w-full border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono ${
                          isAdvanced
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

                    <button
                      type="button"
                      onClick={() => setIsAdvancedDateOpen(true)}
                      className="px-3 py-1.5 text-xs bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded text-slate-700 font-medium transition-colors shadow-sm whitespace-nowrap h-[31px]"
                    >
                      <u>A</u>dvanced
                    </button>
                  </div>

                  {/* Date Type & Language */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">
                        Date Type
                      </span>
                      <select
                        value={currentDateType}
                        onChange={(e) =>
                          updateDateField(
                            currentFormat,
                            currentSeparator,
                            e.target.value as DateFieldType,
                            currentCalc,
                          )
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="Current Date">Current Date</option>
                        <option value="User Entered Date">
                          User Entered Date
                        </option>
                        <option value="Calculated Date">Calculated Date</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-slate-600 text-xs block mb-1">
                        Language
                      </span>
                      <select
                        value={currentLanguage}
                        onChange={(e) =>
                          updateDateField(
                            currentFormat,
                            currentSeparator,
                            currentDateType,
                            currentCalc,
                            undefined,
                            currentCustom,
                            isAdvanced,
                            selectedTokens,
                            e.target.value,
                          )
                        }
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      >
                        <option value="English">English</option>
                        <option value="Vietnamese">Vietnamese</option>
                      </select>
                    </div>
                  </div>

                  {/* Calculation to Use & Calc Manager */}
                  <div>
                    <span
                      className={`text-xs block mb-1 font-medium ${isCalculated ? "text-slate-700" : "text-slate-400"}`}
                    >
                      Calculation to Use
                    </span>
                    <div className="flex items-center gap-2">
                      <select
                        disabled={!isCalculated}
                        value={currentCalc}
                        onChange={(e) =>
                          updateDateField(
                            currentFormat,
                            currentSeparator,
                            currentDateType,
                            e.target.value,
                          )
                        }
                        className={`flex-1 border border-slate-300 rounded px-2 py-1.5 text-xs focus:outline-none ${
                          isCalculated
                            ? "bg-white text-slate-800 focus:ring-1 focus:ring-blue-500"
                            : "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                        }`}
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
                        disabled={!isCalculated}
                        onClick={() => setIsCalcManagerOpen(true)}
                        className={`px-3 py-1.5 text-xs rounded border border-slate-300 font-medium transition-colors whitespace-nowrap ${
                          isCalculated
                            ? "bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-sm"
                            : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed select-none"
                        }`}
                      >
                        Calc <u>M</u>anager
                      </button>
                    </div>
                  </div>

                  {/* User Entered Date Section */}
                  <div
                    className={`border rounded p-3 space-y-3 transition-opacity ${
                      isUserEntered
                        ? "border-slate-300 bg-white"
                        : "border-slate-200 bg-slate-50/70 opacity-60"
                    }`}
                  >
                    <span
                      className={`text-xs font-semibold block ${isUserEntered ? "text-slate-700" : "text-slate-400"}`}
                    >
                      User Entered Date
                    </span>

                    {/* Minimum Offset Units */}
                    <div>
                      <span
                        className={`text-xs block mb-1 ${isUserEntered ? "text-slate-600" : "text-slate-400"}`}
                      >
                        Minimum Offset Units
                      </span>
                      <select
                        disabled={!isUserEntered}
                        value={userConf.offsetUnits || "Disabled"}
                        onChange={(e) =>
                          updateDateField(
                            currentFormat,
                            currentSeparator,
                            currentDateType,
                            currentCalc,
                            { offsetUnits: e.target.value as DateOffsetUnit },
                          )
                        }
                        className={`w-full border border-slate-300 rounded px-2 py-1 text-xs focus:outline-none ${
                          isUserEntered
                            ? "bg-white text-slate-800 focus:ring-1 focus:ring-blue-500"
                            : "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                        }`}
                      >
                        <option value="Disabled">Disabled</option>
                        <option value="Days">Days</option>
                        <option value="Weeks">Weeks</option>
                        <option value="Months">Months</option>
                        <option value="Years">Years</option>
                      </select>
                    </div>

                    {/* Minimum & Maximum Offset */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <span
                          className={`text-xs block mb-1 ${isUserEntered ? "text-slate-600" : "text-slate-400"}`}
                        >
                          Minimum Offset
                        </span>
                        <input
                          type="number"
                          disabled={!isUserEntered}
                          value={userConf.minOffset ?? 0}
                          onChange={(e) =>
                            updateDateField(
                              currentFormat,
                              currentSeparator,
                              currentDateType,
                              currentCalc,
                              { minOffset: parseInt(e.target.value, 10) || 0 },
                            )
                          }
                          className={`w-full border border-slate-300 rounded px-2 py-1 text-xs font-mono ${
                            isUserEntered
                              ? "bg-white text-slate-800 focus:ring-1 focus:ring-blue-500"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                          }`}
                        />
                      </div>

                      <div>
                        <span
                          className={`text-xs block mb-1 ${isUserEntered ? "text-slate-600" : "text-slate-400"}`}
                        >
                          Maximum Offset
                        </span>
                        <input
                          type="number"
                          disabled={!isUserEntered}
                          value={userConf.maxOffset ?? 0}
                          onChange={(e) =>
                            updateDateField(
                              currentFormat,
                              currentSeparator,
                              currentDateType,
                              currentCalc,
                              { maxOffset: parseInt(e.target.value, 10) || 0 },
                            )
                          }
                          className={`w-full border border-slate-300 rounded px-2 py-1 text-xs font-mono ${
                            isUserEntered
                              ? "bg-white text-slate-800 focus:ring-1 focus:ring-blue-500"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                          }`}
                        />
                      </div>
                    </div>

                    {/* Prompt Message */}
                    <div>
                      <span
                        className={`text-xs block mb-1 ${isUserEntered ? "text-slate-600" : "text-slate-400"}`}
                      >
                        Prompt Message
                      </span>
                      <input
                        type="text"
                        disabled={!isUserEntered}
                        value={userConf.promptMessage || ""}
                        placeholder="Nhập thông báo nhắc nhở khi nhập ngày trên máy in..."
                        onChange={(e) =>
                          updateDateField(
                            currentFormat,
                            currentSeparator,
                            currentDateType,
                            currentCalc,
                            { promptMessage: e.target.value },
                          )
                        }
                        className={`w-full border border-slate-300 rounded px-2 py-1 text-xs ${
                          isUserEntered
                            ? "bg-white text-slate-800 focus:ring-1 focus:ring-blue-500"
                            : "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                        }`}
                      />
                    </div>

                    {/* Radio Prompt Value */}
                    <div className="flex items-center gap-6 pt-1">
                      <label
                        className={`flex items-center gap-1.5 text-xs ${
                          isUserEntered
                            ? "cursor-pointer text-slate-700"
                            : "cursor-not-allowed text-slate-400 select-none"
                        }`}
                      >
                        <input
                          type="radio"
                          disabled={!isUserEntered}
                          name="datePromptValue"
                          value="Default Value"
                          checked={
                            (userConf.promptValue || "Default Value") ===
                            "Default Value"
                          }
                          onChange={() =>
                            updateDateField(
                              currentFormat,
                              currentSeparator,
                              currentDateType,
                              currentCalc,
                              { promptValue: "Default Value" },
                            )
                          }
                          className="w-3.5 h-3.5 text-blue-600"
                        />
                        <span>
                          <u>D</u>efault Value
                        </span>
                      </label>

                      <label
                        className={`flex items-center gap-1.5 text-xs ${
                          isUserEntered
                            ? "cursor-pointer text-slate-700"
                            : "cursor-not-allowed text-slate-400 select-none"
                        }`}
                      >
                        <input
                          type="radio"
                          disabled={!isUserEntered}
                          name="datePromptValue"
                          value="Last Value"
                          checked={userConf.promptValue === "Last Value"}
                          onChange={() =>
                            updateDateField(
                              currentFormat,
                              currentSeparator,
                              currentDateType,
                              currentCalc,
                              { promptValue: "Last Value" },
                            )
                          }
                          className="w-3.5 h-3.5 text-blue-600"
                        />
                        <span>
                          <u>L</u>ast Value
                        </span>
                      </label>

                      <label
                        className={`flex items-center gap-1.5 text-xs ${
                          isUserEntered
                            ? "cursor-pointer text-slate-700"
                            : "cursor-not-allowed text-slate-400 select-none"
                        }`}
                      >
                        <input
                          type="radio"
                          disabled={!isUserEntered}
                          name="datePromptValue"
                          value="Blank"
                          checked={userConf.promptValue === "Blank"}
                          onChange={() =>
                            updateDateField(
                              currentFormat,
                              currentSeparator,
                              currentDateType,
                              currentCalc,
                              { promptValue: "Blank" },
                            )
                          }
                          className="w-3.5 h-3.5 text-blue-600"
                        />
                        <span>
                          <u>B</u>lank
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              );
            })()}

          {/* TEXT TAB (Screenshot 7_1) */}
          {activeTab === "text" &&
            isText &&
            (() => {
              const tf = draftField as TextField;
              const currentCategory: TextCategoryType =
                tf.textCategory ||
                (tf.type === "TEXT_FIXED" ? "Fixed Text" : "User Entered Text");
              const isUserEntered = currentCategory === "User Entered Text";
              const isMerge = currentCategory === "Merge Field";

              const userConf = tf.userEnteredConfig || {
                charactersAllowed: "Any Characters",
                promptMessage: "",
                promptValue: "Default Value",
                promptAtCoder: true,
              };

              return (
                <div className="space-y-3">
                  {/* Preview */}
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Preview
                    </span>
                    <div className="w-full bg-slate-100 border border-slate-300 p-2 font-mono text-[14px] text-slate-800 rounded min-h-[36px] flex items-center overflow-x-auto whitespace-nowrap">
                      {tf.content}
                    </div>
                  </div>

                  {/* Type & Maximum Number of Characters */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">
                        Type
                      </span>
                      <select
                        value={currentCategory}
                        onChange={(e) => {
                          const nextCat = e.target.value as TextCategoryType;
                          const nextType =
                            nextCat === "Fixed Text"
                              ? "TEXT_FIXED"
                              : "TEXT_VARIABLE";
                          let nextContent = tf.content;
                          let mergeConf = tf.mergeConfig;

                          if (nextCat === "Merge Field") {
                            mergeConf = tf.mergeConfig || {
                              sourceFieldIds: [],
                            };
                            nextContent = evaluateMergeField(
                              {
                                ...tf,
                                textCategory: nextCat,
                                mergeConfig: mergeConf,
                              },
                              existingFields,
                            );
                          } else if (nextCat === "User Entered Text") {
                            if (!tf.userEnteredConfig) {
                              tf.userEnteredConfig = {
                                charactersAllowed: "Any Characters",
                                promptMessage: "",
                                promptValue: "Default Value",
                                promptAtCoder: true,
                              };
                            }
                          }

                          const isCij = isCijCoder(coderModel);
                          const currentFont =
                            tf.fontFace ||
                            (isCij ? "5 high International" : "Arial");
                          const currentPtOrDots = isCij
                            ? tf.fontSizeDots || 5
                            : tf.fontSizePt || 11;
                          const bounds = calculateFieldTextBounds(
                            nextContent,
                            currentFont,
                            currentPtOrDots,
                            isCij,
                            !!tf.bold,
                          );

                          setDraftField({
                            ...tf,
                            type: nextType,
                            textCategory: nextCat,
                            content: nextContent,
                            defaultText: tf.defaultText || tf.content,
                            mergeConfig: mergeConf,
                            widthMm: bounds.widthMm,
                            heightMm: bounds.heightMm,
                            ...(isCij ? { fontSizeDots: bounds.dots } : {}),
                          });
                        }}
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none"
                      >
                        <option value="Fixed Text">Fixed Text</option>
                        <option value="User Entered Text">
                          User Entered Text
                        </option>
                        <option value="Merge Field">Merge Field</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-slate-600 text-xs block mb-1">
                        Maximum Number of Characters
                      </span>
                      <div className="flex items-center gap-2.5">
                        <input
                          type="number"
                          min="1"
                          max="256"
                          disabled={!isUserEntered || !userConf.fixedLength}
                          value={userConf.maxChars ?? tf.content?.length ?? 12}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10) || 1;
                            const isCij = isCijCoder(coderModel);
                            const currentContent = tf.content || "DefaultText";
                            const padded = currentContent.padEnd(val, " ");
                            const currentFont =
                              tf.fontFace ||
                              (isCij ? "5 high International" : "Arial");
                            const currentPtOrDots = isCij
                              ? tf.fontSizeDots || 5
                              : tf.fontSizePt || 11;
                            const bounds = calculateFieldTextBounds(
                              padded,
                              currentFont,
                              currentPtOrDots,
                              isCij,
                              !!tf.bold,
                              tf.widthPercentage || 100,
                            );
                            setDraftField({
                              ...tf,
                              widthMm: bounds.widthMm,
                              heightMm: bounds.heightMm,
                              userEnteredConfig: {
                                ...userConf,
                                maxChars: val,
                              },
                            });
                          }}
                          className={`w-16 border border-slate-300 rounded px-2 py-1 text-xs font-mono focus:outline-none ${
                            !isUserEntered || !userConf.fixedLength
                              ? "bg-slate-100 text-slate-400 cursor-not-allowed select-none"
                              : "bg-white text-slate-800"
                          }`}
                        />
                        <label
                          className={`flex items-center gap-1.5 text-[13px] font-normal select-none ${
                            !isUserEntered
                              ? "text-slate-400 cursor-not-allowed"
                              : "text-slate-700 cursor-pointer"
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={!isUserEntered}
                            checked={!!userConf.fixedLength}
                            onChange={(e) => {
                              const checked = e.target.checked;
                              const maxChars =
                                userConf.maxChars || tf.content?.length || 6;
                              const isCij = isCijCoder(coderModel);
                              const currentContent =
                                tf.content || "DefaultText";
                              const textToMeasure = checked
                                ? currentContent.padEnd(maxChars, " ")
                                : currentContent;
                              const currentFont =
                                tf.fontFace ||
                                (isCij ? "5 high International" : "Arial");
                              const currentPtOrDots = isCij
                                ? tf.fontSizeDots || 5
                                : tf.fontSizePt || 11;
                              const bounds = calculateFieldTextBounds(
                                textToMeasure,
                                currentFont,
                                currentPtOrDots,
                                isCij,
                                !!tf.bold,
                                tf.widthPercentage || 100,
                              );
                              setDraftField({
                                ...tf,
                                widthMm: bounds.widthMm,
                                heightMm: bounds.heightMm,
                                userEnteredConfig: {
                                  ...userConf,
                                  fixedLength: checked,
                                  maxChars,
                                },
                              });
                            }}
                            className="w-4 h-4 text-blue-600 rounded border-slate-300 cursor-pointer disabled:cursor-not-allowed"
                          />
                          <span>Fixed Length</span>
                        </label>
                      </div>
                    </div>
                  </div>

                  {/* Default Text */}
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Default Text
                    </span>
                    <div className="flex flex-col gap-1">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          disabled={isMerge}
                          value={tf.content}
                          onChange={(e) => {
                            const newContent = e.target.value;
                            const isCij = isCijCoder(coderModel);
                            const currentFont =
                              tf.fontFace ||
                              (isCij ? "5 high International" : "Arial");
                            const currentPtOrDots = isCij
                              ? tf.fontSizeDots || 5
                              : tf.fontSizePt || 11;
                            const textToMeasure =
                              isUserEntered &&
                              userConf.fixedLength &&
                              userConf.maxChars
                                ? newContent.padEnd(userConf.maxChars, " ")
                                : newContent;
                            const bounds = calculateFieldTextBounds(
                              textToMeasure,
                              currentFont,
                              currentPtOrDots,
                              isCij,
                              !!tf.bold,
                              tf.widthPercentage || 100,
                            );
                            setDraftField({
                              ...tf,
                              content: newContent,
                              defaultText: newContent,
                              widthMm: bounds.widthMm,
                              heightMm: bounds.heightMm,
                              ...(isCij ? { fontSizeDots: bounds.dots } : {}),
                            } as TextField);
                          }}
                          className={`flex-1 border rounded px-2.5 py-1 text-xs font-mono text-slate-800 focus:outline-none ${
                            isMerge
                              ? "bg-slate-100 cursor-not-allowed opacity-80 border-slate-300"
                              : isUserEntered &&
                                  userConf.fixedLength &&
                                  (tf.content?.length || 0) >
                                    (userConf.maxChars || 0)
                                ? "border-red-500 focus:ring-1 focus:ring-red-500 bg-red-50/30"
                                : "bg-white border-slate-300 focus:ring-1 focus:ring-blue-500"
                          }`}
                        />
                        {isMerge && (
                          <button
                            type="button"
                            onClick={() => setIsMergerOpen(true)}
                            className="px-4 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-300 rounded text-xs text-slate-800 font-medium shadow-sm transition-colors whitespace-nowrap"
                          >
                            Merge...
                          </button>
                        )}
                      </div>
                      {isUserEntered &&
                        userConf.fixedLength &&
                        (tf.content?.length || 0) >
                          (userConf.maxChars || 0) && (
                          <span className="text-[11px] text-red-600 font-medium">
                            Length of entered text ({(tf.content || "").length})
                            exceeds maximum length ({userConf.maxChars})
                          </span>
                        )}
                    </div>
                  </div>

                  {/* User Entered Data Section */}
                  <div
                    className={
                      !isUserEntered
                        ? "opacity-40 pointer-events-none select-none"
                        : ""
                    }
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="font-medium text-slate-700 text-xs">
                        User Entered Data
                      </span>
                      <div className="flex-1 h-px bg-slate-300" />
                    </div>
                    <div className="pl-2 space-y-2.5">
                      <div className="flex items-center gap-3">
                        <span className="text-xs text-slate-600 w-32">
                          Characters Allowed:
                        </span>
                        <select
                          disabled={!isUserEntered}
                          value={userConf.charactersAllowed || "Any Characters"}
                          onChange={(e) => {
                            setDraftField({
                              ...tf,
                              userEnteredConfig: {
                                ...userConf,
                                charactersAllowed: e.target.value as any,
                              },
                            });
                          }}
                          className="bg-white border border-slate-300 rounded px-2 py-0.5 text-xs text-slate-800"
                        >
                          <option value="Any Characters">Any Characters</option>
                          <option value="Numeric Only">Numeric Only</option>
                          <option value="Alphanumeric Only">
                            Alphanumeric Only
                          </option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1">
                        <span className="text-xs text-slate-600">
                          Prompt Message:
                        </span>
                        <input
                          type="text"
                          disabled={!isUserEntered}
                          placeholder="Câu nhắc nhở trên máy in..."
                          value={userConf.promptMessage || ""}
                          onChange={(e) => {
                            setDraftField({
                              ...tf,
                              userEnteredConfig: {
                                ...userConf,
                                promptMessage: e.target.value,
                              },
                            });
                          }}
                          className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs"
                        />
                      </div>

                      {/* Prompt Value Radios */}
                      <div>
                        <span className="text-xs text-slate-600 block mb-1">
                          Prompt Value:
                        </span>
                        <div className="flex items-center gap-5 text-xs text-slate-700">
                          {(
                            [
                              "Default Value",
                              "Blank",
                              "Last Value",
                            ] as PromptValueType[]
                          ).map((val) => (
                            <label
                              key={val}
                              className="flex items-center gap-1.5 cursor-pointer"
                            >
                              <input
                                type="radio"
                                name="promptValue"
                                disabled={!isUserEntered}
                                checked={
                                  (userConf.promptValue || "Default Value") ===
                                  val
                                }
                                onChange={() => {
                                  setDraftField({
                                    ...tf,
                                    userEnteredConfig: {
                                      ...userConf,
                                      promptValue: val,
                                    },
                                  });
                                }}
                                className="text-blue-600 focus:ring-0"
                              />
                              <span>{val}</span>
                            </label>
                          ))}
                        </div>
                      </div>

                      <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                        <input
                          type="checkbox"
                          disabled={!isUserEntered}
                          checked={userConf.promptAtCoder !== false}
                          onChange={(e) => {
                            setDraftField({
                              ...tf,
                              userEnteredConfig: {
                                ...userConf,
                                promptAtCoder: e.target.checked,
                              },
                            });
                          }}
                          className="w-3.5 h-3.5 text-blue-600 rounded"
                        />
                        Prompt at Coder
                      </label>
                    </div>
                  </div>
                </div>
              );
            })()}

          {/* FONT TAB (Screenshot 7_2 & Screenshot 4) */}
          {activeTab === "font" && isTextOrTime && (
            <div className="space-y-4">
              <div>
                <span className="text-slate-600 text-xs block mb-1">
                  Preview
                </span>
                <div className="w-full bg-slate-100 border border-slate-300 p-2 min-h-[44px] flex items-center justify-center overflow-hidden">
                  <span
                    style={{
                      fontFamily: (draftField as TextField).fontFace || "Arial",
                      fontWeight: (draftField as TextField).bold
                        ? "bold"
                        : "normal",
                      transform:
                        (draftField as TextField).widthPercentage &&
                        (draftField as TextField).widthPercentage !== 100
                          ? `scaleX(${((draftField as TextField).widthPercentage || 100) / 100})`
                          : undefined,
                      display: "inline-block",
                    }}
                    className="text-[20px] text-slate-800 font-sans tracking-wide"
                  >
                    AaBbCc
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-600 text-xs block mb-1">
                    Font Name
                  </span>
                  <select
                    value={
                      (draftField as TextField).fontFace ||
                      (isCijCoder(coderModel)
                        ? "5 high International"
                        : "Arial")
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      const isCij = isCijCoder(coderModel);
                      const currentContent =
                        (draftField as TextField).content || "DefaultText";
                      const currentPtOrDots = isCij
                        ? (draftField as TextField).fontSizeDots || 5
                        : (draftField as TextField).fontSizePt || 11;
                      const widthPct =
                        (draftField as TextField).widthPercentage || 100;
                      const bounds = calculateFieldTextBounds(
                        currentContent,
                        val,
                        currentPtOrDots,
                        isCij,
                        !!(draftField as TextField).bold,
                        widthPct,
                      );
                      setDraftField({
                        ...draftField,
                        fontFace: val,
                        widthMm: bounds.widthMm,
                        heightMm: bounds.heightMm,
                        ...(isCij ? { fontSizeDots: bounds.dots } : {}),
                      } as TextField);
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none"
                  >
                    {isCijCoder(coderModel)
                      ? CIJ_FONTS.map((f) => (
                          <option key={f.name} value={f.name}>
                            {f.name}
                          </option>
                        ))
                      : (() => {
                          const currentFace = (draftField as TextField)
                            .fontFace;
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
                </div>

                {isCijCoder(coderModel) ? (
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Font Size
                    </span>
                    <input
                      type="text"
                      disabled
                      value={
                        (draftField as TextField).fontSizeDots ||
                        getCijFontByName((draftField as TextField).fontFace)
                          .dots
                      }
                      className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 text-xs font-mono font-bold text-slate-700 cursor-not-allowed"
                    />
                  </div>
                ) : (
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Font Size
                    </span>
                    <input
                      type="number"
                      step="1"
                      min="1"
                      max="144"
                      value={
                        (draftField as TextField).fontSizePt ||
                        (draftField as TextField).pitch ||
                        11
                      }
                      onChange={(e) => {
                        const pt = parseFloat(e.target.value) || 1;
                        const currentContent =
                          (draftField as TextField).content || "DefaultText";
                        const currentFont =
                          (draftField as TextField).fontFace || "Arial";
                        const widthPct =
                          (draftField as TextField).widthPercentage || 100;
                        const bounds = calculateFieldTextBounds(
                          currentContent,
                          currentFont,
                          pt,
                          false,
                          !!(draftField as TextField).bold,
                          widthPct,
                        );
                        setDraftField({
                          ...draftField,
                          fontSizePt: pt,
                          pitch: pt,
                          widthMm: bounds.widthMm,
                          heightMm: bounds.heightMm,
                        } as TextField);
                      }}
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">
                    Magnification
                  </span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="grid grid-cols-2 gap-4 pl-2">
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">
                      Width Percentage
                    </span>
                    <input
                      type="number"
                      min="10"
                      max="1000"
                      step="5"
                      value={(draftField as TextField).widthPercentage ?? 100}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10) || 100;
                        const isCij = isCijCoder(coderModel);
                        const currentContent =
                          (draftField as TextField).content || "DefaultText";
                        const currentFont =
                          (draftField as TextField).fontFace ||
                          (isCij ? "5 high International" : "Arial");
                        const currentPtOrDots = isCij
                          ? (draftField as TextField).fontSizeDots || 5
                          : (draftField as TextField).fontSizePt || 11;
                        const bounds = calculateFieldTextBounds(
                          currentContent,
                          currentFont,
                          currentPtOrDots,
                          isCij,
                          !!(draftField as TextField).bold,
                          val,
                        );
                        setDraftField({
                          ...draftField,
                          widthPercentage: val,
                          widthMm: bounds.widthMm,
                          heightMm: bounds.heightMm,
                        } as TextField);
                      }}
                      className="w-24 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-mono text-slate-800 focus:outline-none"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">
                      Height Percentage
                    </span>
                    <input
                      type="number"
                      disabled
                      value={100}
                      className="w-24 bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-xs font-mono text-slate-500 cursor-not-allowed select-none"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">
                    Features
                  </span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="space-y-1.5 pl-2">
                  <label
                    className={`flex items-center gap-1.5 cursor-pointer text-xs ${isCijCoder(coderModel) ? "text-slate-400" : "text-slate-700"}`}
                  >
                    <input
                      type="checkbox"
                      disabled={isCijCoder(coderModel)}
                      checked={
                        !isCijCoder(coderModel) &&
                        (draftField as TextField).bold
                      }
                      onChange={(e) => {
                        const newBold = e.target.checked;
                        const isCij = isCijCoder(coderModel);
                        const currentContent =
                          (draftField as TextField).content || "DefaultText";
                        const currentFont =
                          (draftField as TextField).fontFace || "Arial";
                        const currentPt =
                          (draftField as TextField).fontSizePt || 11;
                        const widthPct =
                          (draftField as TextField).widthPercentage || 100;
                        const bounds = calculateFieldTextBounds(
                          currentContent,
                          currentFont,
                          currentPt,
                          isCij,
                          newBold,
                          widthPct,
                        );
                        setDraftField({
                          ...draftField,
                          bold: newBold,
                          widthMm: bounds.widthMm,
                          heightMm: bounds.heightMm,
                        } as TextField);
                      }}
                      className="w-3.5 h-3.5 text-blue-600 rounded"
                    />
                    Bold{" "}
                    {isCijCoder(coderModel) && (
                      <span className="text-[11px] text-slate-400">
                        (Không áp dụng cho máy CIJ)
                      </span>
                    )}
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* BARCODE TAB */}
          {activeTab === "barcode" && isBarcode && (
            isGs1Databar ? (
              <Gs1DatabarPropertiesTab
                field={draftField as BarcodeField}
                onChange={(updated) => setDraftField(updated)}
                existingFields={existingFields}
              />
            ) : isPdf417 ? (
              <Pdf417PropertiesTab
                field={draftField as BarcodeField}
                onChange={(updated) => setDraftField(updated)}
                existingFields={existingFields}
                onOpenMerger={() => setIsMergerOpen(true)}
              />
            ) : isItf ? (
              <ItfPropertiesTab
                field={draftField as BarcodeField}
                onChange={(updated) => setDraftField(updated)}
                existingFields={existingFields}
                onOpenMerger={() => setIsMergerOpen(true)}
                coderModel={coderModel}
              />
            ) : isEan128 ? (
              <Ean128PropertiesTab
                field={draftField as BarcodeField}
                onChange={(updated) => setDraftField(updated)}
                existingFields={existingFields}
                coderModel={coderModel}
              />
            ) : isCode128 ? (
              <Code128PropertiesTab
                field={draftField as BarcodeField}
                onChange={(updated) => setDraftField(updated)}
                existingFields={existingFields}
                onOpenMerger={() => setIsMergerOpen(true)}
                coderModel={coderModel}
              />
            ) : (
              <div className="space-y-3">
                <div>
                  <span className="text-slate-600 text-xs block mb-1">
                    Dữ liệu mã vạch (Data Content)
                  </span>
                  <input
                    type="text"
                    value={(draftField as BarcodeField).dataContent}
                    onChange={(e) =>
                      setDraftField({
                        ...draftField,
                        dataContent: e.target.value,
                      } as BarcodeField)
                    }
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800"
                  />
                </div>

                <div>
                  <span className="text-slate-600 text-xs block mb-1">
                    Loại mã vạch (Symbology)
                  </span>
                  <select
                    value={(draftField as BarcodeField).symbology}
                    onChange={(e) =>
                      setDraftField({
                        ...draftField,
                        symbology: e.target.value as any,
                      } as BarcodeField)
                    }
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800"
                  >
                    <option value="Code128">Code 128 (GS1-128)</option>
                    <option value="EAN13">EAN-13 (Bán lẻ GTIN-13)</option>
                    <option value="EAN8">EAN-8</option>
                    <option value="UPCA">UPC-A</option>
                    <option value="Code39">Code 39</option>
                    <option value="ITF">ITF-14 (Thùng carton)</option>
                    <option value="DataMatrix">
                      GS1 DataMatrix (2D Dược phẩm)
                    </option>
                    <option value="QR">QR Code</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Độ phóng đại (Mag)
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      value={(draftField as BarcodeField).mag || 2}
                      onChange={(e) =>
                        setDraftField({
                          ...draftField,
                          mag: parseInt(e.target.value) || 2,
                        } as BarcodeField)
                      }
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">
                      Chiều cao vạch (Dots)
                    </span>
                    <input
                      type="number"
                      value={(draftField as BarcodeField).barHeightDots || 50}
                      onChange={(e) =>
                        setDraftField({
                          ...draftField,
                          barHeightDots: parseInt(e.target.value) || 50,
                        } as BarcodeField)
                      }
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700 pt-1">
                  <input
                    type="checkbox"
                    checked={(draftField as BarcodeField).humanReadable}
                    onChange={(e) =>
                      setDraftField({
                        ...draftField,
                        humanReadable: e.target.checked,
                      } as BarcodeField)
                    }
                    className="w-3.5 h-3.5 text-blue-600 rounded"
                  />
                  In dòng số người đọc được (Human Readable text)
                </label>
              </div>
            )
          )}

          {/* GENERAL TAB (Screenshot 7_3) */}
          {activeTab === "general" && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">
                    Field Name
                  </span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <input
                  type="text"
                  value={draftField.name}
                  onChange={(e) =>
                    setDraftField({ ...draftField, name: e.target.value })
                  }
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">
                    Position and Size
                  </span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="grid grid-cols-2 gap-3 pl-2">
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">
                      X Position (mm)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      value={draftField.xMm}
                      readOnly={isCij}
                      disabled={isCij}
                      onChange={(e) =>
                        setDraftField({
                          ...draftField,
                          xMm: parseFloat(e.target.value) || 0,
                        })
                      }
                      className={`w-full border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold ${
                        isCij
                          ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                          : "bg-white"
                      }`}
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">
                      Y Position (mm)
                    </span>
                    <input
                      type="number"
                      step="0.1"
                      value={draftField.yMm}
                      readOnly={isCij}
                      disabled={isCij}
                      onChange={(e) =>
                        setDraftField({
                          ...draftField,
                          yMm: parseFloat(e.target.value) || 0,
                        })
                      }
                      className={`w-full border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold ${
                        isCij
                          ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                          : "bg-white"
                      }`}
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">
                      Width (mm)
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      value={draftField.widthMm}
                      readOnly={isCij || isTextOrTime || isBarcode}
                      disabled={isCij || isTextOrTime || isBarcode}
                      onChange={(e) =>
                        setDraftField({
                          ...draftField,
                          widthMm: parseFloat(e.target.value) || 1,
                        })
                      }
                      className={`w-full border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold ${
                        isCij || isTextOrTime || isBarcode
                          ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                          : "bg-white"
                      }`}
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">
                      Height (mm)
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      value={draftField.heightMm}
                      readOnly={isCij || isTextOrTime || isBarcode}
                      disabled={isCij || isTextOrTime || isBarcode}
                      onChange={(e) =>
                        setDraftField({
                          ...draftField,
                          heightMm: parseFloat(e.target.value) || 1,
                        })
                      }
                      className={`w-full border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold ${
                        isCij || isTextOrTime || isBarcode
                          ? "bg-slate-100 text-slate-500 cursor-not-allowed"
                          : "bg-white"
                      }`}
                    />
                  </div>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-600 block mb-1 font-medium">
                  Orientation (Degrees)
                </span>
                <select
                  value={draftField.rotation}
                  onChange={(e) =>
                    setDraftField({
                      ...draftField,
                      rotation: parseInt(e.target.value) as any,
                    })
                  }
                  className="w-32 bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800"
                >
                  <option value={0}>0</option>
                  <option value={90}>90</option>
                  <option value={180}>180</option>
                  <option value={270}>270</option>
                </select>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">
                    Features
                  </span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="space-y-2 pl-2">
                  <div className="flex items-center gap-6">
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                      <input
                        type="radio"
                        name="printedStatus"
                        checked={!draftField.nonPrinted}
                        onChange={() =>
                          setDraftField({ ...draftField, nonPrinted: false })
                        }
                        className="w-3.5 h-3.5 text-blue-600"
                      />
                      Printed
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                      <input
                        type="radio"
                        name="printedStatus"
                        checked={!!draftField.nonPrinted}
                        onChange={() =>
                          setDraftField({ ...draftField, nonPrinted: true })
                        }
                        className="w-3.5 h-3.5 text-blue-600"
                      />
                      Non-Printed
                    </label>
                  </div>

                  <div className="space-y-1.5 pt-0.5">
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={draftField.inverse}
                        onChange={(e) =>
                          setDraftField({
                            ...draftField,
                            inverse: e.target.checked,
                          })
                        }
                        className="w-3.5 h-3.5 text-blue-600 rounded"
                      />
                      Field Inverse
                    </label>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dialog Actions */}
        <div className="flex justify-end gap-2 p-3 border-t border-slate-300 bg-[#f0f0f0]">
          <button
            onClick={handleOk}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            OK
          </button>
          <button
            onClick={onClose}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            Apply
          </button>
        </div>
      </div>

      {/* Field Merger Modal */}
      <FieldMergerModal
        isOpen={isMergerOpen}
        currentFieldId={draftField.id}
        initialSourceIds={
          (draftField as TextField).mergeConfig?.sourceFieldIds || []
        }
        allFields={existingFields}
        onClose={() => setIsMergerOpen(false)}
        onConfirm={(selectedSourceIds) => {
          const newMergeConfig = { sourceFieldIds: selectedSourceIds };
          if (draftField.type === "BARCODE") {
            const bf = draftField as BarcodeField;
            const evaluated = evaluateMergeField(
              { ...bf, textCategory: "Merge Field" as any, mergeConfig: newMergeConfig } as any,
              existingFields,
            );
            if (bf.symbology === "ITF") {
              const bounds = calculateItfBounds(
                evaluated,
                {
                  magPercent: bf.magPercent ?? 25.0,
                  barHeightMm: bf.barHeightMm ?? 10.0,
                  thickThinRatio: bf.thickThinRatio ?? 2.5,
                  humanReadable: bf.humanReadable ?? true,
                  bearerBars: bf.bearerBars ?? true,
                  bearerBox: bf.bearerBox ?? false,
                  hGauges: bf.hGauges ?? false,
                  quietMargins: bf.quietMargins ?? true,
                }
              );
              setDraftField({
                ...bf,
                barcodeType: "Merge Field",
                mergeConfig: newMergeConfig,
                dataContent: evaluated,
                widthMm: bounds.widthMm,
                heightMm: bounds.heightMm,
              } as BarcodeField);
            } else {
              const mag = bf.magPercent !== undefined ? bf.magPercent : 16.7;
              const barHeight = bf.barHeightMm !== undefined ? bf.barHeightMm : 5.17;
              const hr = bf.humanReadable !== undefined ? bf.humanReadable : true;
              const qm = bf.quietMargins !== undefined ? bf.quietMargins : true;
              const bounds = calculateCode128Bounds(
                evaluated,
                mag,
                barHeight,
                hr,
                !!bf.bearerBars,
                !!bf.bearerBox,
                !!bf.hGauges,
                qm
              );
              setDraftField({
                ...bf,
                barcodeType: "Merge Field",
                mergeConfig: newMergeConfig,
                dataContent: evaluated,
                widthMm: bounds.widthMm,
                heightMm: bounds.heightMm,
              } as BarcodeField);
            }
          } else {
            const tf = draftField as TextField;
            const evaluated = evaluateMergeField(
              { ...tf, textCategory: "Merge Field", mergeConfig: newMergeConfig },
              existingFields,
            );
            const isCij = isCijCoder(coderModel);
            const currentFont =
              tf.fontFace || (isCij ? "5 high International" : "Arial");
            const currentPtOrDots = isCij
              ? tf.fontSizeDots || 5
              : tf.fontSizePt || 11;
            const bounds = calculateFieldTextBounds(
              evaluated,
              currentFont,
              currentPtOrDots,
              isCij,
              !!tf.bold,
            );

            setDraftField({
              ...tf,
              textCategory: "Merge Field",
              mergeConfig: newMergeConfig,
              content: evaluated,
              defaultText: evaluated,
              widthMm: bounds.widthMm,
              heightMm: bounds.heightMm,
              ...(isCij ? { fontSizeDots: bounds.dots } : {}),
            });
          }
        }}
      />

      {/* Advanced Time Builder Modal */}
      {isTime && (
        <AdvancedTimeBuilderModal
          isOpen={isAdvancedTimeOpen}
          initialTokens={(draftField as TextField)?.timeConfig?.selectedTokens}
          initialFormat={
            (draftField as TextField)?.timeConfig?.customFormat ||
            (draftField as TextField)?.timeConfig?.format ||
            "HH:mm"
          }
          initialSeparator={
            (draftField as TextField)?.timeConfig?.separator || "Colon(:)"
          }
          onClose={() => setIsAdvancedTimeOpen(false)}
          onApply={(tokens, customFormat) => {
            updateTimeField(
              customFormat,
              (draftField as TextField)?.timeConfig?.separator || "Colon(:)",
              customFormat,
              (draftField as TextField)?.timeConfig?.timeToUse || "Coder Time",
              true,
              tokens,
            );
            setIsAdvancedTimeOpen(false);
          }}
        />
      )}

      {/* Advanced Date Builder Modal */}
      {isDate && (
        <AdvancedDateBuilderModal
          isOpen={isAdvancedDateOpen}
          initialTokens={(draftField as TextField)?.dateConfig?.selectedTokens}
          initialFormat={
            (draftField as TextField)?.dateConfig?.customFormat ||
            (draftField as TextField)?.dateConfig?.format ||
            "dd MM yyyy"
          }
          initialSeparator={
            (draftField as TextField)?.dateConfig?.separator || "Space( )"
          }
          isAdvanced={(draftField as TextField)?.dateConfig?.isAdvanced}
          onClose={() => setIsAdvancedDateOpen(false)}
          onApply={(tokens, customFormat) => {
            updateDateField(
              "User Defined",
              (draftField as TextField)?.dateConfig?.separator || "Space( )",
              (draftField as TextField)?.dateConfig?.dateType || "Current Date",
              (draftField as TextField)?.dateConfig?.calculationToUse,
              undefined,
              customFormat,
              true,
              tokens,
            );
            setIsAdvancedDateOpen(false);
          }}
        />
      )}
      {/* Date Calculation Manager Modal */}
      {isDate && (
        <DateCalculationManagerModal
          isOpen={isCalcManagerOpen}
          currentCalculation={
            (draftField as TextField)?.dateConfig?.calculationToUse
          }
          customCalculations={customCalculations}
          onClose={() => setIsCalcManagerOpen(false)}
          onApply={(selectedTmpl, _allTemplates, newCustom) => {
            onUpdateCustomCalculations?.(newCustom);
            const chosenName = selectedTmpl.name || selectedTmpl.label;
            const tf = draftField as TextField;
            updateDateField(
              tf?.dateConfig?.format || "dd MM yyyy",
              tf?.dateConfig?.separator || "Space( )",
              "Calculated Date",
              chosenName,
            );
          }}
          onSaveCustomCalculations={onUpdateCustomCalculations}
        />
      )}
    </div>
  );
};
