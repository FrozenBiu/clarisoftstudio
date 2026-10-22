import React, { useState, useEffect, useMemo } from 'react';
import { CiffDocument, CiffSubImage } from '@claritysoft/ciff-engine';
import { toast } from 'sonner';

interface FilePropertiesModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: CiffDocument | null;
  onUpdateDocument: (updated: CiffDocument) => void;
  onSelectSubImage?: (index: number) => void;
}

export const FilePropertiesModal: React.FC<FilePropertiesModalProps> = ({
  isOpen,
  onClose,
  document: doc,
  onUpdateDocument,
  onSelectSubImage
}) => {
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const [selectedSubIdx, setSelectedSubIdx] = useState<number>(0);
  const [widthMm, setWidthMm] = useState<number>(53.33);
  const [heightMm, setHeightMm] = useState<number>(75.0);
  const [orientation, setOrientation] = useState<0 | 90 | 180 | 270>(0);
  const [inverse, setInverse] = useState<boolean>(false);

  const hasMultiSub = !!(doc?.subImages && doc.subImages.length > 1);

  // Khởi tạo vị trí ban đầu (không làm mờ phía sau, đặt ở vị trí thuận tiện)
  useEffect(() => {
    if (isOpen && !position) {
      const modalWidth = 460;
      const modalHeight = 460;
      const initialX = Math.max(20, (window.innerWidth - modalWidth) / 2);
      const initialY = Math.max(20, (window.innerHeight - modalHeight) / 2);
      setPosition({ x: initialX, y: initialY });
    }
  }, [isOpen, position]);

  // Nạp dữ liệu ban đầu khi mở modal
  useEffect(() => {
    if (!doc || !isOpen) return;

    const initialSubIdx = doc.activeSubImageIndex ?? 0;
    setSelectedSubIdx(initialSubIdx);

    if (hasMultiSub && doc.subImages && doc.subImages[initialSubIdx]) {
      const sub = doc.subImages[initialSubIdx];
      setWidthMm(sub.maxImageWidthMm || sub.widthMm || doc.targetPrinter.printheadWidthMm);
      setHeightMm(sub.maxImageHeightMm || sub.heightMm || doc.targetPrinter.printheadHeightMm);
      setOrientation((sub.orientation as any) || doc.targetPrinter.orientation || 0);
      setInverse(sub.inverse !== undefined ? sub.inverse : !!doc.targetPrinter.inverse);
    } else {
      setWidthMm(doc.targetPrinter.maxImageWidthMm || doc.targetPrinter.printheadWidthMm);
      setHeightMm(doc.targetPrinter.maxImageHeightMm || doc.targetPrinter.printheadHeightMm);
      setOrientation(doc.targetPrinter.orientation || 0);
      setInverse(!!doc.targetPrinter.inverse);
    }
  }, [doc, isOpen, hasMultiSub]);

  // Phím tắt Escape để đóng hộp thoại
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

  // Kéo thả hộp thoại tự do theo Title Bar
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const startPosX = position?.x ?? Math.max(20, (window.innerWidth - 460) / 2);
    const startPosY = position?.y ?? Math.max(20, (window.innerHeight - 460) / 2);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startMouseX;
      const deltaY = moveEvent.clientY - startMouseY;
      const newX = Math.max(0, Math.min(window.innerWidth - 100, startPosX + deltaX));
      const newY = Math.max(0, Math.min(window.innerHeight - 60, startPosY + deltaY));
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Khi người dùng chuyển Sub-Image trong dropdown
  const handleSubImageChange = (newIdx: number) => {
    if (!doc || !doc.subImages || !doc.subImages[newIdx]) return;
    setSelectedSubIdx(newIdx);
    const sub = doc.subImages[newIdx];
    setWidthMm(sub.maxImageWidthMm || sub.widthMm || doc.targetPrinter.printheadWidthMm);
    setHeightMm(sub.maxImageHeightMm || sub.heightMm || doc.targetPrinter.printheadHeightMm);
    setOrientation((sub.orientation as any) || doc.targetPrinter.orientation || 0);
    setInverse(sub.inverse !== undefined ? sub.inverse : !!doc.targetPrinter.inverse);

    // Đồng bộ chuyển màn hình hiển thị của Canvas sang Sub-Image tương ứng
    if (onSelectSubImage) {
      onSelectSubImage(newIdx);
    }
  };

  // Tính Used Image Width & Height từ các trường in
  const usedBounds = useMemo(() => {
    if (!doc) return { widthMm: 0, heightMm: 0 };
    const fieldsToMeasure = hasMultiSub && doc.subImages
      ? (doc.subImages[selectedSubIdx]?.fields || [])
      : doc.fields;

    let maxR = 0;
    let maxB = 0;
    for (const f of fieldsToMeasure) {
      if (f.nonPrinted) continue;
      const isRot = f.rotation === 90 || f.rotation === 270;
      const bw = isRot ? f.heightMm : f.widthMm;
      const bh = isRot ? f.widthMm : f.heightMm;
      if (f.xMm + bw > maxR) maxR = f.xMm + bw;
      if (f.yMm + bh > maxB) maxB = f.yMm + bh;
    }
    const isRot = orientation === 90 || orientation === 270;
    return {
      widthMm: Number((isRot ? maxB : maxR).toFixed(2)),
      heightMm: Number((isRot ? maxR : maxB).toFixed(2))
    };
  }, [doc, selectedSubIdx, hasMultiSub, orientation]);

  if (!isOpen || !doc) return null;

  const handleApply = (): boolean => {
    const parsedW = parseFloat(String(widthMm));
    const parsedH = parseFloat(String(heightMm));

    if (isNaN(parsedW) || parsedW <= 0) {
      toast.error('Chiều rộng (Overall Image Width) phải là số dương lớn hơn 0');
      return false;
    }
    if (isNaN(parsedH) || parsedH <= 0) {
      toast.error('Chiều cao (Overall Image Height) phải là số dương lớn hơn 0');
      return false;
    }

    if (hasMultiSub && doc.subImages) {
      const updatedSubImages: CiffSubImage[] = doc.subImages.map((sub, idx) => {
        if (idx === selectedSubIdx) {
          return {
            ...sub,
            widthMm: parsedW,
            heightMm: parsedH,
            maxImageWidthMm: parsedW,
            maxImageHeightMm: parsedH,
            orientation,
            inverse
          };
        }
        return sub;
      });

      const isActive = selectedSubIdx === (doc.activeSubImageIndex ?? 0);
      const nextDoc: CiffDocument = {
        ...doc,
        subImages: updatedSubImages,
        targetPrinter: {
          ...doc.targetPrinter,
          ...(isActive
            ? {
                printheadWidthMm: parsedW,
                printheadHeightMm: parsedH,
                maxImageWidthMm: parsedW,
                maxImageHeightMm: parsedH,
                orientation,
                inverse
              }
            : {})
        }
      };

      onUpdateDocument(nextDoc);
    } else {
      const nextDoc: CiffDocument = {
        ...doc,
        targetPrinter: {
          ...doc.targetPrinter,
          printheadWidthMm: parsedW,
          printheadHeightMm: parsedH,
          maxImageWidthMm: parsedW,
          maxImageHeightMm: parsedH,
          orientation,
          inverse
        }
      };
      onUpdateDocument(nextDoc);
    }

    toast.success('Đã cập nhật thuộc tính File Properties');
    return true;
  };

  const handleOk = () => {
    if (handleApply()) {
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-[120] pointer-events-none select-none">
      <div
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
        }
        className="fixed pointer-events-auto bg-[#f0f0f0] border-2 border-white shadow-[0_12px_40px_rgba(0,0,0,0.35)] rounded-sm w-[460px] max-w-[95vw] overflow-hidden flex flex-col font-sans text-slate-800 text-[12px]"
      >
        {/* Title Bar - Drag handle, màu sắc đồng bộ các hộp thoại CLARiSOFT */}
        <div
          onMouseDown={handleTitleMouseDown}
          className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between cursor-move select-none active:cursor-grabbing"
        >
          <span className="font-semibold text-slate-800 text-[13px] pointer-events-none">
            File Properties
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
            title="Đóng (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Content Body - Trực tiếp các thuộc tính, không còn tab lẻ File */}
        <div className="p-3.5 space-y-3.5 bg-white m-2 border border-slate-300 rounded shadow-2xs">
          {/* 1. Sub-Image Name */}
          <fieldset className="border border-slate-300 rounded px-3 pb-3 pt-1">
            <legend className="px-1 text-[11px] font-semibold text-slate-600">Current Sub-Image</legend>
            <div className="flex items-center justify-between mt-1">
              <label className="text-slate-700 font-medium">Sub-Image Name:</label>
              {hasMultiSub && doc.subImages ? (
                <select
                  value={selectedSubIdx}
                  onChange={(e) => handleSubImageChange(parseInt(e.target.value, 10))}
                  className="w-36 bg-white border border-slate-300 rounded px-2 py-1 text-[12px] font-mono focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
                >
                  {doc.subImages.map((s, idx) => (
                    <option key={s.id} value={idx}>
                      {s.imageReference || idx + 1}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  disabled
                  value="1"
                  className="w-36 bg-slate-100 border border-slate-300 rounded px-2 py-1 text-[12px] text-slate-500 font-mono"
                />
              )}
            </div>
          </fieldset>

          {/* 2. Image Size and Orientation Section */}
          <fieldset className="border border-slate-300 rounded px-3 pb-3 pt-1 space-y-2.5">
            <legend className="px-1 text-[11px] font-semibold text-slate-600">
              Image Size and Orientation
            </legend>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-600 mb-0.5">Overall Image Width (mm):</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={widthMm}
                  onChange={(e) => setWidthMm(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[12px] font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-600 mb-0.5">Overall Image Height (mm):</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={heightMm}
                  onChange={(e) => setHeightMm(parseFloat(e.target.value) || 0)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[12px] font-mono focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1">
              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Used Image Width (mm):</label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={usedBounds.widthMm.toFixed(2)}
                  className="w-full bg-slate-100 border border-slate-200 rounded px-2 py-1 text-[12px] text-slate-500 font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-500 mb-0.5">Used Image Height (mm):</label>
                <input
                  type="text"
                  readOnly
                  disabled
                  value={usedBounds.heightMm.toFixed(2)}
                  className="w-full bg-slate-100 border border-slate-200 rounded px-2 py-1 text-[12px] text-slate-500 font-mono"
                />
              </div>
            </div>

            <div className="pt-1 flex items-center justify-between">
              <label className="text-[11px] text-slate-600">Image Orientation:</label>
              <select
                value={orientation}
                onChange={(e) => setOrientation(parseInt(e.target.value, 10) as any)}
                className="w-48 bg-white border border-slate-300 rounded px-2 py-1 text-[12px] focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value={0}>Printer Defined</option>
                <option value={0}>0 degrees</option>
                <option value={90}>90 degrees</option>
                <option value={180}>180 degrees</option>
                <option value={270}>270 degrees</option>
              </select>
            </div>
          </fieldset>

          {/* 3. Image Features Section */}
          <fieldset className="border border-slate-300 rounded px-3 pb-3 pt-1">
            <legend className="px-1 text-[11px] font-semibold text-slate-600">Image Features</legend>
            <div className="flex items-center justify-between mt-1">
              <label className="text-[11px] text-slate-600">Image Inverse:</label>
              <select
                value={inverse ? 'on' : 'off'}
                onChange={(e) => setInverse(e.target.value === 'on')}
                className="w-48 bg-white border border-slate-300 rounded px-2 py-1 text-[12px] focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer"
              >
                <option value="off">Off</option>
                <option value="on">On</option>
              </select>
            </div>
          </fieldset>
        </div>

        {/* Footer Buttons */}
        <div className="flex justify-end gap-2 px-4 py-2 bg-[#f0f0f0] border-t border-slate-300">
          <button
            onClick={handleOk}
            className="px-5 py-1 bg-[#005fb8] hover:bg-[#004f98] text-white rounded font-medium shadow-2xs transition-colors cursor-pointer"
          >
            OK
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded font-medium transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="px-4 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded font-medium transition-colors cursor-pointer"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};
