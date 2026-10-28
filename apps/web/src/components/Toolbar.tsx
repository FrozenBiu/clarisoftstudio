import React, { useState } from "react";
import {
  CiffField,
  TextField,
  BarcodeField,
  GraphicField,
  getDefaultCounterConfig,
  formatCounterInitialValue,
  getDefaultPriceConfig,
  formatPricePreview,
  getDefaultCode128Config,
  calculateCode128Bounds,
  getDefaultEan128Config,
  calculateEan128Bounds,
  buildEan128Data,
  getDefaultItfConfig,
  calculateItfBounds,
  getDefaultPdf417Config,
  calculatePdf417Bounds,
  getDefaultGs1DatabarConfig,
  calculateGs1DatabarBounds,
  formatGs1DatabarDisplay,
} from "@claritysoft/ciff-engine";
import { isCijCoder } from "../lib/coderProfiles";
import {
  calculateCijTextBounds,
  calculateFieldTextBounds,
} from "../lib/cijFonts";
import { generateNextFieldName } from "../lib/fieldUtils";
import { formatTime } from "../lib/timeFormatter";
import { formatDate } from "../lib/dateFormatter";
import { toast } from "sonner";
import {
  SelectBarcodeSymbologyModal,
  SecondaryBarcodeSymbology,
} from "./modals/SelectBarcodeSymbologyModal";

interface ToolbarProps {
  onAddField: (field: CiffField) => void;
  selectedField: CiffField | null;
  onOpenProperties: () => void;
  snapToGrid: boolean;
  onToggleSnap: () => void;
  hasDocument?: boolean;
  coderModel?: string;
  existingFields?: CiffField[];
}

export const Toolbar: React.FC<ToolbarProps> = ({
  onAddField,
  selectedField,
  onOpenProperties,
  snapToGrid,
  onToggleSnap,
  hasDocument = true,
  coderModel,
  existingFields = [],
}) => {
  const [isSymbologyModalOpen, setIsSymbologyModalOpen] = useState(false);

  const guardAdd = (fn: () => void) => {
    if (!hasDocument) {
      toast.info("Vui lòng tạo mới bản tin (Ctrl+N) hoặc mở bản tin trước.");
      return;
    }
    fn();
  };

  const handleSelectSymbology = (symbology: SecondaryBarcodeSymbology) => {
    const isCij = isCijCoder(coderModel);

    if (isCij && (symbology === "PDF417" || symbology === "GS1 DataBar Expanded")) {
      toast.error(`Máy in ${coderModel || "CIJ"} không hỗ trợ mã vạch "${symbology}".`);
      return;
    }

    if (symbology === "Code128") {
      const defaults = getDefaultCode128Config(isCij);
      if (isCij) {
        defaults.magPercent = 84.7;
        defaults.barHeightMm = 10.0;
        defaults.autoCheckDigit = true;
        defaults.quietMargins = true;
        defaults.bearerBars = false;
        defaults.bearerBox = false;
        defaults.hGauges = false;
      }
      const bounds = calculateCode128Bounds(
        defaults.dataContent,
        defaults.magPercent,
        defaults.barHeightMm,
        defaults.humanReadable,
        defaults.bearerBars,
        defaults.bearerBox,
        defaults.hGauges,
        defaults.quietMargins,
        isCij
      );

      const f: BarcodeField = {
        id: `BC_SEC_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "BARCODE",
        barcodeType: defaults.barcodeType,
        symbology: "Code128",
        xMm: isCij ? 0.0 : 5.0,
        yMm: isCij ? 0.0 : 10.0,
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        rotation: 0,
        mag: 2,
        magPercent: defaults.magPercent,
        barHeightMm: defaults.barHeightMm,
        barHeightDots: Math.round(defaults.barHeightMm * 8),
        humanReadable: defaults.humanReadable,
        humanReadablePos: "BELOW",
        dataContent: defaults.dataContent,
        bearerBars: defaults.bearerBars,
        bearerBox: defaults.bearerBox,
        hGauges: defaults.hGauges,
        quietMargins: defaults.quietMargins,
        autoCheckDigit: defaults.autoCheckDigit,
      };
      onAddField(f);
      toast.success("Đã thêm mã vạch phụ Code128");
    } else if (symbology === "EAN128") {
      const eanConfig = getDefaultEan128Config();
      const built = buildEan128Data(eanConfig, existingFields);
      const magPercent = isCij ? 84.7 : 25.0;
      const barHeightMm = isCij ? 10.0 : 6.0;
      const quietMargins = isCij ? true : false;
      const bounds = calculateEan128Bounds(
        eanConfig,
        magPercent,
        barHeightMm,
        true,
        false,
        false,
        false,
        quietMargins,
        isCij
      );

      const f: BarcodeField = {
        id: `BC_EAN_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "BARCODE",
        symbology: "EAN128",
        xMm: isCij ? 0.0 : 5.0,
        yMm: isCij ? 0.0 : 10.0,
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        rotation: 0,
        mag: 2,
        magPercent,
        barHeightMm,
        barHeightDots: Math.round(barHeightMm * 8),
        humanReadable: true,
        humanReadablePos: "BELOW",
        dataContent: built.humanReadableText,
        ean128Config: eanConfig,
        bearerBars: false,
        bearerBox: false,
        hGauges: false,
        quietMargins,
        autoCheckDigit: true,
      };
      onAddField(f);
      toast.success("Đã thêm mã vạch phụ EAN128 (GS1-128)");
    } else if (symbology === "ITF") {
      const defaults = getDefaultItfConfig();
      if (isCij) {
        defaults.magPercent = 84.6;
        defaults.thickThinRatio = 2.5;
      }
      const bounds = calculateItfBounds(
        defaults.dataContent,
        defaults.magPercent,
        defaults.barHeightMm,
        defaults.humanReadable,
        defaults.bearerBars,
        defaults.bearerBox,
        defaults.hGauges,
        defaults.quietMargins,
        defaults.thickThinRatio,
      );

      const f: BarcodeField = {
        id: `BC_ITF_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "BARCODE",
        barcodeType: defaults.barcodeType,
        symbology: "ITF",
        xMm: 5.0,
        yMm: 10.0,
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        rotation: 0,
        mag: 2,
        magPercent: defaults.magPercent,
        thickThinRatio: defaults.thickThinRatio,
        barHeightMm: defaults.barHeightMm,
        barHeightDots: Math.round(defaults.barHeightMm * 8),
        humanReadable: defaults.humanReadable,
        humanReadableStyle: defaults.humanReadableStyle,
        humanReadablePos: "BELOW",
        dataContent: defaults.dataContent,
        bearerBars: defaults.bearerBars,
        bearerBox: defaults.bearerBox,
        hGauges: defaults.hGauges,
        quietMargins: defaults.quietMargins,
        autoCheckDigit: defaults.autoCheckDigit,
      };
      onAddField(f);
      toast.success("Đã thêm mã vạch phụ ITF");
    } else if (symbology === "PDF417") {
      const defaults = getDefaultPdf417Config();
      const bounds = calculatePdf417Bounds(
        defaults.dataContent,
        defaults.columns,
        defaults.rows,
        defaults.rowHeightMm,
        defaults.moduleSizeMm,
        defaults.pdf417Type,
        defaults.errorCorrectionLevel
      );

      const f: BarcodeField = {
        id: `BC_PDF_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "BARCODE",
        barcodeType: defaults.barcodeType,
        symbology: "PDF417",
        xMm: 5.0,
        yMm: 10.0,
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        rotation: 0,
        mag: 2,
        columns: defaults.columns,
        rows: defaults.rows,
        rowHeightMm: defaults.rowHeightMm,
        barHeightMm: defaults.rowHeightMm,
        barHeightDots: Math.round(defaults.rowHeightMm * 8),
        moduleSizeMm: defaults.moduleSizeMm,
        pdf417Type: defaults.pdf417Type,
        errorCorrectionLevel: defaults.errorCorrectionLevel,
        humanReadable: false,
        humanReadablePos: "BELOW",
        dataContent: defaults.dataContent,
        pdf417Config: defaults,
        quietMargins: false,
      };
      onAddField(f);
      toast.success("Đã thêm mã vạch PDF417");
    } else if (symbology === "GS1 DataBar Expanded") {
      const defaults = getDefaultGs1DatabarConfig();
      const bounds = calculateGs1DatabarBounds(
        defaults,
        defaults.magPercent,
        defaults.barHeightMm,
        defaults.humanReadable,
      );

      const f: BarcodeField = {
        id: `BC_GS1DB_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "BARCODE",
        barcodeType: "Fixed Text",
        symbology: "GS1_DATABAR_EXPANDED",
        xMm: 5.0,
        yMm: 10.0,
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        rotation: 0,
        mag: 2,
        magPercent: defaults.magPercent,
        barHeightMm: defaults.barHeightMm,
        barHeightDots: Math.round(defaults.barHeightMm * 8),
        humanReadable: defaults.humanReadable,
        humanReadablePos: "BELOW",
        dataContent: formatGs1DatabarDisplay(defaults.items),
        gs1DatabarType: defaults.symbolType === 'GS1 DataBar Expanded Stacked' ? 'RSSExpandedStacked' : 'RSSExpanded',
        maxSegments: defaults.maxSegments,
        compositeRequired: defaults.compositeRequired,
        compositeBarcodeData: "",
        gs1DatabarConfig: defaults,
        quietMargins: false,
      };
      onAddField(f);
      toast.success("Đã thêm mã vạch GS1 DataBar Expanded");
    }
  };

  const createTextParams = (content: string) => {
    const isCij = isCijCoder(coderModel);
    if (isCij) {
      const fontName = "5 high International";
      const bounds = calculateCijTextBounds(content, fontName);
      return {
        fontFace: fontName,
        fontSizeDots: bounds.dots, // 5 dots chuẩn mực
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        xMm: 2.0,
        yMm: 0.0,
        bold: false,
      };
    } else {
      const pt = 11;
      const bounds = calculateFieldTextBounds(
        content,
        "Arial",
        pt,
        false,
        true,
      );
      return {
        fontFace: "Arial",
        fontSizeDots: bounds.dots,
        fontSizePt: pt,
        pitch: pt,
        widthMm: bounds.widthMm,
        heightMm: bounds.heightMm,
        xMm: 5.0,
        yMm: 5.0,
        bold: true,
      };
    }
  };

  const addText = () => {
    guardAdd(() => {
      const content = "DefaultText";
      const params = createTextParams(content);
      const f: TextField = {
        id: `TXT_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "TEXT_FIXED",
        textCategory: "Fixed Text",
        rotation: 0,
        content,
        defaultText: content,
        ...params,
      };
      onAddField(f);
    });
  };

  const addTime = () => {
    guardAdd(() => {
      const format = "HH:mm";
      const separator = "Colon(:)";
      const content = formatTime(new Date(), format, separator);
      const params = createTextParams(content);
      const f: TextField = {
        id: `TIME_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "TEXT_VARIABLE",
        fieldType: "time",
        rotation: 0,
        content,
        defaultText: content,
        ...params,
        variableConfig: {
          source: "CLOCK",
          formatString: format,
        },
        timeConfig: {
          format,
          separator,
          timeToUse: "Coder Time",
          timeType: "Current Time",
          language: "English",
        },
      };
      onAddField(f);
    });
  };

  const addDate = () => {
    guardAdd(() => {
      const format = "dd MM yyyy";
      const separator = "Space( )";
      const content = formatDate(new Date(), format, separator);
      const params = createTextParams(content);
      const f: TextField = {
        id: `DATE_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "TEXT_VARIABLE",
        fieldType: "date",
        rotation: 0,
        content,
        defaultText: content,
        ...params,
        variableConfig: {
          source: "CLOCK",
          formatString: format,
        },
        dateConfig: {
          format,
          separator,
          dateToUse: "Coder Date",
          dateType: "Current Date",
          language: "English",
          userEntered: {
            offsetUnits: "Disabled",
            minOffset: 0,
            maxOffset: 0,
            promptMessage: "",
            promptValue: "Default Value",
          },
        },
      };
      onAddField(f);
    });
  };

  const addCounter = () => {
    guardAdd(() => {
      const counterConfig = getDefaultCounterConfig();
      const content = formatCounterInitialValue(counterConfig); // '0000'
      const params = createTextParams(content);
      const f: TextField = {
        id: `CNT_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "TEXT_VARIABLE",
        fieldType: "counter",
        rotation: 0,
        content,
        defaultText: content,
        ...params,
        counterConfig,
        variableConfig: {
          source: "COUNTER",
          counterConfig: {
            startVal: 0,
            endVal: 9999,
            stepSize: 1,
            currVal: 0,
            padChar: "0",
            padLength: 4,
            rollover: true,
          },
        },
      };
      onAddField(f);
    });
  };

  const addPrice = () => {
    guardAdd(() => {
      const priceConfig = getDefaultPriceConfig();
      const content = formatPricePreview(priceConfig); // '£12.00'
      const params = createTextParams(content);
      const f: TextField = {
        id: `PRC_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "TEXT_FIXED",
        fieldType: "price",
        rotation: 0,
        content,
        defaultText: content,
        priceConfig,
        variableConfig: {
          source: "PRICE",
        },
        ...params,
      };
      onAddField(f);
    });
  };

  const addPrimaryBarcode = () => {
    guardAdd(() => {
      const f: BarcodeField = {
        id: `BC_PRI_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "BARCODE",
        xMm: 5.0,
        yMm: 36.0,
        widthMm: 38.0,
        heightMm: 14.0,
        rotation: 0,
        symbology: "EAN13",
        mag: 2,
        barHeightDots: 55,
        humanReadable: true,
        humanReadablePos: "BELOW",
        dataContent: "8934567890128",
      };
      onAddField(f);
    });
  };

  const addSecondaryBarcode = () => {
    guardAdd(() => {
      setIsSymbologyModalOpen(true);
    });
  };

  const addLogo = () => {
    guardAdd(() => {
      const f: GraphicField = {
        id: `LOGO_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "GRAPHIC",
        xMm: 5.0,
        yMm: 5.0,
        widthMm: 16.0,
        heightMm: 16.0,
        rotation: 0,
        shape: "OUTLINE_BOX",
        lineWidthDots: 2,
      };
      onAddField(f);
      toast.info("Đã thêm vùng chứa Logo đồ hoạ bitmap");
    });
  };

  const addDrawing = () => {
    guardAdd(() => {
      const f: GraphicField = {
        id: `DRW_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "GRAPHIC",
        xMm: 2.0,
        yMm: 2.0,
        widthMm: 48.0,
        heightMm: 40.0,
        rotation: 0,
        shape: "OUTLINE_BOX",
        lineWidthDots: 2,
      };
      onAddField(f);
    });
  };

  const addTextBlock = () => {
    guardAdd(() => {
      const f: TextField = {
        id: `BLK_${Date.now().toString().slice(-4)}`,
        name: generateNextFieldName(existingFields),
        type: "TEXT_FIXED",
        xMm: 5.0,
        yMm: 5.0,
        widthMm: 45.0,
        heightMm: 15.0,
        rotation: 0,
        fontFace: "Arial",
        fontSizeDots: 18,
        content: "Dong 1: Hang san xuat\nDong 2: Tieu chuan ISO 9001",
      };
      onAddField(f);
    });
  };

  return (
    <aside className="w-[110px] bg-[#646870] flex flex-col border-r border-slate-700 select-none shadow-md z-20 flex-shrink-0">
      {/* Toolbox Header matching screenshots */}
      <div className="bg-gradient-to-b from-[#e8ebee] to-[#cfd4d9] border-b border-[#9ba1a6] px-1 py-1 text-center shadow-sm">
        <span className="font-bold text-[12px] text-slate-800 tracking-tight">
          CLARiSOFT Toolbox
        </span>
      </div>

      {/* Buttons List */}
      <div
        className={`flex-1 overflow-y-auto p-1.5 flex flex-col items-center gap-1.5 ${
          !hasDocument
            ? "opacity-30 pointer-events-none grayscale select-none"
            : ""
        }`}
      >
        {/* 1. Text */}
        <button
          onClick={addText}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Text (ABC)"
        >
          <span className="font-serif font-black text-[22px] tracking-tighter leading-none text-white group-hover:scale-105 transition-transform drop-shadow">
            A<span className="text-[17px]">B</span>C
          </span>
          <span className="text-[11px] font-medium text-slate-200 mt-1">
            Text
          </span>
        </button>

        {/* 2. Time */}
        <button
          onClick={addTime}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Time (Clock)"
        >
          <div className="w-6 h-6 rounded-full border-2 border-red-500 bg-white flex items-center justify-center relative shadow-sm group-hover:scale-105 transition-transform">
            <div className="w-1.5 h-1.5 rounded-full bg-slate-900 absolute" />
            <div className="w-0.5 h-2 bg-slate-900 absolute -top-0.5" />
            <div className="w-2 h-0.5 bg-slate-900 absolute -right-0.5" />
          </div>
          <span className="text-[11px] font-medium text-slate-200 mt-1">
            Time
          </span>
        </button>

        {/* 3. Date */}
        <button
          onClick={addDate}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Date (Calendar)"
        >
          <div className="w-6 h-6 bg-white border border-slate-600 rounded flex flex-col overflow-hidden shadow-sm group-hover:scale-105 transition-transform">
            <div className="h-2 bg-emerald-600 w-full" />
            <div className="flex-1 flex items-center justify-center font-bold text-[9px] text-slate-800">
              18
            </div>
          </div>
          <span className="text-[11px] font-medium text-slate-200 mt-1">
            Date
          </span>
        </button>

        {/* 4. Counter */}
        <button
          onClick={addCounter}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Counter (1 2 3)"
        >
          <div className="font-mono font-black text-[18px] leading-none text-white tracking-tighter group-hover:scale-105 transition-transform">
            1<sup className="text-[12px]">2</sup>3
          </div>
          <span className="text-[11px] font-medium text-slate-200 mt-1">
            Counter
          </span>
        </button>

        {/* 5. Price */}
        <button
          onClick={addPrice}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Price (£ $)"
        >
          <div className="font-serif font-black text-amber-200 tracking-tighter flex flex-col items-center justify-center leading-none group-hover:scale-105 transition-transform">
            <span className="text-[15px] -mb-1">£</span>
            <span className="text-[13px]">$</span>
          </div>
          <span className="text-[11px] font-medium text-slate-200 mt-1">
            Price
          </span>
        </button>

        {/* 6. Secondary Barcode */}
        <button
          onClick={addSecondaryBarcode}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Secondary Barcode"
        >
          <div className="flex gap-0.5 items-end h-5 w-6 bg-white p-0.5 rounded shadow-sm group-hover:scale-105 transition-transform">
            <div className="w-0.5 h-full bg-slate-900" />
            <div className="w-1 h-3 bg-slate-900" />
            <div className="w-0.5 h-full bg-slate-900" />
            <div className="w-0.5 h-2 bg-slate-900" />
            <div className="w-1 h-full bg-slate-900" />
          </div>
          <span className="text-[10px] font-medium text-slate-200 mt-1 text-center leading-tight">
            Sec Barcode
          </span>
        </button>

        {/* 7. Primary Barcode */}
        <button
          onClick={addPrimaryBarcode}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Primary Barcode"
        >
          <div className="flex gap-0.5 items-end h-5 w-6 bg-white p-0.5 rounded shadow-sm border border-blue-500 group-hover:scale-105 transition-transform">
            <div className="w-0.5 h-full bg-blue-700" />
            <div className="w-1 h-3.5 bg-blue-700" />
            <div className="w-0.5 h-full bg-blue-700" />
            <div className="w-0.5 h-2.5 bg-blue-700" />
            <div className="w-1 h-full bg-blue-700" />
          </div>
          <span className="text-[10px] font-medium text-slate-200 mt-1 text-center leading-tight">
            Prim Barcode
          </span>
        </button>

        {/* 8. Logo */}
        <button
          onClick={addLogo}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Logo / Image"
        >
          <div className="w-6 h-5 bg-yellow-200 border border-slate-700 rounded flex items-center justify-center relative overflow-hidden group-hover:scale-105 transition-transform">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 absolute top-0.5 left-1" />
            <div className="w-4 h-3 bg-emerald-700 rotate-45 absolute -bottom-1 -right-1" />
          </div>
          <span className="text-[11px] font-medium text-slate-200 mt-1">
            Logo
          </span>
        </button>

        {/* 9. Drawing */}
        <button
          onClick={addDrawing}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Drawing / Box"
        >
          <div className="w-6 h-5 border-2 border-blue-400 bg-red-500/80 rounded-sm group-hover:scale-105 transition-transform" />
          <span className="text-[11px] font-medium text-slate-200 mt-1">
            Drawing
          </span>
        </button>

        {/* 10. Text Block */}
        <button
          onClick={addTextBlock}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Text Block"
        >
          <div className="w-6 h-5 bg-white border border-slate-600 rounded p-0.5 flex flex-col gap-0.5 group-hover:scale-105 transition-transform">
            <div className="w-full h-0.5 bg-slate-700" />
            <div className="w-3/4 h-0.5 bg-slate-700" />
            <div className="w-full h-0.5 bg-slate-700" />
          </div>
          <span className="text-[10px] font-medium text-slate-200 mt-1 text-center leading-tight">
            Text Block
          </span>
        </button>

        {/* 11. Rich Text Block */}
        <button
          onClick={addTextBlock}
          disabled={!hasDocument}
          className={`w-full h-[62px] flex flex-col items-center justify-center rounded border shadow transition-colors group ${
            !hasDocument
              ? "bg-[#434750] border-[#333740] text-slate-400 cursor-not-allowed"
              : "bg-[#535760] hover:bg-[#434750] active:bg-[#333740] text-white border-[#3b3f46]"
          }`}
          title="Rich Text Block"
        >
          <div className="w-6 h-5 bg-white border border-slate-600 rounded p-0.5 flex items-center justify-between group-hover:scale-105 transition-transform">
            <span className="font-bold text-[8px] text-blue-700 leading-none">
              RT
            </span>
            <div className="flex flex-col gap-0.5 flex-1 ml-0.5">
              <div className="w-full h-0.5 bg-slate-700" />
              <div className="w-2/3 h-0.5 bg-slate-700" />
            </div>
          </div>
          <span className="text-[10px] font-medium text-slate-200 mt-1 text-center leading-tight">
            Rich Text
          </span>
        </button>
      </div>

      <SelectBarcodeSymbologyModal
        isOpen={isSymbologyModalOpen}
        onClose={() => setIsSymbologyModalOpen(false)}
        onSelect={handleSelectSymbology}
        coderModel={coderModel}
      />
    </aside>
  );
};
