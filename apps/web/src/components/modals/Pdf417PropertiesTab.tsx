import React from 'react';
import { 
  BarcodeField, 
  PDF417_MODULE_SIZES,
  Pdf417Type,
  Pdf417ErrorCorrectionLevel,
  calculatePdf417Bounds,
  CiffField 
} from '@claritysoft/ciff-engine';
import { toast } from 'sonner';

interface Pdf417PropertiesTabProps {
  field: BarcodeField;
  onChange: (updatedField: BarcodeField) => void;
  existingFields?: CiffField[];
  onOpenMerger?: () => void;
}

export const Pdf417PropertiesTab: React.FC<Pdf417PropertiesTabProps> = ({
  field,
  onChange,
  onOpenMerger,
}) => {
  // Current values & defaults
  const barcodeType = field.barcodeType || 'Fixed Text';
  const pdf417Type: Pdf417Type = field.pdf417Config?.pdf417Type ?? field.pdf417Type ?? 'Normal';
  const columns = field.pdf417Config?.columns ?? field.columns ?? 4;
  const rows = field.pdf417Config?.rows ?? field.rows ?? 20;
  const rowHeightMm = field.pdf417Config?.rowHeightMm ?? field.rowHeightMm ?? 5;
  const moduleSizeMm = field.pdf417Config?.moduleSizeMm ?? field.moduleSizeMm ?? 0.33;
  const errorCorrectionLevel: Pdf417ErrorCorrectionLevel =
    field.pdf417Config?.errorCorrectionLevel ?? field.errorCorrectionLevel ?? 'Auto';

  const userEntered = field.userEnteredConfig || {};
  const charactersAllowed = userEntered.charactersAllowed || 'Any Characters';
  const promptValue = userEntered.promptValue || 'Default Value';
  const promptMessage = userEntered.promptMessage || '';

  const isFixedText = !barcodeType || barcodeType === 'Fixed Text';

  const currentBounds = calculatePdf417Bounds(
    field.dataContent || 'PDF417',
    columns,
    isFixedText ? 90 : rows,
    rowHeightMm,
    moduleSizeMm,
    pdf417Type,
    errorCorrectionLevel
  );

  const displayRows = isFixedText ? currentBounds.actualRows : rows;

  const updateProps = (changes: Partial<BarcodeField>) => {
    const nextDataContent = changes.dataContent !== undefined ? changes.dataContent : (field.dataContent || 'PDF417');
    const nextBarcodeType = changes.barcodeType !== undefined ? changes.barcodeType : barcodeType;
    const isNextFixedText = !nextBarcodeType || nextBarcodeType === 'Fixed Text';
    const nextPdf417Type = changes.pdf417Type !== undefined ? changes.pdf417Type : pdf417Type;
    const nextColumns = changes.columns !== undefined ? changes.columns : columns;
    const nextRows = changes.rows !== undefined ? changes.rows : rows;
    const nextRowHeightMm = changes.rowHeightMm !== undefined ? changes.rowHeightMm : rowHeightMm;
    const nextModuleSizeMm = changes.moduleSizeMm !== undefined ? changes.moduleSizeMm : moduleSizeMm;
    const nextEcLevel = changes.errorCorrectionLevel !== undefined ? changes.errorCorrectionLevel : errorCorrectionLevel;
    const nextUserEntered = changes.userEnteredConfig !== undefined ? changes.userEnteredConfig : userEntered;

    // Tự động tính toán lại Bounds theo chuẩn CLARiSOFT
    const bounds = calculatePdf417Bounds(
      nextDataContent,
      nextColumns,
      isNextFixedText ? 90 : nextRows,
      nextRowHeightMm,
      nextModuleSizeMm,
      nextPdf417Type,
      nextEcLevel
    );

    // Với Fixed Text, số hàng được tính toán tự động chính xác; với kiểu khác thì đảm bảo không nhỏ hơn actualRows
    const resolvedRows = isNextFixedText ? bounds.actualRows : Math.max(nextRows, bounds.actualRows);

    onChange({
      ...field,
      ...changes,
      dataContent: nextDataContent,
      barcodeType: nextBarcodeType,
      pdf417Type: nextPdf417Type,
      columns: nextColumns,
      rows: resolvedRows,
      rowHeightMm: nextRowHeightMm,
      barHeightMm: nextRowHeightMm,
      moduleSizeMm: nextModuleSizeMm,
      errorCorrectionLevel: nextEcLevel,
      userEnteredConfig: nextUserEntered,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
      pdf417Config: {
        dataContent: nextDataContent,
        barcodeType: nextBarcodeType as any,
        pdf417Type: nextPdf417Type,
        columns: nextColumns,
        rows: resolvedRows,
        rowHeightMm: nextRowHeightMm,
        moduleSizeMm: nextModuleSizeMm,
        errorCorrectionLevel: nextEcLevel,
        userEnteredConfig: nextUserEntered,
        mergeConfig: field.mergeConfig
      }
    });
  };

  const handleDataChange = (val: string) => {
    // Kiểm tra ràng buộc ký tự nếu chọn User Entered Text
    if (barcodeType === 'User Entered Text') {
      if (charactersAllowed === 'Numeric Only' && /\D/.test(val)) {
        toast.warning('Dữ liệu chỉ được phép chứa các chữ số (Numeric Only)');
        return;
      }
      if (charactersAllowed === 'Alphanumeric Only' && /[^a-zA-Z0-9]/.test(val)) {
        toast.warning('Dữ liệu chỉ được phép chứa chữ và số (Alphanumeric Only)');
        return;
      }
    }
    updateProps({ dataContent: val });
  };

  return (
    <div className="space-y-4 p-4 text-xs font-sans text-neutral-800 dark:text-neutral-200">
      {/* 1. Barcode Data */}
      <div>
        <label className="block mb-1 font-semibold text-neutral-700 dark:text-neutral-300">
          Barcode Data
        </label>
        <input
          type="text"
          value={field.dataContent || ''}
          onChange={(e) => handleDataChange(e.target.value)}
          disabled={barcodeType === 'Merge Field'}
          className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-900 focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono"
          placeholder="PDF417"
        />
        {barcodeType === 'Merge Field' && (
          <p className="text-[11px] text-blue-600 dark:text-blue-400 mt-1">
            Dữ liệu được tự động đồng bộ từ các trường ghép (Merge Field).
          </p>
        )}
      </div>

      {/* 2. Barcode Type (Normal vs Truncated) & Source Category */}
      <div className="border border-neutral-200 dark:border-neutral-800 p-3 rounded-md bg-neutral-50/50 dark:bg-neutral-900/50 space-y-3">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 block -mt-1">
          Barcode Type
        </span>

        {/* Radio Normal / Truncated */}
        <div className="flex items-center space-x-6">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="radio"
              name="pdf417TypeRadio"
              checked={pdf417Type === 'Normal'}
              onChange={() => updateProps({ pdf417Type: 'Normal' })}
              className="text-blue-600 focus:ring-blue-500"
            />
            <span className="text-neutral-800 dark:text-neutral-200">Normal</span>
          </label>

          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="radio"
              name="pdf417TypeRadio"
              checked={pdf417Type === 'Truncated'}
              onChange={() => updateProps({ pdf417Type: 'Truncated' })}
              className="text-blue-600 focus:ring-blue-500"
            />
            <span className="text-neutral-800 dark:text-neutral-200">Truncated</span>
          </label>
        </div>

        {/* Category Dropdown & Merge Button */}
        <div className="flex items-center space-x-2 pt-1">
          <select
            value={barcodeType}
            onChange={(e) => updateProps({ barcodeType: e.target.value as any })}
            className="flex-1 px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="Fixed Text">Fixed Text</option>
            <option value="User Entered Text">User Entered Text</option>
            <option value="Merge Field">Merge Field</option>
            <option value="CLARiSOFT Database" disabled>CLARiSOFT Database</option>
          </select>

          <button
            type="button"
            onClick={onOpenMerger}
            disabled={barcodeType !== 'Merge Field'}
            className={`px-4 py-1.5 border rounded font-medium transition-colors ${
              barcodeType === 'Merge Field'
                ? 'border-blue-600 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/30'
                : 'border-neutral-300 dark:border-neutral-700 text-neutral-400 bg-neutral-100 dark:bg-neutral-800 cursor-not-allowed'
            }`}
          >
            Merge...
          </button>
        </div>
      </div>

      {/* 3. User Entered Data (khi chọn User Entered Text) */}
      {barcodeType === 'User Entered Text' && (
        <div className="border border-neutral-200 dark:border-neutral-800 p-3 rounded-md bg-neutral-50/50 dark:bg-neutral-900/50 space-y-3">
          <span className="font-semibold text-neutral-700 dark:text-neutral-300 block -mt-1">
            User Entered Data
          </span>

          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Characters Allowed
            </label>
            <select
              value={charactersAllowed}
              onChange={(e) => updateProps({
                userEnteredConfig: {
                  ...userEntered,
                  charactersAllowed: e.target.value as any
                }
              })}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none"
            >
              <option value="Any Characters">Any Characters</option>
              <option value="Numeric Only">Numeric Only</option>
              <option value="Alphanumeric Only">Alphanumeric Only</option>
            </select>
          </div>

          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Prompt Message / Value
            </label>
            <input
              type="text"
              value={promptMessage}
              onChange={(e) => updateProps({
                userEnteredConfig: {
                  ...userEntered,
                  promptMessage: e.target.value
                }
              })}
              placeholder="Nhập hướng dẫn cho người dùng..."
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none"
            />
          </div>

          <div className="flex items-center space-x-6 pt-1">
            <span className="text-neutral-600 dark:text-neutral-400">Prompt Value:</span>
            {(['Default Value', 'Blank', 'Last Value'] as const).map((pv) => (
              <label key={pv} className="flex items-center space-x-1.5 cursor-pointer">
                <input
                  type="radio"
                  name="pdfPromptValueRadio"
                  checked={promptValue === pv}
                  onChange={() => updateProps({
                    userEnteredConfig: {
                      ...userEntered,
                      promptValue: pv
                    }
                  })}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span className="text-neutral-700 dark:text-neutral-300">{pv}</span>
              </label>
            ))}
          </div>
        </div>
      )}

      {/* 4. Barcode Features */}
      <div className="border border-neutral-200 dark:border-neutral-800 p-3 rounded-md bg-neutral-50/50 dark:bg-neutral-900/50 space-y-3">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 block -mt-1">
          Barcode Features
        </span>

        <div className="grid grid-cols-2 gap-3">
          {/* Number of Columns */}
          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Number of Columns
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={columns}
              onChange={(e) => updateProps({ columns: Math.max(1, Math.min(30, parseInt(e.target.value, 10) || 1)) })}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none"
            />
          </div>

          {/* Row Height (mm) */}
          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Row Height (mm)
            </label>
            <input
              type="number"
              min={1}
              max={50}
              value={rowHeightMm}
              onChange={(e) => updateProps({ rowHeightMm: Math.max(1, Math.min(50, parseFloat(e.target.value) || 1)) })}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none"
            />
          </div>

          {/* Maximum Number of Rows */}
          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Maximum Number of Rows
              {isFixedText && (
                <span className="ml-1 text-[10px] text-blue-500 font-normal">
                  (Tự động tính)
                </span>
              )}
            </label>
            <input
              type="number"
              min={3}
              max={90}
              value={displayRows}
              disabled={isFixedText}
              onChange={(e) => updateProps({ rows: Math.max(3, Math.min(90, parseInt(e.target.value, 10) || 3)) })}
              className={`w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none ${
                isFixedText
                  ? 'bg-neutral-100 dark:bg-neutral-800/60 text-neutral-500 dark:text-neutral-400 cursor-not-allowed opacity-90'
                  : ''
              }`}
            />
          </div>

          {/* Module Size (mm) */}
          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Module Size (mm)
            </label>
            <select
              value={moduleSizeMm.toFixed(2)}
              onChange={(e) => updateProps({ moduleSizeMm: parseFloat(e.target.value) })}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none font-mono"
            >
              {PDF417_MODULE_SIZES.map((size) => (
                <option key={size} value={size.toFixed(2)}>
                  {size.toFixed(2)}
                </option>
              ))}
            </select>
          </div>

          {/* Error Correction Level */}
          <div className="col-span-2">
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Error Correction Level
            </label>
            <select
              value={errorCorrectionLevel === 'Auto' ? 'Auto' : String(errorCorrectionLevel)}
              onChange={(e) => {
                const val = e.target.value;
                updateProps({
                  errorCorrectionLevel: val === 'Auto' ? 'Auto' : (parseInt(val, 10) as any)
                });
              }}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none font-mono"
            >
              <option value="Auto">Auto</option>
              {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Thông tin kích thước biểu tượng thực tế */}
        <div className="mt-2 p-2 bg-blue-50/60 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 rounded flex justify-between items-center text-[11px] text-blue-900 dark:text-blue-200">
          <span>Kích thước tính toán (W x H):</span>
          <span className="font-semibold font-mono">
            {field.widthMm?.toFixed(2) || '0.00'} mm × {field.heightMm?.toFixed(2) || '0.00'} mm
          </span>
        </div>
      </div>

      {/* 5. Database */}
      <div className="border border-neutral-200 dark:border-neutral-800 p-3 rounded-md bg-neutral-50/50 dark:bg-neutral-900/50 space-y-3 opacity-60">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 block -mt-1">
          Database
        </span>
        <div className="flex items-center space-x-2">
          <input
            type="text"
            disabled
            placeholder="Data Source"
            className="flex-1 px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-100 dark:bg-neutral-800 cursor-not-allowed"
          />
          <button type="button" disabled className="px-3 py-1 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed">
            Select
          </button>
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="text"
            disabled
            placeholder="Field to Use"
            className="flex-1 px-2.5 py-1 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-100 dark:bg-neutral-800 cursor-not-allowed"
          />
          <button type="button" disabled className="px-3 py-1 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-100 dark:bg-neutral-800 text-neutral-400 cursor-not-allowed">
            Add Field
          </button>
        </div>
      </div>
    </div>
  );
};
