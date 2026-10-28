import React, { useRef } from 'react';
import { 
  BarcodeField, 
  CODE128_MAGNIFICATION_PRESETS,
  CIJ_CODE128_MAGNIFICATIONS,
  calculateCode128Bounds,
  CiffField 
} from '@claritysoft/ciff-engine';
import { toast } from 'sonner';
import { isCijCoder } from '../../lib/coderProfiles';

interface Code128PropertiesTabProps {
  field: BarcodeField;
  onChange: (updatedField: BarcodeField) => void;
  existingFields?: CiffField[];
  onOpenMerger?: () => void;
  coderModel?: string;
}

export const Code128PropertiesTab: React.FC<Code128PropertiesTabProps> = ({
  field,
  onChange,
  onOpenMerger,
  coderModel,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const isCij = isCijCoder(coderModel);

  // Defaults
  const barcodeType = field.barcodeType || 'Fixed Text';
  const magPercent = field.magPercent !== undefined ? field.magPercent : (isCij ? 84.7 : 16.7);
  const barHeightMm = field.barHeightMm !== undefined ? field.barHeightMm : (isCij ? 10.0 : 5.17);
  const humanReadable = field.humanReadable !== undefined ? field.humanReadable : true;
  const bearerBars = !isCij && !!field.bearerBars;
  const bearerBox = !isCij && !!field.bearerBox;
  const hGauges = !isCij && !!field.hGauges;

  // Logic ràng buộc Quiet Margins:
  // Trên máy in CIJ, hoặc nếu Bearer Bars, Bearer Box, hoặc HGauges bật -> Quiet Margins luôn true và bị disabled.
  const isQuietMarginsLocked = isCij || bearerBars || bearerBox || hGauges;
  const quietMargins = isQuietMarginsLocked ? true : (field.quietMargins !== undefined ? field.quietMargins : true);

  // Cập nhật thuộc tính và tự động tính toán lại kích thước widthMm & heightMm
  const updateProps = (changes: Partial<BarcodeField>) => {
    const nextDataContent = changes.dataContent !== undefined ? changes.dataContent : (field.dataContent || 'DefaultText');
    const nextMagPercent = changes.magPercent !== undefined ? changes.magPercent : magPercent;
    const nextBarHeightMm = changes.barHeightMm !== undefined ? changes.barHeightMm : barHeightMm;
    const nextHumanReadable = changes.humanReadable !== undefined ? changes.humanReadable : humanReadable;
    const nextBearerBars = isCij ? false : (changes.bearerBars !== undefined ? changes.bearerBars : bearerBars);
    const nextBearerBox = isCij ? false : (changes.bearerBox !== undefined ? changes.bearerBox : bearerBox);
    const nextHGauges = isCij ? false : (changes.hGauges !== undefined ? changes.hGauges : hGauges);

    const lockedQuiet = isCij || nextBearerBars || nextBearerBox || nextHGauges;
    const nextQuietMargins = lockedQuiet ? true : (changes.quietMargins !== undefined ? changes.quietMargins : quietMargins);

    // Tính bounds mới
    const bounds = calculateCode128Bounds(
      nextDataContent,
      nextMagPercent,
      nextBarHeightMm,
      nextHumanReadable,
      nextBearerBars,
      nextBearerBox,
      nextHGauges,
      nextQuietMargins,
      isCij
    );

    const updated: BarcodeField = {
      ...field,
      ...changes,
      dataContent: nextDataContent,
      magPercent: nextMagPercent,
      barHeightMm: nextBarHeightMm,
      barHeightDots: Math.round(nextBarHeightMm * 8), // 8 dots/mm quy chuẩn 203 DPI
      humanReadable: nextHumanReadable,
      bearerBars: nextBearerBars,
      bearerBox: nextBearerBox,
      hGauges: nextHGauges,
      quietMargins: nextQuietMargins,
      autoCheckDigit: true,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
    };

    onChange(updated);
  };

  // Nút Insert Fnc1
  const handleInsertFnc1 = () => {
    const input = inputRef.current;
    const current = field.dataContent || '';
    if (!input) {
      updateProps({ dataContent: current + '\u00F1' });
      return;
    }
    const start = input.selectionStart ?? current.length;
    const end = input.selectionEnd ?? current.length;
    const next = current.substring(0, start) + '\u00F1' + current.substring(end);
    updateProps({ dataContent: next });
    setTimeout(() => {
      input.focus();
      input.setSelectionRange(start + 1, start + 1);
    }, 0);
  };

  // Xử lý Bearer Bars (loại trừ Bearer Box)
  const handleToggleBearerBars = (checked: boolean) => {
    updateProps({
      bearerBars: checked,
      bearerBox: checked ? false : bearerBox,
      quietMargins: checked || bearerBox || hGauges ? true : quietMargins,
    });
  };

  // Xử lý Bearer Box (loại trừ Bearer Bars)
  const handleToggleBearerBox = (checked: boolean) => {
    updateProps({
      bearerBox: checked,
      bearerBars: checked ? false : bearerBars,
      quietMargins: checked || bearerBars || hGauges ? true : quietMargins,
    });
  };

  // Xử lý HGauges
  const handleToggleHGauges = (checked: boolean) => {
    updateProps({
      hGauges: checked,
      quietMargins: checked || bearerBars || bearerBox ? true : quietMargins,
    });
  };

  return (
    <div className="space-y-4 text-xs font-sans text-neutral-800 dark:text-neutral-200">
      {/* 1. Barcode Data & Insert Fnc1 */}
      <div>
        <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
          Barcode Data:
        </label>
        <div className="flex items-center gap-2">
          <input
            ref={inputRef}
            type="text"
            value={field.dataContent || ''}
            onChange={(e) => updateProps({ dataContent: e.target.value })}
            className="flex-1 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2.5 py-1 text-xs text-neutral-800 dark:text-neutral-100 font-mono focus:border-blue-500 focus:outline-none"
            placeholder="Enter barcode text..."
          />
          <button
            type="button"
            onClick={handleInsertFnc1}
            className="px-3 py-1 bg-white hover:bg-neutral-100 active:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded text-xs font-medium text-neutral-700 dark:text-neutral-200 transition-colors shadow-sm"
          >
            Insert Fnc1
          </button>
        </div>
      </div>

      {/* 2. Type & Merge Button */}
      <div className="grid grid-cols-2 gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Type:
          </label>
          <select
            value={barcodeType}
            onChange={(e) => {
              const val = e.target.value as any;
              updateProps({ barcodeType: val });
            }}
            className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2 py-1 text-xs text-neutral-800 dark:text-neutral-100 focus:border-blue-500 focus:outline-none"
          >
            <option value="Fixed Text">Fixed Text</option>
            <option value="Merge Field">Merge Field</option>
            <option value="CLARiSOFT Database" disabled>CLARiSOFT Database</option>
          </select>
        </div>

        <div>
          <button
            type="button"
            disabled={barcodeType !== 'Merge Field'}
            onClick={() => {
              if (onOpenMerger) {
                onOpenMerger();
              } else {
                toast.info('Trình cấu hình Merge Field cho Barcode sẽ mở.');
              }
            }}
            className={`w-full py-1 px-3 rounded text-xs font-medium border transition-colors shadow-sm ${
              barcodeType === 'Merge Field'
                ? 'bg-white hover:bg-neutral-100 dark:bg-neutral-800 dark:hover:bg-neutral-700 border-neutral-300 dark:border-neutral-600 text-neutral-800 dark:text-neutral-100'
                : 'bg-neutral-100 dark:bg-neutral-850 border-neutral-200 dark:border-neutral-800 text-neutral-400 dark:text-neutral-600 cursor-not-allowed'
            }`}
          >
            Merge...
          </button>
        </div>
      </div>

      {/* 3. Magnification & Bar Height */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Magnification (%):
          </label>
          {(() => {
            const isCij = isCijCoder(coderModel);
            const basePresets = isCij ? CIJ_CODE128_MAGNIFICATIONS : CODE128_MAGNIFICATION_PRESETS;
            const presets = basePresets.includes(magPercent)
              ? basePresets
              : [...basePresets, magPercent].sort((a, b) => a - b);

            return (
              <select
                value={magPercent}
                onChange={(e) => updateProps({ magPercent: parseFloat(e.target.value) })}
                className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2 py-1 text-xs text-neutral-800 dark:text-neutral-100 focus:border-blue-500 focus:outline-none"
              >
                {presets.map((p) => (
                  <option key={p} value={p}>
                    {p.toFixed(1)}
                  </option>
                ))}
              </select>
            );
          })()}
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Bar Height (mm):
          </label>
          <input
            type="number"
            step="0.01"
            min="1"
            max="100"
            value={barHeightMm}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (!isNaN(val) && val > 0) {
                updateProps({ barHeightMm: val });
              }
            }}
            className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2 py-1 text-xs text-neutral-800 dark:text-neutral-100 font-mono focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* 4. Human Readable Group */}
      <div className="border border-neutral-300 dark:border-neutral-700 rounded p-3 bg-neutral-50/50 dark:bg-neutral-900/40">
        <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          Human Readable
        </span>
        <label className="flex items-center gap-2 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={humanReadable}
            onChange={(e) => updateProps({ humanReadable: e.target.checked })}
            className="w-3.5 h-3.5 text-blue-600 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span className="text-xs text-neutral-700 dark:text-neutral-300">
            Display Human Readable Text
          </span>
        </label>
      </div>

      {/* 5. Barcode Features Group */}
      <div className="border border-neutral-300 dark:border-neutral-700 rounded p-3 bg-neutral-50/50 dark:bg-neutral-900/40 space-y-2">
        <span className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300 mb-2">
          Barcode Features
        </span>

        {/* Automatically calculate Check Digit - always checked and disabled */}
        <label className="flex items-center gap-2 cursor-not-allowed select-none opacity-80">
          <input
            type="checkbox"
            checked={true}
            disabled={true}
            className="w-3.5 h-3.5 text-blue-600 rounded border-neutral-300 dark:border-neutral-700 cursor-not-allowed"
          />
          <span className="text-xs text-neutral-600 dark:text-neutral-400">
            Automatically calculate Check Digit
          </span>
        </label>

        {/* Bearer Bars (loại trừ Bearer Box, không khả dụng trên CIJ) */}
        <label className={`flex items-center gap-2 select-none ${isCij || bearerBox ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
          <input
            type="checkbox"
            disabled={isCij || bearerBox}
            checked={isCij ? false : bearerBars}
            onChange={(e) => handleToggleBearerBars(e.target.checked)}
            className="w-3.5 h-3.5 text-blue-600 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span className={`text-xs ${isCij ? 'text-neutral-400 dark:text-neutral-500' : 'text-neutral-700 dark:text-neutral-300'}`}>
            Bearer Bars
          </span>
        </label>

        {/* Bearer Box (loại trừ Bearer Bars, không khả dụng trên CIJ) */}
        <label className={`flex items-center gap-2 select-none ${isCij || bearerBars ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
          <input
            type="checkbox"
            disabled={isCij || bearerBars}
            checked={isCij ? false : bearerBox}
            onChange={(e) => handleToggleBearerBox(e.target.checked)}
            className="w-3.5 h-3.5 text-blue-600 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span className={`text-xs ${isCij ? 'text-neutral-400 dark:text-neutral-500' : 'text-neutral-700 dark:text-neutral-300'}`}>
            Bearer Box
          </span>
        </label>

        {/* HGauges (không khả dụng trên CIJ) */}
        <label className={`flex items-center gap-2 select-none ${isCij ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
          <input
            type="checkbox"
            disabled={isCij}
            checked={isCij ? false : hGauges}
            onChange={(e) => handleToggleHGauges(e.target.checked)}
            className="w-3.5 h-3.5 text-blue-600 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span className={`text-xs ${isCij ? 'text-neutral-400 dark:text-neutral-500' : 'text-neutral-700 dark:text-neutral-300'}`}>
            HGauges
          </span>
        </label>

        {/* Quiet Margins - nếu là CIJ hoặc nếu Bearer Bars, Bearer Box hoặc HGauges bật thì luôn true và disabled */}
        <label className={`flex items-center gap-2 select-none ${isQuietMarginsLocked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}>
          <input
            type="checkbox"
            disabled={isQuietMarginsLocked}
            checked={isCij ? true : quietMargins}
            onChange={(e) => updateProps({ quietMargins: e.target.checked })}
            className="w-3.5 h-3.5 text-blue-600 rounded border-neutral-300 dark:border-neutral-700"
          />
          <span className={`text-xs ${isCij ? 'text-neutral-500 dark:text-neutral-400' : 'text-neutral-700 dark:text-neutral-300'}`}>
            Quiet Margins
          </span>
        </label>
      </div>
    </div>
  );
};
