import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';

export type SecondaryBarcodeSymbology = 'Code128' | 'EAN128' | 'ITF' | 'PDF417' | 'GS1 DataBar Expanded';

interface SelectBarcodeSymbologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (symbology: SecondaryBarcodeSymbology) => void;
}

interface SymbologyItem {
  id: SecondaryBarcodeSymbology;
  name: string;
  desc: string;
  isSupported: boolean;
}

const SYMBOLOGIES: SymbologyItem[] = [
  { id: 'Code128', name: 'Code128', desc: 'Alphanumeric high-density barcode', isSupported: true },
  { id: 'EAN128', name: 'EAN128', desc: 'GS1-128 standard barcode', isSupported: true },
  { id: 'ITF', name: 'ITF', desc: 'Interleaved 2 of 5 / ITF-14 barcode', isSupported: true },
  { id: 'PDF417', name: 'PDF417', desc: '2D stacked barcode', isSupported: false },
  { id: 'GS1 DataBar Expanded', name: 'GS1 DataBar Expanded', desc: 'Variable-length GS1 barcode', isSupported: false },
];

export const SelectBarcodeSymbologyModal: React.FC<SelectBarcodeSymbologyModalProps> = ({
  isOpen,
  onClose,
  onSelect,
}) => {
  const [selected, setSelected] = useState<SecondaryBarcodeSymbology>('Code128');

  useEffect(() => {
    if (isOpen) {
      setSelected('Code128');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const item = SYMBOLOGIES.find(s => s.id === selected);
    if (!item?.isSupported) {
      toast.info(`Loại mã vạch "${selected}" đang được phát triển. Tạm thời sử dụng Code128.`);
      return;
    }
    onSelect(selected);
    onClose();
  };

  const handleDoubleClick = (id: SecondaryBarcodeSymbology) => {
    setSelected(id);
    const item = SYMBOLOGIES.find(s => s.id === id);
    if (!item?.isSupported) {
      toast.info(`Loại mã vạch "${id}" đang được phát triển. Tạm thời sử dụng Code128.`);
      return;
    }
    onSelect(id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] animate-in fade-in duration-100">
      <div 
        className="w-[420px] rounded-lg border border-neutral-300 bg-neutral-100 text-neutral-800 shadow-xl dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 font-sans"
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleConfirm();
          if (e.key === 'Escape') onClose();
        }}
        tabIndex={0}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-300 dark:border-neutral-700 bg-neutral-200/70 dark:bg-neutral-800/80 px-3 py-2 rounded-t-lg">
          <div className="flex items-center gap-2">
            <svg className="w-4 h-4 text-neutral-600 dark:text-neutral-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 5v14M7 5v14M11 5v14M15 5v14M19 5v14M21 5v14" />
            </svg>
            <span className="text-sm font-semibold text-neutral-800 dark:text-neutral-200">
              Select Barcode Symbology
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-100 text-sm font-bold w-5 h-5 flex items-center justify-center rounded hover:bg-neutral-300 dark:hover:bg-neutral-700"
          >
            ✕
          </button>
        </div>

        {/* Content list */}
        <div className="p-4">
          <div className="border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-950 p-1 min-h-[190px] overflow-y-auto">
            {SYMBOLOGIES.map((sym) => {
              const isSelected = selected === sym.id;
              return (
                <div
                  key={sym.id}
                  onClick={() => setSelected(sym.id)}
                  onDoubleClick={() => handleDoubleClick(sym.id)}
                  className={`flex items-center gap-3 px-3 py-2 rounded cursor-pointer select-none text-xs transition-colors ${
                    isSelected
                      ? 'bg-blue-600 text-white font-medium'
                      : 'hover:bg-neutral-100 dark:hover:bg-neutral-800/60 text-neutral-700 dark:text-neutral-300'
                  }`}
                >
                  {/* Barcode icon */}
                  <div className={`w-8 h-6 flex items-center justify-center rounded border ${
                    isSelected 
                      ? 'border-blue-400 bg-blue-700/60 text-white' 
                      : 'border-neutral-300 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 text-neutral-600 dark:text-neutral-400'
                  }`}>
                    {sym.id === 'PDF417' ? (
                      <div className="grid grid-cols-4 gap-[1px] w-5 h-3">
                        <div className="bg-current"></div>
                        <div className="bg-current opacity-30"></div>
                        <div className="bg-current"></div>
                        <div className="bg-current"></div>
                        <div className="bg-current opacity-20"></div>
                        <div className="bg-current"></div>
                        <div className="bg-current opacity-50"></div>
                        <div className="bg-current"></div>
                      </div>
                    ) : (
                      <div className="flex items-center gap-[2px] h-3">
                        <div className="w-[2px] h-full bg-current"></div>
                        <div className="w-[1px] h-full bg-current"></div>
                        <div className="w-[3px] h-full bg-current"></div>
                        <div className="w-[1px] h-full bg-current"></div>
                        <div className="w-[2px] h-full bg-current"></div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-col flex-1">
                    <span className="text-xs font-semibold leading-tight">{sym.name}</span>
                    <span className={`text-[10px] ${isSelected ? 'text-blue-100' : 'text-neutral-500 dark:text-neutral-400'}`}>
                      {sym.desc} {!sym.isSupported && '(Sắp hỗ trợ)'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer buttons */}
        <div className="flex items-center justify-end gap-2 border-t border-neutral-300 dark:border-neutral-700 bg-neutral-200/50 dark:bg-neutral-850 px-4 py-2.5 rounded-b-lg">
          <button
            onClick={handleConfirm}
            className="px-4 py-1.5 text-xs font-medium bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white rounded shadow-sm transition-colors"
          >
            OK
          </button>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium bg-white hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 rounded transition-colors shadow-sm"
          >
            Cancel
          </button>
          <button
            onClick={() => toast.info('Chọn một symbology trong danh sách và bấm OK để tạo mã vạch phụ.')}
            className="px-4 py-1.5 text-xs font-medium bg-white hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 rounded transition-colors shadow-sm"
          >
            Help
          </button>
        </div>
      </div>
    </div>
  );
};
