import React, { useState } from 'react';
import { toast } from 'sonner';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';

interface OptionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  snapToGrid: boolean;
  onToggleSnap: () => void;
  screenBgColor: string;
  onScreenBgChange: (color: string) => void;
}

export const OptionsModal: React.FC<OptionsModalProps> = ({
  isOpen,
  onClose,
  snapToGrid,
  onToggleSnap,
  screenBgColor,
  onScreenBgChange
}) => {
  const [activeTab, setActiveTab] = useState<'editing' | 'general' | 'printing' | 'database' | 'printmode' | 'sscc'>('editing');
  const [gridSize, setGridSize] = useState<number>(5);
  const [displayGrid, setDisplayGrid] = useState<boolean>(true);
  const [commType, setCommType] = useState<'serial' | 'tcp'>('tcp');
  const [ipAddress, setIpAddress] = useState<string>('192.168.1.100');
  const [port, setPort] = useState<number>(3001);

  // Xử lý phím Esc: blur ô input/dropdown trước, sau đó mới đóng modal
  useModalEscHandler(isOpen, onClose, "OptionsModal");

  if (!isOpen) return null;

  const handleApply = () => {
    toast.success('Đã áp dụng các thiết lập CLARiSOFT');
  };

  const handleOk = () => {
    handleApply();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[14px]">
      <div className="bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-lg w-[490px] max-w-[95vw] overflow-hidden flex flex-col font-sans">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">CLARiSOFT Options</span>
          <div className="flex items-center gap-1.5">
            <button className="text-slate-500 hover:text-slate-700 text-xs font-bold">?</button>
            <button
              onClick={onClose}
              className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tab Headers */}
        <div className="flex border-b border-slate-300 bg-slate-200 px-2 pt-1 gap-1 text-[13px]">
          {(['editing', 'general', 'printing', 'database', 'printmode', 'sscc'] as const).map(tab => {
            const labels = {
              editing: 'Editing',
              general: 'General',
              printing: 'Printing',
              database: 'Database Setup',
              printmode: 'Print Mode',
              sscc: 'SSCC'
            };
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
                  isActive
                    ? 'bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]'
                    : 'bg-slate-200 border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {labels[tab]}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="p-4 bg-[#f8f9fa] min-h-[360px] text-[13px]">
          {activeTab === 'editing' && (
            <div className="space-y-4">
              {/* Workspace Settings */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-slate-700">Workspace Settings</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="space-y-2 pl-2">
                  <div className="flex items-center gap-4">
                    <span className="text-slate-600 w-24">Design Units</span>
                    <select className="bg-white border border-slate-300 rounded px-2 py-0.5 text-xs text-slate-800">
                      <option value="mm">mm</option>
                      <option value="inch">inches</option>
                    </select>
                  </div>

                  <div className="flex gap-6 pt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-xs">
                      <input type="checkbox" className="w-3.5 h-3.5 rounded text-blue-600" />
                      Allow Off-Image Fields
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-xs">
                      <input type="checkbox" className="w-3.5 h-3.5 rounded text-blue-600" />
                      Show Field Borders
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">Image Background Colour</span>
                      <div className="w-24 h-6 bg-white border border-slate-400 shadow-inner rounded" />
                    </div>
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">Screen Background Colour</span>
                      <div className="flex items-center gap-2">
                        <div
                          className="w-24 h-6 border border-slate-400 shadow-inner rounded cursor-pointer"
                          style={{ backgroundColor: screenBgColor }}
                          onClick={() => onScreenBgChange(screenBgColor === '#ea580c' ? '#f39200' : '#ea580c')}
                        />
                        <span className="text-[11px] text-slate-400 font-mono">{screenBgColor}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Layout Grid */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-slate-700">Layout Grid</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="space-y-2 pl-2">
                  <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-xs">
                    <input
                      type="checkbox"
                      checked={displayGrid}
                      onChange={e => setDisplayGrid(e.target.checked)}
                      className="w-3.5 h-3.5 rounded text-blue-600"
                    />
                    Display Layout Grid
                  </label>

                  <div className="grid grid-cols-2 gap-4 items-center">
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">Layout Grid Size(mm)</span>
                      <input
                        type="number"
                        value={gridSize}
                        onChange={e => setGridSize(parseInt(e.target.value) || 5)}
                        className="w-20 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <span className="text-slate-600 text-xs block mb-1">Layout Grid Colour</span>
                      <div className="w-20 h-6 bg-slate-400 border border-slate-500 rounded" />
                    </div>
                  </div>

                  <div className="pt-1">
                    <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-xs">
                      <input
                        type="checkbox"
                        checked={snapToGrid}
                        onChange={onToggleSnap}
                        className="w-3.5 h-3.5 rounded text-blue-600"
                      />
                      Snap-To Layout Grid
                    </label>
                  </div>
                </div>
              </div>

              {/* Selected Field Handles */}
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-slate-700">Selected Field Handles</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="grid grid-cols-2 gap-4 items-center pl-2">
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">Handle Size (pixels)</span>
                    <input
                      type="number"
                      defaultValue={6}
                      className="w-20 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">Handle Colour</span>
                    <div className="w-20 h-6 bg-blue-600 border border-slate-500 rounded" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'printing' && (
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-slate-700">Communication Settings</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="space-y-3 pl-2">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="commType"
                      checked={commType === 'serial'}
                      onChange={() => setCommType('serial')}
                      className="w-3.5 h-3.5 text-blue-600"
                    />
                    <span className="text-slate-700 text-xs">Use Serial Port Communications</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="commType"
                      checked={commType === 'tcp'}
                      onChange={() => setCommType('tcp')}
                      className="w-3.5 h-3.5 text-blue-600"
                    />
                    <span className="text-slate-700 text-xs font-medium">Use TCP/IP Communications</span>
                  </label>

                  {commType === 'tcp' && (
                    <div className="pl-6 space-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600 w-32">IP Address:</span>
                        <input
                          type="text"
                          value={ipAddress}
                          onChange={e => setIpAddress(e.target.value)}
                          className="w-40 bg-white border border-slate-300 rounded px-2 py-0.5 font-mono text-xs text-slate-800"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600 w-32">Port:</span>
                        <input
                          type="number"
                          value={port}
                          onChange={e => setPort(parseInt(e.target.value) || 3001)}
                          className="w-20 bg-white border border-slate-300 rounded px-2 py-0.5 font-mono text-xs text-slate-800"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium text-slate-700">Windows Printer Setup</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="space-y-1 pl-2 text-xs text-slate-700">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" defaultChecked className="w-3.5 h-3.5 text-blue-600 rounded" />
                    Prompt for Variable Data on Windows Printers
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" defaultChecked className="w-3.5 h-3.5 text-blue-600 rounded" />
                    Use Outline Box on Windows Printers
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab !== 'editing' && activeTab !== 'printing' && (
            <div className="flex flex-col items-center justify-center h-48 text-slate-400">
              <span className="text-xs">Tính năng cấu hình tiêu chuẩn {activeTab.toUpperCase()}</span>
            </div>
          )}
        </div>

        {/* Buttons */}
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
          <button
            onClick={() => toast.info('CLARiSOFT Help')}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            Help
          </button>
        </div>
      </div>
    </div>
  );
};
