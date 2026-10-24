import React, { useState, useEffect, useRef } from 'react';
import {
  AVAILABLE_TIME_TOKENS,
  formatTokens,
  TimeSeparatorType
} from '../../lib/timeFormatter';

interface AdvancedTimeBuilderModalProps {
  isOpen: boolean;
  initialTokens?: string[];
  initialFormat: string;
  initialSeparator: TimeSeparatorType;
  onClose: () => void;
  onApply: (tokens: string[], customFormat: string) => void;
}

export const AdvancedTimeBuilderModal: React.FC<AdvancedTimeBuilderModalProps> = ({
  isOpen,
  initialTokens,
  initialFormat,
  initialSeparator,
  onClose,
  onApply
}) => {
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [selectedAvailable, setSelectedAvailable] = useState<string>('HH');
  const [selectedResultIndex, setSelectedResultIndex] = useState<number | null>(null);
  const [constantText, setConstantText] = useState<string>(':');
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);

  // Khởi tạo danh sách Selected Formats khi mở hộp thoại
  useEffect(() => {
    if (!isOpen) return;

    if (initialTokens && initialTokens.length > 0) {
      setSelectedTokens([...initialTokens]);
      setSelectedResultIndex(initialTokens.length - 1);
    } else {
      // Phân tách mặc định nếu chưa có tokens mảng
      if (initialFormat === 'HH:mm') {
        setSelectedTokens(['HH', ':', 'mm']);
      } else if (initialFormat === 'hh:mm') {
        setSelectedTokens(['hh', ':', 'mm']);
      } else if (initialFormat === 'HH:mm:ss') {
        setSelectedTokens(['HH', ':', 'mm', ':', 'ss']);
      } else if (initialFormat === 'hh:mm:ss') {
        setSelectedTokens(['hh', ':', 'mm', ':', 'ss']);
      } else if (initialFormat) {
        setSelectedTokens([initialFormat]);
      } else {
        setSelectedTokens(['HH', ':', 'mm']);
      }
      setSelectedResultIndex(0);
    }
    setConstantText(':');
  }, [isOpen, initialTokens, initialFormat]);

  // Căn giữa hộp thoại khi mở
  useEffect(() => {
    if (isOpen && !position) {
      const modalWidth = 530;
      const modalHeight = 440;
      const initialX = Math.max(20, (window.innerWidth - modalWidth) / 2);
      const initialY = Math.max(20, (window.innerHeight - modalHeight) / 2);
      setPosition({ x: initialX, y: initialY });
    }
  }, [isOpen, position]);

  // Phím tắt Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Xử lý kéo thả (drag & drop) theo Title Bar
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startPosX = position?.x ?? (window.innerWidth - 530) / 2;
    const startPosY = position?.y ?? (window.innerHeight - 440) / 2;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startMouseX;
      const dy = moveEvent.clientY - startMouseY;
      const modalWidth = modalRef.current?.offsetWidth || 530;
      const modalHeight = modalRef.current?.offsetHeight || 440;

      const minX = 0;
      const maxX = Math.max(0, window.innerWidth - modalWidth);
      const minY = 0;
      const maxY = Math.max(0, window.innerHeight - 40);

      const nextX = Math.min(Math.max(minX, startPosX + dx), maxX);
      const nextY = Math.min(Math.max(minY, startPosY + dy), maxY);

      setPosition({ x: nextX, y: nextY });
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  if (!isOpen) return null;

  // Thêm định dạng từ Available Formats sang Selected Formats
  const handleAddAvailable = () => {
    if (!selectedAvailable) return;
    setSelectedTokens(prev => {
      const next = [...prev, selectedAvailable];
      setSelectedResultIndex(next.length - 1);
      return next;
    });
  };

  // Xóa mục đang chọn trong Selected Formats
  const handleRemoveSelected = () => {
    if (selectedResultIndex === null || selectedResultIndex < 0 || selectedResultIndex >= selectedTokens.length) {
      return;
    }
    setSelectedTokens(prev => {
      const next = prev.filter((_, idx) => idx !== selectedResultIndex);
      const nextIdx = next.length > 0 ? Math.min(selectedResultIndex, next.length - 1) : null;
      setSelectedResultIndex(nextIdx);
      return next;
    });
  };

  // Di chuyển lên (Move Up)
  const handleMoveUp = () => {
    if (selectedResultIndex === null || selectedResultIndex <= 0) return;
    setSelectedTokens(prev => {
      const next = [...prev];
      const temp = next[selectedResultIndex - 1];
      next[selectedResultIndex - 1] = next[selectedResultIndex];
      next[selectedResultIndex] = temp;
      setSelectedResultIndex(selectedResultIndex - 1);
      return next;
    });
  };

  // Di chuyển xuống (Move Down)
  const handleMoveDown = () => {
    if (selectedResultIndex === null || selectedResultIndex >= selectedTokens.length - 1) return;
    setSelectedTokens(prev => {
      const next = [...prev];
      const temp = next[selectedResultIndex + 1];
      next[selectedResultIndex + 1] = next[selectedResultIndex];
      next[selectedResultIndex] = temp;
      setSelectedResultIndex(selectedResultIndex + 1);
      return next;
    });
  };

  // Thêm Constant Text
  const handleAddConstant = () => {
    if (!constantText) return;
    setSelectedTokens(prev => {
      const next = [...prev, constantText];
      setSelectedResultIndex(next.length - 1);
      return next;
    });
  };

  const handleOk = () => {
    const combinedFormat = selectedTokens.join('');
    onApply(selectedTokens, combinedFormat || 'HH:mm');
    onClose();
  };

  const previewString = formatTokens(selectedTokens, new Date());
  const combinedPattern = selectedTokens.join('');

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none select-none text-[13px]">
      <div
        ref={modalRef}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
        }
        className="fixed pointer-events-auto bg-[#f0f0f0] border-2 border-white shadow-[0_12px_40px_rgba(0,0,0,0.4)] rounded-lg w-[530px] max-w-[95vw] overflow-hidden flex flex-col font-sans"
      >
        {/* Title Bar */}
        <div
          onMouseDown={handleTitleMouseDown}
          className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between cursor-move select-none active:cursor-grabbing"
        >
          <span className="font-semibold text-slate-800 text-[13px] pointer-events-none">
            Advanced Time Builder
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
            title="Đóng (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 bg-[#f8f9fa] space-y-3.5">
          {/* Live Preview */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <span className="text-slate-600 text-xs font-medium">Preview</span>
              <span className="text-[11px] font-mono text-slate-500">Pattern: {combinedPattern || '<Empty>'}</span>
            </div>
            <div className="w-full bg-slate-100 border border-slate-300 px-3 py-1.5 font-mono text-[16px] font-bold text-slate-800 rounded min-h-[38px] flex items-center overflow-x-auto whitespace-nowrap shadow-inner">
              {previewString || '<Empty>'}
            </div>
          </div>

          {/* 2-Column Format Builder (Screenshot 2) */}
          <div className="flex items-start gap-3">
            {/* Left: Available Formats */}
            <div className="flex-1">
              <span className="text-slate-700 text-xs font-normal block mb-1">
                Available Formats
              </span>
              <div className="bg-white border border-slate-400 rounded h-[185px] overflow-y-auto p-1 font-sans text-xs">
                {AVAILABLE_TIME_TOKENS.map(token => (
                  <div
                    key={token}
                    onClick={() => setSelectedAvailable(token)}
                    onDoubleClick={() => {
                      setSelectedAvailable(token);
                      setSelectedTokens(prev => [...prev, token]);
                      setSelectedResultIndex(selectedTokens.length);
                    }}
                    className={`px-2 py-0.5 cursor-pointer rounded-sm select-none ${
                      selectedAvailable === token
                        ? 'bg-[#0078d7] text-white'
                        : 'text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    {token}
                  </div>
                ))}
              </div>
            </div>

            {/* Middle: Add / Remove Buttons */}
            <div className="flex flex-col gap-2 pt-10 self-center">
              <button
                type="button"
                onClick={handleAddAvailable}
                className="w-24 px-2 py-1 bg-white hover:bg-slate-50 active:bg-slate-200 border border-slate-400 rounded text-xs text-slate-800 shadow-sm"
              >
                Add -&gt;
              </button>
              <button
                type="button"
                onClick={handleRemoveSelected}
                disabled={selectedResultIndex === null || selectedTokens.length === 0}
                className="w-24 px-2 py-1 bg-white hover:bg-slate-50 active:bg-slate-200 border border-slate-400 rounded text-xs text-slate-800 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                &lt;- Remove
              </button>
            </div>

            {/* Right: Selected Formats */}
            <div className="flex-1">
              <span className="text-slate-700 text-xs font-normal block mb-1">
                Selected Formats
              </span>
              <div className="bg-white border border-slate-400 rounded h-[185px] overflow-y-auto p-1 font-sans text-xs">
                {selectedTokens.length === 0 ? (
                  <div className="p-2 text-slate-400 italic text-[11px] text-center">
                    Chưa có thành phần nào
                  </div>
                ) : (
                  selectedTokens.map((token, idx) => (
                    <div
                      key={`${token}_${idx}`}
                      onClick={() => setSelectedResultIndex(idx)}
                      onDoubleClick={handleRemoveSelected}
                      className={`px-2 py-0.5 cursor-pointer rounded-sm select-none font-mono ${
                        selectedResultIndex === idx
                          ? 'bg-[#0078d7] text-white'
                          : 'text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {token}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Far Right: Move Up / Down Buttons */}
            <div className="flex flex-col gap-2 pt-10">
              <button
                type="button"
                onClick={handleMoveUp}
                disabled={selectedResultIndex === null || selectedResultIndex <= 0}
                className="w-20 px-2 py-1 bg-white hover:bg-slate-50 active:bg-slate-200 border border-slate-400 rounded text-xs text-slate-800 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Move Up
              </button>
              <button
                type="button"
                onClick={handleMoveDown}
                disabled={selectedResultIndex === null || selectedResultIndex >= selectedTokens.length - 1}
                className="w-20 px-2 py-1 bg-white hover:bg-slate-50 active:bg-slate-200 border border-slate-400 rounded text-xs text-slate-800 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Move Down
              </button>
            </div>
          </div>

          {/* Constant Text Input (Screenshot 2) */}
          <div className="pt-1">
            <span className="text-slate-700 text-xs font-normal block mb-1">
              Constant Text
            </span>
            <div className="flex items-center gap-3">
              <input
                type="text"
                value={constantText}
                onChange={e => setConstantText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddConstant();
                  }
                }}
                placeholder="Nhập dấu phân cách hoặc chữ tự do (vd: :, -, /, khoảng trắng...)"
                className="flex-1 bg-white border border-slate-400 rounded px-2.5 py-1 text-xs font-mono text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleAddConstant}
                className="w-24 px-2 py-1 bg-white hover:bg-slate-50 active:bg-slate-200 border border-slate-400 rounded text-xs text-slate-800 shadow-sm"
              >
                Add -&gt;
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex justify-end gap-2 p-3 border-t border-slate-300 bg-[#f0f0f0]">
          <button
            type="button"
            onClick={handleOk}
            className="w-20 py-1 bg-white hover:bg-slate-50 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            OK
          </button>
          <button
            type="button"
            onClick={onClose}
            className="w-20 py-1 bg-white hover:bg-slate-50 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
