import React, { useState } from 'react';
import { CODER_CATALOG, CoderProfile } from '../../lib/coderProfiles';
import { ChevronRight, ChevronDown, Check } from 'lucide-react';

interface SelectCoderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (selected: CoderProfile, width: number, height: number) => void;
  currentCoder?: string;
  currentWidth?: number;
  currentHeight?: number;
}

export const SelectCoderModal: React.FC<SelectCoderModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  currentCoder,
  currentWidth = 53.33,
  currentHeight = 75.0
}) => {
  const [selectedProfile, setSelectedProfile] = useState<CoderProfile>(() => {
    return CODER_CATALOG.find(c => c.model === currentCoder) || CODER_CATALOG[6]; // DataFlex 6330(53mm) Continuous
  });
  const [width, setWidth] = useState<number>(currentWidth);
  const [height, setHeight] = useState<number>(currentHeight);
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    CLARiTY: true,
    'DataFlex 6330(53mm)': true,
    'DataFlex 6230(32mm)': true
  });

  if (!isOpen) return null;

  const toggleNode = (nodeKey: string) => {
    setExpandedNodes(prev => ({ ...prev, [nodeKey]: !prev[nodeKey] }));
  };

  const handleSelectCoder = (profile: CoderProfile) => {
    setSelectedProfile(profile);
    setWidth(profile.defaultWidthMm);
    setHeight(profile.defaultHeightMm);
  };

  const handleOk = () => {
    onConfirm(selectedProfile, width, height);
    onClose();
  };

  // Group by category and submodel
  const clarityGroup = CODER_CATALOG.filter(c => c.category === 'CLARiTY');
  const distinctClarityModels = Array.from(new Set(clarityGroup.map(c => c.model)));

  const dataflexGroup = CODER_CATALOG.filter(c => c.category === 'DataFlex');
  const largeCharGroup = CODER_CATALOG.filter(c => c.category === 'Large Character');
  const cijGroup = CODER_CATALOG.filter(c => c.category === 'CIJ');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[14px]">
      <div className="bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-sm w-[640px] max-w-[95vw] overflow-hidden flex flex-col font-sans">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">CLARiSOFT</span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 flex gap-4 bg-[#f8f9fa]">
          {/* Left: CLARiSOFT Logo Panel with authentic Win32 sunken beveled frame */}
          <div className="w-[180px] flex-shrink-0 bg-[#e0e0e0] border-2 border-t-slate-500 border-l-slate-500 border-r-white border-b-white p-3 flex flex-col items-center justify-center rounded-none shadow-sm">
            <div className="w-24 h-24 mb-2 flex items-center justify-center bg-white border border-slate-300 p-1">
              <img
                src="/clarisoft_logo.bmp"
                alt="CLARiSOFT Logo"
                className="max-w-full max-h-full object-contain"
                onError={(e: any) => {
                  // Fallback if bmp format rendering differs in some webview environments
                  e.target.style.display = 'none';
                  e.target.nextSibling.style.display = 'block';
                }}
              />
              <div style={{ display: 'none' }} className="w-16 h-16">
                <svg viewBox="0 0 100 100" className="w-full h-full">
                  <circle cx="35" cy="35" r="18" fill="none" stroke="#d97706" strokeWidth="6" />
                  <circle cx="65" cy="35" r="18" fill="none" stroke="#334155" strokeWidth="6" />
                  <circle cx="35" cy="65" r="18" fill="none" stroke="#334155" strokeWidth="6" />
                  <circle cx="65" cy="65" r="18" fill="none" stroke="#334155" strokeWidth="6" />
                </svg>
              </div>
            </div>
            <div className="font-black text-[22px] tracking-tight text-slate-900 leading-none">
              CLAR<span className="text-amber-600">i</span>SOFT
            </div>
            <div className="text-[12px] text-slate-600 text-center mt-1 font-medium leading-tight">
              Generic Image Design Software
            </div>
          </div>

          {/* Center: Tree View */}
          <div className="flex-1 flex flex-col">
            <label className="text-[13px] font-medium text-slate-700 mb-1">
              Select the Coder you wish to design for
            </label>
            <div className="flex-1 h-[260px] overflow-y-auto bg-white border border-slate-400 p-2 text-[13px] font-mono shadow-inner">
              {/* CLARiTY node */}
              <div>
                <div
                  onClick={() => toggleNode('CLARiTY')}
                  className="flex items-center gap-1 cursor-pointer hover:bg-blue-50 py-0.5"
                >
                  {expandedNodes['CLARiTY'] ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                  <span className="font-sans font-semibold text-slate-800">CLARiTY</span>
                </div>

                {expandedNodes['CLARiTY'] && (
                  <div className="pl-4">
                    {distinctClarityModels.map(model => {
                      const variants = clarityGroup.filter(c => c.model === model);
                      const hasModes = variants.length > 1;

                      if (hasModes) {
                        const isExpanded = !!expandedNodes[model];
                        return (
                          <div key={model}>
                            <div
                              onClick={() => toggleNode(model)}
                              className="flex items-center gap-1 cursor-pointer hover:bg-blue-50 py-0.5"
                            >
                              {isExpanded ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                              <span className="font-sans text-slate-700">{model}</span>
                            </div>
                            {isExpanded && (
                              <div className="pl-4">
                                {variants.map(v => {
                                  const isSelected = selectedProfile.id === v.id;
                                  return (
                                    <div
                                      key={v.id}
                                      onClick={() => handleSelectCoder(v)}
                                      className={`px-1 py-0.5 cursor-pointer font-sans text-[12px] flex items-center justify-between ${
                                        isSelected ? 'bg-blue-600 text-white font-medium' : 'hover:bg-slate-100 text-slate-700'
                                      }`}
                                    >
                                      <span>{v.mode}</span>
                                      {isSelected && <Check className="w-3 h-3" />}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      } else {
                        const v = variants[0];
                        const isSelected = selectedProfile.id === v.id;
                        return (
                          <div
                            key={v.id}
                            onClick={() => handleSelectCoder(v)}
                            className={`px-1 py-0.5 cursor-pointer font-sans text-[12px] flex items-center justify-between ${
                              isSelected ? 'bg-blue-600 text-white font-medium' : 'hover:bg-slate-100 text-slate-700'
                            }`}
                          >
                            <span>{v.model}</span>
                            {isSelected && <Check className="w-3 h-3" />}
                          </div>
                        );
                      }
                    })}
                  </div>
                )}
              </div>

              {/* DataFlex node */}
              <div className="mt-1">
                <div
                  onClick={() => toggleNode('DataFlex')}
                  className="flex items-center gap-1 cursor-pointer hover:bg-blue-50 py-0.5"
                >
                  {expandedNodes['DataFlex'] ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                  <span className="font-sans font-semibold text-slate-800">DataFlex</span>
                </div>
                {expandedNodes['DataFlex'] && (
                  <div className="pl-4">
                    {dataflexGroup.map(v => (
                      <div
                        key={v.id}
                        onClick={() => handleSelectCoder(v)}
                        className={`px-1 py-0.5 cursor-pointer font-sans text-[12px] ${
                          selectedProfile.id === v.id ? 'bg-blue-600 text-white font-medium' : 'hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {v.model}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Large Character Case Coders */}
              <div className="mt-1">
                {largeCharGroup.map(v => (
                  <div
                    key={v.id}
                    onClick={() => handleSelectCoder(v)}
                    className={`px-1 py-0.5 cursor-pointer font-sans text-[12px] ${
                      selectedProfile.id === v.id ? 'bg-blue-600 text-white font-medium' : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {v.model}
                  </div>
                ))}
              </div>

              {/* CIJ */}
              <div className="mt-1">
                {cijGroup.map(v => (
                  <div
                    key={v.id}
                    onClick={() => handleSelectCoder(v)}
                    className={`px-1 py-0.5 cursor-pointer font-sans text-[12px] ${
                      selectedProfile.id === v.id ? 'bg-blue-600 text-white font-medium' : 'hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {v.model}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Settings & Buttons */}
          <div className="w-[180px] flex-shrink-0 flex flex-col justify-between">
            <div className="space-y-3">
              <div>
                <label className="text-[13px] font-medium text-slate-700 block mb-1">Select format</label>
                <select className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[13px] text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500">
                  <option value="Default">Default</option>
                  <option value="HighResolution">High Resolution (300dpi)</option>
                  <option value="Compact">Compact Format</option>
                </select>
              </div>

              <div className="pt-2">
                <label className="text-[13px] font-medium text-slate-700 block mb-1">
                  Enter Image Width(mm)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={width}
                  onChange={e => setWidth(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-[13px] font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="text-[13px] font-medium text-slate-700 block mb-1">
                  Enter Image Height(mm)
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={height}
                  onChange={e => setHeight(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1 text-[13px] font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Dialog Actions */}
            <div className="flex gap-2 justify-end mt-4 pt-3 border-t border-slate-300">
              <button
                onClick={handleOk}
                className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm transition-colors"
              >
                OK
              </button>
              <button
                onClick={onClose}
                className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm transition-colors"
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
