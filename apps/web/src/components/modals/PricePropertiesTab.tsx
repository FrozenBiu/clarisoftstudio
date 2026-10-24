import React from "react";
import {
  TextField,
  CiffField,
  PriceFieldConfig,
  PriceType,
  PriceCurrencyMode,
  PricePromptValue,
  PriceFormatType,
  getDefaultPriceConfig,
  formatPriceValue,
  formatPricePreview,
  getMajorCurrency,
  CURRENCY_PRESETS,
  validatePriceConfig,
} from "@claritysoft/ciff-engine";
import { isCijCoder } from "../../lib/coderProfiles";
import { calculateFieldTextBounds } from "../../lib/cijFonts";

interface PricePropertiesTabProps {
  field: TextField;
  onChange: (updatedField: TextField) => void;
  existingFields?: CiffField[];
  coderModel?: string;
}

export const PricePropertiesTab: React.FC<PricePropertiesTabProps> = ({
  field,
  onChange,
  coderModel,
}) => {
  const cfg: PriceFieldConfig = field.priceConfig || getDefaultPriceConfig();

  // Helper cập nhật priceConfig và tính toán lại content, bounds
  const updateConfig = (newCfg: PriceFieldConfig) => {
    const isCij = isCijCoder(coderModel);
    const newContent = formatPriceValue(newCfg.defaultText || "0", newCfg);
    const currentFont =
      field.fontFace || (isCij ? "5 high International" : "Arial");
    const currentPtOrDots = isCij
      ? field.fontSizeDots || 5
      : field.fontSizePt || 11;
    const widthPct = field.widthPercentage || 100;

    const bounds = calculateFieldTextBounds(
      newContent,
      currentFont,
      currentPtOrDots,
      isCij,
      !!field.bold,
      widthPct,
    );

    const isUser = newCfg.priceType === "User Entered Text";

    const updated: TextField = {
      ...field,
      type: isUser ? "TEXT_VARIABLE" : "TEXT_FIXED",
      fieldType: "price",
      content: newContent,
      defaultText: newContent,
      priceConfig: newCfg,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
      ...(isCij ? { fontSizeDots: bounds.dots } : {}),
      variableConfig: {
        source: "PRICE",
      },
    };

    onChange(updated);
  };

  const isUserEntered = cfg.priceType === "User Entered Text";
  const validation = validatePriceConfig(cfg);
  const previewStr = formatPricePreview(cfg);
  const activeCurrencySymbol = getMajorCurrency(cfg);

  // Mẫu ví dụ cho dropdown Price Format (dùng 1.05 / 1,05 hoặc 1 nếu 0 decimals)
  const sampleDecimals = cfg.decimalPlaces ?? 2;
  const sep = activeCurrencySymbol === '€' ? ',' : '.';
  const sampleValueStr = sampleDecimals > 0 ? (1.05).toFixed(sampleDecimals).replace('.', sep) : "1";

  const getFormatDisplay = (fmt: PriceFormatType): string => {
    if (sampleDecimals === 0 && fmt === 'Currency+Value') {
      return `${activeCurrencySymbol}1 with no minor units`;
    }
    switch (fmt) {
      case "Currency+Value":
        return `${activeCurrencySymbol}${sampleValueStr}`;
      case "Value+Currency":
        return `${sampleValueStr}${activeCurrencySymbol}`;
      case "Value only":
        return `${sampleValueStr}`;
      case "Currency+Space+Value":
        return `${activeCurrencySymbol} ${sampleValueStr}`;
      case "Value+Space+Currency":
        return `${sampleValueStr} ${activeCurrencySymbol}`;
      default:
        return `${activeCurrencySymbol}${sampleValueStr}`;
    }
  };

  return (
    <div className="space-y-3.5 text-xs text-slate-800">
      {/* 1. Preview Box */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Preview
        </label>
        <div className="w-full bg-[#f4f5f7] border border-slate-300 rounded px-3 py-2 text-base font-bold text-slate-900 tracking-wide select-none min-h-[38px] flex items-center">
          {previewStr}
        </div>
      </div>

      {/* 2. Type */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Type
        </label>
        <select
          value={cfg.priceType}
          onChange={(e) => {
            const nextType = e.target.value as PriceType;
            updateConfig({ ...cfg, priceType: nextType });
          }}
          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="Fixed Text">Fixed Text</option>
          <option value="User Entered Text">User Entered Text</option>
        </select>
      </div>

      {/* 3. Row: Default Text, Minimum Price, Maximum Price */}
      <div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Default Text
            </label>
            <input
              type="text"
              value={cfg.defaultText}
              onChange={(e) => updateConfig({ ...cfg, defaultText: e.target.value })}
              className={`w-full border rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 ${
                isUserEntered && !validation.valid && (validation.error?.includes('Default') || validation.error?.includes('default'))
                  ? "border-red-400 focus:ring-red-400 bg-red-50/40"
                  : "border-slate-300 focus:ring-blue-500 bg-white"
              }`}
              placeholder="12.00"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Minimum Price
            </label>
            <input
              type="text"
              disabled={!isUserEntered}
              value={cfg.minPrice || ""}
              onChange={(e) => updateConfig({ ...cfg, minPrice: e.target.value })}
              className={`w-full border rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 ${
                !isUserEntered
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed border-slate-300"
                  : !validation.valid && validation.error?.includes('Minimum')
                    ? "border-red-400 focus:ring-red-400 bg-red-50/40"
                    : "border-slate-300 focus:ring-blue-500 bg-white"
              }`}
              placeholder={isUserEntered ? "5.00" : ""}
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Maximum Price
            </label>
            <input
              type="text"
              disabled={!isUserEntered}
              value={cfg.maxPrice || ""}
              onChange={(e) => updateConfig({ ...cfg, maxPrice: e.target.value })}
              className={`w-full border rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 ${
                !isUserEntered
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed border-slate-300"
                  : !validation.valid && validation.error?.includes('Maximum')
                    ? "border-red-400 focus:ring-red-400 bg-red-50/40"
                    : "border-slate-300 focus:ring-blue-500 bg-white"
              }`}
              placeholder={isUserEntered ? "100.00" : ""}
            />
          </div>
        </div>
        {isUserEntered && !validation.valid && (
          <div className="text-red-600 text-[11px] font-medium mt-1.5 flex items-center gap-1.5 bg-red-50 border border-red-200 px-2 py-1 rounded">
            <span>⚠️</span>
            <span>{validation.error}</span>
          </div>
        )}
      </div>

      {/* 4. Currency Group & Decimal Places */}
      <div className="border border-slate-300 rounded p-3 bg-white/50 space-y-2.5">
        <div className="text-[11px] font-semibold text-slate-700">Currency</div>

        <div className="grid grid-cols-12 gap-3 items-start">
          {/* Radio Currency Modes */}
          <div className="col-span-8 space-y-2">
            {/* Current PC Currency */}
            <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
              <input
                type="radio"
                name="currencyMode"
                checked={cfg.currencyMode === "Current PC Currency"}
                onChange={() => updateConfig({ ...cfg, currencyMode: "Current PC Currency" })}
                className="text-blue-600 focus:ring-blue-500"
              />
              <span>Current PC Currency</span>
            </label>

            {/* Selection */}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700 min-w-[80px]">
                <input
                  type="radio"
                  name="currencyMode"
                  checked={cfg.currencyMode === "Selection"}
                  onChange={() => updateConfig({ ...cfg, currencyMode: "Selection" })}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span>Selection</span>
              </label>
              <select
                disabled={cfg.currencyMode !== "Selection"}
                value={cfg.currencySelection}
                onChange={(e) => {
                  const val = e.target.value;
                  const preset = CURRENCY_PRESETS[val];
                  updateConfig({
                    ...cfg,
                    currencySelection: val,
                    decimalPlaces: preset ? preset.defaultDecimals : cfg.decimalPlaces,
                  });
                }}
                className={`flex-1 border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  cfg.currencyMode !== "Selection"
                    ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                    : "bg-white"
                }`}
              >
                {Object.keys(CURRENCY_PRESETS).map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            {/* Custom Selection */}
            <div className="space-y-1.5 pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-700">
                <input
                  type="radio"
                  name="currencyMode"
                  checked={cfg.currencyMode === "Custom Selection"}
                  onChange={() => updateConfig({ ...cfg, currencyMode: "Custom Selection" })}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span>Custom Selection</span>
              </label>

              <div className="pl-6 grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Major Currency
                  </label>
                  <input
                    type="text"
                    disabled={cfg.currencyMode !== "Custom Selection"}
                    value={cfg.customMajorCurrency || ""}
                    maxLength={4}
                    onChange={(e) =>
                      updateConfig({ ...cfg, customMajorCurrency: e.target.value })
                    }
                    className={`w-full border border-slate-300 rounded px-2 py-0.5 text-xs text-slate-800 ${
                      cfg.currencyMode !== "Custom Selection"
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                        : "bg-white"
                    }`}
                    placeholder="£"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-slate-500 mb-0.5">
                    Minor
                  </label>
                  <input
                    type="text"
                    disabled={cfg.currencyMode !== "Custom Selection"}
                    value={cfg.customMinorCurrency || ""}
                    maxLength={4}
                    onChange={(e) =>
                      updateConfig({ ...cfg, customMinorCurrency: e.target.value })
                    }
                    className={`w-full border border-slate-300 rounded px-2 py-0.5 text-xs text-slate-800 ${
                      cfg.currencyMode !== "Custom Selection"
                        ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                        : "bg-white"
                    }`}
                    placeholder="p"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Decimal Places */}
          <div className="col-span-4 pl-2 border-l border-slate-200">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Decimal Places
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min={0}
                max={4}
                value={cfg.decimalPlaces}
                onChange={(e) => {
                  const val = Math.min(4, Math.max(0, parseInt(e.target.value, 10) || 0));
                  updateConfig({ ...cfg, decimalPlaces: val });
                }}
                className="w-16 bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 text-center font-mono"
              />
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    updateConfig({
                      ...cfg,
                      decimalPlaces: Math.min(4, (cfg.decimalPlaces || 0) + 1),
                    })
                  }
                  className="px-1.5 py-0.5 text-[9px] bg-slate-200 hover:bg-slate-300 rounded font-bold"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateConfig({
                      ...cfg,
                      decimalPlaces: Math.max(0, (cfg.decimalPlaces || 0) - 1),
                    })
                  }
                  className="px-1.5 py-0.5 text-[9px] bg-slate-200 hover:bg-slate-300 rounded font-bold"
                >
                  ▼
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 5. Price Format */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Price Format
        </label>
        <select
          value={cfg.priceFormat}
          onChange={(e) =>
            updateConfig({ ...cfg, priceFormat: e.target.value as PriceFormatType })
          }
          className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="Currency+Value">{getFormatDisplay("Currency+Value")}</option>
          <option value="Value+Currency">{getFormatDisplay("Value+Currency")}</option>
          <option value="Value only">{getFormatDisplay("Value only")}</option>
          <option value="Currency+Space+Value">
            {getFormatDisplay("Currency+Space+Value")}
          </option>
          <option value="Value+Space+Currency">
            {getFormatDisplay("Value+Space+Currency")}
          </option>
        </select>
      </div>

      {/* 6. Prompt Message */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Prompt Message
        </label>
        <input
          type="text"
          disabled={!isUserEntered}
          value={cfg.promptMessage || ""}
          onChange={(e) => updateConfig({ ...cfg, promptMessage: e.target.value })}
          className={`w-full border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 ${
            !isUserEntered ? "bg-slate-100 text-slate-400 cursor-not-allowed" : "bg-white"
          }`}
          placeholder=""
        />
      </div>

      {/* 7. Prompt Value */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
          Prompt Value
        </label>
        <div className="flex items-center gap-6 pt-0.5">
          {(["Default Value", "Blank", "Last Value"] as PricePromptValue[]).map((pv) => (
            <label
              key={pv}
              className={`flex items-center gap-2 text-xs ${
                !isUserEntered
                  ? "text-slate-400 cursor-not-allowed"
                  : "text-slate-700 cursor-pointer"
              }`}
            >
              <input
                type="radio"
                name="promptValue"
                disabled={!isUserEntered}
                checked={cfg.promptValue === pv}
                onChange={() => updateConfig({ ...cfg, promptValue: pv })}
                className="text-blue-600 focus:ring-blue-500 disabled:opacity-50"
              />
              <span>{pv}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};
