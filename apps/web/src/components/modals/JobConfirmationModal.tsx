import React, { useState } from 'react';
import { CiffDocument, TextField, BarcodeField, GraphicField } from '@claritysoft/ciff-engine';
import { useModalEscHandler } from '../../hooks/useModalEscHandler';

interface JobConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  doc: CiffDocument | null;
}

export const JobConfirmationModal: React.FC<JobConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  doc
}) => {
  const [activeTab, setActiveTab] = useState<'clarisoft' | 'summary'>('clarisoft');

  useModalEscHandler(isOpen, onClose, 'JobConfirmationModal');

  if (!isOpen || !doc) return null;

  const jobCode = doc.jobMetadata.jobCode || 'UNTITLED';
  const modelName = doc.targetPrinter.model || 'Videojet DataFlex';

  // Kích thước vùng in
  const printWidthMm = doc.targetPrinter.printheadWidthMm || 32;
  const printHeightMm = doc.targetPrinter.printheadHeightMm || 12;

  // Zoom tự động vừa khung preview (khung khoảng 480px x 260px)
  const previewMaxW = 460;
  const previewMaxH = 240;
  const scaleX = previewMaxW / (printWidthMm * 3.78);
  const scaleY = previewMaxH / (printHeightMm * 3.78);
  const zoom = Math.min(2.5, Math.max(0.8, Math.min(scaleX, scaleY)));
  const mmToPx = 3.78; // 96 DPI / 25.4

  const canvasWidthPx = printWidthMm * mmToPx * zoom;
  const canvasHeightPx = printHeightMm * mmToPx * zoom;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-[1px] select-none text-[13px] font-sans">
      <div className="bg-[#f0f0f0] border-2 border-slate-300 shadow-2xl rounded-md w-[680px] max-w-[95vw] overflow-hidden flex flex-col">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">Job Selection Confirmation</span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-600 text-[13px] font-bold"
          >
            ✕
          </button>
        </div>

        {/* Subheader Prompt */}
        <div className="px-5 pt-3 pb-2 text-slate-800 text-[13px]">
          Please confirm that the following images contain the correct data .
        </div>

        {/* Tab Header */}
        <div className="px-5 flex gap-1 border-b border-slate-300">
          <button
            onClick={() => setActiveTab('clarisoft')}
            className={`px-4 py-1 text-[12px] font-medium rounded-t border-t border-l border-r ${
              activeTab === 'clarisoft'
                ? 'bg-white border-slate-300 text-slate-900 font-semibold'
                : 'bg-slate-200 border-transparent text-slate-600 hover:bg-slate-100'
            }`}
          >
            CLARiSOFT
          </button>
          <button
            onClick={() => setActiveTab('summary')}
            className={`px-4 py-1 text-[12px] font-medium rounded-t border-t border-l border-r ${
              activeTab === 'summary'
                ? 'bg-white border-slate-300 text-slate-900 font-semibold'
                : 'bg-slate-200 border-transparent text-slate-600 hover:bg-slate-100'
            }`}
          >
            Summary
          </button>
        </div>

        {/* Tab Body */}
        <div className="p-4 bg-white flex min-h-[300px]">
          {/* Logo CLARICOM bên trái */}
          <div className="w-[140px] pr-4 border-r border-slate-200 flex flex-col items-center justify-start pt-6">
            <div className="flex flex-col items-center text-center">
              {/* Logo CLARICOM dạng SVG Vector */}
              <div className="flex items-center gap-1 mb-1">
                <div className="w-4 h-4 rounded-full border-2 border-purple-500"></div>
                <div className="w-4 h-4 rounded-full border-2 border-emerald-500 -ml-1.5"></div>
                <div className="w-4 h-4 rounded-full border-2 border-amber-500 -ml-1.5"></div>
                <div className="w-4 h-4 rounded-full border-2 border-blue-500 -ml-1.5"></div>
              </div>
              <span className="font-extrabold text-[15px] tracking-wider text-slate-800">CLARICOM</span>
              <span className="text-[9px] text-slate-500 leading-tight mt-0.5">Package Coding Management Systems</span>
            </div>

            <div className="mt-8 text-[11px] text-slate-500 space-y-1 w-full pl-2">
              <div><strong className="text-slate-700">Coder:</strong> {modelName.split(' ')[0]}</div>
              <div><strong className="text-slate-700">Job:</strong> {jobCode}</div>
              <div><strong className="text-slate-700">Fields:</strong> {doc.fields.length}</div>
            </div>
          </div>

          {/* Vùng xem trước bản tin (Preview Canvas) */}
          <div className="flex-1 pl-6 flex flex-col items-center justify-center bg-slate-50 rounded border border-dashed border-slate-200 p-4 overflow-auto">
            {activeTab === 'clarisoft' ? (
              <div
                style={{
                  width: `${canvasWidthPx}px`,
                  height: `${canvasHeightPx}px`,
                  minWidth: `${canvasWidthPx}px`,
                  minHeight: `${canvasHeightPx}px`
                }}
                className="bg-white border-2 border-slate-800 shadow-md relative overflow-hidden"
              >
                {doc.fields.map((f, idx) => {
                  if (f.nonPrinted) return null;
                  const left = f.xMm * mmToPx * zoom;
                  const top = f.yMm * mmToPx * zoom;
                  const w = f.widthMm * mmToPx * zoom;
                  const h = f.heightMm * mmToPx * zoom;

                  if (f.type === 'BARCODE') {
                    const bf = f as BarcodeField;
                    return (
                      <div
                        key={f.id || idx}
                        style={{ left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` }}
                        className="absolute flex flex-col items-center justify-center bg-slate-100 border border-slate-400 text-[10px] text-slate-800 font-mono"
                      >
                        <div className="font-bold">||| {bf.symbology || 'BARCODE'} |||</div>
                        <div className="text-[9px] truncate max-w-full px-1">{bf.dataContent || ''}</div>
                      </div>
                    );
                  }

                  if (f.type === 'GRAPHIC') {
                    const gf = f as GraphicField;
                    return (
                      <div
                        key={f.id || idx}
                        style={{ left: `${left}px`, top: `${top}px`, width: `${w}px`, height: `${h}px` }}
                        className="absolute flex items-center justify-center border border-dashed border-slate-400 overflow-hidden"
                      >
                        {gf.bitmapBase64 ? (
                          <img src={gf.bitmapBase64} alt={gf.name} className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-[10px] text-slate-400">LOGO</span>
                        )}
                      </div>
                    );
                  }

                  const tf = f as TextField;
                  const pt = tf.fontSizePt || tf.pitch || 11;
                  const fontSizePx = pt * (25.4 / 72) * mmToPx * zoom;
                  const isBold = tf.bold;

                  return (
                    <div
                      key={f.id || idx}
                      style={{
                        left: `${left}px`,
                        top: `${top}px`,
                        width: `${w}px`,
                        height: `${h}px`,
                        fontSize: `${fontSizePx}px`,
                        fontFamily: tf.fontFace || 'Arial, sans-serif',
                        fontWeight: isBold ? 'bold' : 'normal',
                        lineHeight: 1
                      }}
                      className="absolute text-black whitespace-nowrap overflow-hidden select-text flex items-center"
                    >
                      {tf.content || tf.defaultText || ''}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="w-full text-[12px] space-y-2 text-slate-700 bg-white p-4 rounded border border-slate-200">
                <h4 className="font-bold text-slate-800 border-b pb-1">Chi tiết gói bản tin</h4>
                <div className="grid grid-cols-2 gap-2">
                  <div><strong>Mã bản tin:</strong> {jobCode}</div>
                  <div><strong>Dòng máy:</strong> {modelName}</div>
                  <div><strong>Kích thước in:</strong> {printWidthMm} x {printHeightMm} mm</div>
                  <div><strong>Số trường in:</strong> {doc.fields.length} trường</div>
                </div>
                <div className="mt-3">
                  <strong>Danh sách các trường in:</strong>
                  <ul className="list-disc pl-5 mt-1 space-y-0.5 font-mono text-[11px] text-slate-600">
                    {doc.fields.map((f, i) => (
                      <li key={i}>
                        [{f.name}] ({f.type}): {f.type === 'TEXT_FIXED' || f.type === 'TEXT_VARIABLE' ? (f as TextField).content : (f as any).dataContent || f.type}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Dialog Actions */}
        <div className="p-3 bg-[#f0f0f0] border-t border-slate-300 flex justify-end gap-2">
          <button
            onClick={onConfirm}
            className="w-20 py-1 bg-white hover:bg-blue-50 active:bg-blue-100 border border-blue-600 rounded text-[13px] font-semibold text-blue-700 shadow-sm focus:outline-none"
          >
            Ok
          </button>
          <button
            onClick={onClose}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm focus:outline-none"
          >
            Cancel
          </button>
          <button
            onClick={() => window.open('https://videojet.com', '_blank')}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm focus:outline-none"
          >
            Help
          </button>
        </div>
      </div>
    </div>
  );
};
