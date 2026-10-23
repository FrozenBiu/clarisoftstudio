import React from "react";
import {
  TextField,
  CiffField,
  CounterFieldConfig,
  CounterType,
  CounterPadMode,
  CounterCaseAllowed,
  CounterStartValueMode,
  getDefaultCounterConfig,
  formatCounterInitialValue,
  formatCounterPreview,
} from "@claritysoft/ciff-engine";
import { isCijCoder } from "../../lib/coderProfiles";
import { calculateFieldTextBounds } from "../../lib/cijFonts";

interface CounterPropertiesTabProps {
  field: TextField;
  onChange: (updatedField: TextField) => void;
  existingFields?: CiffField[];
  coderModel?: string;
}

export const CounterPropertiesTab: React.FC<CounterPropertiesTabProps> = ({
  field,
  onChange,
  coderModel,
}) => {
  const cfg: CounterFieldConfig =
    field.counterConfig || getDefaultCounterConfig();

  // Helper cập nhật counterConfig và tính toán lại content, bounds
  const updateConfig = (newCfg: CounterFieldConfig) => {
    const isCij = isCijCoder(coderModel);
    const newContent = formatCounterInitialValue(newCfg);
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

    const updated: TextField = {
      ...field,
      content: newContent,
      defaultText: newContent,
      counterConfig: newCfg,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
      ...(isCij ? { fontSizeDots: bounds.dots } : {}),
      variableConfig: {
        source: "COUNTER",
        counterConfig: {
          startVal: Number(newCfg.numericPart.startVal || 0),
          endVal: Number(newCfg.numericPart.endVal || 9999),
          stepSize: Number(newCfg.numericPart.stepSize || 1),
          currVal: Number(newCfg.numericPart.startVal || 0),
          padChar: "0",
          padLength: newCfg.numericPart.digitsOrChars || 4,
          rollover: newCfg.restartOnRollover,
        },
      },
    };

    onChange(updated);
  };

  const isNumericEnabled =
    cfg.counterType === "Numeric" ||
    cfg.counterType === "Global Numeric" ||
    cfg.counterType === "Alpha-Numeric" ||
    cfg.counterType === "Numeric-Alpha";

  const isAlphaEnabled =
    cfg.counterType === "Alpha" ||
    cfg.counterType === "Alpha-Numeric" ||
    cfg.counterType === "Numeric-Alpha";

  const isCompound =
    cfg.counterType === "Alpha-Numeric" || cfg.counterType === "Numeric-Alpha";

  const isGlobal = cfg.counterType === "Global Numeric";
  const isGlobalStartDisabled =
    isGlobal &&
    cfg.globalCounterId !== "None" &&
    cfg.globalCounterId !== undefined;

  const previewStr = formatCounterPreview(cfg);

  return (
    <div className="space-y-3.5 text-xs text-slate-800">
      {/* 1. Preview Box */}
      <div>
        <span className="text-slate-600 text-xs block mb-1 font-medium">
          Preview
        </span>
        <div className="w-full bg-slate-100 border border-slate-300 p-2 font-mono text-[14px] font-bold text-slate-800 rounded min-h-[38px] flex items-center overflow-x-auto whitespace-nowrap shadow-inner select-text">
          {previewStr}
        </div>
      </div>

      {/* 2. Type & Global Counter ID */}
      <div className="grid grid-cols-2 gap-4 items-start">
        <div>
          <span className="text-slate-600 text-xs block mb-1 font-medium">
            Type
          </span>
          <select
            value={cfg.counterType}
            onChange={(e) => {
              const nextType = e.target.value as CounterType;
              updateConfig({
                ...cfg,
                counterType: nextType,
                globalCounterId:
                  nextType === "Global Numeric"
                    ? cfg.globalCounterId || "None"
                    : "None",
              });
            }}
            className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm"
          >
            <option value="Numeric">Numeric</option>
            <option value="Global Numeric">Global Numeric</option>
            <option value="Alpha">Alpha</option>
            <option value="Alpha-Numeric">Alpha-Numeric</option>
            <option value="Numeric-Alpha">Numeric-Alpha</option>
          </select>
        </div>

        {isGlobal ? (
          <div>
            <span className="text-slate-600 text-xs block mb-1 font-medium">
              Global Counter ID
            </span>
            <select
              value={cfg.globalCounterId ?? "None"}
              onChange={(e) => {
                const val =
                  e.target.value === "None" ? "None" : Number(e.target.value);
                updateConfig({ ...cfg, globalCounterId: val });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm"
            >
              <option value="None">None</option>
              {Array.from({ length: 14 }, (_, i) => i + 1).map((id) => (
                <option key={id} value={id}>
                  Counter {id}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div />
        )}
      </div>

      {/* Row: Prints per Counter Value + Restart on Rollover (Bố trí gọn gàng không nhảy dòng) */}
      <div className="flex items-center gap-6 pt-0.5">
        <div className="flex items-center gap-2.5">
          <span className="text-slate-600 text-xs whitespace-nowrap">
            Prints per Counter Value
          </span>
          <input
            type="number"
            min="1"
            max="99999"
            value={cfg.printsPerValue || 1}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10) || 1;
              updateConfig({ ...cfg, printsPerValue: Math.max(1, val) });
            }}
            className="w-20 bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm text-center font-mono"
          />
        </div>

        <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 select-none">
          <input
            type="checkbox"
            checked={!!cfg.restartOnRollover}
            onChange={(e) =>
              updateConfig({ ...cfg, restartOnRollover: e.target.checked })
            }
            className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
          />
          <span className="text-[12px] whitespace-nowrap">
            Restart on <u>R</u>ollover
          </span>
        </label>
      </div>

      {/* 3. Khối NUMERIC Section */}
      <div
        className={`pt-2 border-t border-slate-300 transition-opacity ${!isNumericEnabled ? "opacity-35 pointer-events-none select-none" : ""}`}
      >
        <div className="flex items-center gap-2 mb-2">
          <span className="font-semibold text-slate-800 text-xs">Numeric</span>
          <div className="flex-1 h-px bg-slate-300" />
        </div>

        <div className="grid grid-cols-2 gap-4 items-start">
          <div>
            <span className="text-slate-600 text-xs block mb-1">
              Number of Digits (1..9)
            </span>
            <input
              type="number"
              min="1"
              max="9"
              disabled={!isNumericEnabled}
              value={cfg.numericPart.digitsOrChars}
              onChange={(e) => {
                const digits = Math.min(
                  9,
                  Math.max(1, parseInt(e.target.value, 10) || 1),
                );
                const newMax = Math.pow(10, digits) - 1;
                let endVal = parseInt(cfg.numericPart.endVal, 10);
                if (isNaN(endVal) || endVal > newMax) {
                  endVal = newMax;
                }
                updateConfig({
                  ...cfg,
                  numericPart: {
                    ...cfg.numericPart,
                    digitsOrChars: digits,
                    endVal: String(endVal),
                  },
                });
              }}
              className="w-24 bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400 font-mono"
            />
          </div>

          <div>
            <span className="text-slate-600 text-xs block mb-1">Pad Digit</span>
            <div className="flex flex-col gap-1 text-[11px] text-slate-700">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="numPadDigit"
                  disabled={!isNumericEnabled}
                  checked={
                    !cfg.numericPart.pad ||
                    cfg.numericPart.padMode === "No Padding"
                  }
                  onChange={() =>
                    updateConfig({
                      ...cfg,
                      numericPart: {
                        ...cfg.numericPart,
                        pad: false,
                        padMode: "No Padding",
                      },
                    })
                  }
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span>
                  <u>N</u>o Padding
                </span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="numPadDigit"
                  disabled={!isNumericEnabled}
                  checked={
                    cfg.numericPart.pad &&
                    cfg.numericPart.padMode === "Pad with leading zeros"
                  }
                  onChange={() =>
                    updateConfig({
                      ...cfg,
                      numericPart: {
                        ...cfg.numericPart,
                        pad: true,
                        padMode: "Pad with leading zeros",
                        padChar: "0",
                      },
                    })
                  }
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span>
                  Pad with leading <u>z</u>eros
                </span>
              </label>

              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="numPadDigit"
                  disabled={!isNumericEnabled}
                  checked={
                    cfg.numericPart.pad &&
                    cfg.numericPart.padMode === "Pad with leading spaces"
                  }
                  onChange={() =>
                    updateConfig({
                      ...cfg,
                      numericPart: {
                        ...cfg.numericPart,
                        pad: true,
                        padMode: "Pad with leading spaces",
                        padChar: " ",
                      },
                    })
                  }
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span>Pad with leading spaces</span>
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-2">
          <div>
            <span className="text-slate-600 text-xs block mb-1">
              Start Value {isGlobalStartDisabled ? "(disabled)" : ""}
            </span>
            <input
              type="text"
              disabled={!isNumericEnabled || isGlobalStartDisabled}
              value={cfg.numericPart.startVal}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, "");
                updateConfig({
                  ...cfg,
                  numericPart: { ...cfg.numericPart, startVal: val },
                });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>

          <div>
            <span className="text-slate-600 text-xs block mb-1">End Value</span>
            <input
              type="text"
              disabled={!isNumericEnabled}
              value={cfg.numericPart.endVal}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9]/g, "");
                updateConfig({
                  ...cfg,
                  numericPart: { ...cfg.numericPart, endVal: val },
                });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>

          <div>
            <span className="text-slate-600 text-xs block mb-1">Step Size</span>
            <input
              type="number"
              min="1"
              disabled={!isNumericEnabled}
              value={cfg.numericPart.stepSize}
              onChange={(e) => {
                const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                updateConfig({
                  ...cfg,
                  numericPart: { ...cfg.numericPart, stepSize: val },
                });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* 4. Khối ALPHA Section (Bố trí Pad Character ngay ngắn không nhảy dòng) */}
      <div
        className={`pt-2 border-t border-slate-300 transition-opacity ${!isAlphaEnabled ? "opacity-35 pointer-events-none select-none" : ""}`}
      >
        <div className="flex items-center gap-2 mb-2">
          <span className="font-semibold text-slate-800 text-xs">Alpha</span>
          <div className="flex-1 h-px bg-slate-300" />
        </div>

        <div className="grid grid-cols-2 gap-4 items-start">
          <div>
            <span className="text-slate-600 text-xs block mb-1">
              Number of Characters (1..6)
            </span>
            <input
              type="number"
              min="1"
              max="6"
              disabled={!isAlphaEnabled}
              value={cfg.alphaPart.digitsOrChars}
              onChange={(e) => {
                const chars = Math.min(
                  6,
                  Math.max(1, parseInt(e.target.value, 10) || 1),
                );
                const isLower = cfg.alphaPart.caseAllowed === "Lower Case";
                const endChar = isLower ? "z" : "Z";
                updateConfig({
                  ...cfg,
                  alphaPart: {
                    ...cfg.alphaPart,
                    digitsOrChars: chars,
                    endVal: endChar.repeat(chars),
                  },
                });
              }}
              className="w-24 bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400 font-mono"
            />
          </div>

          <div>
            <span className="text-slate-600 text-xs block mb-1">
              Pad Character
            </span>
            <div className="flex items-center gap-3">
              <input
                type="text"
                maxLength={1}
                disabled={!isAlphaEnabled || !cfg.alphaPart.pad}
                value={
                  cfg.alphaPart.padChar ||
                  (cfg.alphaPart.caseAllowed === "Lower Case" ? "a" : "A")
                }
                onChange={(e) => {
                  const val = e.target.value;
                  updateConfig({
                    ...cfg,
                    alphaPart: { ...cfg.alphaPart, padChar: val },
                  });
                }}
                className="w-12 bg-white border border-slate-300 rounded px-2 py-1 text-center text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
              />
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 select-none">
                <input
                  type="checkbox"
                  disabled={!isAlphaEnabled}
                  checked={!!cfg.alphaPart.pad}
                  onChange={(e) =>
                    updateConfig({
                      ...cfg,
                      alphaPart: { ...cfg.alphaPart, pad: e.target.checked },
                    })
                  }
                  className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer disabled:cursor-not-allowed"
                />
                <span className="text-[12px] whitespace-nowrap">
                  <u>P</u>ad with leading characters
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3 mt-2">
          <div>
            <span className="text-slate-600 text-xs block mb-1">
              Start Value
            </span>
            <input
              type="text"
              disabled={!isAlphaEnabled}
              value={cfg.alphaPart.startVal}
              onChange={(e) => {
                const raw = e.target.value;
                const isLower = cfg.alphaPart.caseAllowed === "Lower Case";
                const filtered = isLower
                  ? raw.toLowerCase().replace(/[^a-z]/g, "")
                  : raw.toUpperCase().replace(/[^a-z]/gi, "");
                updateConfig({
                  ...cfg,
                  alphaPart: { ...cfg.alphaPart, startVal: filtered },
                });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>

          <div>
            <span className="text-slate-600 text-xs block mb-1">End Value</span>
            <input
              type="text"
              disabled={!isAlphaEnabled}
              value={cfg.alphaPart.endVal}
              onChange={(e) => {
                const raw = e.target.value;
                const isLower = cfg.alphaPart.caseAllowed === "Lower Case";
                const filtered = isLower
                  ? raw.toLowerCase().replace(/[^a-z]/g, "")
                  : raw.toUpperCase().replace(/[^a-z]/gi, "");
                updateConfig({
                  ...cfg,
                  alphaPart: { ...cfg.alphaPart, endVal: filtered },
                });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>

          <div>
            <span className="text-slate-600 text-xs block mb-1">Step Size</span>
            <input
              type="number"
              min="1"
              disabled={!isAlphaEnabled}
              value={cfg.alphaPart.stepSize}
              onChange={(e) => {
                const val = Math.max(1, parseInt(e.target.value, 10) || 1);
                updateConfig({
                  ...cfg,
                  alphaPart: { ...cfg.alphaPart, stepSize: val },
                });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 items-center mt-2.5">
          <div>
            <span className="text-slate-600 text-xs block mb-1">
              Characters Allowed
            </span>
            <select
              disabled={!isAlphaEnabled}
              value={cfg.alphaPart.caseAllowed || "Upper Case"}
              onChange={(e) => {
                const nextCase = e.target.value as CounterCaseAllowed;
                const isLower = nextCase === "Lower Case";
                const sVal = isLower
                  ? cfg.alphaPart.startVal.toLowerCase()
                  : cfg.alphaPart.startVal.toUpperCase();
                const eVal = isLower
                  ? cfg.alphaPart.endVal.toLowerCase()
                  : cfg.alphaPart.endVal.toUpperCase();
                const pChar = isLower
                  ? cfg.alphaPart.padChar?.toLowerCase() || "a"
                  : cfg.alphaPart.padChar?.toUpperCase() || "A";

                updateConfig({
                  ...cfg,
                  alphaPart: {
                    ...cfg.alphaPart,
                    caseAllowed: nextCase,
                    startVal: sVal,
                    endVal: eVal,
                    padChar: pChar,
                  },
                });
              }}
              className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="Upper Case">Upper Case</option>
              <option value="Lower Case">Lower Case</option>
            </select>
          </div>

          <div className="pt-4">
            <label
              className={`flex items-center gap-1.5 select-none ${!isCompound ? "opacity-40 cursor-not-allowed text-slate-400" : "cursor-pointer text-slate-700"}`}
            >
              <input
                type="checkbox"
                disabled={!isCompound}
                checked={!!cfg.incrementAlphaBeforeNumeric}
                onChange={(e) =>
                  updateConfig({
                    ...cfg,
                    incrementAlphaBeforeNumeric: e.target.checked,
                  })
                }
                className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer disabled:cursor-not-allowed"
              />
              <span className="text-[12px] whitespace-nowrap">
                Increment <u>A</u>lpha before Numeric
              </span>
            </label>
          </div>
        </div>
      </div>

      {/* 5. Khối START VALUE / ENCRYPTION Section (Gọn gàng, chỉ có Default / Last Value) */}
      <div className="pt-2 border-t border-slate-300">
        <div className="flex items-center gap-2 mb-2">
          <span className="font-semibold text-slate-800 text-xs">
            Start Value / Options
          </span>
          <div className="flex-1 h-px bg-slate-300" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 text-[12px] text-slate-700 flex-shrink-0">
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="radio"
                name="counterStartValueMode"
                value="Default Value"
                checked={cfg.startValueMode !== "Last Value"}
                onChange={() =>
                  updateConfig({ ...cfg, startValueMode: "Default Value" })
                }
                className="w-3.5 h-3.5 text-blue-600 cursor-pointer"
              />
              <span>
                <u>D</u>efault Value
              </span>
            </label>

            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="radio"
                name="counterStartValueMode"
                value="Last Value"
                checked={cfg.startValueMode === "Last Value"}
                onChange={() =>
                  updateConfig({ ...cfg, startValueMode: "Last Value" })
                }
                className="w-3.5 h-3.5 text-blue-600 cursor-pointer"
              />
              <span>
                <u>L</u>ast Value
              </span>
            </label>
          </div>

          <div className="flex items-center gap-2 justify-end min-w-0 flex-1">
            <span className="text-slate-600 text-xs whitespace-nowrap flex-shrink-0">
              Encrypted Field
            </span>
            <select
              value={cfg.encryption || "None"}
              onChange={(e) =>
                updateConfig({ ...cfg, encryption: e.target.value as any })
              }
              className="w-48 max-w-[190px] bg-white border border-slate-300 rounded px-1.5 py-1 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 shadow-sm truncate"
            >
              <option value="None">None</option>
              <option value="CLARiTY.Encryption.DataFile">
                Clarity.Encryption.DataFile
              </option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};
