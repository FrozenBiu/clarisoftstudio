import React from 'react';
import { CiffDocument, CiffSubImage, CiffField } from '@claritysoft/ciff-engine';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';

interface SubImagePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  document: CiffDocument | null;
  activeSubImageIndex: number;
  onSelectSubImage: (index: number) => void;
}

export const SubImagePreviewModal: React.FC<SubImagePreviewModalProps> = ({
  isOpen,
  onClose,
  document: doc,
  activeSubImageIndex,
  onSelectSubImage
}) => {
  // Xử lý phím Esc: blur ô input/dropdown trước, sau đó mới đóng modal
  useModalEscHandler(isOpen && !!doc, onClose, "SubImagePreviewModal");

  if (!isOpen || !doc) return null;

  // Lấy danh sách subImages, nếu chưa có thì coi như chỉ có 1 subImage duy nhất
  const subImages: CiffSubImage[] = doc.subImages && doc.subImages.length > 0
    ? doc.subImages
    : [
        {
          id: '1',
          imageReference: 1,
          formatName: doc.targetPrinter.formatName || '1 Head',
          widthMm: doc.targetPrinter.printheadWidthMm,
          heightMm: doc.targetPrinter.printheadHeightMm,
          fields: doc.fields
        }
      ];

  const coderModel = doc.targetPrinter.model;

  // 4 đầu in (Print Head 1..4)
  const slots = [1, 2, 3, 4];

  const handleEdit = (subIndex: number) => {
    onSelectSubImage(subIndex);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[12px] font-sans">
      <div className="bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-lg w-[920px] max-w-[96vw] overflow-hidden flex flex-col">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">
            Sub Image Preview
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
          >
            ✕
          </button>
        </div>

        {/* 2x2 Grid Body */}
        <div className="p-4 grid grid-cols-2 gap-4 bg-[#f8f9fa] max-h-[80vh] overflow-y-auto">
          {slots.map((headNum, slotIdx) => {
            const subImage = subImages.find((s) => s.imageReference === headNum || s.id === String(headNum));
            const exists = !!subImage;
            const isCurrentActive = exists && (doc.activeSubImageIndex ?? 0) === slotIdx;

            return (
              <div
                key={headNum}
                className={`bg-white border rounded p-3 flex flex-col h-[230px] ${
                  isCurrentActive
                    ? 'border-blue-500 ring-2 ring-blue-400/30'
                    : 'border-slate-300'
                }`}
              >
                {/* Header Controls for each Sub-Image slot */}
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      disabled={!exists}
                      onClick={() => handleEdit(slotIdx)}
                      className={`px-3 py-0.5 border rounded text-[12px] font-medium transition-colors shadow-sm ${
                        exists
                          ? 'bg-white hover:bg-slate-100 active:bg-slate-200 border-slate-400 text-slate-800 cursor-pointer'
                          : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      Edit Sub-Image. {headNum}
                    </button>
                    {exists && (
                      <span className="text-[12px] font-semibold text-slate-700">
                        {coderModel}
                      </span>
                    )}
                  </div>

                  {isCurrentActive && (
                    <span className="text-[11px] font-medium text-blue-600 bg-blue-50 border border-blue-200 px-1.5 py-0.2 rounded">
                      Đang chỉnh sửa
                    </span>
                  )}
                </div>

                {/* Sub-header labels */}
                <div className="flex items-center justify-between text-[11px] text-slate-600 mb-2">
                  <span>
                    {exists
                      ? `Print Head Assignment - Print Head ${headNum}`
                      : ''}
                  </span>
                  <span>
                    {exists
                      ? `Image Size ${Math.round(subImage.widthMm)}mm x ${Math.round(subImage.heightMm)}mm`
                      : ''}
                  </span>
                </div>

                {/* Thumbnail Preview Area */}
                <div className="flex-1 border border-slate-400 bg-white flex items-center justify-center overflow-hidden p-2 relative">
                  {exists ? (
                    <SubImageThumbnail
                      subImage={subImage}
                      currentFields={isCurrentActive ? doc.fields : subImage.fields}
                    />
                  ) : (
                    <div className="text-slate-400 text-[12px] font-medium select-none">
                      This Sub Image does not exist.
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="bg-[#f0f0f0] border-t border-slate-300 px-4 py-2.5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-24 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[12px] font-medium text-slate-800 shadow-sm transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

interface SubImageThumbnailProps {
  subImage: CiffSubImage;
  currentFields: CiffField[];
}

const SubImageThumbnail: React.FC<SubImageThumbnailProps> = ({ subImage, currentFields }) => {
  const widthMm = Math.max(10, subImage.widthMm);
  const heightMm = Math.max(5, subImage.heightMm);

  return (
    <svg
      viewBox={`0 0 ${widthMm} ${heightMm}`}
      className="w-full h-full max-h-full"
      style={{ aspectRatio: `${widthMm} / ${heightMm}` }}
      preserveAspectRatio="xMidYMid meet"
    >
      {/* Background canvas of sub-image */}
      <rect x="0" y="0" width={widthMm} height={heightMm} fill="#ffffff" stroke="#94a3b8" strokeWidth="0.5" />

      {/* Render miniature fields */}
      {currentFields.map((f) => {
        if (f.type === 'TEXT_FIXED' || f.type === 'TEXT_VARIABLE') {
          const fontSize = Math.max(2, f.heightMm * 0.85);
          const textContent = f.content || f.defaultText || f.name;
          return (
            <text
              key={f.id}
              x={f.xMm}
              y={f.yMm + f.heightMm * 0.8}
              fontSize={fontSize}
              fontWeight={f.bold ? 'bold' : 'normal'}
              fontFamily="Arial, sans-serif"
              fill={f.nonPrinted ? "#868F8A" : "#000000"}
            >
              {textContent}
            </text>
          );
        }

        if (f.type === 'BARCODE') {
          return (
            <g key={f.id}>
              <rect
                x={f.xMm}
                y={f.yMm}
                width={f.widthMm}
                height={f.heightMm}
                fill={f.nonPrinted ? "#868F8A" : "#000000"}
                opacity="0.8"
              />
            </g>
          );
        }

        if (f.type === 'GRAPHIC') {
          return (
            <rect
              key={f.id}
              x={f.xMm}
              y={f.yMm}
              width={f.widthMm}
              height={f.heightMm}
              fill="none"
              stroke={f.nonPrinted ? "#868F8A" : "#000000"}
              strokeWidth="0.5"
            />
          );
        }

        return null;
      })}
    </svg>
  );
};
