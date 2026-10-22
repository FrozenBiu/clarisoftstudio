import React, { useState, useEffect, useRef } from 'react';
import {
  DateCalculationTemplate,
  DateCalculationUnit,
  calculateDateOffset,
  formatCalculationPreview,
} from '../../lib/dateFormatter';
import { toast } from 'sonner';

interface DateCalculationPropertiesModalProps {
  isOpen: boolean;
  initialTemplate?: DateCalculationTemplate | null;
  existingTemplates?: DateCalculationTemplate[];
  onClose: () => void;
  onSave: (template: DateCalculationTemplate) => void;
}

export const DateCalculationPropertiesModal: React.FC<DateCalculationPropertiesModalProps> = ({
  isOpen,
  initialTemplate,
  existingTemplates = [],
  onClose,
  onSave,
}) => {
  const [name, setName] = useState<string>('');
  const [referenceDate, setReferenceDate] = useState<string>('Current Date');
  const [offsetValue, setOffsetValue] = useState<number>(0);
  const [offsetUnit, setOffsetUnit] = useState<DateCalculationUnit>('Days');
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTemplate) {
      setName(initialTemplate.name || initialTemplate.label || '');
      setReferenceDate(initialTemplate.referenceDate || 'Current Date');
      setOffsetValue(initialTemplate.offsetValue ?? 0);
      setOffsetUnit(initialTemplate.offsetUnit || 'Days');
    } else {
      setName('');
      setReferenceDate('Current Date');
      setOffsetValue(0);
      setOffsetUnit('Days');
    }
  }, [isOpen, initialTemplate]);

  // Căn giữa hộp thoại khi mở
  useEffect(() => {
    if (isOpen && !position) {
      const modalWidth = 440;
      const modalHeight = 360;
      const initialX = Math.max(20, (window.innerWidth - modalWidth) / 2);
      const initialY = Math.max(20, (window.innerHeight - modalHeight) / 2);
      setPosition({ x: initialX, y: initialY });
    }
  }, [isOpen, position]);

  // Escape để đóng hộp thoại
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Kéo thả (drag & drop)
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startPosX = position?.x ?? Math.max(20, (window.innerWidth - 440) / 2);
    const startPosY = position?.y ?? Math.max(20, (window.innerHeight - 360) / 2);

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startMouseX;
      const dy = moveEvent.clientY - startMouseY;
      const modalWidth = modalRef.current?.offsetWidth || 440;
      const modalHeight = modalRef.current?.offsetHeight || 360;
      const minX = 0;
      const maxX = Math.max(0, window.innerWidth - modalWidth);
      const minY = 0;
      const maxY = Math.max(0, window.innerHeight - modalHeight);

      setPosition({
        x: Math.min(Math.max(minX, startPosX + dx), maxX),
        y: Math.min(Math.max(minY, startPosY + dy), maxY),
      });
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  if (!isOpen) return null;

  // Tính kết quả Preview theo thời gian thực
  const targetDate = calculateDateOffset(new Date(), offsetValue, offsetUnit);
  const previewString = formatCalculationPreview(targetDate);

  const handleOk = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error('Vui lòng nhập tên cho template (Calculation Name)!');
      return;
    }

    const isDuplicate = existingTemplates.some(
      (t) =>
        (t.name?.toLowerCase() === trimmed.toLowerCase() ||
          t.label?.toLowerCase() === trimmed.toLowerCase()) &&
        t.id !== initialTemplate?.id,
    );

    if (isDuplicate) {
      toast.error(`Template "${trimmed}" đã tồn tại! Vui lòng chọn tên khác.`);
      return;
    }

    const now = new Date();
    const daysOffset = Math.round(
      (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
    );

    const resultTemplate: DateCalculationTemplate = {
      id: initialTemplate?.id || `calc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      label: trimmed,
      referenceDate,
      offsetValue,
      offsetUnit,
      daysOffset,
      description: `+${offsetValue} ${offsetUnit}`,
    };

    onSave(resultTemplate);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[70] pointer-events-none select-none text-[13px]">
      <div
        ref={modalRef}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
        }
        className="fixed pointer-events-auto bg-[#f0f0f0] border-2 border-white shadow-[0_16px_50px_rgba(0,0,0,0.4)] rounded-sm w-[440px] max-w-[95vw] overflow-hidden flex flex-col font-sans text-slate-800"
      >
        {/* Title Bar */}
        <div
          onMouseDown={handleTitleMouseDown}
          className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between cursor-move active:cursor-grabbing"
        >
          <span className="font-semibold text-slate-800 text-[13px] pointer-events-none">
            Date Calculation Properties
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => toast.info('Cấu hình thông số hạn dùng (Offset) tính từ ngày tham chiếu.')}
              className="w-5 h-5 flex items-center justify-center rounded hover:bg-slate-300 text-slate-600 text-xs font-bold"
              title="Trợ giúp"
            >
              ?
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
              title="Đóng (Esc)"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tab Header (1 tab Calculation) */}
        <div className="px-3 pt-2.5 bg-[#f0f0f0] border-b border-slate-300 flex items-center">
          <div className="bg-white border-t border-l border-r border-slate-300 px-3.5 py-1 text-xs font-semibold text-slate-800 rounded-t shadow-sm">
            Calculation
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 bg-white space-y-4">
          {/* Preview Box */}
          <fieldset className="border border-slate-300 rounded px-3 py-2 bg-[#f8f9fa] shadow-inner">
            <legend className="text-xs text-slate-600 px-1 font-medium">
              Preview
            </legend>
            <div className="font-mono text-sm text-slate-800 font-bold py-0.5">
              {previewString}
            </div>
          </fieldset>

          {/* Row 1: Calculation Name & Reference Date */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="text-slate-700 text-xs block mb-1 font-medium">
                Calculation Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên template (vd: 1 nam)"
                className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
              />
            </div>

            <div>
              <label className="text-slate-700 text-xs block mb-1 font-medium">
                Reference Date
              </label>
              <select
                value={referenceDate}
                onChange={(e) => setReferenceDate(e.target.value)}
                className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              >
                <option value="Current Date">Current Date</option>
              </select>
            </div>
          </div>

          {/* Row 2: Default Offset & Units */}
          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="text-slate-700 text-xs block mb-1 font-medium">
                Default Offset
              </label>
              <div className="relative flex items-center">
                <input
                  type="number"
                  min="0"
                  max="9999"
                  value={offsetValue}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    setOffsetValue(isNaN(val) ? 0 : Math.max(0, val));
                  }}
                  className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono pr-7"
                />
                <div className="absolute right-1 flex flex-col justify-center h-full py-0.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setOffsetValue((v) => v + 1)}
                    className="h-3 px-1 hover:bg-slate-200 text-slate-600 text-[9px] flex items-center justify-center rounded-t"
                  >
                    ▲
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setOffsetValue((v) => Math.max(0, v - 1))}
                    className="h-3 px-1 hover:bg-slate-200 text-slate-600 text-[9px] flex items-center justify-center rounded-b"
                  >
                    ▼
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="text-slate-700 text-xs block mb-1 font-medium">
                Units
              </label>
              <select
                value={offsetUnit}
                onChange={(e) => setOffsetUnit(e.target.value as DateCalculationUnit)}
                className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-xs text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans"
              >
                <option value="Days">Days</option>
                <option value="Weeks">Weeks</option>
                <option value="Months">Months</option>
                <option value="Years">Years</option>
              </select>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-4 py-3 bg-[#f0f0f0] border-t border-slate-300 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleOk}
            className="min-w-[75px] px-3.5 py-1.5 bg-[#e1e1e1] hover:bg-[#d5d5d5] active:bg-[#c8c8c8] border border-[#adadad] rounded text-xs text-slate-800 font-medium transition-colors shadow-sm"
          >
            OK
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[75px] px-3.5 py-1.5 bg-[#e1e1e1] hover:bg-[#d5d5d5] active:bg-[#c8c8c8] border border-[#adadad] rounded text-xs text-slate-800 font-medium transition-colors shadow-sm"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
