import React, { useState, useEffect, useRef } from "react";
import {
  AVAILABLE_DATE_TOKENS,
  formatDateTokens,
  DateSeparatorType,
  evaluateDateToken,
  parseDateFormatToTokens,
  normalizeDateTokens,
  DATE_SEPARATOR_CHAR_MAP,
} from "../../lib/dateFormatter";

interface AdvancedDateBuilderModalProps {
  isOpen: boolean;
  initialTokens?: string[];
  initialFormat: string;
  initialSeparator: DateSeparatorType;
  isAdvanced?: boolean;
  onClose: () => void;
  onApply: (tokens: string[], customFormat: string) => void;
}

export const AdvancedDateBuilderModal: React.FC<
  AdvancedDateBuilderModalProps
> = ({
  isOpen,
  initialTokens,
  initialFormat,
  initialSeparator,
  isAdvanced,
  onClose,
  onApply,
}) => {
  const [selectedTokens, setSelectedTokens] = useState<string[]>([]);
  const [selectedAvailable, setSelectedAvailable] = useState<string>("dd");
  const [selectedResultIndex, setSelectedResultIndex] = useState<number | null>(
    null,
  );
  const [constantText, setConstantText] = useState<string>("/");
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null,
  );

  const modalRef = useRef<HTMLDivElement>(null);

  // Khởi tạo danh sách Selected Formats khi mở hộp thoại
  useEffect(() => {
    if (!isOpen) return;

    let tokensToUse: string[] = [];

    // Nếu đang ở chế độ User Defined (hoặc isAdvanced) VÀ có initialTokens
    if (isAdvanced && initialTokens && initialTokens.length > 0) {
      tokensToUse = normalizeDateTokens(initialTokens, initialSeparator);
    } else {
      // Đang ở định dạng mẫu bên ngoài (như 'MM yyyy' với Separator 'None'):
      // Luôn phân rã cấu trúc chuẩn theo format và separator bên ngoài
      tokensToUse = parseDateFormatToTokens(initialFormat, initialSeparator);
    }

    // Đảm bảo không bao giờ sót chuỗi gộp (như 'MM yyyy') trong danh sách cấu trúc đã chọn
    tokensToUse = normalizeDateTokens(tokensToUse, initialSeparator);

    setSelectedTokens(tokensToUse);
    setSelectedResultIndex(tokensToUse.length > 0 ? 0 : null);

    const sepChar = DATE_SEPARATOR_CHAR_MAP[initialSeparator] || "/";
    setConstantText(sepChar);
  }, [isOpen, initialTokens, initialFormat, initialSeparator, isAdvanced]);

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

  // Escape để đóng hộp thoại
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Xử lý kéo thả (drag & drop)
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startPosX =
      position?.x ?? Math.max(20, (window.innerWidth - 530) / 2);
    const startPosY =
      position?.y ?? Math.max(20, (window.innerHeight - 440) / 2);

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startMouseX;
      const dy = moveEvent.clientY - startMouseY;
      const modalWidth = modalRef.current?.offsetWidth || 530;
      const modalHeight = modalRef.current?.offsetHeight || 440;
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
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  if (!isOpen) return null;

  // Thêm định dạng từ cột trái sang phải
  const handleAddToken = (tokenToAdd?: string) => {
    const token = tokenToAdd || selectedAvailable;
    if (!token) return;
    const next = [...selectedTokens, token];
    setSelectedTokens(next);
    setSelectedResultIndex(next.length - 1);
  };

  // Thêm ký tự tự do (Constant Text)
  const handleAddConstant = () => {
    if (!constantText) return;
    const next = [...selectedTokens, constantText];
    setSelectedTokens(next);
    setSelectedResultIndex(next.length - 1);
  };

  // Xóa phần tử đang chọn ở cột phải
  const handleDeleteToken = () => {
    if (selectedResultIndex === null || selectedResultIndex < 0) return;
    const next = selectedTokens.filter((_, idx) => idx !== selectedResultIndex);
    setSelectedTokens(next);
    if (next.length === 0) {
      setSelectedResultIndex(null);
    } else {
      setSelectedResultIndex(Math.min(selectedResultIndex, next.length - 1));
    }
  };

  // Di chuyển lên
  const handleMoveUp = () => {
    if (selectedResultIndex === null || selectedResultIndex <= 0) return;
    const next = [...selectedTokens];
    const temp = next[selectedResultIndex - 1];
    next[selectedResultIndex - 1] = next[selectedResultIndex];
    next[selectedResultIndex] = temp;
    setSelectedTokens(next);
    setSelectedResultIndex(selectedResultIndex - 1);
  };

  // Di chuyển xuống
  const handleMoveDown = () => {
    if (
      selectedResultIndex === null ||
      selectedResultIndex >= selectedTokens.length - 1
    )
      return;
    const next = [...selectedTokens];
    const temp = next[selectedResultIndex + 1];
    next[selectedResultIndex + 1] = next[selectedResultIndex];
    next[selectedResultIndex] = temp;
    setSelectedTokens(next);
    setSelectedResultIndex(selectedResultIndex + 1);
  };

  // Lưu và áp dụng
  const handleOk = () => {
    const customFormatString = selectedTokens.join("");
    onApply(selectedTokens, customFormatString);
  };

  const previewDisplay = formatDateTokens(selectedTokens, new Date());

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none select-none text-[13px]">
      <div
        ref={modalRef}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: "50%", top: "50%", transform: "translate(-50%, -50%)" }
        }
        className="fixed pointer-events-auto bg-[#f0f0f0] border-2 border-white shadow-[0_16px_50px_rgba(0,0,0,0.4)] rounded-lg w-[530px] max-w-[95vw] overflow-hidden flex flex-col font-sans text-slate-800"
      >
        {/* Title Bar */}
        <div
          onMouseDown={handleTitleMouseDown}
          className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between cursor-move active:cursor-grabbing"
        >
          <span className="font-semibold text-slate-800 text-[13px] pointer-events-none">
            Advanced Date Builder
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
          {/* Result Preview Box */}
          <div>
            <span className="text-slate-600 text-xs block mb-1 font-medium">
              Result Preview (Kết quả trực quan)
            </span>
            <div className="w-full bg-slate-100 border border-slate-300 px-3 py-2 font-mono text-[15px] font-bold text-slate-800 rounded min-h-[42px] flex items-center justify-between shadow-inner">
              <span className="tracking-wide">
                {previewDisplay || (
                  <span className="text-slate-400 font-normal italic text-xs">
                    Trống (chưa chọn format)
                  </span>
                )}
              </span>
              <span className="text-[11px] text-blue-600 font-medium font-sans bg-blue-50 border border-blue-200 px-2 py-0.5 rounded">
                Live
              </span>
            </div>
          </div>

          {/* 2-Column Builder */}
          <div className="grid grid-cols-[1fr,auto,1fr] gap-2.5 items-stretch">
            {/* Column 1: Available Formats */}
            <div className="flex flex-col">
              <span className="text-slate-600 text-xs block mb-1 font-medium">
                Available Formats
              </span>
              <div className="border border-slate-300 rounded bg-white h-[200px] overflow-y-auto p-1 shadow-inner focus:outline-none">
                {AVAILABLE_DATE_TOKENS.map((token) => {
                  const isSelected = selectedAvailable === token;
                  const sampleVal = evaluateDateToken(token, new Date());
                  return (
                    <div
                      key={token}
                      onClick={() => setSelectedAvailable(token)}
                      onDoubleClick={() => handleAddToken(token)}
                      className={`px-2 py-1 text-xs cursor-pointer rounded flex items-center justify-between ${
                        isSelected
                          ? "bg-blue-600 text-white font-medium"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-mono">{token}</span>
                      <span
                        className={`text-[11px] ${isSelected ? "text-blue-100" : "text-slate-400"}`}
                      >
                        {sampleVal}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Middle Action Controls */}
            <div className="flex flex-col justify-center items-center gap-2 pt-6">
              <button
                type="button"
                onClick={() => handleAddToken()}
                title="Thêm định dạng (Add)"
                className="w-20 px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 shadow-sm flex items-center justify-center gap-1 font-semibold text-slate-700 active:scale-95 text-xs whitespace-nowrap"
              >
                <span>&gt;</span>
                <span>Add</span>
              </button>
              <button
                type="button"
                onClick={handleDeleteToken}
                disabled={
                  selectedResultIndex === null || selectedTokens.length === 0
                }
                title="Xóa định dạng đang chọn (Remove)"
                className="w-20 px-2 py-1.5 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm flex items-center justify-center gap-1 font-semibold text-slate-700 active:scale-95 text-xs whitespace-nowrap"
              >
                <span>&lt;</span>
                <span>Remove</span>
              </button>
            </div>

            {/* Column 2: Selected Formats (Result list) */}
            <div className="flex flex-col">
              <span className="text-slate-600 text-xs block mb-1 font-medium">
                Selected Formats (Cấu trúc đã chọn)
              </span>
              <div className="border border-slate-300 rounded bg-white h-[200px] overflow-y-auto p-1 shadow-inner">
                {selectedTokens.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400 text-xs italic text-center p-2">
                    Nhấp đúp hoặc bấm &gt; Add để thêm định dạng
                  </div>
                ) : (
                  selectedTokens.map((tok, idx) => {
                    const isSelected = selectedResultIndex === idx;
                    const evalVal = evaluateDateToken(tok, new Date());
                    return (
                      <div
                        key={`${tok}_${idx}`}
                        onClick={() => setSelectedResultIndex(idx)}
                        onDoubleClick={handleDeleteToken}
                        className={`px-2 py-1 text-xs cursor-pointer rounded flex items-center justify-between ${
                          isSelected
                            ? "bg-blue-600 text-white font-medium"
                            : "text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        <span
                          className={`font-mono ${tok === " " ? "italic opacity-80 font-normal" : "font-bold"}`}
                        >
                          {tok === " " ? "<Space>" : tok}
                        </span>
                        <span
                          className={`text-[11px] ${isSelected ? "text-blue-100" : "text-slate-500"}`}
                        >
                          ({tok === " " ? " " : evalVal})
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Constant Text and Item Ordering Controls */}
          <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-200">
            {/* Constant Text */}
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-600 font-medium whitespace-nowrap">
                Constant Text:
              </span>
              <input
                type="text"
                value={constantText}
                onChange={(e) => setConstantText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddConstant();
                  }
                }}
                placeholder="/, -, space..."
                className="w-24 border border-slate-300 rounded px-2 py-1 text-xs font-mono bg-white text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="button"
                onClick={handleAddConstant}
                disabled={!constantText}
                className="px-2.5 py-1 text-xs rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-50 font-medium shadow-sm"
              >
                Insert
              </button>
            </div>

            {/* Move controls */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleMoveUp}
                disabled={
                  selectedResultIndex === null || selectedResultIndex <= 0
                }
                className="px-2.5 py-1 text-xs rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 font-medium shadow-sm"
                title="Di chuyển lên"
              >
                ▲ Lên
              </button>
              <button
                type="button"
                onClick={handleMoveDown}
                disabled={
                  selectedResultIndex === null ||
                  selectedResultIndex >= selectedTokens.length - 1
                }
                className="px-2.5 py-1 text-xs rounded border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 disabled:opacity-40 font-medium shadow-sm"
                title="Di chuyển xuống"
              >
                ▼ Xuống
              </button>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="bg-slate-200 border-t border-slate-300 px-4 py-2.5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleOk}
            className="px-4 py-1.5 text-xs font-semibold rounded bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition-colors"
          >
            OK
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium rounded bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 shadow-sm transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};
