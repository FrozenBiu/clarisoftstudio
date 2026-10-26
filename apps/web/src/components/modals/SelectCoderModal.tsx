import React, { useState } from "react";
import {
  CODER_CATALOG,
  CoderProfile,
  isDataFlexCoder,
  isCijCoder,
  isTijMultiHeadCoder,
  TIJ_TEMPLATES,
  CIJ_FORMATS,
} from "../../lib/coderProfiles";
import { useModalEscHandler } from "../../hooks/useModalEscHandler";

interface SelectCoderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selected: CoderProfile, width: number, height: number, formatName?: string) => void;
  currentCoder?: string;
  currentMode?: 'Continuous' | 'Intermittent';
  currentWidth?: number;
  currentHeight?: number;
  currentFormat?: string;
  mode?: 'new' | 'change';
}

// Danh sách cố định các dòng máy DataFlex TTO chuẩn CLARiSOFT
const DATAFLEX_MODELS = [
  "DataFlex 6530(53mm)",
  "DataFlex 6530(107mm)",
  "DataFlex 6420(53mm)",
  "DataFlex 6420(107mm)",
  "DataFlex 6330(53mm)",
  "DataFlex 6330(32mm)",
  "DataFlex 6320(53mm)",
  "DataFlex 6320(32mm)",
  "DataFlex 6230(32mm)",
  "DataFlex",
  "DataFlex(107mm)",
];

const findMatchingProfile = (coder?: string, mode?: 'Continuous' | 'Intermittent'): CoderProfile => {
  if (!coder) return CODER_CATALOG[0];
  if (mode) {
    const matchWithMode = CODER_CATALOG.find((c) => c.model === coder && c.mode === mode);
    if (matchWithMode) return matchWithMode;
  }
  const matchFull = CODER_CATALOG.find((c) => {
    const full = c.mode ? `${c.model} - ${c.mode}` : c.model;
    return full === coder || c.id === coder;
  });
  if (matchFull) return matchFull;
  return CODER_CATALOG.find((c) => c.model === coder) || CODER_CATALOG[0];
};

export const SelectCoderModal: React.FC<SelectCoderModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  currentCoder,
  currentMode,
  currentWidth = 53.33,
  currentHeight = 75.0,
  currentFormat,
  mode = 'new',
}) => {
  const [selectedProfile, setSelectedProfile] = useState<CoderProfile>(() => {
    return findMatchingProfile(currentCoder, currentMode);
  });
  const [width, setWidth] = useState<number>(currentWidth);
  const [height, setHeight] = useState<number>(currentHeight);
  const [format, setFormat] = useState<string>("Default");
  const [cijFormat, setCijFormat] = useState<string>("5-high");
  const [usePredefinedFormats, setUsePredefinedFormats] = useState<boolean>(true);
  const [tijTemplate, setTijTemplate] = useState<string>(TIJ_TEMPLATES[0].id);
  const [preferredMarkSet, setPreferredMarkSet] = useState<string>("Default");
  const [orientation, setOrientation] = useState<"Portrait" | "Landscape">(
    "Portrait",
  );

  // Đồng bộ lại khi mở modal
  React.useEffect(() => {
    if (isOpen) {
      const match = findMatchingProfile(currentCoder, currentMode);
      if (match) {
        setSelectedProfile(match);
        if (isDataFlexCoder(match.model)) {
          setExpandedModels((prev) => ({ ...prev, [match.model]: true }));
        }
      }
      setWidth(currentWidth);
      setHeight(currentHeight);

      if (currentFormat) {
        const matchTpl = TIJ_TEMPLATES.find(
          (t) => t.label === currentFormat || t.id === currentFormat
        );
        if (matchTpl) {
          setTijTemplate(matchTpl.id);
        }
        const matchCij = CIJ_FORMATS.find(
          (f) => f.name === currentFormat || f.id === currentFormat
        );
        if (matchCij) {
          setCijFormat(matchCij.id);
        }
      }
    }
  }, [isOpen, currentCoder, currentMode, currentWidth, currentHeight, currentFormat]);

  // Quản lý trạng thái đóng/mở nhánh cây của các dòng DataFlex
  const [expandedModels, setExpandedModels] = useState<Record<string, boolean>>(
    {
      "DataFlex 6530(53mm)": false,
      "DataFlex 6330(53mm)": true,
      "DataFlex 6230(32mm)": false,
    },
  );

  // Xử lý phím Esc: blur ô input/dropdown trước, sau đó mới đóng modal
  useModalEscHandler(isOpen, onClose, "SelectCoderModal");

  if (!isOpen) return null;

  const toggleModelExpand = (modelName: string) => {
    setExpandedModels((prev) => ({ ...prev, [modelName]: !prev[modelName] }));
  };

  const handleSelectDataFlexVariant = (profile: CoderProfile) => {
    setSelectedProfile(profile);
    setWidth(profile.defaultWidthMm);
    setHeight(profile.defaultHeightMm);
  };

  const handleSelectDataFlexParent = (modelName: string) => {
    const isExpanded = !!expandedModels[modelName];
    if (!isExpanded) {
      setExpandedModels((prev) => ({ ...prev, [modelName]: true }));
    }
    // Mặc định chọn Continuous của dòng máy đó
    const continuousProfile = CODER_CATALOG.find(
      (c) => c.model === modelName && c.mode === "Continuous",
    );
    if (continuousProfile) {
      handleSelectDataFlexVariant(continuousProfile);
    }
  };

  const handleSelectOtherCoder = (profile: CoderProfile) => {
    setSelectedProfile(profile);
    if (isTijMultiHeadCoder(profile.model)) {
      setWidth(profile.defaultWidthMm || 149.99);
      setTijTemplate(TIJ_TEMPLATES[0].id);
      setHeight(TIJ_TEMPLATES[0].defaultHeightMm);
    } else if (isCijCoder(profile.model)) {
      setCijFormat(CIJ_FORMATS[0].id);
      setWidth(CIJ_FORMATS[0].widthMm);
      setHeight(CIJ_FORMATS[0].heightMm);
    } else {
      setWidth(profile.defaultWidthMm);
      setHeight(profile.defaultHeightMm);
    }
  };

  const handleOk = () => {
    const selectedFormatName = isTij
      ? TIJ_TEMPLATES.find((t) => t.id === tijTemplate)?.label || "One Head - One Single Head Image"
      : isCij
      ? CIJ_FORMATS.find((f) => f.id === cijFormat)?.name || "5-high"
      : "Default";
    onConfirm(selectedProfile, width, height, selectedFormatName);
    onClose();
  };

  // Tách riêng các dòng DataFlex TTO và các dòng máy khác (Case Coders, CIJ, TIJ)
  const otherCoders = CODER_CATALOG.filter((c) => !isDataFlexCoder(c.model));
  const isCij = isCijCoder(selectedProfile.model);
  const isTij = isTijMultiHeadCoder(selectedProfile.model);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[13px]">
      <div className="bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-lg w-[790px] max-w-[95vw] overflow-hidden flex flex-col font-sans">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">
            {mode === 'change' ? 'CLARiSOFT - Change Coder (Đổi máy in đích - Giữ nguyên nội dung)' : 'CLARiSOFT - Select the Coder you wish to design for'}
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 flex gap-4 bg-[#f8f9fa] h-[480px]">
          {/* Left: CLARiSOFT Logo Panel with authentic Win32 sunken beveled frame */}
          <div className="w-[190px] h-full flex-shrink-0 bg-[#e0e0e0] border-2 border-t-slate-500 border-l-slate-500 border-r-white border-b-white p-3 flex flex-col items-center justify-center shadow-inner">
            <div className="w-24 h-24 mb-3 flex items-center justify-center bg-white border border-slate-300 p-2 shadow-sm">
              <svg viewBox="0 0 100 100" className="w-full h-full">
                {/* 4 cánh hoa CLARiSOFT đặc trưng */}
                <circle
                  cx="35"
                  cy="35"
                  r="19"
                  fill="#f59e0b"
                  stroke="#d97706"
                  strokeWidth="3"
                />
                <circle
                  cx="65"
                  cy="35"
                  r="19"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="4"
                />
                <circle
                  cx="35"
                  cy="65"
                  r="19"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="4"
                />
                <circle
                  cx="65"
                  cy="65"
                  r="19"
                  fill="none"
                  stroke="#475569"
                  strokeWidth="4"
                />
                <rect
                  x="42"
                  y="42"
                  width="16"
                  height="16"
                  fill="white"
                  stroke="#64748b"
                  strokeWidth="2"
                />
              </svg>
            </div>
            <div className="font-black text-[24px] tracking-tight text-slate-900 leading-none">
              CLAR<span className="text-amber-600">i</span>SOFT
            </div>
            <div className="text-[12px] text-slate-600 text-center mt-1.5 font-medium leading-tight">
              Generic Image Design Software
            </div>
          </div>

          {/* Center: Win32 TreeView (Select the Coder you wish to design for) */}
          <div className="flex-1 h-full flex flex-col min-w-0">
            <label className="text-[12px] font-medium text-slate-800 mb-1 flex-shrink-0">
              Select the Coder you wish to design for
            </label>

            <div className="flex-1 min-h-0 overflow-y-auto bg-white border border-slate-400 p-1.5 text-[12px] font-sans shadow-inner select-none">
              <div className="relative pl-1">
                {/* Dải dọc nối nhánh cây */}
                <div className="absolute left-[9px] top-2 bottom-2 w-px border-l border-dotted border-slate-400 pointer-events-none" />

                {/* 1. Nhóm các dòng máy in nhiệt TTO: DataFlex (Có 2 tuỳ chọn Continuous & Intermittent) */}
                {DATAFLEX_MODELS.map((modelName) => {
                  const variants = CODER_CATALOG.filter(
                    (c) => c.model === modelName,
                  );
                  const isExpanded = !!expandedModels[modelName];
                  const isParentSelected = selectedProfile.model === modelName;

                  return (
                    <div key={modelName} className="relative my-0.5">
                      {/* Dòng cha DataFlex */}
                      <div
                        onClick={() => handleSelectDataFlexParent(modelName)}
                        className={`flex items-center gap-1.5 py-0.5 px-1 cursor-pointer select-none rounded-xs ${
                          isParentSelected && !isExpanded
                            ? "bg-[#cce8ff] border border-[#99d1ff] text-slate-900 font-medium"
                            : "hover:bg-slate-100 text-slate-800"
                        }`}
                      >
                        {/* Hộp [+] / [-] chuẩn Windows TreeView */}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleModelExpand(modelName);
                          }}
                          className="w-2.5 h-2.5 border border-slate-500 bg-white flex items-center justify-center text-[9px] font-mono leading-none flex-shrink-0 cursor-pointer shadow-2xs"
                        >
                          {isExpanded ? "-" : "+"}
                        </button>
                        <span className="truncate">{modelName}</span>
                      </div>

                      {/* 2 Tuỳ chọn con của DataFlex: Continuous (In động) & Intermittent (In tĩnh) */}
                      {isExpanded && (
                        <div className="pl-6 relative">
                          <div className="absolute left-[19px] top-0 bottom-2 w-px border-l border-dotted border-slate-400 pointer-events-none" />
                          {variants.map((v, idx) => {
                            const isSelected = selectedProfile.id === v.id;
                            const isLast = idx === variants.length - 1;
                            const isCont = v.mode === "Continuous";
                            return (
                              <div
                                key={v.id}
                                onClick={() => handleSelectDataFlexVariant(v)}
                                className={`flex items-center justify-between py-1 px-1.5 cursor-pointer relative select-none rounded-xs my-0.5 ${
                                  isSelected
                                    ? "bg-[#3399ff] text-white font-medium shadow-2xs"
                                    : "hover:bg-blue-50 text-slate-800"
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  {/* Nét ngang nhánh cây */}
                                  <span
                                    className={`text-[10px] font-mono ${isSelected ? "text-blue-100" : "text-slate-400"}`}
                                  >
                                    {isLast ? "└─" : "├─"}
                                  </span>
                                  <span className="truncate">{v.mode}</span>
                                </div>
                                <span
                                  className={`text-[10px] px-1.5 py-0.2 rounded font-sans tracking-tight font-medium ${
                                    isSelected
                                      ? "bg-blue-800/60 text-white"
                                      : isCont
                                      ? "bg-blue-100 text-blue-700 border border-blue-200"
                                      : "bg-purple-100 text-purple-700 border border-purple-200"
                                  }`}
                                >
                                  {isCont ? "In động" : "In tĩnh"}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}

                {/* 2. Các dòng máy còn lại (Large Character, CIJ, TIJ) - Không có Continuous/Intermittent */}
                {otherCoders.map((c) => {
                  const isSelected = selectedProfile.id === c.id;
                  return (
                    <div
                      key={c.id}
                      onClick={() => handleSelectOtherCoder(c)}
                      className={`flex items-center gap-2 py-0.5 px-1 cursor-pointer select-none rounded-xs ${
                        isSelected
                          ? "bg-[#3399ff] text-white font-medium shadow-2xs"
                          : "hover:bg-slate-100 text-slate-800"
                      }`}
                    >
                      <span
                        className={`text-[10px] font-mono pl-1 ${isSelected ? "text-blue-100" : "text-slate-400"}`}
                      >
                        ├─
                      </span>
                      <span className="truncate">{c.model}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Format, Orientation & Size Inputs */}
          <div className="w-[280px] h-full flex-shrink-0 flex flex-col justify-between">
            <div className="space-y-2.5">
              {/* Selected Coder & Mode Summary */}
              <div className="p-2 bg-slate-50 border border-slate-300 rounded text-[11px] space-y-1 shadow-2xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-medium">Model:</span>
                  <span className="font-semibold text-slate-800 truncate ml-2" title={selectedProfile.model}>
                    {selectedProfile.model}
                  </span>
                </div>
                {selectedProfile.mode && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Chế độ in:</span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      selectedProfile.mode === 'Continuous'
                        ? 'bg-blue-100 text-blue-800 border border-blue-200'
                        : 'bg-purple-100 text-purple-800 border border-purple-200'
                    }`}>
                      {selectedProfile.mode === 'Continuous' ? 'In động (Continuous)' : 'In tĩnh (Intermittent)'}
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-200">
                  <span>Dòng máy: {selectedProfile.category}</span>
                  <span>{selectedProfile.dpi} DPI</span>
                </div>
              </div>
              {/* Coder Format / Template Selector */}
              {isTij ? (
                <div>
                  <label className="text-[12px] font-medium text-slate-700 block mb-1">
                    Select template
                  </label>
                  <select
                    value={tijTemplate}
                    onChange={(e) => {
                      const tplId = e.target.value;
                      setTijTemplate(tplId);
                      const tpl = TIJ_TEMPLATES.find((t) => t.id === tplId);
                      if (tpl) {
                        setHeight(tpl.defaultHeightMm);
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-[12px] text-slate-800 focus:outline-none"
                  >
                    {TIJ_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : isCij ? (
                <div>
                  <label className="text-[12px] font-medium text-slate-700 block mb-1">
                    Select format
                  </label>
                  <select
                    value={cijFormat}
                    onChange={(e) => {
                      const fmtId = e.target.value;
                      setCijFormat(fmtId);
                      const fmt = CIJ_FORMATS.find((f) => f.id === fmtId);
                      if (fmt) {
                        setWidth(fmt.widthMm);
                        setHeight(fmt.heightMm);
                      }
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-[12px] text-slate-800 focus:outline-none"
                  >
                    {CIJ_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="text-[12px] font-medium text-slate-700 block mb-1">
                    Select format
                  </label>
                  <select
                    value="Default"
                    disabled
                    className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1.5 text-[12px] text-slate-700 cursor-not-allowed focus:outline-none"
                  >
                    <option value="Default">Default</option>
                  </select>
                </div>
              )}

              {/* Enter Image Width (mm) */}
              <div>
                <label className="text-[12px] font-medium text-slate-700 block mb-1">
                  Enter Image Width(mm)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={width}
                  onChange={(e) => setWidth(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-[12px] font-mono text-slate-800 focus:outline-none"
                />
              </div>

              {/* Enter Image Height (mm) */}
              <div>
                <label className="text-[12px] font-medium text-slate-700 block mb-1">
                  Enter Image Height(mm)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={height}
                  disabled={isCij && usePredefinedFormats}
                  onChange={(e) => setHeight(parseFloat(e.target.value) || 0)}
                  className={`w-full border border-slate-300 rounded px-2.5 py-1 text-[12px] font-mono text-slate-800 focus:outline-none ${
                    isCij && usePredefinedFormats ? 'bg-slate-100 cursor-not-allowed text-slate-600' : 'bg-white'
                  }`}
                />
              </div>

              {/* CIJ Specific Predefined Formats Checkbox (Ảnh 2) */}
              {isCij && (
                <div className="pt-0.5">
                  <label className="flex items-center gap-1.5 text-[12px] text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={usePredefinedFormats}
                      onChange={(e) => setUsePredefinedFormats(e.target.checked)}
                      className="w-3.5 h-3.5 text-blue-600 rounded"
                    />
                    Use Predefined Formats
                  </label>
                </div>
              )}
            </div>

            {/* Dialog Actions (OK / Cancel) */}
            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={handleOk}
                className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[12px] font-medium text-slate-800 shadow-sm transition-colors"
              >
                OK
              </button>
              <button
                onClick={onClose}
                className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[12px] font-medium text-slate-800 shadow-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
