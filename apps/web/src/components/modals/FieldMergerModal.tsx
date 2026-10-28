import React, { useState, useEffect, useRef } from 'react';
import { CiffField, TextField } from '@claritysoft/ciff-engine';
import { toast } from 'sonner';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';

interface FieldMergerModalProps {
  isOpen: boolean;
  currentFieldId: string;
  initialSourceIds: string[];
  allFields: CiffField[];
  onClose: () => void;
  onConfirm: (selectedSourceIds: string[]) => void;
}

export const FieldMergerModal: React.FC<FieldMergerModalProps> = ({
  isOpen,
  currentFieldId,
  initialSourceIds,
  allFields,
  onClose,
  onConfirm
}) => {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [availableHighlightId, setAvailableHighlightId] = useState<string | null>(null);
  const [selectedHighlightIdx, setSelectedHighlightIdx] = useState<number | null>(null);
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);

  // Xử lý phím Esc: blur ô input/dropdown trước, sau đó mới đóng modal
  useModalEscHandler(isOpen, onClose, "FieldMergerModal");

  useEffect(() => {
    if (isOpen) {
      setSelectedIds([...initialSourceIds]);
      setAvailableHighlightId(null);
      setSelectedHighlightIdx(null);
    }
  }, [isOpen, initialSourceIds]);

  // Center position when opening
  useEffect(() => {
    if (isOpen && !position) {
      const modalW = 540;
      const modalH = 460;
      const x = Math.max(20, (window.innerWidth - modalW) / 2);
      const y = Math.max(20, (window.innerHeight - modalH) / 2);
      setPosition({ x, y });
    }
  }, [isOpen, position]);

  if (!isOpen) return null;

  // Lọc danh sách các trường có thể ghép (loại trừ chính trường Merge Field này)
  const availableCandidates = allFields.filter((f) => f.id !== currentFieldId);

  // Helper lấy nội dung hiển thị của trường
  const getFieldContent = (f: CiffField | undefined): string => {
    if (!f) return '';
    if (f.type === 'BARCODE') return (f as any).dataContent || '';
    return (f as TextField).content || '';
  };

  // Tính chuỗi Preview ghép
  const previewText = selectedIds
    .map((id) => {
      const target = allFields.find((f) => f.id === id || f.name === id);
      return getFieldContent(target);
    })
    .join('');

  // Lấy nội dung Selection ở đáy hộp thoại
  let selectionContent = '';
  if (selectedHighlightIdx !== null && selectedIds[selectedHighlightIdx]) {
    const selId = selectedIds[selectedHighlightIdx];
    const target = allFields.find((f) => f.id === selId || f.name === selId);
    selectionContent = getFieldContent(target);
  } else if (availableHighlightId) {
    const target = allFields.find((f) => f.id === availableHighlightId);
    selectionContent = getFieldContent(target);
  }

  // Thao tác Add ->
  const handleAdd = () => {
    if (!availableHighlightId) return;
    setSelectedIds((prev) => [...prev, availableHighlightId]);
    setSelectedHighlightIdx(selectedIds.length);
  };

  // Thao tác <- Remove
  const handleRemove = () => {
    if (selectedHighlightIdx === null || selectedHighlightIdx < 0) return;
    const nextList = [...selectedIds];
    nextList.splice(selectedHighlightIdx, 1);
    setSelectedIds(nextList);
    if (nextList.length === 0) {
      setSelectedHighlightIdx(null);
    } else {
      setSelectedHighlightIdx(Math.min(selectedHighlightIdx, nextList.length - 1));
    }
  };

  // Thao tác Move Up
  const handleMoveUp = () => {
    if (selectedHighlightIdx === null || selectedHighlightIdx <= 0) return;
    const nextList = [...selectedIds];
    const temp = nextList[selectedHighlightIdx - 1];
    nextList[selectedHighlightIdx - 1] = nextList[selectedHighlightIdx];
    nextList[selectedHighlightIdx] = temp;
    setSelectedIds(nextList);
    setSelectedHighlightIdx(selectedHighlightIdx - 1);
  };

  // Thao tác Move Down
  const handleMoveDown = () => {
    if (
      selectedHighlightIdx === null ||
      selectedHighlightIdx < 0 ||
      selectedHighlightIdx >= selectedIds.length - 1
    ) {
      return;
    }
    const nextList = [...selectedIds];
    const temp = nextList[selectedHighlightIdx + 1];
    nextList[selectedHighlightIdx + 1] = nextList[selectedHighlightIdx];
    nextList[selectedHighlightIdx] = temp;
    setSelectedIds(nextList);
    setSelectedHighlightIdx(selectedHighlightIdx + 1);
  };

  const handleTitleMouseDown = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startPosX = position?.x ?? 100;
    const startPosY = position?.y ?? 100;

    const onMove = (ev: MouseEvent) => {
      setPosition({
        x: Math.max(0, startPosX + ev.clientX - startX),
        y: Math.max(0, startPosY + ev.clientY - startY)
      });
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="fixed inset-0 z-[60] pointer-events-none select-none text-[13px]">
      <div
        ref={modalRef}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
        }
        className="fixed pointer-events-auto bg-[#f0f0f0] border-2 border-white shadow-[0_12px_40px_rgba(0,0,0,0.4)] rounded-lg w-[540px] max-w-[95vw] overflow-hidden flex flex-col font-sans"
      >
        {/* Title Bar */}
        <div
          onMouseDown={handleTitleMouseDown}
          className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between cursor-move select-none"
        >
          <span className="font-semibold text-slate-800 text-[13px]">Field Merger</span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
          >
            ✕
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 bg-[#f8f9fa] space-y-3.5">
          {/* Preview Box */}
          <div>
            <span className="text-slate-700 text-xs font-medium block mb-1">Preview</span>
            <div className="w-full bg-slate-100 border border-slate-300 p-2 font-mono text-[13px] text-slate-800 rounded min-h-[38px] flex items-center overflow-x-auto whitespace-nowrap">
              {previewText || <span className="text-slate-400 italic font-sans">(Chưa ghép trường nào)</span>}
            </div>
          </div>

          {/* Dual List Boxes with Add/Remove & Move Up/Down */}
          <div className="grid grid-cols-[1fr_90px_1fr_90px] gap-2 items-center">
            {/* Available Fields Column */}
            <div className="flex flex-col">
              <span className="text-slate-700 text-xs font-medium mb-1">Available Fields</span>
              <div className="h-48 bg-white border border-slate-300 rounded overflow-y-auto p-1 text-xs">
                {availableCandidates.length === 0 ? (
                  <div className="p-2 text-slate-400 italic text-[11px]">Không có trường khác</div>
                ) : (
                  availableCandidates.map((f) => (
                    <div
                      key={f.id}
                      onClick={() => {
                        setAvailableHighlightId(f.id);
                        setSelectedHighlightIdx(null);
                      }}
                      onDoubleClick={() => {
                        setSelectedIds((prev) => [...prev, f.id]);
                        setSelectedHighlightIdx(selectedIds.length);
                      }}
                      className={`px-2 py-1 rounded cursor-pointer truncate ${
                        availableHighlightId === f.id
                          ? 'bg-blue-600 text-white font-medium'
                          : 'hover:bg-slate-100 text-slate-800'
                      }`}
                      title={`${f.name} (${f.type}): "${getFieldContent(f)}"`}
                    >
                      {f.name}
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Center Buttons: Add & Remove */}
            <div className="flex flex-col gap-2 justify-center px-1">
              <button
                onClick={handleAdd}
                disabled={!availableHighlightId}
                className="w-full py-1 px-2 bg-white border border-slate-300 rounded text-xs text-slate-800 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm font-medium"
              >
                Add -&gt;
              </button>
              <button
                onClick={handleRemove}
                disabled={selectedHighlightIdx === null || selectedHighlightIdx < 0}
                className="w-full py-1 px-2 bg-white border border-slate-300 rounded text-xs text-slate-800 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm font-medium"
              >
                &lt;- Remove
              </button>
            </div>

            {/* Selected Fields Column */}
            <div className="flex flex-col">
              <span className="text-slate-700 text-xs font-medium mb-1">Selected Fields</span>
              <div className="h-48 bg-white border border-slate-300 rounded overflow-y-auto p-1 text-xs">
                {selectedIds.length === 0 ? (
                  <div className="p-2 text-slate-400 italic text-[11px]">Chưa chọn trường</div>
                ) : (
                  selectedIds.map((id, idx) => {
                    const target = allFields.find((f) => f.id === id || f.name === id);
                    const name = target ? target.name : id;
                    return (
                      <div
                        key={`${id}_${idx}`}
                        onClick={() => {
                          setSelectedHighlightIdx(idx);
                          setAvailableHighlightId(null);
                        }}
                        onDoubleClick={handleRemove}
                        className={`px-2 py-1 rounded cursor-pointer truncate ${
                          selectedHighlightIdx === idx
                            ? 'bg-blue-600 text-white font-medium'
                            : 'hover:bg-slate-100 text-slate-800'
                        }`}
                        title={`${name}: "${getFieldContent(target)}"`}
                      >
                        {name}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Far Right Buttons: Move Up & Move Down */}
            <div className="flex flex-col gap-2 justify-center pl-1">
              <button
                onClick={handleMoveUp}
                disabled={selectedHighlightIdx === null || selectedHighlightIdx <= 0}
                className="w-full py-1 px-2 bg-white border border-slate-300 rounded text-xs text-slate-800 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm font-medium"
              >
                Move Up
              </button>
              <button
                onClick={handleMoveDown}
                disabled={
                  selectedHighlightIdx === null ||
                  selectedHighlightIdx < 0 ||
                  selectedHighlightIdx >= selectedIds.length - 1
                }
                className="w-full py-1 px-2 bg-white border border-slate-300 rounded text-xs text-slate-800 hover:bg-slate-100 active:bg-slate-200 disabled:opacity-40 disabled:cursor-not-allowed shadow-sm font-medium"
              >
                Move Down
              </button>
            </div>
          </div>

          {/* Selection preview */}
          <div>
            <span className="text-slate-700 text-xs font-medium block mb-1">Selection</span>
            <input
              type="text"
              readOnly
              value={selectionContent}
              placeholder="(Không có phần tử nào được chọn)"
              className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-700 cursor-default"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 py-2 bg-slate-200 border-t border-slate-300 flex items-center justify-between">
          <button
            onClick={() => toast.info('Trợ giúp: Ghép nối các trường theo thứ tự từ trên xuống dưới')}
            className="px-4 py-1 bg-white border border-slate-300 rounded text-xs text-slate-700 hover:bg-slate-100 shadow-sm"
          >
            Help
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onConfirm(selectedIds);
                onClose();
              }}
              className="px-5 py-1 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded text-xs shadow-sm"
            >
              OK
            </button>
            <button
              onClick={onClose}
              className="px-4 py-1 bg-white border border-slate-300 rounded text-xs text-slate-700 hover:bg-slate-100 shadow-sm"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
