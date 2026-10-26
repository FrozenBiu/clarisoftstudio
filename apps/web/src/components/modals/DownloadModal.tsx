import React, { useState } from 'react';
import { toast } from 'sonner';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobCode: string;
  coderModel: string;
  onDownload: (action: 'download' | 'usb') => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({
  isOpen,
  onClose,
  jobCode,
  coderModel,
  onDownload
}) => {
  const [printerType, setPrinterType] = useState<'realtime' | 'windows'>('realtime');
  const [printLimit, setPrintLimit] = useState<number>(0);
  const [unlimited, setUnlimited] = useState<boolean>(true);
  const [resetOnStartup, setResetOnStartup] = useState<boolean>(false);
  const [imageOption, setImageOption] = useState<'download' | 'select' | 'printToFile'>('select');

  // Xử lý phím Esc: blur ô input/dropdown trước, sau đó mới đóng modal
  useModalEscHandler(isOpen, onClose, "DownloadModal");

  if (!isOpen) return null;

  const handleAction = (type: string) => {
    toast.success(`Đã phát lệnh in [${type}] cho máy in: ${coderModel}`);
    onDownload('download');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[14px]">
      <div className="bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-lg w-[460px] max-w-[95vw] overflow-hidden flex flex-col font-sans">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">Download - {jobCode || 'Untitled'}</span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
          >
            ✕
          </button>
        </div>

        {/* Form Body */}
        <div className="p-5 space-y-4 bg-[#f8f9fa] text-[13px]">
          {/* Printer Type */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium text-slate-700">Printer Type</span>
              <div className="flex-1 h-px bg-slate-300" />
            </div>
            <div className="flex gap-6 pl-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="printerType"
                  checked={printerType === 'windows'}
                  onChange={() => setPrinterType('windows')}
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span className="text-slate-700">Windows Printer</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="printerType"
                  checked={printerType === 'realtime'}
                  onChange={() => setPrinterType('realtime')}
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span className="text-slate-700 font-medium">Real-Time Coder</span>
              </label>
            </div>
          </div>

          {/* Select Output Device */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium text-slate-700">Select Output Device</span>
              <div className="flex-1 h-px bg-slate-300" />
            </div>
            <select
              value={coderModel}
              disabled
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-slate-800 text-[13px] focus:outline-none"
            >
              <option value={coderModel}>{`Videojet (CLARITY) ${coderModel}`}</option>
            </select>
          </div>

          {/* Enter Number of Prints Required */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium text-slate-700">Enter Number of Prints Required</span>
              <div className="flex-1 h-px bg-slate-300" />
            </div>
            <div className="flex items-center gap-3 pl-2">
              <input
                type="number"
                disabled={unlimited}
                value={printLimit}
                onChange={e => setPrintLimit(parseInt(e.target.value) || 0)}
                className="w-20 bg-white border border-slate-300 rounded px-2 py-1 text-[13px] font-mono text-slate-800 disabled:bg-slate-100 disabled:text-slate-400"
              />
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unlimited}
                  onChange={e => setUnlimited(e.target.checked)}
                  className="w-3.5 h-3.5 text-blue-600 rounded"
                />
                <span className="text-slate-700">Unlimited</span>
              </label>
            </div>
            <div className="pl-2 mt-2">
              <label className="flex items-center gap-1.5 cursor-pointer text-slate-500 text-[12px]">
                <input
                  type="checkbox"
                  checked={resetOnStartup}
                  onChange={e => setResetOnStartup(e.target.checked)}
                  className="w-3.5 h-3.5 text-blue-600 rounded"
                />
                <span>Reset Print Limit on Start up</span>
              </label>
            </div>
          </div>

          {/* Image Options */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium text-slate-700">Image Options</span>
              <div className="flex-1 h-px bg-slate-300" />
            </div>
            <div className="space-y-1.5 pl-2">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="imageOption"
                  checked={imageOption === 'download'}
                  onChange={() => setImageOption('download')}
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span className="text-slate-700">Download</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="imageOption"
                  checked={imageOption === 'select'}
                  onChange={() => setImageOption('select')}
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span className="text-slate-700">Download and Select</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="imageOption"
                  checked={imageOption === 'printToFile'}
                  onChange={() => setImageOption('printToFile')}
                  className="w-3.5 h-3.5 text-blue-600"
                />
                <span className="text-slate-700">Print to File</span>
              </label>
            </div>
          </div>

          {/* Print What */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="font-medium text-slate-700">Print What</span>
              <div className="flex-1 h-px bg-slate-300" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleAction('Current image')}
                className="py-1.5 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-blue-500 rounded text-[13px] font-medium text-slate-800 shadow-sm"
              >
                Current image
              </button>
              <button
                onClick={() => handleAction('File')}
                className="py-1.5 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-300 rounded text-[13px] font-medium text-slate-800 shadow-sm"
              >
                File
              </button>
              <button
                onClick={() => handleAction('Database Record')}
                className="py-1.5 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-300 rounded text-[13px] font-medium text-slate-800 shadow-sm"
              >
                Database Record
              </button>
            </div>
          </div>

          {/* Dialog Action Buttons */}
          <div className="flex justify-end gap-2 pt-3 border-t border-slate-300">
            <button
              onClick={() => toast.info('CLARiSOFT Download Help')}
              className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
            >
              Help
            </button>
            <button
              onClick={onClose}
              className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
