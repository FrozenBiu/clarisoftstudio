import React, { useState, useEffect, useRef } from "react";
import {
  DateCalculationTemplate,
  DEFAULT_CALCULATION_TEMPLATES,
  getDocumentCalculations,
} from "../../lib/dateFormatter";
import { DateCalculationPropertiesModal } from "./DateCalculationPropertiesModal";
import { toast } from "sonner";

interface DateCalculationManagerModalProps {
  isOpen: boolean;
  currentCalculation?: string;
  customCalculations?: DateCalculationTemplate[];
  onClose: () => void;
  onApply: (
    selectedTemplate: DateCalculationTemplate,
    allTemplates: DateCalculationTemplate[],
    customTemplates: DateCalculationTemplate[],
  ) => void;
  onSaveCustomCalculations?: (customTemplates: DateCalculationTemplate[]) => void;
}

export const DateCalculationManagerModal: React.FC<
  DateCalculationManagerModalProps
> = ({
  isOpen,
  currentCalculation,
  customCalculations,
  onClose,
  onApply,
  onSaveCustomCalculations,
}) => {
  const [templates, setTemplates] = useState<DateCalculationTemplate[]>([]);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(
    null,
  );

  // Sub-modal state for Date Calculation Properties
  const [isPropertiesOpen, setIsPropertiesOpen] = useState<boolean>(false);
  const [editingTemplate, setEditingTemplate] =
    useState<DateCalculationTemplate | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);

  // Load calculations on open (chỉ lấy default + customCalculations của bản tin hiện tại)
  useEffect(() => {
    if (!isOpen) return;
    const loaded = getDocumentCalculations(customCalculations);
    setTemplates(loaded);

    // Tìm index của template đang được chọn
    if (currentCalculation) {
      const idx = loaded.findIndex(
        (t) =>
          t.name === currentCalculation ||
          t.label === currentCalculation ||
          t.id === currentCalculation,
      );
      setSelectedIndex(idx !== -1 ? idx : loaded.length > 0 ? 0 : null);
    } else {
      setSelectedIndex(loaded.length > 0 ? 0 : null);
    }
  }, [isOpen, currentCalculation, customCalculations]);

  // Căn giữa hộp thoại khi mở
  useEffect(() => {
    if (isOpen && !position) {
      const modalWidth = 510;
      const modalHeight = 360;
      const initialX = Math.max(20, (window.innerWidth - modalWidth) / 2);
      const initialY = Math.max(20, (window.innerHeight - modalHeight) / 2);
      setPosition({ x: initialX, y: initialY });
    }
  }, [isOpen, position]);

  // Escape để đóng hộp thoại
  useEffect(() => {
    if (!isOpen || isPropertiesOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isPropertiesOpen, onClose]);

  // Kéo thả (drag & drop)
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startPosX =
      position?.x ?? Math.max(20, (window.innerWidth - 510) / 2);
    const startPosY =
      position?.y ?? Math.max(20, (window.innerHeight - 360) / 2);

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = moveEvent.clientX - startMouseX;
      const dy = moveEvent.clientY - startMouseY;
      const modalWidth = modalRef.current?.offsetWidth || 510;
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
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
    };

    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
  };

  if (!isOpen) return null;

  const handleNew = () => {
    setEditingTemplate(null);
    setIsPropertiesOpen(true);
  };

  const handleEdit = () => {
    if (selectedIndex === null || !templates[selectedIndex]) return;
    setEditingTemplate(templates[selectedIndex]);
    setIsPropertiesOpen(true);
  };

  const defaultIds = new Set(DEFAULT_CALCULATION_TEMPLATES.map((d) => d.id));

  const handleRemove = () => {
    if (selectedIndex === null || !templates[selectedIndex]) return;
    const target = templates[selectedIndex];

    // Không cho phép xóa các template mặc định của hệ thống
    if (defaultIds.has(target.id)) {
      toast.warning("Không thể xóa template mặc định của hệ thống.");
      return;
    }

    const nextList = templates.filter((_, idx) => idx !== selectedIndex);
    const updatedCustom = nextList.filter((t) => !defaultIds.has(t.id));

    setTemplates(nextList);
    onSaveCustomCalculations?.(updatedCustom);

    if (nextList.length === 0) {
      setSelectedIndex(null);
    } else {
      setSelectedIndex(Math.min(selectedIndex, nextList.length - 1));
    }
    toast.success(`Đã xóa template tính ngày: ${target.name || target.label}`);
  };

  const handleSaveProperties = (tmpl: DateCalculationTemplate) => {
    let nextList: DateCalculationTemplate[];
    let newIndex = 0;

    if (editingTemplate) {
      // Edit existing
      nextList = templates.map((t) => (t.id === tmpl.id ? tmpl : t));
      newIndex = nextList.findIndex((t) => t.id === tmpl.id);
      toast.success(`Đã cập nhật template: ${tmpl.name}`);
    } else {
      // Add new
      nextList = [...templates, tmpl];
      newIndex = nextList.length - 1;
      toast.success(`Đã thêm template: ${tmpl.name}`);
    }

    const updatedCustom = nextList.filter((t) => !defaultIds.has(t.id));
    setTemplates(nextList);
    onSaveCustomCalculations?.(updatedCustom);
    setSelectedIndex(newIndex);
  };

  const handleOk = () => {
    if (selectedIndex !== null && templates[selectedIndex]) {
      const updatedCustom = templates.filter((t) => !defaultIds.has(t.id));
      onApply(templates[selectedIndex], templates, updatedCustom);
    }
    onClose();
  };

  const selectedTemplate =
    selectedIndex !== null ? templates[selectedIndex] : null;

  return (
    <>
      <div className="fixed inset-0 z-[60] pointer-events-none select-none text-[13px]">
        <div
          ref={modalRef}
          style={
            position
              ? { left: `${position.x}px`, top: `${position.y}px` }
              : { left: "50%", top: "50%", transform: "translate(-50%, -50%)" }
          }
          className="fixed pointer-events-auto bg-[#f0f0f0] border-2 border-white shadow-[0_16px_50px_rgba(0,0,0,0.4)] rounded-sm w-[510px] max-w-[95vw] overflow-hidden flex flex-col font-sans text-slate-800"
        >
          {/* Title Bar */}
          <div
            onMouseDown={handleTitleMouseDown}
            className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between cursor-move active:cursor-grabbing"
          >
            <span className="font-semibold text-slate-800 text-[13px] pointer-events-none">
              Date Calculation Manager
            </span>
            <button
              type="button"
              onClick={onClose}
              className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
              title="Đóng (Esc)"
            >
              ✕
            </button>
          </div>

          {/* Modal Body */}
          <div className="p-4 bg-[#f0f0f0] flex gap-4 items-stretch">
            {/* Left Column: Supported Date Calculations List */}
            <div className="flex-1 flex flex-col">
              <span className="text-slate-700 text-xs block mb-1.5 font-medium">
                Supported Date Calculations
              </span>
              <div className="border border-slate-300 rounded bg-white h-[260px] overflow-y-auto p-1 shadow-inner">
                {templates.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400 text-xs italic p-4 text-center">
                    Chưa có template nào. Bấm New để tạo mới.
                  </div>
                ) : (
                  templates.map((tmpl, idx) => {
                    const isSelected = selectedIndex === idx;
                    return (
                      <div
                        key={tmpl.id}
                        onClick={() => setSelectedIndex(idx)}
                        onDoubleClick={handleEdit}
                        className={`px-2.5 py-1 text-xs cursor-pointer rounded flex items-center justify-between ${
                          isSelected
                            ? "bg-blue-600 text-white font-medium"
                            : "text-slate-800 hover:bg-slate-100"
                        }`}
                      >
                        <span className="font-sans">
                          {tmpl.name || tmpl.label}
                        </span>
                        {tmpl.offsetValue !== undefined && tmpl.offsetUnit && (
                          <span
                            className={`text-[11px] font-mono ${
                              isSelected ? "text-blue-100" : "text-slate-400"
                            }`}
                          >
                            {tmpl.offsetValue} {tmpl.offsetUnit}
                          </span>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Action Buttons */}
            <div className="w-28 flex flex-col justify-between pt-5">
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={handleNew}
                  className="w-full px-3 py-1.5 bg-[#e1e1e1] hover:bg-[#d5d5d5] active:bg-[#c8c8c8] border border-[#adadad] rounded text-xs text-slate-800 font-medium transition-colors shadow-sm"
                >
                  New
                </button>
                <button
                  type="button"
                  onClick={handleEdit}
                  disabled={!selectedTemplate}
                  className="w-full px-3 py-1.5 bg-[#e1e1e1] hover:bg-[#d5d5d5] active:bg-[#c8c8c8] disabled:opacity-45 disabled:cursor-not-allowed border border-[#adadad] rounded text-xs text-slate-800 font-medium transition-colors shadow-sm"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={!selectedTemplate}
                  className="w-full px-3 py-1.5 bg-[#e1e1e1] hover:bg-[#d5d5d5] active:bg-[#c8c8c8] disabled:opacity-45 disabled:cursor-not-allowed border border-[#adadad] rounded text-xs text-slate-800 font-medium transition-colors shadow-sm"
                >
                  Remove
                </button>
                <button
                  type="button"
                  onClick={() =>
                    toast.info(
                      "Date Calculation Manager cho phép cấu hình và quản lý các công thức tính Hạn sử dụng (Offset).",
                    )
                  }
                  className="w-full px-3 py-1.5 bg-[#e1e1e1] hover:bg-[#d5d5d5] active:bg-[#c8c8c8] border border-[#adadad] rounded text-xs text-slate-800 font-medium transition-colors shadow-sm mt-3"
                >
                  Help
                </button>
              </div>

              <div>
                <button
                  type="button"
                  onClick={handleOk}
                  className="w-full px-3 py-1.5 bg-[#e1e1e1] hover:bg-[#d5d5d5] active:bg-[#c8c8c8] border border-[#adadad] rounded text-xs text-slate-800 font-semibold transition-colors shadow-sm"
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Date Calculation Properties Sub-Modal */}
      <DateCalculationPropertiesModal
        isOpen={isPropertiesOpen}
        initialTemplate={editingTemplate}
        existingTemplates={templates}
        onClose={() => setIsPropertiesOpen(false)}
        onSave={handleSaveProperties}
      />
    </>
  );
};
