import React, { useRef } from 'react';
import { 
  BarcodeField, 
  ITF_MAGNIFICATION_PRESETS,
  CIJ_ITF_MAGNIFICATIONS,
  ITF_THICK_THIN_RATIOS,
  ItfHumanReadableStyle,
  calculateItfBounds,
  calculateItfCheckDigit,
  CiffField 
} from '@claritysoft/ciff-engine';
import { AlertCircle } from 'lucide-react';
import { isCijCoder } from '../../lib/coderProfiles';

interface ItfPropertiesTabProps {
  field: BarcodeField;
  onChange: (updatedField: BarcodeField) => void;
  existingFields?: CiffField[];
  onOpenMerger?: () => void;
  coderModel?: string;
}

export const ItfPropertiesTab: React.FC<ItfPropertiesTabProps> = ({
  field,
  onChange,
  onOpenMerger,
  coderModel,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const isCij = isCijCoder(coderModel);

  // Defaults
  const barcodeType = field.barcodeType || 'Fixed Text';
  const magPercent = field.magPercent !== undefined ? field.magPercent : (isCij ? 84.6 : 25.0);
  const thickThinRatio = field.thickThinRatio !== undefined ? field.thickThinRatio : 2.5;
  const barHeightMm = field.barHeightMm !== undefined ? field.barHeightMm : 10.0;
  const humanReadable = field.humanReadable !== undefined ? field.humanReadable : true;
  const humanReadableStyle: ItfHumanReadableStyle = field.humanReadableStyle || 'No Formatting';
  const autoCheckDigit = isCij ? true : !!field.autoCheckDigit;
  const bearerBars = isCij ? false : (field.bearerBars !== undefined ? !!field.bearerBars : true); // Mặc định true theo CLARiSOFT trên TTO
  const bearerBox = isCij ? false : !!field.bearerBox;
  const hGauges = isCij ? false : !!field.hGauges;

  // Logic ràng buộc Quiet Margins:
  // Nếu là CIJ hoặc Bearer Bars, Bearer Box, hoặc HGauges bật -> Quiet Margins luôn true và bị disabled.
  const isQuietMarginsLocked = isCij || bearerBars || bearerBox || hGauges;
  const quietMargins = isQuietMarginsLocked ? true : (field.quietMargins !== undefined ? field.quietMargins : true);

  // Cập nhật thuộc tính và tự động tính toán lại kích thước widthMm & heightMm
  const updateProps = (changes: Partial<BarcodeField>) => {
    let nextDataContent = changes.dataContent !== undefined ? changes.dataContent : (field.dataContent || '05012345123455');
    const nextAutoCheck = changes.autoCheckDigit !== undefined ? changes.autoCheckDigit : autoCheckDigit;

    // Tự động tính Check Digit nếu bật
    if (nextAutoCheck && nextDataContent) {
      const digitsOnly = nextDataContent.replace(/\D/g, '');
      if (digitsOnly.length === 13) {
        const cd = calculateItfCheckDigit(digitsOnly);
        nextDataContent = digitsOnly + cd;
      } else if (digitsOnly.length === 14) {
        const base = digitsOnly.slice(0, 13);
        const cd = calculateItfCheckDigit(base);
        nextDataContent = base + cd;
      }
    }

    const nextMagPercent = changes.magPercent !== undefined ? changes.magPercent : magPercent;
    const nextRatio = changes.thickThinRatio !== undefined ? changes.thickThinRatio : thickThinRatio;
    const nextBarHeightMm = changes.barHeightMm !== undefined ? changes.barHeightMm : barHeightMm;
    const nextHumanReadable = changes.humanReadable !== undefined ? changes.humanReadable : humanReadable;
    const nextHrStyle = changes.humanReadableStyle !== undefined ? changes.humanReadableStyle : humanReadableStyle;
    const nextBearerBars = changes.bearerBars !== undefined ? changes.bearerBars : bearerBars;
    const nextBearerBox = changes.bearerBox !== undefined ? changes.bearerBox : bearerBox;
    const nextHGauges = changes.hGauges !== undefined ? changes.hGauges : hGauges;

    const lockedQuiet = nextBearerBars || nextBearerBox || nextHGauges;
    const nextQuietMargins = lockedQuiet ? true : (changes.quietMargins !== undefined ? changes.quietMargins : quietMargins);

    // Tính bounds mới
    const bounds = calculateItfBounds(
      nextDataContent,
      nextMagPercent,
      nextBarHeightMm,
      nextHumanReadable,
      nextBearerBars,
      nextBearerBox,
      nextHGauges,
      nextQuietMargins,
      nextRatio
    );

    const updated: BarcodeField = {
      ...field,
      ...changes,
      symbology: 'ITF',
      dataContent: nextDataContent,
      magPercent: nextMagPercent,
      thickThinRatio: nextRatio,
      barHeightMm: nextBarHeightMm,
      barHeightDots: Math.round(nextBarHeightMm * 8), // 8 dots/mm quy chuẩn 203 DPI
      humanReadable: nextHumanReadable,
      humanReadableStyle: nextHrStyle,
      autoCheckDigit: nextAutoCheck,
      bearerBars: nextBearerBars,
      bearerBox: nextBearerBox,
      hGauges: nextHGauges,
      quietMargins: nextQuietMargins,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
    };

    onChange(updated);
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

  const basePresets = isCij ? CIJ_ITF_MAGNIFICATIONS : ITF_MAGNIFICATION_PRESETS;
  const magPresets = basePresets.includes(magPercent)
    ? basePresets
    : [...basePresets, magPercent].sort((a, b) => a - b);

  return (
    <div className="space-y-4 text-xs font-sans text-neutral-800 dark:text-neutral-200">
      {/* 1. Barcode Data */}
      <div>
        <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
          Barcode Data:
        </label>
        <input
          ref={inputRef}
          type="text"
          value={field.dataContent || ''}
          onChange={(e) => updateProps({ dataContent: e.target.value })}
          className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2.5 py-1 text-xs text-neutral-800 dark:text-neutral-100 font-mono focus:border-blue-500 focus:outline-none"
          placeholder="05012345123455"
        />
      </div>

      {/* 2. Type & Merge Button */}
      <div className="grid grid-cols-2 gap-4 items-end">
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Type:
          </label>
          <select
            value={barcodeType}
            onChange={(e) => updateProps({ barcodeType: e.target.value as any })}
            className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2.5 py-1 text-xs text-neutral-800 dark:text-neutral-100 focus:border-blue-500 focus:outline-none"
          >
            <option value="Fixed Text">Fixed Text</option>
            <option value="Merge Field">Merge Field</option>
            <option value="CLARiSOFT Database">CLARiSOFT Database</option>
          </select>
        </div>

        <div>
          <button
            type="button"
            disabled={barcodeType !== 'Merge Field'}
            onClick={onOpenMerger}
            className="w-full px-3 py-1 bg-white hover:bg-neutral-100 active:bg-neutral-200 disabled:opacity-40 disabled:cursor-not-allowed dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded text-xs font-medium text-neutral-700 dark:text-neutral-200 transition-colors shadow-sm"
          >
            Merge...
          </button>
        </div>
      </div>

      {/* 3. Scale: Magnification, Thick Thin Ratio, Bar Height */}
      <div className="grid grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Magnification(%)
          </label>
          <select
            value={magPercent}
            onChange={(e) => updateProps({ magPercent: parseFloat(e.target.value) })}
            className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2 py-1 text-xs text-neutral-800 dark:text-neutral-100 focus:border-blue-500 focus:outline-none"
          >
            {magPresets.map((preset) => (
              <option key={preset} value={preset}>
                {preset.toFixed(1)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Thick Thin Ratio
          </label>
          <select
            value={thickThinRatio}
            onChange={(e) => updateProps({ thickThinRatio: parseFloat(e.target.value) })}
            className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2 py-1 text-xs text-neutral-800 dark:text-neutral-100 focus:border-blue-500 focus:outline-none"
          >
            {ITF_THICK_THIN_RATIOS.map((ratio) => (
              <option key={ratio} value={ratio}>
                {ratio.toFixed(1)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1">
            Bar Height (mm)
          </label>
          <input
            type="number"
            step="0.1"
            min="1"
            max="100"
            value={barHeightMm}
            onChange={(e) => updateProps({ barHeightMm: parseFloat(e.target.value) || 10.0 })}
            className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2 py-1 text-xs text-neutral-800 dark:text-neutral-100 font-mono focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {/* GS1 Warning message if mag < 50% */}
      {magPercent < 50.0 && (
        <div className="flex items-start gap-1.5 p-2 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded text-[11px] text-amber-800 dark:text-amber-300">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 flex-shrink-0 text-amber-600 dark:text-amber-400" />
          <span>NOTE: GS1 recommends a minimum 50% magnification for ITF-14 barcodes in General Distribution</span>
        </div>
      )}

      {/* 4. Human Readable Group */}
      <div className="border-t border-neutral-200 dark:border-neutral-700 pt-3 space-y-2.5">
        <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
          Human Readable
        </div>

        <div className="space-y-2">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={humanReadable}
              onChange={(e) => updateProps({ humanReadable: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-neutral-300 dark:border-neutral-600"
            />
            <span className="text-xs text-neutral-700 dark:text-neutral-300">
              Display Human Readable Text
            </span>
          </label>

          <div className="flex items-center gap-3 pl-6">
            <span className="text-xs text-neutral-600 dark:text-neutral-400 whitespace-nowrap">
              Human Readable Style
            </span>
            <select
              disabled={!humanReadable}
              value={humanReadableStyle}
              onChange={(e) => updateProps({ humanReadableStyle: e.target.value as ItfHumanReadableStyle })}
              className="flex-1 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded px-2.5 py-1 text-xs text-neutral-800 dark:text-neutral-100 disabled:opacity-40 disabled:cursor-not-allowed focus:border-blue-500 focus:outline-none"
            >
              <option value="No Formatting">No Formatting</option>
              <option value="European (ITF14)">European (ITF14)</option>
              <option value="US (ITF14)">US (ITF14)</option>
            </select>
          </div>
        </div>
      </div>

      {/* 5. Barcode Features Group */}
      <div className="border-t border-neutral-200 dark:border-neutral-700 pt-3 space-y-2">
        <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
          Barcode Features
        </div>

        <div className="space-y-2">
          {/* Automatically calculate Check Digit */}
          <label className={`flex items-center gap-2 select-none ${isCij ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              checked={isCij ? true : autoCheckDigit}
              disabled={isCij}
              onChange={(e) => updateProps({ autoCheckDigit: e.target.checked })}
              className={`w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-neutral-300 dark:border-neutral-600 ${isCij ? 'cursor-not-allowed' : ''}`}
            />
            <span className={`text-xs ${isCij ? 'text-neutral-500 dark:text-neutral-400' : 'text-neutral-700 dark:text-neutral-300'}`}>
              Automatically calculate Check Digit
            </span>
          </label>

          {/* Bearer Bars */}
          <label className={`flex items-center gap-2 select-none ${isCij || bearerBox ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              disabled={isCij || bearerBox}
              checked={isCij ? false : bearerBars}
              onChange={(e) => handleToggleBearerBars(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-neutral-300 dark:border-neutral-600"
            />
            <span className={`text-xs ${isCij ? 'text-neutral-400 dark:text-neutral-500' : 'text-neutral-700 dark:text-neutral-300'}`}>
              Bearer Bars
            </span>
          </label>

          {/* Bearer Box */}
          <div className="space-y-1">
            <label className={`flex items-center gap-2 select-none ${isCij || bearerBars ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
              <input
                type="checkbox"
                disabled={isCij || bearerBars}
                checked={isCij ? false : bearerBox}
                onChange={(e) => handleToggleBearerBox(e.target.checked)}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-neutral-300 dark:border-neutral-600"
              />
              <span className={`text-xs ${isCij ? 'text-neutral-400 dark:text-neutral-500' : 'text-neutral-700 dark:text-neutral-300'}`}>
                Bearer Box
              </span>
            </label>
            <div className="flex items-center justify-between pl-6 text-xs text-neutral-500">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={isCij || !bearerBox}
                  defaultChecked={false}
                  className="w-3.5 h-3.5 rounded text-blue-600 border-neutral-300 disabled:opacity-40"
                />
                <span>Specify Manual Size</span>
              </label>
              <input
                type="text"
                disabled={isCij || !bearerBox}
                defaultValue="4.80"
                className="w-16 px-2 py-0.5 bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded text-right text-xs font-mono disabled:opacity-40"
              />
            </div>
          </div>

          {/* HGauges */}
          <label className={`flex items-center gap-2 select-none ${isCij ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
            <input
              type="checkbox"
              disabled={isCij}
              checked={isCij ? false : hGauges}
              onChange={(e) => handleToggleHGauges(e.target.checked)}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-neutral-300 dark:border-neutral-600"
            />
            <span className={`text-xs ${isCij ? 'text-neutral-400 dark:text-neutral-500' : 'text-neutral-700 dark:text-neutral-300'}`}>
              HGauges
            </span>
          </label>

          {/* Quiet Margins */}
          <div className="space-y-1">
            <label className={`flex items-center gap-2 select-none ${isQuietMarginsLocked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer'}`}>
              <input
                type="checkbox"
                checked={isCij ? true : quietMargins}
                disabled={isQuietMarginsLocked}
                onChange={(e) => updateProps({ quietMargins: e.target.checked })}
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 border-neutral-300 dark:border-neutral-600 disabled:opacity-50"
              />
              <span className={`text-xs ${isQuietMarginsLocked ? 'text-neutral-500 dark:text-neutral-400' : 'text-neutral-700 dark:text-neutral-300'}`}>
                Quiet Margins
              </span>
            </label>
            <div className="flex items-center justify-between pl-6 text-xs text-neutral-500">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  disabled={!quietMargins}
                  defaultChecked={false}
                  className="w-3.5 h-3.5 rounded text-blue-600 border-neutral-300 disabled:opacity-40"
                />
                <span>Specify Manual Size</span>
              </label>
              <select
                disabled={!quietMargins}
                defaultValue="10.0X"
                className="w-20 px-1 py-0.5 bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded text-xs disabled:opacity-40"
              >
                <option value="10.0X">10.0X</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* 6. Database Group */}
      <div className="border-t border-neutral-200 dark:border-neutral-700 pt-3 space-y-2">
        <div className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider">
          Database
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <label className="text-xs text-neutral-600 dark:text-neutral-400 w-24">
              Data Source
            </label>
            <select
              disabled
              className="flex-1 bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded px-2.5 py-1 text-xs opacity-50 cursor-not-allowed"
            >
              <option></option>
            </select>
            <button
              type="button"
              disabled
              className="px-3 py-1 bg-white border border-neutral-300 rounded text-xs font-medium text-neutral-700 opacity-50 cursor-not-allowed"
            >
              Select
            </button>
          </div>

          <div className="flex items-center justify-between gap-3">
            <label className="text-xs text-neutral-600 dark:text-neutral-400 w-24">
              Field to Use
            </label>
            <select
              disabled
              className="flex-1 bg-neutral-100 dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-700 rounded px-2.5 py-1 text-xs opacity-50 cursor-not-allowed"
            >
              <option></option>
            </select>
            <button
              type="button"
              disabled
              className="px-3 py-1 bg-white border border-neutral-300 rounded text-xs font-medium text-neutral-700 opacity-50 cursor-not-allowed"
            >
              Add Field
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
