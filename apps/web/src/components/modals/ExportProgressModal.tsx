import React, { useState } from 'react';
import { ExportedUsbFile } from '../../types/electron';

interface ExportProgressModalProps {
  isOpen: boolean;
  onClose: () => void;
  statusText: string;
  progressPercent: number;
  isCompleted: boolean;
  isError?: boolean;
  errorMessage?: string;
  exportedFiles?: ExportedUsbFile[];
}

export const ExportProgressModal: React.FC<ExportProgressModalProps> = ({
  isOpen,
  onClose,
  statusText,
  progressPercent,
  isCompleted,
  isError = false,
  errorMessage,
  exportedFiles = []
}) => {
  const [showDetail, setShowDetail] = useState<boolean>(false);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] select-none text-[13px] font-sans">
      <div className="bg-[#f0f0f0] border-2 border-slate-300 shadow-2xl rounded-md w-[540px] max-w-[95vw] overflow-hidden flex flex-col">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">Progress</span>
          {isCompleted && (
            <button
              onClick={onClose}
              className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-600 text-[13px] font-bold"
            >
              ✕
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 bg-white space-y-4">
          {/* Header Banner "Overall Progress" */}
          <div className="bg-[#caa037] text-black font-bold px-3 py-1.5 text-[14px] rounded-sm shadow-sm flex items-center justify-between">
            <span>Overall Progress</span>
            <span className="font-mono text-[12px]">{Math.round(progressPercent)}%</span>
          </div>

          {/* Status Label */}
          <div className="text-[13px] font-medium text-slate-800 min-h-[20px]">
            {isError ? (
              <span className="text-red-600 font-semibold">{errorMessage || 'Có lỗi xảy ra trong quá trình xuất'}</span>
            ) : (
              <span>{statusText || (isCompleted ? 'Completed...' : 'Đang xử lý...')}</span>
            )}
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-slate-200 h-6 rounded-sm overflow-hidden p-0.5 border border-slate-300">
            <div
              className={`h-full transition-all duration-300 ${
                isError ? 'bg-red-600' : 'bg-[#15803d]'
              }`}
              style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
            />
          </div>

          {/* CLARICOM Logo Branding */}
          <div className="pt-2 flex items-center gap-3">
            <div className="flex items-center gap-1">
              <div className="w-4 h-4 rounded-full border-2 border-purple-500"></div>
              <div className="w-4 h-4 rounded-full border-2 border-emerald-500 -ml-1.5"></div>
              <div className="w-4 h-4 rounded-full border-2 border-amber-500 -ml-1.5"></div>
              <div className="w-4 h-4 rounded-full border-2 border-blue-500 -ml-1.5"></div>
            </div>
            <div>
              <div className="font-extrabold text-[14px] tracking-wider text-slate-800 leading-none">CLARICOM</div>
              <div className="text-[9px] text-slate-500">Package Coding Management Systems</div>
            </div>
          </div>

          {/* Chi tiết danh sách file (Khi bấm Detail) */}
          {showDetail && (
            <div className="mt-3 p-3 bg-slate-50 border border-slate-200 rounded max-h-[160px] overflow-y-auto text-[11px] font-mono space-y-1">
              <div className="font-bold text-slate-700 pb-1 border-b border-slate-200">
                Danh sách tệp tin đã tạo ({exportedFiles.length} tệp):
              </div>
              {exportedFiles.length === 0 ? (
                <div className="text-slate-400 italic">Chưa có tệp tin nào được ghi</div>
              ) : (
                exportedFiles.map((file, i) => (
                  <div key={i} className="flex justify-between items-center text-slate-700">
                    <span className="truncate max-w-[340px]">
                      <strong className={`px-1 py-0.2 rounded text-[10px] mr-1 ${
                        file.category === 'Job' ? 'bg-blue-100 text-blue-800' :
                        file.category === 'Font' ? 'bg-amber-100 text-amber-800' :
                        'bg-purple-100 text-purple-800'
                      }`}>
                        {file.category}
                      </strong>
                      {file.path}
                    </span>
                    <span className="text-slate-500 whitespace-nowrap">
                      {(file.sizeBytes / 1024).toFixed(1)} KB
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Dialog Actions */}
        <div className="p-3 bg-[#f0f0f0] border-t border-slate-300 flex justify-between items-center">
          <button
            onClick={() => setShowDetail(!showDetail)}
            className="py-1 px-4 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm focus:outline-none"
          >
            {showDetail ? 'Hide Detail' : 'Detail'}
          </button>

          <button
            onClick={onClose}
            disabled={!isCompleted && !isError}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-semibold text-slate-800 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
