import React, { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';
import { isCijCoder } from '../../lib/coderProfiles';

export type SecondaryBarcodeSymbology = 'Code128' | 'EAN128' | 'ITF' | 'PDF417' | 'GS1 DataBar Expanded';

interface SelectBarcodeSymbologyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (symbology: SecondaryBarcodeSymbology) => void;
  coderModel?: string;
}

interface SymbologyItem {
  id: SecondaryBarcodeSymbology;
  label: string;
}

const SYMBOLOGIES: SymbologyItem[] = [
  { id: 'Code128', label: 'Code 128' },
  { id: 'EAN128', label: 'EAN128' },
  { id: 'ITF', label: 'ITF' },
  { id: 'PDF417', label: 'PDF417' },
  { id: 'GS1 DataBar Expanded', label: 'GS1 DataBar Expanded' },
];

export const SelectBarcodeSymbologyModal: React.FC<SelectBarcodeSymbologyModalProps> = ({
  isOpen,
  onClose,
  onSelect,
  coderModel,
}) => {
  const [selected, setSelected] = useState<SecondaryBarcodeSymbology>('Code128');

  // Xử lý phím Esc: blur ô input/dropdown trước, sau đó mới đóng modal
  useModalEscHandler(isOpen, onClose, "SelectBarcodeSymbologyModal");

  const isCij = isCijCoder(coderModel);

  const isSupported = (id: SecondaryBarcodeSymbology) => {
    // Dòng máy CIJ (Continuous Inkjet) và LCM không hỗ trợ mã 2D PDF417 và GS1 DataBar Expanded
    if (isCij && (id === 'PDF417' || id === 'GS1 DataBar Expanded')) {
      return false;
    }
    return true;
  };

  useEffect(() => {
    if (isOpen) {
      setSelected('Code128');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    if (!isSupported(selected)) {
      toast.error(`Máy in ${coderModel || 'CIJ'} không hỗ trợ loại mã vạch "${selected}".`);
      return;
    }
    onSelect(selected);
    onClose();
  };

  const handleItemClick = (id: SecondaryBarcodeSymbology) => {
    if (!isSupported(id)) return;
    setSelected(id);
  };

  const handleDoubleClick = (id: SecondaryBarcodeSymbology) => {
    if (!isSupported(id)) return;
    setSelected(id);
    onSelect(id);
    onClose();
  };

  // Render hình ảnh barcode icon chân thực theo đúng style CLARiSOFT gốc
  const renderBarcodeVisual = (id: SecondaryBarcodeSymbology, supported: boolean) => {
    const textColor = supported ? 'text-slate-800' : 'text-slate-400';

    switch (id) {
      case 'Code128':
        return (
          <div className="flex flex-col items-center justify-center w-full h-[62px]">
            {/* Barcode lines */}
            <div className="flex items-end h-[34px] gap-[1.5px] px-1">
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2.5px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[3px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2.5px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
            </div>
            {/* Small text below bars */}
            <span className={`text-[9px] font-sans tracking-tight font-semibold mt-0.5 ${textColor}`}>
              Code128
            </span>
          </div>
        );

      case 'EAN128':
        return (
          <div className="flex flex-col items-center justify-center w-full h-[62px]">
            {/* Barcode lines */}
            <div className="flex items-end h-[34px] gap-[1.5px] px-1">
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[3px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2.5px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[3px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
            </div>
            {/* Small text below bars */}
            <span className={`text-[9px] font-sans tracking-tight font-semibold mt-0.5 ${textColor}`}>
              (01)05023
            </span>
          </div>
        );

      case 'ITF':
        return (
          <div className="flex flex-col items-center justify-center w-full h-[62px]">
            {/* Bearer box with barcode lines inside */}
            <div className="border border-black px-1.5 py-0.5 bg-white">
              <div className="flex items-end h-[28px] gap-[2px]">
                <div className="w-[1px] h-full bg-black" />
                <div className="w-[2.5px] h-full bg-black" />
                <div className="w-[1px] h-full bg-black" />
                <div className="w-[1px] h-full bg-black" />
                <div className="w-[2.5px] h-full bg-black" />
                <div className="w-[1px] h-full bg-black" />
                <div className="w-[2.5px] h-full bg-black" />
                <div className="w-[1px] h-full bg-black" />
                <div className="w-[1px] h-full bg-black" />
                <div className="w-[2.5px] h-full bg-black" />
                <div className="w-[1px] h-full bg-black" />
              </div>
            </div>
            {/* Small text below */}
            <span className={`text-[9px] font-sans tracking-tight font-semibold mt-0.5 ${textColor}`}>
              05012345
            </span>
          </div>
        );

      case 'PDF417':
        return (
          <div className="flex flex-col items-center justify-center w-full h-[62px]">
            {/* PDF417 2D Matrix icon */}
            <div className="w-[34px] h-[34px] border border-black/80 p-0.5 grid grid-rows-6 gap-[1px] bg-white">
              <div className="flex gap-[1px] h-full">
                <div className="w-[3px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[4px] bg-black" />
                <div className="w-[2px] bg-black" />
                <div className="w-[5px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[3px] bg-black" />
              </div>
              <div className="flex gap-[1px] h-full">
                <div className="w-[2px] bg-black" />
                <div className="w-[3px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[5px] bg-black" />
                <div className="w-[2px] bg-black" />
                <div className="w-[4px] bg-black" />
                <div className="w-[1px] bg-black" />
              </div>
              <div className="flex gap-[1px] h-full">
                <div className="w-[4px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[2px] bg-black" />
                <div className="w-[3px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[5px] bg-black" />
                <div className="w-[2px] bg-black" />
              </div>
              <div className="flex gap-[1px] h-full">
                <div className="w-[1px] bg-black" />
                <div className="w-[5px] bg-black" />
                <div className="w-[2px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[4px] bg-black" />
                <div className="w-[2px] bg-black" />
                <div className="w-[3px] bg-black" />
              </div>
              <div className="flex gap-[1px] h-full">
                <div className="w-[3px] bg-black" />
                <div className="w-[2px] bg-black" />
                <div className="w-[4px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[3px] bg-black" />
                <div className="w-[2px] bg-black" />
                <div className="w-[4px] bg-black" />
              </div>
              <div className="flex gap-[1px] h-full">
                <div className="w-[2px] bg-black" />
                <div className="w-[4px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[3px] bg-black" />
                <div className="w-[5px] bg-black" />
                <div className="w-[1px] bg-black" />
                <div className="w-[2px] bg-black" />
              </div>
            </div>
            {/* Empty space for alignment */}
            <div className="h-[12px]" />
          </div>
        );

      case 'GS1 DataBar Expanded':
        return (
          <div className="flex flex-col items-center justify-center w-full h-[62px]">
            {/* GS1 DataBar barcode lines */}
            <div className="flex items-end h-[34px] gap-[1px] px-1">
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[3px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[2.5px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[1.5px] h-full bg-black" />
              <div className="w-[2px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
              <div className="w-[1px] h-full bg-black" />
            </div>
            {/* Small text below */}
            <span className={`text-[9px] font-sans tracking-tight font-semibold mt-0.5 ${textColor}`}>
              (01)08524
            </span>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none font-sans text-xs">
      <div
        className="w-[510px] bg-[#f0f0f0] border-2 border-white rounded-lg shadow-2xl overflow-hidden flex flex-col"
        onKeyDown={(e) => {
          if (e.key === 'Enter') handleConfirm();
        }}
        tabIndex={0}
      >
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">
            Select Barcode Symbology
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 flex gap-4">
          {/* Left: Barcodes Grid in White Inset Box */}
          <div className="flex-1 bg-white border border-slate-300 rounded p-3 min-h-[220px]">
            <div className="grid grid-cols-3 gap-x-2 gap-y-4">
              {SYMBOLOGIES.map((sym) => {
                const supported = isSupported(sym.id);
                const isSelected = selected === sym.id;

                return (
                  <div
                    key={sym.id}
                    onClick={() => handleItemClick(sym.id)}
                    onDoubleClick={() => handleDoubleClick(sym.id)}
                    className={`flex flex-col items-center justify-between p-1.5 rounded transition-all cursor-pointer ${
                      !supported
                        ? 'opacity-35 cursor-not-allowed grayscale'
                        : isSelected
                        ? 'bg-blue-50 border border-blue-500 shadow-sm'
                        : 'border border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                    title={
                      !supported
                        ? `Máy in ${coderModel || 'CIJ'} không hỗ trợ loại mã vạch này`
                        : undefined
                    }
                  >
                    {/* Visual Icon */}
                    <div className="w-full flex items-center justify-center">
                      {renderBarcodeVisual(sym.id, supported)}
                    </div>

                    {/* Symbology Label */}
                    <span
                      className={`text-[11px] font-medium text-center mt-1 leading-tight ${
                        !supported
                          ? 'text-slate-400'
                          : isSelected
                          ? 'text-blue-700 font-semibold'
                          : 'text-slate-700'
                      }`}
                    >
                      {sym.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right: Action Buttons Column (Windows style) */}
          <div className="w-20 flex flex-col gap-2">
            <button
              onClick={handleConfirm}
              className="w-full py-1 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-xs font-medium text-slate-800 shadow-sm transition-colors text-center"
            >
              OK
            </button>
            <button
              onClick={onClose}
              className="w-full py-1 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-xs font-medium text-slate-800 shadow-sm transition-colors text-center"
            >
              Cancel
            </button>
            <button
              onClick={() =>
                toast.info(
                  'Chọn một loại mã vạch trong danh sách và bấm OK để chèn mã vạch vào bản tin.'
                )
              }
              className="w-full py-1 px-2 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-xs font-medium text-slate-800 shadow-sm transition-colors text-center"
            >
              Help
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
