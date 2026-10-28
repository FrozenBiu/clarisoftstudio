import React, { useState } from 'react';
import { 
  BarcodeField, 
  Gs1DatabarConfig,
  Gs1DatabarSymbolType,
  GS1_DATABAR_MAGNIFICATIONS,
  getDefaultGs1DatabarConfig,
  getGs1DatabarBarHeightMm,
  calculateGs1DatabarBounds,
  formatGs1DatabarDisplay,
  CiffField 
} from '@claritysoft/ciff-engine';
import { Gs1DatabarBuilderModal } from './Gs1DatabarBuilderModal';

interface Gs1DatabarPropertiesTabProps {
  field: BarcodeField;
  onChange: (updatedField: BarcodeField) => void;
  existingFields?: CiffField[];
}

export const Gs1DatabarPropertiesTab: React.FC<Gs1DatabarPropertiesTabProps> = ({
  field,
  onChange,
  existingFields = [],
}) => {
  const [isMainBuilderOpen, setIsMainBuilderOpen] = useState<boolean>(false);
  const [isCompositeBuilderOpen, setIsCompositeBuilderOpen] = useState<boolean>(false);

  // Defaults
  const config: Gs1DatabarConfig = field.gs1DatabarConfig || getDefaultGs1DatabarConfig();
  const symbolType: Gs1DatabarSymbolType = config.symbolType || field.gs1DatabarType || 'GS1 DataBar Expanded';
  const magPercent = config.magPercent ?? field.magPercent ?? 75.7;
  const barHeightMm = config.barHeightMm ?? field.barHeightMm ?? getGs1DatabarBarHeightMm(magPercent);
  const maxSegments = config.maxSegments ?? field.maxSegments ?? 4;
  const humanReadable = config.humanReadable !== undefined ? config.humanReadable : (field.humanReadable !== false);
  const compositeRequired = config.compositeRequired !== undefined ? config.compositeRequired : !!field.compositeRequired;
  const compositeBarcodeData = field.compositeBarcodeData || formatGs1DatabarDisplay(config.compositeItems || []);

  const isStacked = symbolType === 'GS1 DataBar Expanded Stacked';

  const updateProps = (
    changes: Partial<BarcodeField>,
    newConfig?: Partial<Gs1DatabarConfig>
  ) => {
    const nextConfig: Gs1DatabarConfig = {
      ...config,
      ...newConfig
    };

    const nextSymbolType = nextConfig.symbolType;
    const nextMagPercent = nextConfig.magPercent;
    const nextBarHeightMm = nextConfig.barHeightMm;
    const nextMaxSegments = nextConfig.maxSegments;
    const nextHumanReadable = nextConfig.humanReadable;
    const nextCompositeRequired = nextConfig.compositeRequired;

    const nextLinearData = (nextConfig.items && nextConfig.items.length > 0)
      ? formatGs1DatabarDisplay(nextConfig.items)
      : (field.dataContent || '(01)05012345123455(10)abc');
    const nextCompositeData = nextCompositeRequired
      ? (nextConfig.compositeItems && nextConfig.compositeItems.length > 0
          ? formatGs1DatabarDisplay(nextConfig.compositeItems)
          : (field.compositeBarcodeData || '(10)12312312asdaszzxczxc'))
      : undefined;

    // Tính kích thước mới
    const bounds = calculateGs1DatabarBounds({
      ...nextConfig,
      dataContent: nextLinearData,
      compositeBarcodeData: nextCompositeData,
    });

    const updated: BarcodeField = {
      ...field,
      ...changes,
      symbology: 'GS1_DATABAR_EXPANDED',
      dataContent: nextLinearData,
      magPercent: nextMagPercent,
      barHeightMm: nextBarHeightMm,
      barHeightDots: Math.round(nextBarHeightMm * 8),
      humanReadable: nextHumanReadable,
      gs1DatabarConfig: {
        ...nextConfig,
        dataContent: nextLinearData,
        compositeBarcodeData: nextCompositeData,
      },
      gs1DatabarType: nextSymbolType,
      maxSegments: nextMaxSegments,
      compositeRequired: nextCompositeRequired,
      compositeBarcodeData: nextCompositeData,
      widthMm: bounds.widthMm,
      heightMm: bounds.heightMm,
    };

    onChange(updated);
  };

  return (
    <div className="space-y-4 p-4 text-xs font-sans text-neutral-800 dark:text-neutral-200">
      {/* 1. Nút GS1 DataBar Expanded - Builder */}
      <div>
        <button
          type="button"
          onClick={() => setIsMainBuilderOpen(true)}
          className="w-full py-2 bg-neutral-100 hover:bg-neutral-200 dark:bg-neutral-800 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded font-semibold text-neutral-800 dark:text-neutral-200 shadow-sm transition-colors"
        >
          GS1 DataBar Expanded - Builder
        </button>
      </div>

      {/* 2. Barcode Data (Readonly) */}
      <div>
        <label className="block mb-1 font-semibold text-neutral-700 dark:text-neutral-300">
          Barcode Data
        </label>
        <input
          type="text"
          readOnly
          value={field.dataContent || ''}
          placeholder="(01)05012345123455"
          className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-100 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300 font-mono text-[12px] focus:outline-none cursor-not-allowed"
        />
      </div>

      {/* 3. GS1 DataBar Expanded Symbol Type */}
      <div>
        <label className="block mb-1 font-semibold text-neutral-700 dark:text-neutral-300">
          GS1 DataBar Expanded Symbol Type
        </label>
        <select
          value={symbolType}
          onChange={(e) => {
            const nextType = e.target.value as Gs1DatabarSymbolType;
            updateProps(
              { gs1DatabarType: nextType },
              { symbolType: nextType }
            );
          }}
          className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none"
        >
          <option value="GS1 DataBar Expanded">GS1 DataBar Expanded</option>
          <option value="GS1 DataBar Expanded Stacked">GS1 DataBar Expanded Stacked</option>
        </select>
      </div>

      {/* 4. Barcode Features */}
      <div className="border border-neutral-200 dark:border-neutral-800 p-3 rounded-md bg-neutral-50/50 dark:bg-neutral-900/50 space-y-3">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 block -mt-1">
          Barcode Features
        </span>

        <div className="grid grid-cols-2 gap-3">
          {/* Magnification */}
          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Magnification(%)
            </label>
            <select
              value={magPercent.toFixed(1)}
              onChange={(e) => {
                const newMag = parseFloat(e.target.value);
                const newH = getGs1DatabarBarHeightMm(newMag);
                updateProps(
                  { magPercent: newMag, barHeightMm: newH },
                  { magPercent: newMag, barHeightMm: newH }
                );
              }}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none font-mono"
            >
              {GS1_DATABAR_MAGNIFICATIONS.map((m) => (
                <option key={m} value={m.toFixed(1)}>
                  {m.toFixed(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Bar Height */}
          <div>
            <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
              Bar Height (mm)
            </label>
            <input
              type="text"
              readOnly
              value={barHeightMm.toFixed(2)}
              className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-100 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300 font-mono focus:outline-none cursor-not-allowed"
            />
          </div>
        </div>

        {/* Maximum Segments */}
        <div>
          <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
            Maximum Segments
          </label>
          <select
            value={maxSegments}
            disabled={!isStacked}
            onChange={(e) => {
              const segs = parseInt(e.target.value, 10) || 4;
              updateProps(
                { maxSegments: segs },
                { maxSegments: segs }
              );
            }}
            className={`w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-white dark:bg-neutral-800 focus:outline-none font-mono ${
              !isStacked ? 'bg-neutral-100 dark:bg-neutral-800/60 text-neutral-400 cursor-not-allowed' : ''
            }`}
          >
            {Array.from({ length: 21 }, (_, i) => i + 2).map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 5. Human Readable */}
      <div className="border border-neutral-200 dark:border-neutral-800 p-3 rounded-md bg-neutral-50/50 dark:bg-neutral-900/50">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 block -mt-1 mb-2">
          Human Readable
        </span>
        <label className="flex items-center space-x-2 cursor-pointer">
          <input
            type="checkbox"
            checked={humanReadable}
            onChange={(e) => {
              const hr = e.target.checked;
              updateProps(
                { humanReadable: hr },
                { humanReadable: hr }
              );
            }}
            className="rounded text-blue-600 focus:ring-blue-500"
          />
          <span className="text-neutral-700 dark:text-neutral-300 font-medium">
            Display Human Readable Text
          </span>
        </label>
      </div>

      {/* 6. Composite (2D) Features */}
      <div className="border border-neutral-200 dark:border-neutral-800 p-3 rounded-md bg-neutral-50/50 dark:bg-neutral-900/50 space-y-3">
        <span className="font-semibold text-neutral-700 dark:text-neutral-300 block -mt-1">
          Barcode Features
        </span>

        <div className="flex items-center justify-between">
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={compositeRequired}
              onChange={(e) => {
                const compReq = e.target.checked;
                const defaultComp = compReq && (!config.compositeItems || config.compositeItems.length === 0)
                  ? [{ ai: '10', data: '12312312asdaszzxczxc', description: 'Batch/Lot' }]
                  : config.compositeItems;
                updateProps(
                  { compositeRequired: compReq },
                  { compositeRequired: compReq, compositeItems: defaultComp }
                );
              }}
              className="rounded text-blue-600 focus:ring-blue-500"
            />
            <span className="text-neutral-700 dark:text-neutral-300 font-medium">
              Composite (2D) Data Required
            </span>
          </label>

          <button
            type="button"
            disabled={!compositeRequired}
            onClick={() => setIsCompositeBuilderOpen(true)}
            className={`px-3 py-1 bg-white dark:bg-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 border border-neutral-300 dark:border-neutral-600 rounded font-medium shadow-sm transition-colors ${
              !compositeRequired ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            Composite Data Builder
          </button>
        </div>

        <div>
          <label className="block mb-1 text-neutral-600 dark:text-neutral-400">
            Composite Barcode Data
          </label>
          <input
            type="text"
            readOnly
            value={compositeRequired ? (compositeBarcodeData || '') : ''}
            placeholder={compositeRequired ? '(10)12312312asdaszzxczxc' : ''}
            className="w-full px-2.5 py-1.5 border border-neutral-300 dark:border-neutral-700 rounded bg-neutral-100 dark:bg-neutral-800/60 text-neutral-600 dark:text-neutral-300 font-mono text-[11px] focus:outline-none cursor-not-allowed"
          />
        </div>
      </div>

      {/* Main GS1 DataBar Builder Modal */}
      {isMainBuilderOpen && (
        <Gs1DatabarBuilderModal
          isOpen={isMainBuilderOpen}
          title="GS1 DataBar Expanded - Builder"
          initialItems={config.items || []}
          existingFields={existingFields}
          onSave={(newItems) => {
            updateProps({}, { items: newItems });
          }}
          onClose={() => setIsMainBuilderOpen(false)}
        />
      )}

      {/* Composite Data Builder Modal */}
      {isCompositeBuilderOpen && (
        <Gs1DatabarBuilderModal
          isOpen={isCompositeBuilderOpen}
          title="Composite Data Builder"
          initialItems={config.compositeItems || []}
          existingFields={existingFields}
          onSave={(newCompItems) => {
            updateProps({}, { compositeItems: newCompItems });
          }}
          onClose={() => setIsCompositeBuilderOpen(false)}
        />
      )}
    </div>
  );
};
