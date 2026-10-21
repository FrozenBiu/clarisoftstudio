import React from 'react';
import { ZoomIn, HardDrive } from 'lucide-react';
import { toast } from 'sonner';
import { CiffDocument } from '@claritysoft/ciff-engine';
import {
  ZOOM_LEVELS,
  CODER_CATALOG,
  isTijMultiHeadCoder,
  TIJ_TEMPLATES,
  isCijCoder,
  CIJ_FORMATS
} from '../../lib/coderProfiles';

interface FormatToolbarProps {
  document: CiffDocument | null;
  zoom: number;
  onZoomChange: (z: number) => void;
  onDocumentChange: (doc: CiffDocument) => void;
  onExportUsb: () => void;
}

export const FormatToolbar: React.FC<FormatToolbarProps> = ({
  document: doc,
  zoom,
  onZoomChange,
  onDocumentChange,
  onExportUsb
}) => {
  return (
    <div
      className={`flex items-center gap-2 px-3 py-1 bg-[#f4f5f7] border-b border-slate-300 text-[13px] select-none ${
        !doc ? 'opacity-40' : ''
      }`}
    >
      {/* Zoom Dropdown */}
      <div className="flex items-center gap-1">
        <ZoomIn className="w-3.5 h-3.5 text-slate-600" />
        <select
          disabled={!doc}
          value={zoom}
          onChange={(e) => onZoomChange(parseFloat(e.target.value))}
          className={`bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] font-mono text-slate-800 focus:outline-none ${
            !doc ? 'cursor-not-allowed bg-slate-100' : 'cursor-pointer'
          }`}
        >
          {ZOOM_LEVELS.map((z) => (
            <option key={z.value} value={z.value}>
              {z.label}
            </option>
          ))}
        </select>
      </div>

      <div className="h-4 w-px bg-slate-300 mx-1" />

      {/* Coder Model Selector Dropdown */}
      <div className="flex items-center gap-1.5">
        <span className="text-slate-600 text-[12px]">Coder:</span>
        <select
          value={doc ? doc.targetPrinter.model : ''}
          disabled={!doc}
          onChange={(e) => {
            if (!doc) return;
            const selected = CODER_CATALOG.find((c) => c.model === e.target.value);
            if (selected) {
              onDocumentChange({
                ...doc,
                targetPrinter: {
                  model: selected.model,
                  dpi: selected.dpi,
                  printheadWidthMm: selected.defaultWidthMm,
                  printheadHeightMm: selected.defaultHeightMm
                }
              });
              toast.success(`Đã đổi coder: ${selected.model}`);
            }
          }}
          className={`bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] font-medium text-slate-800 focus:outline-none max-w-[260px] ${
            !doc ? 'cursor-not-allowed bg-slate-100' : 'cursor-pointer'
          }`}
        >
          {!doc ? (
            <option value="">(Chưa có bản tin)</option>
          ) : (
            Array.from(new Set(CODER_CATALOG.map((c) => c.model))).map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Format / Template Dropdown */}
      <div className="flex items-center gap-1.5">
        {doc && isTijMultiHeadCoder(doc.targetPrinter.model) ? (
          <>
            <span className="text-slate-600 text-[12px]">Template:</span>
            <select
              disabled={!doc}
              onChange={(e) => {
                if (!doc) return;
                const tpl = TIJ_TEMPLATES.find((t) => t.id === e.target.value);
                if (tpl) {
                  onDocumentChange({
                    ...doc,
                    targetPrinter: {
                      ...doc.targetPrinter,
                      printheadHeightMm: tpl.defaultHeightMm
                    }
                  });
                  toast.info(`Đã đổi chế độ: ${tpl.label} (${tpl.defaultHeightMm}mm)`);
                }
              }}
              className="bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] text-slate-800 focus:outline-none cursor-pointer max-w-[240px]"
            >
              {TIJ_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </>
        ) : doc && isCijCoder(doc.targetPrinter.model) ? (
          <>
            <span className="text-slate-600 text-[12px]">Format:</span>
            <select
              disabled={!doc}
              value={
                CIJ_FORMATS.find(
                  (f) => Math.abs(f.heightMm - doc.targetPrinter.printheadHeightMm) < 0.1
                )?.id || '5-high'
              }
              onChange={(e) => {
                if (!doc) return;
                const fmt = CIJ_FORMATS.find((f) => f.id === e.target.value);
                if (fmt) {
                  onDocumentChange({
                    ...doc,
                    targetPrinter: {
                      ...doc.targetPrinter,
                      printheadHeightMm: fmt.heightMm,
                      printheadWidthMm: fmt.widthMm
                    }
                  });
                  toast.info(`Đã đổi khung in: ${fmt.name} (${fmt.widthMm}x${fmt.heightMm}mm)`);
                }
              }}
              className="bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] text-slate-800 focus:outline-none cursor-pointer max-w-[160px]"
            >
              {CIJ_FORMATS.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name}
                </option>
              ))}
            </select>
          </>
        ) : (
          <>
            <span className="text-slate-600 text-[12px]">Format:</span>
            <select
              disabled
              className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-[12px] text-slate-600 opacity-80 cursor-not-allowed focus:outline-none"
            >
              <option value="Default">Default</option>
            </select>
          </>
        )}
      </div>

      {/* Direct Export to USB */}
      <div className="ml-auto flex items-center gap-2">
        <span className="text-slate-500 text-[12px] font-mono">Job:</span>
        <input
          type="text"
          disabled={!doc}
          value={doc?.jobMetadata.jobCode || ''}
          placeholder={!doc ? '(No Document)' : ''}
          onChange={(e) => {
            if (!doc) return;
            onDocumentChange({
              ...doc,
              jobMetadata: { ...doc.jobMetadata, jobCode: e.target.value }
            });
          }}
          className={`w-28 bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] font-mono font-semibold text-slate-800 ${
            !doc ? 'opacity-50 cursor-not-allowed bg-slate-100' : ''
          }`}
        />

        <button
          onClick={onExportUsb}
          disabled={!doc}
          className={`flex items-center gap-1.5 px-3 py-1 text-white rounded text-[12px] font-semibold shadow-sm transition-colors ${
            !doc
              ? 'bg-amber-600 opacity-40 cursor-not-allowed'
              : 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800'
          }`}
          title="Ghi trực tiếp bản tin vào USB cắm trên máy tính"
        >
          <HardDrive className="w-3.5 h-3.5" />
          <span>Xuất USB</span>
        </button>
      </div>
    </div>
  );
};
