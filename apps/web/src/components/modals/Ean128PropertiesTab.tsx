import React, { useState } from 'react';
import { 
  BarcodeField, 
  CODE128_MAGNIFICATION_PRESETS,
  CIJ_EAN128_MAGNIFICATIONS,
  calculateEan128Bounds,
  buildEan128Data,
  getDefaultEan128Config,
  Ean128Config,
  CiffField 
} from '@claritysoft/ciff-engine';
import { Ean128BuilderModal } from './Ean128BuilderModal';
import { isCijCoder } from '../../lib/coderProfiles';

interface Ean128PropertiesTabProps {
  field: BarcodeField;
  onChange: (updatedField: BarcodeField) => void;
  existingFields?: CiffField[];
  coderModel?: string;
}

export const Ean128PropertiesTab: React.FC<Ean128PropertiesTabProps> = ({
  field,
  onChange,
  existingFields = [],
  coderModel,
}) => {
  const [isBuilderOpen, setIsBuilderOpen] = useState<boolean>(false);

  // Defaults
  const isCij = isCijCoder(coderModel);
  const ean128Config: Ean128Config = field.ean128Config || getDefaultEan128Config();
  const magPercent = field.magPercent !== undefined ? field.magPercent : (isCij ? 84.7 : 25.0);
  const barHeightMm = field.barHeightMm !== undefined ? field.barHeightMm : (isCij ? 10.0 : 6.0);
  const humanReadable = field.humanReadable !== undefined ? field.humanReadable : true;
  const bearerBars = !isCij && !!field.bearerBars;
  const bearerBox = !isCij && !!field.bearerBox;
  const hGauges = !isCij && !!field.hGauges;

  // Logic ràng buộc Quiet Margins:
  // Trên máy in CIJ, hoặc nếu Bearer Bars, Bearer Box, hoặc HGauges bật -> Quiet Margins luôn true và bị disabled
  const isQuietMarginsLocked = isCij || bearerBars || bearerBox || hGauges;
  const quietMargins = isQuietMarginsLocked ? true : (field.quietMargins !== undefined ? field.quietMargins : true);

  // Hàm tính toán và cập nhật thuộc tính
  const updateProps = (
    changes: Partial<BarcodeField>,
    newConfig?: Ean128Config
  ) => {
    const nextConfig = newConfig || ean128Config;
    const nextBuilt = buildEan128Data(nextConfig, existingFields);
    const nextDataContent = nextBuilt.humanReadableText;

    const nextMagPercent = changes.magPercent !== undefined ? changes.magPercent : magPercent;
    const nextBarHeightMm = changes.barHeightMm !== undefined ? changes.barHeightMm : barHeightMm;
    const nextHumanReadable = changes.humanReadable !== undefined ? changes.humanReadable : humanReadable;
    const nextBearerBars = isCij ? false : (changes.bearerBars !== undefined ? changes.bearerBars : bearerBars);
    const nextBearerBox = isCij ? false : (changes.bearerBox !== undefined ? changes.bearerBox : bearerBox);
    const nextHGauges = isCij ? false : (changes.hGauges !== undefined ? changes.hGauges : hGauges);

    const lockedQuiet = isCij || nextBearerBars || nextBearerBox || nextHGauges;
    const nextQuietMargins = lockedQuiet ? true : (changes.quietMargins !== undefined ? changes.quietMargins : quietMargins);

    // Tính kích thước mm mới
    const bounds = calculateEan128Bounds(
      nextConfig,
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
      symbology: 'EAN128',
      ean128Config: nextConfig,
      dataContent: nextDataContent,
      magPercent: nextMagPercent,
      barHeightMm: nextBarHeightMm,
      barHeightDots: Math.round(nextBarHeightMm * 8), // 8 dots/mm chuẩn 203 DPI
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

  const handleSaveBuilder = (savedConfig: Ean128Config) => {
    updateProps({}, savedConfig);
  };

  return (
    <div className="space-y-4 text-xs">
      {/* 1. EAN128 Builder & Barcode Data Display */}
      <div className="border border-slate-200 dark:border-slate-700/80 rounded-lg p-3.5 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
        <div className="flex items-center justify-between">
          <label className="font-semibold text-slate-700 dark:text-slate-200">
            Barcode Data:
          </label>
          <button
            type="button"
            onClick={() => setIsBuilderOpen(true)}
            className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded font-medium shadow-sm transition-colors flex items-center gap-1.5"
          >
            <span>EAN128 - Builder</span>
            <span className="text-blue-200">&gt;&gt;</span>
          </button>
        </div>

        <input
          type="text"
          readOnly
          value={field.dataContent || '(01)05012345123455'}
          className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-600 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono select-all cursor-not-allowed"
        />
      </div>

      {/* 2. Scale: Magnification & Bar Height */}
      <div className="border border-slate-200 dark:border-slate-700/80 rounded-lg p-3.5 bg-slate-50/50 dark:bg-slate-800/30 space-y-3">
        <div className="font-semibold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700/80 pb-1.5">
          Scale
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1">
              Magnification (%):
            </label>
            {(() => {
              const isCij = isCijCoder(coderModel);
              const basePresets = isCij ? CIJ_EAN128_MAGNIFICATIONS : CODE128_MAGNIFICATION_PRESETS;
              const presets = basePresets.includes(magPercent)
                ? basePresets
                : [...basePresets, magPercent].sort((a, b) => a - b);

              return (
                <select
                  value={magPercent}
                  onChange={(e) => updateProps({ magPercent: parseFloat(e.target.value) })}
                  className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                >
                  {presets.map((preset) => (
                    <option key={preset} value={preset}>
                      {preset.toFixed(1)}
                    </option>
                  ))}
                </select>
              );
            })()}
          </div>

          <div>
            <label className="block text-slate-600 dark:text-slate-400 mb-1">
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
              className="w-full px-2.5 py-1.5 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200"
            />
          </div>
        </div>
      </div>

      {/* 3. Options Checkboxes */}
      <div className="border border-slate-200 dark:border-slate-700/80 rounded-lg p-3.5 bg-slate-50/50 dark:bg-slate-800/30 space-y-2.5">
        <div className="font-semibold text-slate-700 dark:text-slate-200 border-b border-slate-200 dark:border-slate-700/80 pb-1.5">
          Options
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <label className="flex items-center gap-2 text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={humanReadable}
              onChange={(e) => updateProps({ humanReadable: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
            />
            <span>Display Human Readable Text</span>
          </label>

          <label className={`flex items-center gap-2 select-none ${isCij || bearerBox ? 'opacity-50 cursor-not-allowed text-slate-400' : 'cursor-pointer text-slate-700 dark:text-slate-300'}`}>
            <input
              type="checkbox"
              disabled={isCij || bearerBox}
              checked={isCij ? false : bearerBars}
              onChange={(e) => {
                const checked = e.target.checked;
                updateProps({
                  bearerBars: checked,
                  bearerBox: checked ? false : bearerBox,
                });
              }}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
            />
            <span>Bearer Bars</span>
          </label>

          <label className={`flex items-center gap-2 select-none ${isCij || bearerBars ? 'opacity-50 cursor-not-allowed text-slate-400' : 'cursor-pointer text-slate-700 dark:text-slate-300'}`}>
            <input
              type="checkbox"
              disabled={isCij || bearerBars}
              checked={isCij ? false : bearerBox}
              onChange={(e) => {
                const checked = e.target.checked;
                updateProps({
                  bearerBox: checked,
                  bearerBars: checked ? false : bearerBars,
                });
              }}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
            />
            <span>Bearer Box</span>
          </label>

          <label className={`flex items-center gap-2 select-none ${isCij ? 'opacity-50 cursor-not-allowed text-slate-400' : 'cursor-pointer text-slate-700 dark:text-slate-300'}`}>
            <input
              type="checkbox"
              disabled={isCij}
              checked={isCij ? false : hGauges}
              onChange={(e) => updateProps({ hGauges: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
            />
            <span>H-Gauges</span>
          </label>

          <label
            className={`flex items-center gap-2 select-none ${
              isQuietMarginsLocked ? 'opacity-50 cursor-not-allowed text-slate-500' : 'cursor-pointer text-slate-700 dark:text-slate-300'
            }`}
          >
            <input
              type="checkbox"
              disabled={isQuietMarginsLocked}
              checked={isCij ? true : quietMargins}
              onChange={(e) => updateProps({ quietMargins: e.target.checked })}
              className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
            />
            <span>Quiet Margins</span>
          </label>
        </div>
      </div>

      {/* Builder Modal */}
      {isBuilderOpen && (
        <Ean128BuilderModal
          isOpen={isBuilderOpen}
          initialConfig={ean128Config}
          existingFields={existingFields}
          onSave={handleSaveBuilder}
          onClose={() => setIsBuilderOpen(false)}
        />
      )}
    </div>
  );
};
