import React, { useState, useRef, useEffect } from 'react';
import { 
  Ean128Config, 
  Ean128SelectedAiItem, 
  EAN128_AI_DEFINITIONS,
  getEan128AiDef,
  buildEan128Data,
  CiffField
} from '@claritysoft/ciff-engine';
import { Ean128AiDialog } from './Ean128AiDialog';
import { playWindowsModalDing } from '../../lib/soundUtils';
import { toast } from 'sonner';

interface Ean128BuilderModalProps {
  isOpen: boolean;
  initialConfig?: Ean128Config;
  existingFields?: CiffField[];
  onSave: (config: Ean128Config) => void;
  onClose: () => void;
}

export const Ean128BuilderModal: React.FC<Ean128BuilderModalProps> = ({
  isOpen,
  initialConfig,
  existingFields = [],
  onSave,
  onClose,
}) => {
  const [basicOnly, setBasicOnly] = useState<boolean>(true);
  const [selectedLeftAi, setSelectedLeftAi] = useState<string>('01');
  const [items, setItems] = useState<Ean128SelectedAiItem[]>(
    initialConfig?.items?.length ? [...initialConfig.items] : [
      {
        id: 'AI_01_DEF',
        ai: '01',
        sourceType: 'user',
        value: '05012345123455'
      }
    ]
  );
  const [selectedItemIndex, setSelectedItemIndex] = useState<number>(0);

  // Vị trí kéo thả tự do
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [flashCount, setFlashCount] = useState<number>(0);

  // Kích hoạt hiệu ứng chớp khung và âm thanh Windows Ding khi nhấp ra ngoài
  const triggerModalWarning = () => {
    if (isAiDialogOpen) return;
    playWindowsModalDing();
    setFlashCount(1);
    setTimeout(() => setFlashCount(2), 70);
    setTimeout(() => setFlashCount(3), 140);
    setTimeout(() => setFlashCount(4), 210);
    setTimeout(() => setFlashCount(0), 280);
  };

  // Sub-dialog state
  const [isAiDialogOpen, setIsAiDialogOpen] = useState<boolean>(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [targetAiForAdd, setTargetAiForAdd] = useState<string>('01');

  // Khởi tạo vị trí ban đầu (chếch sang phải một chút để không che EAN128 Properties bên trái)
  useEffect(() => {
    if (isOpen) {
      if (!position) {
        const modalWidth = 650;
        const modalHeight = 480;
        // Xuất hiện lệch về phía bên phải
        const initialX = Math.min(
          Math.max(20, window.innerWidth - modalWidth - 50),
          Math.max(20, (window.innerWidth - modalWidth) / 2 + 120)
        );
        const initialY = Math.max(30, Math.min(100, (window.innerHeight - modalHeight) / 2));
        setPosition({ x: initialX, y: initialY });
      }
    }
  }, [isOpen]);

  // Phím tắt Escape để đóng
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isAiDialogOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isAiDialogOpen, onClose]);

  // Kéo thả theo Title Bar (tối ưu mượt mà 60-144fps, không lag giật)
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const modalWidth = modalRef.current?.offsetWidth || 660;
    const modalHeight = modalRef.current?.offsetHeight || 500;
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

  if (!isOpen) return null;

  // Lọc AI bên trái
  const availableAis = basicOnly
    ? EAN128_AI_DEFINITIONS.filter((d) => d.isBasic)
    : EAN128_AI_DEFINITIONS;

  // Xử lý Thêm AI
  const handleOpenAdd = () => {
    setTargetAiForAdd(selectedLeftAi);
    setEditingItemIndex(null);
    setIsAiDialogOpen(true);
  };

  // Xử lý Sửa AI
  const handleOpenEdit = () => {
    if (selectedItemIndex < 0 || selectedItemIndex >= items.length) {
      toast.warning('Vui lòng chọn một AI từ danh sách đã chọn!');
      return;
    }
    setEditingItemIndex(selectedItemIndex);
    setIsAiDialogOpen(true);
  };

  // Xử lý Xoá AI
  const handleRemove = () => {
    if (items.length <= 1) {
      toast.error('Mã EAN128 phải có ít nhất một Application Identifier!');
      return;
    }
    const newItems = items.filter((_, idx) => idx !== selectedItemIndex);
    setItems(newItems);
    setSelectedItemIndex(Math.max(0, selectedItemIndex - 1));
  };

  // Move Up
  const handleMoveUp = () => {
    if (selectedItemIndex <= 0) return;
    const newItems = [...items];
    const temp = newItems[selectedItemIndex - 1];
    newItems[selectedItemIndex - 1] = newItems[selectedItemIndex];
    newItems[selectedItemIndex] = temp;
    setItems(newItems);
    setSelectedItemIndex(selectedItemIndex - 1);
  };

  // Move Down
  const handleMoveDown = () => {
    if (selectedItemIndex >= items.length - 1) return;
    const newItems = [...items];
    const temp = newItems[selectedItemIndex + 1];
    newItems[selectedItemIndex + 1] = newItems[selectedItemIndex];
    newItems[selectedItemIndex] = temp;
    setItems(newItems);
    setSelectedItemIndex(selectedItemIndex + 1);
  };

  // Callback lưu từ Ean128AiDialog
  const handleSaveAiItem = (savedItem: Ean128SelectedAiItem) => {
    if (editingItemIndex !== null) {
      const newItems = [...items];
      newItems[editingItemIndex] = savedItem;
      setItems(newItems);
    } else {
      setItems([...items, savedItem]);
      setSelectedItemIndex(items.length);
    }
  };

  // Chuỗi preview
  const previewData = buildEan128Data({ items }, existingFields);

  const handleApply = () => {
    if (items.length === 0) {
      toast.error('Vui lòng thêm ít nhất một Application Identifier!');
      return;
    }
    onSave({
      items,
      intelligentEan128: true,
      legacyC128Enc: false,
    });
    onClose();
  };

  const editingDef = editingItemIndex !== null && items[editingItemIndex]
    ? getEan128AiDef(items[editingItemIndex].ai) || EAN128_AI_DEFINITIONS[0]
    : getEan128AiDef(targetAiForAdd) || EAN128_AI_DEFINITIONS[0];

  return (
    <>
      {/* Lớp phủ chặn click trong suốt - KHÔNG làm mờ hay đen nền phía sau nhưng bắt buộc đóng hộp thoại trước khi bấm ra ngoài */}
      <div
        className="fixed inset-0 z-[110] bg-transparent pointer-events-auto"
        onClick={triggerModalWarning}
      />

      {/* Hộp thoại EAN128 - Builder có thể kéo thả tự do */}
      <div
        ref={modalRef}
        style={
          position
            ? { left: `${position.x}px`, top: `${position.y}px` }
            : { left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }
        }
        className={`fixed z-[111] pointer-events-auto bg-[#f0f0f0] rounded-lg w-[660px] max-w-[95vw] overflow-hidden flex flex-col font-sans text-xs transition-[border-color,box-shadow] duration-75 ${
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
          <span className="pointer-events-none">EAN128 - Builder</span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-[13px] font-bold text-slate-500"
            title="Đóng (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-3.5 space-y-3 bg-[#f8f9fa]">
          {/* Preview Group */}
          <div className="border border-slate-300 rounded p-2.5 bg-white">
            <span className="text-[11px] text-slate-500 block mb-1 font-medium">Preview</span>
            <div className="font-mono text-[13px] text-blue-700 font-semibold select-all truncate">
              {previewData.humanReadableText || '(01)05012345123455'}
            </div>
          </div>

          <div className="grid grid-cols-[1fr_auto_1.3fr] gap-3 items-stretch">
            {/* Left Column: Available Application Identifiers */}
            <div className="border border-slate-300 rounded p-2.5 bg-white flex flex-col h-[280px]">
              <div className="font-semibold text-slate-700 mb-1.5">
                Available Identifiers
              </div>

              <div className="flex-1 overflow-y-auto border border-slate-300 rounded bg-white">
                {availableAis.map((ai) => {
                  const isSelected = selectedLeftAi === ai.ai;
                  return (
                    <div
                      key={ai.ai}
                      onClick={() => setSelectedLeftAi(ai.ai)}
                      onDoubleClick={handleOpenAdd}
                      className={`px-2 py-1 cursor-pointer border-b border-slate-100 truncate ${
                        isSelected
                          ? 'bg-[#0078d7] text-white font-medium'
                          : 'hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      {ai.label}
                    </div>
                  );
                })}
              </div>

              <label className="flex items-center gap-1.5 text-[11px] text-slate-600 mt-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={basicOnly}
                  onChange={(e) => setBasicOnly(e.target.checked)}
                  className="w-3.5 h-3.5 rounded text-blue-600"
                />
                <span>Basic Application Identifiers Only</span>
              </label>
            </div>

            {/* Middle: Add & Remove Buttons */}
            <div className="flex flex-col justify-center gap-2 px-1">
              <button
                type="button"
                onClick={handleOpenAdd}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-slate-700 font-medium text-xs shadow-sm transition-colors flex items-center justify-center gap-1 min-w-[75px]"
              >
                <span>Add -&gt;</span>
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-slate-700 font-medium text-xs shadow-sm transition-colors flex items-center justify-center gap-1 min-w-[75px]"
              >
                <span>&lt;- Remove</span>
              </button>
            </div>

            {/* Right Column: Selected Items */}
            <div className="flex flex-col h-[280px]">
              <div className="font-semibold text-slate-700 mb-1.5">
                Selected Items
              </div>

              <div className="flex-1 flex gap-2 overflow-hidden">
                <div className="flex-1 overflow-y-auto border border-slate-300 rounded bg-white">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-100 text-slate-600 sticky top-0 border-b border-slate-300">
                      <tr>
                        <th className="p-1.5 font-semibold w-16">AIs</th>
                        <th className="p-1.5 font-semibold">Field/Calculation</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((item, idx) => {
                        const isSelected = selectedItemIndex === idx;
                        const srcText = item.sourceType === 'field'
                          ? `Field: ${item.sourceFieldName}`
                          : item.value;
                        return (
                          <tr
                            key={item.id}
                            onClick={() => setSelectedItemIndex(idx)}
                            onDoubleClick={handleOpenEdit}
                            className={`cursor-pointer border-b border-slate-100 ${
                              isSelected
                                ? 'bg-[#0078d7] text-white font-medium'
                                : 'hover:bg-slate-50 text-slate-700'
                            }`}
                          >
                            <td className="p-1.5">{item.ai}</td>
                            <td className="p-1.5 font-mono truncate max-w-[150px]">{srcText}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Control buttons bên phải bảng theo chuẩn CLARiSOFT */}
                <div className="flex flex-col gap-1.5 justify-start">
                  <button
                    type="button"
                    onClick={handleMoveUp}
                    disabled={selectedItemIndex <= 0}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-slate-700 font-medium text-xs shadow-sm disabled:opacity-40 transition-colors min-w-[65px]"
                  >
                    Move Up
                  </button>
                  <button
                    type="button"
                    onClick={handleMoveDown}
                    disabled={selectedItemIndex >= items.length - 1}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-slate-700 font-medium text-xs shadow-sm disabled:opacity-40 transition-colors min-w-[65px]"
                  >
                    Move Down
                  </button>
                  <div className="flex-1" />
                  <button
                    type="button"
                    onClick={handleOpenEdit}
                    className="px-2.5 py-1 bg-white hover:bg-slate-100 border border-slate-300 rounded text-slate-700 font-medium text-xs shadow-sm transition-colors min-w-[65px]"
                  >
                    Edit...
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-3 py-2 bg-[#f0f0f0] border-t border-slate-300 flex justify-end gap-2">
          <button
            onClick={handleApply}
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

      {/* Sub Dialog: Add / Edit AI */}
      {isAiDialogOpen && (
        <Ean128AiDialog
          isOpen={isAiDialogOpen}
          aiDef={editingDef}
          initialItem={editingItemIndex !== null ? items[editingItemIndex] : undefined}
          existingFields={existingFields}
          onSave={handleSaveAiItem}
          onClose={() => setIsAiDialogOpen(false)}
        />
      )}
    </>
  );
};
