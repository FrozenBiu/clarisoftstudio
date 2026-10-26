import React, { useState, useEffect } from 'react';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';

interface FieldSpacingModalProps {
  isOpen: boolean;
  direction: 'horizontal' | 'vertical';
  onClose: () => void;
  onConfirm: (spacingMm: number) => void;
}

export const FieldSpacingModal: React.FC<FieldSpacingModalProps> = ({
  isOpen,
  direction,
  onClose,
  onConfirm
}) => {
  const [spacing, setSpacing] = useState<string>('0');

  // Xử lý phím Esc: blur ô input/dropdown trước, sau đó mới đóng modal
  useModalEscHandler(isOpen, onClose, "FieldSpacingModal");

  useEffect(() => {
    if (isOpen) {
      setSpacing('0');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleOk = () => {
    const val = parseFloat(spacing);
    onConfirm(isNaN(val) ? 0 : val);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-[1px]">
      <div className="w-[320px] bg-[#f0f0f0] border border-slate-400 rounded-lg shadow-2xl overflow-hidden font-sans text-xs select-none">
        {/* Title Bar */}
        <div className="flex items-center justify-between px-3 py-1.5 bg-[#e2e8f0] border-b border-slate-300">
          <span className="font-semibold text-slate-800 text-[13px]">Field spacing</span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center text-slate-600 hover:bg-red-500 hover:text-white rounded transition-colors text-xs"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-4 flex gap-4 items-center">
          {/* Visual Diagram Box */}
          <div className="w-20 h-20 bg-white border border-slate-300 rounded flex flex-col items-center justify-center shadow-inner shrink-0">
            {direction === 'horizontal' ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-bold font-serif text-slate-800">A</span>
                <svg width="28" height="12" viewBox="0 0 28 12" className="text-red-500">
                  <path
                    d="M 5 6 L 23 6 M 5 6 L 9 2 M 5 6 L 9 10 M 23 6 L 19 2 M 23 6 L 19 10"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
                <span className="text-xl font-bold font-serif text-slate-800">B</span>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-0.5">
                <span className="text-base font-bold font-serif text-slate-800 leading-none">A</span>
                <svg width="12" height="24" viewBox="0 0 12 24" className="text-red-500">
                  <path
                    d="M 6 5 L 6 19 M 6 5 L 2 9 M 6 5 L 10 9 M 6 19 L 2 15 M 6 19 L 10 15"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
                <span className="text-base font-bold font-serif text-slate-800 leading-none">B</span>
              </div>
            )}
          </div>

          {/* Form Input */}
          <div className="flex-1 space-y-1.5">
            <span className="text-slate-700 text-xs font-medium block">Field spacing</span>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                step="0.5"
                min="-100"
                max="500"
                autoFocus
                value={spacing}
                onChange={(e) => setSpacing(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleOk();
                }}
                className="w-20 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-mono text-slate-800 focus:outline-none"
              />
              <span className="text-slate-600 text-xs">mm</span>
            </div>
          </div>
        </div>

        {/* Dialog Actions */}
        <div className="flex justify-end gap-2 px-3 py-2.5 border-t border-slate-300 bg-[#e8e8e8]">
          <button
            onClick={handleOk}
            className="w-18 px-3 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-xs font-medium text-slate-800 shadow-sm"
          >
            OK
          </button>
          <button
            onClick={onClose}
            className="w-18 px-3 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-xs font-medium text-slate-800 shadow-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
