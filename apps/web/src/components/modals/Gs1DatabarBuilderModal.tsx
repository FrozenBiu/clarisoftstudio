import React, { useState, useRef, useEffect } from 'react';
import { 
  Gs1DatabarItem, 
  EAN128_AI_DEFINITIONS,
  getEan128AiDef,
  formatGs1DatabarDisplay,
  CiffField
} from '@claritysoft/ciff-engine';
import { Ean128AiDialog } from './Ean128AiDialog';
import { playWindowsModalDing } from '../../lib/soundUtils';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';
import { toast } from 'sonner';

interface Gs1DatabarBuilderModalProps {
  isOpen: boolean;
  title?: string;
  initialItems?: Gs1DatabarItem[];
  existingFields?: CiffField[];
  onSave: (items: Gs1DatabarItem[]) => void;
  onClose: () => void;
}

export const Gs1DatabarBuilderModal: React.FC<Gs1DatabarBuilderModalProps> = ({
  isOpen,
  title = 'GS1 DataBar Expanded - Builder',
  initialItems = [],
  existingFields = [],
  onSave,
  onClose,
}) => {
  const [basicOnly, setBasicOnly] = useState<boolean>(true);
  const [selectedLeftAi, setSelectedLeftAi] = useState<string>('01');
  const [items, setItems] = useState<Gs1DatabarItem[]>(
    initialItems.length ? [...initialItems] : [
      {
        ai: '01',
        data: '05012345123455',
        description: 'Case Code'
      }
    ]
  );
  const [selectedItemIndex, setSelectedItemIndex] = useState<number>(0);

  // Vị trí kéo thả tự do
  const [position, setPosition] = useState<{ x: number; y: number } | null>(null);
  const modalRef = useRef<HTMLDivElement>(null);
  const [flashCount, setFlashCount] = useState<number>(0);

  const triggerModalWarning = () => {
    if (isAiDialogOpen) return;
    playWindowsModalDing();
    setFlashCount(1);
    setTimeout(() => setFlashCount(2), 70);
    setTimeout(() => setFlashCount(3), 140);
    setTimeout(() => setFlashCount(4), 210);
    setTimeout(() => setFlashCount(0), 280);
  };

  const [isAiDialogOpen, setIsAiDialogOpen] = useState<boolean>(false);
  const [editingItemIndex, setEditingItemIndex] = useState<number | null>(null);
  const [targetAiForAdd, setTargetAiForAdd] = useState<string>('01');

  // Phím tắt Escape thông minh (blur input/dropdown trước, đóng modal sau)
  useModalEscHandler({ isOpen: isOpen && !isAiDialogOpen, onClose });

  useEffect(() => {
    if (isOpen) {
      if (!position) {
        const modalWidth = 650;
        const modalHeight = 480;
        const initialX = Math.min(
          Math.max(20, window.innerWidth - modalWidth - 50),
          Math.max(20, (window.innerWidth - modalWidth) / 2 + 120)
        );
        const initialY = Math.max(30, Math.min(100, (window.innerHeight - modalHeight) / 2));
        setPosition({ x: initialX, y: initialY });
      }
      setItems(initialItems.length ? [...initialItems] : [
        {
          ai: '01',
          data: '05012345123455',
          description: 'Case Code'
        }
      ]);
    }
  }, [isOpen, initialItems]);

  // Dragging logic
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const handleMouseDownHeader = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    const rect = modalRef.current?.getBoundingClientRect();
    if (rect) {
      setDragOffset({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      });
    }
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const newX = Math.max(10, Math.min(window.innerWidth - 300, e.clientX - dragOffset.x));
      const newY = Math.max(10, Math.min(window.innerHeight - 200, e.clientY - dragOffset.y));
      setPosition({ x: newX, y: newY });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, dragOffset]);

  if (!isOpen) return null;

  // Lọc danh sách AI bên trái
  const filteredAis = EAN128_AI_DEFINITIONS.filter((d) => {
    if (basicOnly) return d.isBasic;
    return true;
  });

  // Xử lý Thêm AI
  const handleAddClick = () => {
    setEditingItemIndex(null);
    setTargetAiForAdd(selectedLeftAi);
    setIsAiDialogOpen(true);
  };

  // Xử lý Xoá AI
  const handleRemoveClick = () => {
    if (items.length <= 1) {
      toast.warning('Mã vạch phải chứa ít nhất 1 Application Identifier (AI)');
      return;
    }
    const newItems = items.filter((_, idx) => idx !== selectedItemIndex);
    setItems(newItems);
    setSelectedItemIndex(Math.max(0, selectedItemIndex - 1));
  };

  // Xử lý Di chuyển Up / Down
  const handleMoveUp = () => {
    if (selectedItemIndex <= 0) return;
    const newItems = [...items];
    const temp = newItems[selectedItemIndex];
    newItems[selectedItemIndex] = newItems[selectedItemIndex - 1];
    newItems[selectedItemIndex - 1] = temp;
    setItems(newItems);
    setSelectedItemIndex(selectedItemIndex - 1);
  };

  const handleMoveDown = () => {
    if (selectedItemIndex >= items.length - 1) return;
    const newItems = [...items];
    const temp = newItems[selectedItemIndex];
    newItems[selectedItemIndex] = newItems[selectedItemIndex + 1];
    newItems[selectedItemIndex + 1] = temp;
    setItems(newItems);
    setSelectedItemIndex(selectedItemIndex + 1);
  };

  // Xử lý Sửa
  const handleEditClick = () => {
    if (selectedItemIndex < 0 || selectedItemIndex >= items.length) return;
    setEditingItemIndex(selectedItemIndex);
    setTargetAiForAdd(items[selectedItemIndex].ai);
    setIsAiDialogOpen(true);
  };

  // Callback lưu item từ Dialog AI
  const handleSaveAiItem = (itemData: { ai: string; value: string }) => {
    const def = getEan128AiDef(itemData.ai);
    const newItem: Gs1DatabarItem = {
      ai: itemData.ai,
      data: itemData.value,
      description: def?.name || ''
    };

    if (editingItemIndex !== null) {
      const newItems = [...items];
      newItems[editingItemIndex] = newItem;
      setItems(newItems);
    } else {
      setItems([...items, newItem]);
      setSelectedItemIndex(items.length);
    }
    setIsAiDialogOpen(false);
  };

  const handleApplyAndClose = () => {
    if (items.length === 0) {
      toast.error('Vui lòng chọn ít nhất 1 mã định danh AI');
      return;
    }
    onSave(items);
    onClose();
  };

  const previewText = formatGs1DatabarDisplay(items);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[60] bg-black/20"
        onMouseDown={triggerModalWarning}
      />

      {/* Modal Dialog */}
      <div
        ref={modalRef}
        style={{
          left: position ? `${position.x}px` : '50%',
          top: position ? `${position.y}px` : '50%',
          transform: position ? 'none' : 'translate(-50%, -50%)',
        }}
        className={`fixed z-[61] w-[620px] bg-neutral-100 dark:bg-neutral-900 border ${
          flashCount % 2 === 1
            ? 'border-blue-500 ring-2 ring-blue-400'
            : 'border-neutral-300 dark:border-neutral-700'
        } rounded-md shadow-2xl flex flex-col text-xs select-none transition-shadow`}
      >
        {/* Header */}
        <div
          onMouseDown={handleMouseDownHeader}
          className="flex items-center justify-between px-3 py-2 bg-gradient-to-r from-neutral-200 to-neutral-100 dark:from-neutral-800 dark:to-neutral-900 border-b border-neutral-300 dark:border-neutral-700 cursor-move"
        >
          <span className="font-semibold text-neutral-800 dark:text-neutral-200">
            {title}
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200 hover:bg-neutral-300 dark:hover:bg-neutral-700 rounded transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Body Content */}
        <div className="p-4 space-y-3">
          {/* 1. Preview */}
          <div>
            <label className="block mb-1 font-semibold text-neutral-700 dark:text-neutral-300">
              Preview
            </label>
            <input
              type="text"
              readOnly
              value={previewText}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-mono text-[12px] focus:outline-none"
            />
          </div>

          {/* 2. Composite Builder Type */}
          <div className="flex items-center space-x-2">
            <span className="text-neutral-600 dark:text-neutral-400 font-medium w-36">
              Composite Builder Type:
            </span>
            <select
              value="GS1"
              disabled
              className="px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-50 dark:bg-neutral-800 font-medium text-neutral-700 dark:text-neutral-300"
            >
              <option value="GS1">GS1</option>
            </select>
          </div>

          {/* 3. Columns: Available Identifiers vs Selected Items */}
          <div className="grid grid-cols-12 gap-2 pt-1">
            {/* Cột trái: Available Identifiers (5 cols) */}
            <div className="col-span-5 flex flex-col">
              <label className="block mb-1 font-semibold text-neutral-700 dark:text-neutral-300">
                Available Identifiers
              </label>
              <div className="border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 h-52 overflow-y-auto p-1">
                {filteredAis.map((def) => {
                  const isSel = selectedLeftAi === def.ai;
                  return (
                    <div
                      key={def.ai}
                      onClick={() => setSelectedLeftAi(def.ai)}
                      onDoubleClick={handleAddClick}
                      className={`px-2 py-1 cursor-pointer rounded text-[11px] font-mono leading-tight ${
                        isSel
                          ? 'bg-blue-600 text-white'
                          : 'hover:bg-neutral-100 dark:hover:bg-neutral-700 text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      {def.ai} - {def.name}
                    </div>
                  );
                })}
              </div>

              {/* Checkbox basic AIs */}
              <label className="flex items-center space-x-1.5 mt-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={basicOnly}
                  onChange={(e) => setBasicOnly(e.target.checked)}
                  className="rounded text-blue-600 focus:ring-blue-500"
                />
                <span className="text-[11px] text-neutral-600 dark:text-neutral-400">
                  Basic Application Identifiers Only
                </span>
              </label>
            </div>

            {/* Cột giữa: Nút Add / Remove (2 cols) */}
            <div className="col-span-2 flex flex-col items-center justify-center space-y-2 pt-4">
              <button
                type="button"
                onClick={handleAddClick}
                className="w-20 px-2 py-1.5 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-800 dark:text-neutral-200 font-medium shadow-sm transition-colors"
              >
                Add -&gt;
              </button>
              <button
                type="button"
                onClick={handleRemoveClick}
                className="w-20 px-2 py-1.5 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-800 dark:text-neutral-200 font-medium shadow-sm transition-colors"
              >
                &lt;- Remove
              </button>
            </div>

            {/* Cột phải: Selected Items + nút Move Up/Down/Edit (5 cols) */}
            <div className="col-span-5 flex flex-col">
              <label className="block mb-1 font-semibold text-neutral-700 dark:text-neutral-300">
                Selected Items
              </label>
              <div className="flex space-x-2">
                {/* Bảng Selected */}
                <div className="flex-1 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 h-52 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-neutral-100 dark:bg-neutral-700 text-neutral-600 dark:text-neutral-300 sticky top-0 border-b border-neutral-200 dark:border-neutral-600 text-[11px]">
                      <tr>
                        <th className="p-1 px-2 border-r border-neutral-200 dark:border-neutral-600 w-12">AIs</th>
                        <th className="p-1 px-2">Field/Calculation</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-700 font-mono text-[11px]">
                      {items.map((it, idx) => {
                        const isSel = idx === selectedItemIndex;
                        return (
                          <tr
                            key={idx}
                            onClick={() => setSelectedItemIndex(idx)}
                            onDoubleClick={handleEditClick}
                            className={`cursor-pointer ${
                              isSel
                                ? 'bg-blue-600 text-white'
                                : 'hover:bg-neutral-50 dark:hover:bg-neutral-700/50 text-neutral-800 dark:text-neutral-200'
                            }`}
                          >
                            <td className="p-1 px-2 border-r border-neutral-200 dark:border-neutral-600 font-bold">{it.ai}</td>
                            <td className="p-1 px-2 truncate max-w-[120px]">{it.data}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Nút Move / Edit */}
                <div className="flex flex-col space-y-1.5 pt-2">
                  <button
                    type="button"
                    onClick={handleMoveUp}
                    disabled={selectedItemIndex <= 0}
                    className="px-2 py-1 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 disabled:opacity-50 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-800 dark:text-neutral-200 font-medium shadow-sm transition-colors"
                  >
                    Move Up
                  </button>
                  <button
                    type="button"
                    onClick={handleMoveDown}
                    disabled={selectedItemIndex >= items.length - 1}
                    className="px-2 py-1 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 disabled:opacity-50 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-800 dark:text-neutral-200 font-medium shadow-sm transition-colors"
                  >
                    Move Down
                  </button>
                  <button
                    type="button"
                    onClick={handleEditClick}
                    className="px-2 py-1 bg-neutral-200 dark:bg-neutral-700 hover:bg-neutral-300 dark:hover:bg-neutral-600 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-800 dark:text-neutral-200 font-medium shadow-sm transition-colors mt-2"
                  >
                    Edit...
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-4 py-2.5 bg-neutral-200/50 dark:bg-neutral-800/50 border-t border-neutral-300 dark:border-neutral-700">
          <button
            type="button"
            onClick={() => toast.info('GS1 DataBar Expanded Builder: Nhập và quản lý các mã định danh ứng dụng GS1 AI')}
            className="px-3 py-1 bg-white dark:bg-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-600 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-700 dark:text-neutral-300 font-medium shadow-sm transition-colors"
          >
            Help
          </button>
          <div className="flex space-x-2">
            <button
              type="button"
              onClick={handleApplyAndClose}
              className="px-4 py-1 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded shadow-sm transition-colors"
            >
              OK
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1 bg-white dark:bg-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-600 border border-neutral-300 dark:border-neutral-600 rounded text-neutral-700 dark:text-neutral-300 font-medium shadow-sm transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>

      {/* Sub-dialog: Ean128AiDialog để chỉnh sửa AI */}
      {isAiDialogOpen && (
        <Ean128AiDialog
          isOpen={isAiDialogOpen}
          aiDef={getEan128AiDef(targetAiForAdd) || {
            ai: targetAiForAdd,
            name: 'Application Identifier',
            label: `${targetAiForAdd} - Application Identifier`,
            requirementDesc: 'Variable length',
            maxLength: 30,
            minLength: 1,
            isBasic: true,
            defaultVal: ''
          }}
          initialItem={
            editingItemIndex !== null && items[editingItemIndex]
              ? {
                  id: `AI_${items[editingItemIndex].ai}`,
                  ai: items[editingItemIndex].ai,
                  sourceType: 'user',
                  value: items[editingItemIndex].data
                }
              : undefined
          }
          existingFields={existingFields}
          onSave={(item) => handleSaveAiItem({ ai: item.ai, value: item.value || '' })}
          onClose={() => setIsAiDialogOpen(false)}
        />
      )}
    </>
  );
};
