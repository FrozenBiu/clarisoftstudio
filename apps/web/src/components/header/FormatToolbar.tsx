import React from 'react';
import { ZoomIn, HardDrive, Printer, Layers } from 'lucide-react';
import { CiffDocument } from '@claritysoft/ciff-engine';
import {
  ZOOM_LEVELS,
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
  onOpenChangeCoderModal: () => void;
  onOpenSubImagePreview?: () => void;
}

export const FormatToolbar: React.FC<FormatToolbarProps> = ({
  document: doc,
  zoom,
  onZoomChange,
  onDocumentChange,
  onExportUsb,
  onOpenChangeCoderModal,
  onOpenSubImagePreview
}) => {
  // Xác định tên Format hiện tại
  const formatName = React.useMemo(() => {
    if (!doc) return 'Default';
    if (doc.targetPrinter.formatName) {
      return doc.targetPrinter.formatName;
    }
    if (isTijMultiHeadCoder(doc.targetPrinter.model)) {
      const match = TIJ_TEMPLATES.find(
        (t) => Math.abs(t.defaultHeightMm - doc.targetPrinter.printheadHeightMm) < 0.2
      );
      return match ? match.label : '1 Head';
    }
    if (isCijCoder(doc.targetPrinter.model)) {
      const match = CIJ_FORMATS.find(
        (f) => Math.abs(f.heightMm - doc.targetPrinter.printheadHeightMm) < 0.2
      );
      return match ? match.name : '5-high';
    }
    return 'Default';
  }, [doc]);

  const coderModelName = doc ? (doc.header.designedFor || doc.targetPrinter.model) : '(Chưa có bản tin)';

  return (
    <div
      className={`flex items-center gap-2 px-3 py-1 bg-[#f4f5f7] border-b border-slate-300 text-[13px] select-none ${
        !doc ? 'opacity-50' : ''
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

      {/* Coder Model Display */}
      <div className="flex items-center gap-1.5">
        <span className="text-slate-600 text-[12px] font-medium">Coder:</span>
        <div
          title={coderModelName}
          className={`border border-slate-300 rounded px-2 py-0.5 text-[12px] font-semibold text-slate-800 max-w-[320px] truncate select-text shadow-sm flex items-center gap-1.5 ${
            !doc ? 'bg-slate-100 text-slate-400' : 'bg-white'
          }`}
        >
          <span className="truncate">{doc?.targetPrinter?.model || coderModelName}</span>
          {doc?.targetPrinter?.mode && (
            <span
              className={`px-1.5 py-0.2 text-[10px] rounded font-bold flex-shrink-0 ${
                doc.targetPrinter.mode === 'Continuous'
                  ? 'bg-blue-100 text-blue-700 border border-blue-200'
                  : 'bg-purple-100 text-purple-700 border border-purple-200'
              }`}
            >
              {doc.targetPrinter.mode === 'Continuous' ? 'In động' : 'In tĩnh'}
            </span>
          )}
        </div>
      </div>

      {/* Format Display (Dạng chữ tĩnh theo yêu cầu) */}
      <div className="flex items-center gap-1.5">
        <span className="text-slate-600 text-[12px] font-medium">Format:</span>
        <div
          title={formatName}
          className={`border border-slate-300 rounded px-2 py-0.5 text-[12px] font-semibold text-slate-800 min-w-[70px] max-w-[160px] truncate select-text shadow-sm ${
            !doc ? 'bg-slate-100 text-slate-400' : 'bg-white'
          }`}
        >
          {formatName}
        </div>
      </div>

      {/* Nút chọn Coder bên phải Format */}
      <button
        type="button"
        onClick={onOpenChangeCoderModal}
        disabled={!doc}
        title="Đổi Coder / Máy in đích (Hộp thoại chọn máy in - Giữ nguyên nội dung bản tin)"
        className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded border text-[12px] font-medium transition-colors shadow-sm ${
          doc
            ? 'bg-white hover:bg-slate-100 active:bg-slate-200 border-slate-400 text-slate-800 cursor-pointer'
            : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
        }`}
      >
        <Printer className="w-3.5 h-3.5 text-blue-600" />
        <span>Chọn Coder</span>
      </button>

      {/* Nút Sub-Image Preview khi ở chế độ nhiều Sub-Image */}
      {doc?.subImages && doc.subImages.length > 1 && (
        <button
          type="button"
          onClick={onOpenSubImagePreview}
          title="Xem trước & đổi Sub-Image (Sub Image Preview)"
          className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border border-blue-400 bg-blue-50 hover:bg-blue-100 active:bg-blue-200 text-blue-700 text-[12px] font-medium transition-colors shadow-sm cursor-pointer"
        >
          <Layers className="w-3.5 h-3.5 text-blue-600" />
          <span>Sub-Image: {(doc.activeSubImageIndex ?? 0) + 1} / {doc.subImages.length}</span>
        </button>
      )}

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
