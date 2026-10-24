import React, { useState, useRef, useEffect } from 'react';
import { 
  Ean128AiDefinition, 
  Ean128SelectedAiItem, 
  validateEan128Item,
  validateEan128CheckDigit,
  formatEan128Date,
  parseEan128Date,
  CiffField 
} from '@claritysoft/ciff-engine';
import { toast } from 'sonner';
import { playWindowsModalDing } from '../../lib/soundUtils';

interface Ean128AiDialogProps {
  isOpen: boolean;
  aiDef: Ean128AiDefinition;
  initialItem?: Ean128SelectedAiItem;
  existingFields?: CiffField[];
  onSave: (item: Ean128SelectedAiItem) => void;
  onClose: () => void;
}

export const Ean128AiDialog: React.FC<Ean128AiDialogProps> = ({
  isOpen,
  aiDef,
  initialItem,
  existingFields = [],
  onSave,
  onClose,
}) => {
  const [sourceType, setSourceType] = useState<'user' | 'field'>(
    initialItem?.sourceType || 'user'
  );

  // Vị trí kéo thả tự do
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [flashCount, setFlashCount] = useState<number>(0);

  const triggerModalWarning = () => {
    if (checkDigitPrompt?.isOpen) return;
    playWindowsModalDing();
    setFlashCount(1);
    setTimeout(() => setFlashCount(2), 70);
    setTimeout(() => setFlashCount(3), 140);
    setTimeout(() => setFlashCount(4), 210);
    setTimeout(() => setFlashCount(0), 280);
  };

  // Date AI state
  const isDateAi = !!aiDef.isDate;
  const initialDateParsed = isDateAi
    ? parseEan128Date(initialItem?.value || aiDef.defaultVal || '')
    : { date: new Date(), format: 'YYMMDD' as const };

  const [dateFormat, setDateFormat] = useState<'YYMMDD' | 'YYMM00'>(
    (initialItem?.dateFormat as any) || initialDateParsed.format || 'YYMMDD'
  );
  const [currentDate, setCurrentDate] = useState<Date>(initialDateParsed.date);

  const [userValue, setUserValue] = useState<string>(() => {
    if (initialItem?.sourceType === 'user' && initialItem.value) {
      return initialItem.value;
    }
    if (isDateAi) {
      return formatEan128Date(initialDateParsed.date, dateFormat);
    }
    return aiDef.defaultVal || '';
  });

  const [selectedFieldName, setSelectedFieldName] = useState<string>(
    initialItem?.sourceFieldName || (existingFields[0]?.name || '')
  );

  // Modal lỗi Check Digit giống ảnh chụp CLARiSOFT
  const [checkDigitPrompt, setCheckDigitPrompt] = useState<{
    isOpen: boolean;
    correctedValue: string;
    expectedCheckDigit: string;
  } | null>(null);

  const dateInputRef = useRef<HTMLInputElement>(null);

  // Khởi tạo vị trí ban đầu (lệch nhẹ so với Builder)
  useEffect(() => {
    if (isOpen) {
      if (!position) {
        const modalWidth = 480;
        const modalHeight = 440;
        const initialX = Math.min(
          Math.max(30, window.innerWidth - modalWidth - 40),
          Math.max(30, (window.innerWidth - modalWidth) / 2 + 150)
        );
        const initialY = Math.max(40, Math.min(120, (window.innerHeight - modalHeight) / 2 + 20));
        setPosition({ x: initialX, y: initialY });
      }
    }
  }, [isOpen]);

  // Phím tắt Escape để đóng
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !checkDigitPrompt) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, checkDigitPrompt, onClose]);

  // Kéo thả theo Title Bar (tối ưu mượt mà 60-144fps, không lag giật)
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const modalWidth = modalRef.current?.offsetWidth || 480;
    const modalHeight = modalRef.current?.offsetHeight || 440;
    const windowW = window.innerWidth;
    const windowH = window.innerHeight;

    const startPosX = position?.x ?? Math.max(10, (windowW - modalWidth) / 2);
    const startPosY = position?.y ?? Math.max(10, (windowH - modalHeight) / 2);

    let rafId: number | null = null;
    let latestX = startPosX;
    let latestY = startPosY;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startMouseX;
      const dy = moveEvent.clientY - startMouseY;

      const minX = 0;
      const maxX = Math.max(0, windowW - modalWidth);
      const minY = 0;
      const maxY = Math.max(0, windowH - 40);

      latestX = Math.min(Math.max(minX, startPosX + dx), maxX);
      latestY = Math.min(Math.max(minY, startPosY + dy), maxY);

      if (rafId === null) {
        rafId = requestAnimationFrame(() => {
          setPosition({ x: latestX, y: latestY });
          rafId = null;
        });
      }
    };

    const onMouseUp = () => {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // Khi thay đổi format ngày (YYMMDD <-> YYMM00)
  const handleDateFormatChange = (newFormat: 'YYMMDD' | 'YYMM00') => {
    setDateFormat(newFormat);
    const updatedVal = formatEan128Date(currentDate, newFormat);
    setUserValue(updatedVal);
  };

  // Khi chọn ngày từ DatePicker
  const handleDatePickerChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value; // "YYYY-MM-DD"
    if (!val) return;
    const [y, m, d] = val.split('-').map(Number);
    const newD = new Date(y, m - 1, d);
    setCurrentDate(newD);
    const updatedVal = formatEan128Date(newD, dateFormat);
    setUserValue(updatedVal);
  };

  // Khi chọn Calculation to Use (Today's Date)
  const handleSelectCalculation = () => {
    const today = new Date();
    setCurrentDate(today);
    const updatedVal = formatEan128Date(today, dateFormat);
    setUserValue(updatedVal);
  };

  if (!isOpen) return null;

  // Thực hiện lưu
  const executeSave = (finalVal: string) => {
    if (sourceType === 'user') {
      onSave({
        id: initialItem?.id || `AI_${aiDef.ai}_${Date.now()}`,
        ai: aiDef.ai,
        sourceType: 'user',
        value: finalVal.trim(),
        dateFormat: isDateAi ? dateFormat : undefined,
      });
    } else {
      if (!selectedFieldName) {
        toast.error('Vui lòng chọn một trường từ danh sách!');
        return;
      }

      const foundField = existingFields.find((f) => f.name === selectedFieldName);
      const fVal = foundField
        ? (foundField as any).content || (foundField as any).defaultText || foundField.name
        : selectedFieldName;

      onSave({
        id: initialItem?.id || `AI_${aiDef.ai}_${Date.now()}`,
        ai: aiDef.ai,
        sourceType: 'field',
        value: String(fVal),
        sourceFieldName: selectedFieldName,
        dateFormat: isDateAi ? dateFormat : undefined,
      });
    }

    onClose();
  };

  const handleConfirm = () => {
    if (sourceType === 'user') {
      // 1. Kiểm tra format cơ bản
      const validation = validateEan128Item(aiDef.ai, userValue);
      if (!validation.valid) {
        toast.error(validation.error || 'Dữ liệu không hợp lệ!');
        return;
      }

      // 2. Kiểm tra Check Digit cho Case Code (01), Contents Code (02), SSCC (00)
      const cdResult = validateEan128CheckDigit(aiDef.ai, userValue);
      if (cdResult.hasCheckDigit && !cdResult.isValid && cdResult.correctedValue) {
        setCheckDigitPrompt({
          isOpen: true,
          correctedValue: cdResult.correctedValue,
          expectedCheckDigit: cdResult.expectedCheckDigit || '',
        });
        return;
      }

      executeSave(userValue);
    } else {
      executeSave(userValue);
    }
  };

  // Chuyển đổi currentDate sang chuỗi YYYY-MM-DD cho input[type=date]
  const dateInputStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;

  return (
    <>
      {/* Lớp phủ chặn click trong suốt - KHÔNG làm mờ hay đen nền phía sau */}
      <div
        className="fixed inset-0 z-[120] bg-transparent pointer-events-auto"
        onClick={triggerModalWarning}
      />

      {/* Hộp thoại AI Dialog có thể kéo thả tự do */}
      <div
        ref={modalRef}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
        }
        className={`fixed z-[121] pointer-events-auto bg-[#f0f0f0] rounded-lg w-[480px] max-w-[95vw] overflow-hidden flex flex-col font-sans text-xs transition-[border-color,box-shadow] duration-75 ${
          flashCount === 1 || flashCount === 3
            ? 'border-2 border-slate-400 ring-4 ring-slate-400/35 shadow-[0_12px_40px_rgba(0,0,0,0.45)]'
            : 'border-2 border-white shadow-[0_12px_40px_rgba(0,0,0,0.35)]'
        }`}
      >
        {/* Header - Kéo thả theo Title Bar */}
        <div
          onMouseDown={handleTitleMouseDown}
          className="px-3 py-1.5 border-b border-slate-300 font-semibold flex items-center justify-between cursor-move select-none active:cursor-grabbing text-[13px] bg-gradient-to-r from-slate-100 to-slate-200 text-slate-800"
        >
          <span className="pointer-events-none">{aiDef.label}</span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-[13px] font-bold text-slate-500"
            title="Đóng (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Subheader info */}
        <div className="px-4 pt-3 pb-1 text-xs text-slate-600 bg-[#f8f9fa]">
          <div>The {aiDef.label} identifier requires the following data:</div>
          <div className="font-bold text-center text-sm my-2 text-slate-800">
            {aiDef.requirementDesc}
          </div>
        </div>

        {/* Content */}
        <div className="px-4 pb-4 space-y-3 bg-[#f8f9fa]">
          {/* Acquisition Method */}
          <div className="text-xs">
            <span className="text-slate-500 block mb-1">Select data acquisition method</span>
            <div className="space-y-1.5 pl-1">
              <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="eanSourceType"
                  checked={sourceType === 'user'}
                  onChange={() => setSourceType('user')}
                  className="w-4 h-4 text-blue-600"
                />
                <span>Type the data</span>
              </label>

              <label className="flex items-center gap-2 font-medium text-slate-700 cursor-pointer">
                <input
                  type="radio"
                  name="eanSourceType"
                  checked={sourceType === 'field'}
                  onChange={() => setSourceType('field')}
                  className="w-4 h-4 text-blue-600"
                />
                <span>Select an existing field</span>
              </label>
            </div>
          </div>

          {/* IF USER DATA */}
          {sourceType === 'user' && (
            <div className="space-y-3 border-t border-slate-200 pt-2.5">
              {/* DATE AI SPECIFIC: Required DateFormat */}
              {isDateAi && (
                <div>
                  <label className="text-xs text-slate-600 block mb-1">
                    Required DateFormat
                  </label>
                  <select
                    value={dateFormat}
                    onChange={(e) => handleDateFormatChange(e.target.value as any)}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-xs font-mono text-slate-800"
                  >
                    <option value="YYMMDD">YYMMDD</option>
                    <option value="YYMM00">YYMM00</option>
                  </select>
                </div>
              )}

              {/* User Data Input */}
              <div>
                <label className="text-xs text-slate-600 block mb-1">
                  User Data
                </label>
                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={userValue}
                    onChange={(e) => setUserValue(e.target.value)}
                    placeholder={aiDef.defaultVal}
                    maxLength={aiDef.maxLength}
                    className="w-full px-2.5 py-1.5 border border-slate-300 rounded bg-white text-slate-900 font-mono text-xs pr-9"
                  />

                  {/* DatePicker button cho Date AI */}
                  {isDateAi && (
                    <div className="absolute right-1 flex items-center">
                      <input
                        ref={dateInputRef}
                        type="date"
                        value={dateInputStr}
                        onChange={handleDatePickerChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-7 h-7"
                        title="Chọn ngày từ lịch"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            dateInputRef.current?.showPicker();
                          } catch {
                            dateInputRef.current?.focus();
                          }
                        }}
                        className="p-1 hover:bg-slate-100 rounded text-slate-500 hover:text-blue-600"
                        title="Mở lịch chọn ngày"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* DATE AI SPECIFIC: Calculation to Use */}
              {isDateAi && (
                <div>
                  <label className="text-xs text-slate-600 block mb-1">
                    Calculation to Use
                  </label>
                  <div className="border border-slate-300 rounded overflow-hidden max-h-24 overflow-y-auto bg-white">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-100 text-slate-600 sticky top-0 border-b border-slate-300">
                        <tr>
                          <th className="p-1.5 font-medium">Field Name</th>
                          <th className="p-1.5 font-medium">Type</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr
                          onClick={handleSelectCalculation}
                          className="cursor-pointer bg-blue-100 font-medium text-blue-800 border-b border-slate-100"
                        >
                          <td className="p-1.5">Today's Date</td>
                          <td className="p-1.5">Current Date</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* IF SELECT EXISTING FIELD */}
          {sourceType === 'field' && (
            <div className="border-t border-slate-200 pt-2.5">
              <label className="text-xs text-slate-600 block mb-1">
                Available Fields
              </label>
              {existingFields.length === 0 ? (
                <div className="text-xs text-slate-400 italic py-3 text-center border border-dashed border-slate-300 rounded bg-white">
                  Không có trường nào trong bản tin để liên kết.
                </div>
              ) : (
                <div className="max-h-40 overflow-y-auto border border-slate-300 rounded bg-white">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-600 sticky top-0 border-b border-slate-300">
                      <tr>
                        <th className="p-1.5 font-medium">Field Name</th>
                        <th className="p-1.5 font-medium">Field Contents</th>
                      </tr>
                    </thead>
                    <tbody>
                      {existingFields.map((fld) => {
                        const isSelected = selectedFieldName === fld.name;
                        const val = (fld as any).content || (fld as any).defaultText || '';
                        return (
                          <tr
                            key={fld.id}
                            onClick={() => setSelectedFieldName(fld.name)}
                            className={`cursor-pointer border-b border-slate-100 ${
                              isSelected
                                ? 'bg-[#0078d7] text-white font-semibold'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <td className="p-1.5">{fld.name}</td>
                            <td className="p-1.5 font-mono truncate max-w-[200px]">{val}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-3 py-2 bg-[#f0f0f0] border-t border-slate-300 flex justify-end gap-2">
          <button
            onClick={handleConfirm}
            className="px-4 py-1 bg-white hover:bg-slate-100 border border-slate-400 rounded text-slate-800 font-medium text-xs shadow-sm min-w-[70px] transition-colors"
          >
            OK
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1 bg-white hover:bg-slate-100 border border-slate-400 rounded text-slate-800 font-medium text-xs shadow-sm min-w-[70px] transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>

      {/* POPUP: Error in Entered Data (Check Digit) */}
      {checkDigitPrompt?.isOpen && (
        <>
          <div className="fixed inset-0 z-[130] bg-transparent pointer-events-auto" />
          <div className="fixed z-[131] left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-lg w-[420px] overflow-hidden text-xs font-sans">
            {/* Title Bar */}
            <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
              <span className="font-semibold text-slate-800 text-[12px]">
                Error in Entered Data
              </span>
              <button
                onClick={() => setCheckDigitPrompt(null)}
                className="w-4 h-4 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 font-bold"
              >
                &times;
              </button>
            </div>

            {/* Message Body */}
            <div className="p-4 flex items-start gap-3.5 bg-white">
              <div className="w-9 h-9 rounded-full bg-[#e81123] flex items-center justify-center flex-shrink-0 shadow-sm">
                <svg className="w-5 h-5 text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </div>

              <div className="text-slate-800 text-[12px] leading-relaxed pt-0.5">
                The entered check digit is not valid. This barcode may not be correct. Do you wish to use the calculated check digit?
              </div>
            </div>

            {/* Buttons: Yes / No */}
            <div className="px-4 py-2.5 bg-[#f0f0f0] border-t border-slate-300 flex justify-end gap-2">
              <button
                autoFocus
                onClick={() => {
                  const corrected = checkDigitPrompt.correctedValue;
                  setUserValue(corrected);
                  setCheckDigitPrompt(null);
                  executeSave(corrected);
                }}
                className="px-4 py-1 bg-white hover:bg-slate-100 border border-slate-400 rounded text-slate-800 font-medium text-[11px] shadow-sm min-w-[70px]"
              >
                Yes
              </button>
              <button
                onClick={() => setCheckDigitPrompt(null)}
                className="px-4 py-1 bg-white hover:bg-slate-100 border border-slate-400 rounded text-slate-800 font-medium text-[11px] shadow-sm min-w-[70px]"
              >
                No
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
};
