import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';
import { UsbDriveInfo } from '../../types/electron';

export interface DownloadActionParams {
  mode: 'download' | 'select' | 'printToFile';
  selectedDrive?: string;
  printerIp?: string;
  printerPort?: number;
  keepUserEnteredText?: boolean;
  printLimit?: number;
  unlimited?: boolean;
}

interface DownloadModalProps {
  isOpen: boolean;
  onClose: () => void;
  jobCode: string;
  coderModel: string;
  onConfirmCurrentImage: (params: DownloadActionParams) => void;
}

export const DownloadModal: React.FC<DownloadModalProps> = ({
  isOpen,
  onClose,
  jobCode,
  coderModel,
  onConfirmCurrentImage
}) => {
  const [printerType, setPrinterType] = useState<'realtime' | 'windows'>('realtime');
  const [printLimit, setPrintLimit] = useState<number>(0);
  const [unlimited, setUnlimited] = useState<boolean>(true);
  const [resetOnStartup, setResetOnStartup] = useState<boolean>(false);
  const [imageOption, setImageOption] = useState<'download' | 'select' | 'printToFile'>('select');
  const [keepUserEnteredText, setKeepUserEnteredText] = useState<boolean>(false);

  // USB drives state
  const [usbDrives, setUsbDrives] = useState<UsbDriveInfo[]>([]);
  const [selectedDrive, setSelectedDrive] = useState<string>('');
  const [isScanningUsb, setIsScanningUsb] = useState<boolean>(false);

  // TCP/IP state
  const [printerIp, setPrinterIp] = useState<string>('192.168.1.100');
  const [printerPort, setPrinterPort] = useState<number>(3001);

  // Quét danh sách USB khi mở modal hoặc khi chọn Print to File
  const scanUsbDrives = async () => {
    if (window.electronAPI?.detectUsbDrives) {
      setIsScanningUsb(true);
      try {
        const drives = await window.electronAPI.detectUsbDrives();
        setUsbDrives(drives || []);
        if (drives && drives.length > 0) {
          if (!selectedDrive || !drives.some(d => d.letter === selectedDrive)) {
            setSelectedDrive(drives[0].letter);
          }
        }
      } catch (err: any) {
        console.warn('Lỗi quét ổ USB:', err);
      } finally {
        setIsScanningUsb(false);
      }
    }
  };

  useEffect(() => {
    if (isOpen) {
      scanUsbDrives();
    }
  }, [isOpen, imageOption]);

  useModalEscHandler(isOpen, onClose, 'DownloadModal');

  if (!isOpen) return null;

  const handleCurrentImageClick = () => {
    if (imageOption === 'printToFile') {
      if (!selectedDrive) {
        toast.error('Vui lòng chọn hoặc cắm ổ đĩa USB để xuất bản tin!');
        return;
      }
    }

    onConfirmCurrentImage({
      mode: imageOption,
      selectedDrive,
      printerIp,
      printerPort,
      keepUserEnteredText,
      printLimit,
      unlimited
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[13px] font-sans">
      <div className="bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-lg w-[480px] max-w-[95vw] overflow-hidden flex flex-col">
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
        <div className="p-4 space-y-3.5 bg-[#f8f9fa] text-[13px]">
          {/* Printer Type */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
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
            <div className="flex items-center gap-2 mb-1.5">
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
            <div className="flex items-center gap-2 mb-1.5">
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
            <div className="pl-2 mt-1.5">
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
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-medium text-slate-700">Image Options</span>
              <div className="flex-1 h-px bg-slate-300" />
            </div>
            <div className="space-y-2 pl-2">
              <div className="flex items-center justify-between">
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
              </div>

              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="imageOption"
                    checked={imageOption === 'select'}
                    onChange={() => setImageOption('select')}
                    className="w-3.5 h-3.5 text-blue-600"
                  />
                  <span className="text-slate-700 font-medium">Download and Select</span>
                </label>

                <label className="flex items-center gap-1.5 cursor-pointer text-[12px] text-slate-600 mr-2">
                  <input
                    type="checkbox"
                    checked={keepUserEnteredText}
                    onChange={e => setKeepUserEnteredText(e.target.checked)}
                    className="w-3.5 h-3.5 text-blue-600 rounded"
                  />
                  <span>Keep User Entered Text Fields</span>
                </label>
              </div>

              {/* Cấu hình TCP IP nếu chọn Download hoặc Download and Select */}
              {(imageOption === 'download' || imageOption === 'select') && (
                <div className="ml-5 p-2.5 bg-blue-50/60 border border-blue-200 rounded text-[12px] space-y-2">
                  <div className="font-medium text-blue-900 flex items-center justify-between">
                    <span>Kết nối mạng TCP/IP máy in (Cổng Zipher 3001)</span>
                  </div>
                  <div className="flex gap-2">
                    <div className="flex-1">
                      <label className="text-slate-500 block mb-0.5">Địa chỉ IP máy in:</label>
                      <input
                        type="text"
                        value={printerIp}
                        onChange={e => setPrinterIp(e.target.value)}
                        placeholder="192.168.1.100"
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono text-[12px]"
                      />
                    </div>
                    <div className="w-20">
                      <label className="text-slate-500 block mb-0.5">Cổng Port:</label>
                      <input
                        type="number"
                        value={printerPort}
                        onChange={e => setPrinterPort(parseInt(e.target.value) || 3001)}
                        className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono text-[12px]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Tuỳ chọn Print to File */}
              <div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="imageOption"
                    checked={imageOption === 'printToFile'}
                    onChange={() => setImageOption('printToFile')}
                    className="w-3.5 h-3.5 text-blue-600"
                  />
                  <span className="text-slate-700 font-medium">Print to File</span>
                </label>

                {/* Dropdown danh sách ổ đĩa USB */}
                {imageOption === 'printToFile' && (
                  <div className="ml-5 mt-2 space-y-1.5">
                    <div className="flex gap-1.5">
                      <select
                        value={selectedDrive}
                        onChange={e => setSelectedDrive(e.target.value)}
                        className="flex-1 bg-white border border-slate-300 rounded px-2.5 py-1 text-slate-800 text-[12px] font-mono focus:outline-none"
                      >
                        {usbDrives.length === 0 ? (
                          <option value="">(Chưa phát hiện USB - Vui lòng cắm USB)</option>
                        ) : (
                          usbDrives.map(d => {
                            const freeGb = (d.freeBytes / (1024 * 1024 * 1024)).toFixed(1);
                            const totalGb = (d.sizeBytes / (1024 * 1024 * 1024)).toFixed(1);
                            return (
                              <option key={d.letter} value={d.letter}>
                                {d.letter} {d.name ? `[${d.name}]` : '[USB Drive]'} - {freeGb} GB trống / {totalGb} GB
                              </option>
                            );
                          })
                        )}
                      </select>
                      <button
                        onClick={scanUsbDrives}
                        disabled={isScanningUsb}
                        title="Quét lại danh sách USB"
                        className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-[12px] font-medium text-slate-700 shadow-sm"
                      >
                        {isScanningUsb ? '...' : '↻ Quét USB'}
                      </button>
                    </div>

                    <div className="text-[11px] text-slate-500 italic">
                      Cấu trúc USB xuất ra: <code className="bg-slate-200 px-1 py-0.2 rounded text-[10px]">Jobs/</code>, <code className="bg-slate-200 px-1 py-0.2 rounded text-[10px]">Fonts/</code>, <code className="bg-slate-200 px-1 py-0.2 rounded text-[10px]">Graphics/</code>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Print What */}
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-medium text-slate-700">Print What</span>
              <div className="flex-1 h-px bg-slate-300" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleCurrentImageClick}
                className="py-1.5 px-2 bg-white hover:bg-blue-50 active:bg-blue-100 border-2 border-blue-600 rounded text-[13px] font-semibold text-blue-900 shadow-sm focus:outline-none"
              >
                Current image
              </button>
              <button
                onClick={() => toast.info('Chức năng xuất File CIFF từ đĩa')}
                className="py-1.5 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-300 rounded text-[13px] font-medium text-slate-700 shadow-sm"
              >
                File
              </button>
              <button
                onClick={() => toast.info('Chức năng Database Record')}
                className="py-1.5 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-300 rounded text-[13px] font-medium text-slate-700 shadow-sm"
              >
                Database Record
              </button>
            </div>
          </div>

          {/* Dialog Action Buttons */}
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-300">
            <button
              onClick={() => toast.info('Tài liệu hướng dẫn kết nối máy in và xuất USB theo chuẩn Zipher Text Communications Protocol.')}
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
