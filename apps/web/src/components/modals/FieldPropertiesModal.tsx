import React, { useState, useEffect } from 'react';
import { CiffField, TextField, BarcodeField, GraphicField } from '@claritysoft/ciff-engine';
import { isCijCoder } from '../../lib/coderProfiles';
import { toast } from 'sonner';

interface FieldPropertiesModalProps {
  isOpen: boolean;
  field: CiffField | null;
  onClose: () => void;
  onSave: (updated: CiffField) => void;
  coderModel?: string;
}

export const FieldPropertiesModal: React.FC<FieldPropertiesModalProps> = ({
  isOpen,
  field,
  onClose,
  onSave,
  coderModel
}) => {
  const [activeTab, setActiveTab] = useState<'text' | 'font' | 'general' | 'barcode'>('text');
  const [draftField, setDraftField] = useState<CiffField | null>(null);

  useEffect(() => {
    if (field) {
      setDraftField({ ...field });
      if (field.type === 'BARCODE') {
        setActiveTab('barcode');
      } else {
        setActiveTab('text');
      }
    }
  }, [field, isOpen]);

  if (!isOpen || !draftField) return null;

  const isText = draftField.type === 'TEXT_FIXED' || draftField.type === 'TEXT_VARIABLE';
  const isBarcode = draftField.type === 'BARCODE';

  const handleApply = () => {
    if (draftField) {
      onSave(draftField);
      toast.success(`Đã cập nhật thuộc tính: ${draftField.name}`);
    }
  };

  const handleOk = () => {
    handleApply();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[1px] select-none text-[14px]">
      <div className="bg-[#f0f0f0] border-2 border-white shadow-2xl rounded-sm w-[490px] max-w-[95vw] overflow-hidden flex flex-col font-sans">
        {/* Title Bar */}
        <div className="bg-gradient-to-r from-slate-100 to-slate-200 border-b border-slate-300 px-3 py-1.5 flex items-center justify-between">
          <span className="font-semibold text-slate-800 text-[13px]">
            {isText ? 'Text Properties' : isBarcode ? 'Barcode Properties' : 'Graphic Properties'}
          </span>
          <button
            onClick={onClose}
            className="w-5 h-5 flex items-center justify-center rounded hover:bg-red-500 hover:text-white text-slate-500 text-[13px] font-bold"
          >
            ✕
          </button>
        </div>

        {/* Tab Header */}
        <div className="flex border-b border-slate-300 bg-slate-200 px-2 pt-1 gap-1 text-[13px]">
          {isText && (
            <>
              <button
                onClick={() => setActiveTab('text')}
                className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
                  activeTab === 'text'
                    ? 'bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]'
                    : 'bg-slate-200 border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Text
              </button>
              <button
                onClick={() => setActiveTab('font')}
                className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
                  activeTab === 'font'
                    ? 'bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]'
                    : 'bg-slate-200 border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                Font
              </button>
            </>
          )}

          {isBarcode && (
            <button
              onClick={() => setActiveTab('barcode')}
              className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
                activeTab === 'barcode'
                  ? 'bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]'
                  : 'bg-slate-200 border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              Barcode
            </button>
          )}

          <button
            onClick={() => setActiveTab('general')}
            className={`px-3 py-1 text-[12px] font-medium border-t border-l border-r rounded-t ${
              activeTab === 'general'
                ? 'bg-[#f8f9fa] border-slate-400 text-slate-900 border-b-transparent translate-y-[1px]'
                : 'bg-slate-200 border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            General
          </button>
        </div>

        {/* Tab Content */}
        <div className="p-4 bg-[#f8f9fa] min-h-[380px] max-h-[75vh] overflow-y-auto text-[13px] space-y-3">
          {/* TEXT TAB (Screenshot 7_1) */}
          {activeTab === 'text' && isText && (
            <div className="space-y-3">
              <div>
                <span className="text-slate-600 text-xs block mb-1">Preview</span>
                <div className="w-full bg-slate-100 border border-slate-300 p-2 font-mono text-[14px] text-slate-800 rounded min-h-[36px] flex items-center">
                  {(draftField as TextField).content}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-600 text-xs block mb-1">Type</span>
                  <select
                    value={draftField.type}
                    onChange={e => setDraftField({ ...draftField, type: e.target.value as any })}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800"
                  >
                    <option value="TEXT_FIXED">Fixed Text</option>
                    <option value="TEXT_VARIABLE">Variable Text</option>
                  </select>
                </div>

                <div>
                  <span className="text-slate-600 text-xs block mb-1">Maximum Number of Characters</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      defaultValue={(draftField as TextField).content?.length || 10}
                      className="w-16 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-mono"
                    />
                    <label className="flex items-center gap-1 text-xs text-slate-600">
                      <input type="checkbox" className="w-3 h-3 text-blue-600 rounded" />
                      Fixed Length
                    </label>
                  </div>
                </div>
              </div>

              <div>
                <span className="text-slate-600 text-xs block mb-1">Default Text</span>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={(draftField as TextField).content}
                    onChange={e => setDraftField({ ...draftField, content: e.target.value } as TextField)}
                    className="flex-1 bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800"
                  />
                  <button
                    onClick={() => toast.info('International Data / UTF-8')}
                    className="px-2 py-0.5 bg-white border border-slate-300 rounded text-xs text-slate-700 hover:bg-slate-100 shadow-sm"
                  >
                    International Data
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-600 text-xs block mb-1">Justification</span>
                  <select className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800">
                    <option value="LEFT">Left Justified</option>
                    <option value="CENTER">Center</option>
                    <option value="RIGHT">Right Justified</option>
                  </select>
                </div>
                <div>
                  <span className="text-slate-600 text-xs block mb-1">Pad Character</span>
                  <input
                    type="text"
                    maxLength={1}
                    className="w-10 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs text-center"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">User Entered Data</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="pl-2 space-y-2">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-600 w-28">Characters Allowed:</span>
                    <select className="bg-white border border-slate-300 rounded px-2 py-0.5 text-xs text-slate-800">
                      <option>Any Characters</option>
                      <option>Numeric Only</option>
                      <option>Alphanumeric Only</option>
                    </select>
                  </div>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                    <input type="checkbox" defaultChecked className="w-3.5 h-3.5 text-blue-600 rounded" />
                    Prompt at Coder
                  </label>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">Checksum Calculation</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <select className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800">
                  <option value="NONE">NONE</option>
                  <option value="MOD10">Modulo 10</option>
                  <option value="MOD11">Modulo 11</option>
                </select>
              </div>
            </div>
          )}

          {/* FONT TAB (Screenshot 7_2 & Screenshot 4) */}
          {activeTab === 'font' && isText && (
            <div className="space-y-4">
              <div>
                <span className="text-slate-600 text-xs block mb-1">Preview</span>
                <div
                  style={{
                    fontFamily: (draftField as TextField).fontFace || 'Arial',
                    fontWeight: (draftField as TextField).bold ? 'bold' : 'normal'
                  }}
                  className="w-full bg-slate-100 border border-slate-300 p-2 text-[20px] text-slate-800 rounded min-h-[44px] flex items-center justify-center font-sans tracking-wide"
                >
                  AaBbCc
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-600 text-xs block mb-1">Font Name</span>
                  <select
                    value={(draftField as TextField).fontFace || (isCijCoder(coderModel) ? 'Videojet Matrix 7x5' : 'Arial')}
                    onChange={e => setDraftField({ ...draftField, fontFace: e.target.value } as TextField)}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800"
                  >
                    {isCijCoder(coderModel) ? (
                      <>
                        <option value="Videojet Matrix 5x5">Matrix 5x5</option>
                        <option value="Videojet Matrix 7x5">Matrix 7x5</option>
                        <option value="Videojet Matrix 9x7">Matrix 9x7</option>
                        <option value="Videojet Matrix 12x10">Matrix 12x10</option>
                        <option value="Videojet Matrix 16x10">Matrix 16x10</option>
                        <option value="Videojet Matrix 24x16">Matrix 24x16</option>
                        <option value="Videojet Matrix 32x24">Matrix 32x24</option>
                      </>
                    ) : (
                      <>
                        <option value="Arial">Arial</option>
                        <option value="Courier">Courier</option>
                        <option value="Swiss 721">Swiss 721</option>
                        <option value="Times New Roman">Times New Roman</option>
                      </>
                    )}
                  </select>
                </div>

                {isCijCoder(coderModel) ? (
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">Font Size (Dots)</span>
                    <select
                      value={(draftField as TextField).fontSizeDots || 7}
                      onChange={e =>
                        setDraftField({
                          ...draftField,
                          fontSizeDots: parseInt(e.target.value) || 7
                        } as TextField)
                      }
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold text-slate-800"
                    >
                      <option value={5}>5 Dots (Micro)</option>
                      <option value={7}>7 Dots (1 dòng chuẩn)</option>
                      <option value={9}>9 Dots</option>
                      <option value={12}>12 Dots</option>
                      <option value={16}>16 Dots (2 dòng)</option>
                      <option value={24}>24 Dots</option>
                      <option value={32}>32 Dots (4 dòng)</option>
                    </select>
                  </div>
                ) : (
                  <div>
                    <span className="text-slate-600 text-xs block mb-1">Font Size</span>
                    <input
                      type="number"
                      step="1"
                      min="4"
                      max="144"
                      value={(draftField as TextField).fontSizePt || (draftField as TextField).pitch || 11}
                      onChange={e => {
                        const pt = parseFloat(e.target.value) || 11;
                        setDraftField({
                          ...draftField,
                          fontSizePt: pt,
                          pitch: pt
                        } as TextField);
                      }}
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold text-slate-800"
                    />
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">Magnification</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="grid grid-cols-2 gap-4 pl-2">
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">Width Percentage</span>
                    <input
                      type="number"
                      defaultValue={100}
                      className="w-24 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">Height Percentage</span>
                    <input
                      type="number"
                      defaultValue={100}
                      className="w-24 bg-white border border-slate-300 rounded px-2 py-0.5 text-xs font-mono"
                    />
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">Features</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="space-y-1.5 pl-2">
                  <label className={`flex items-center gap-1.5 cursor-pointer text-xs ${isCijCoder(coderModel) ? 'text-slate-400' : 'text-slate-700'}`}>
                    <input
                      type="checkbox"
                      disabled={isCijCoder(coderModel)}
                      checked={!isCijCoder(coderModel) && (draftField as TextField).bold}
                      onChange={e => setDraftField({ ...draftField, bold: e.target.checked } as TextField)}
                      className="w-3.5 h-3.5 text-blue-600 rounded"
                    />
                    Bold {isCijCoder(coderModel) && <span className="text-[11px] text-slate-400">(Không áp dụng cho máy CIJ)</span>}
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                    <input type="checkbox" className="w-3.5 h-3.5 text-blue-600 rounded" />
                    Double Spaced
                  </label>
                </div>
              </div>

              <div className="p-2 border border-slate-200 bg-slate-50 rounded">
                <span className="text-slate-600 text-xs block mb-1 font-medium">Text Direction</span>
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input type="radio" name="direction" defaultChecked className="w-3.5 h-3.5 text-blue-600" />
                    Render text left to right
                  </label>
                  <label className="flex items-center gap-1.5 text-xs text-slate-700 cursor-pointer">
                    <input type="radio" name="direction" className="w-3.5 h-3.5 text-blue-600" />
                    Render text right to left
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* BARCODE TAB */}
          {activeTab === 'barcode' && isBarcode && (
            <div className="space-y-3">
              <div>
                <span className="text-slate-600 text-xs block mb-1">Dữ liệu mã vạch (Data Content)</span>
                <input
                  type="text"
                  value={(draftField as BarcodeField).dataContent}
                  onChange={e => setDraftField({ ...draftField, dataContent: e.target.value } as BarcodeField)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800"
                />
              </div>

              <div>
                <span className="text-slate-600 text-xs block mb-1">Loại mã vạch (Symbology)</span>
                <select
                  value={(draftField as BarcodeField).symbology}
                  onChange={e => setDraftField({ ...draftField, symbology: e.target.value as any } as BarcodeField)}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800"
                >
                  <option value="Code128">Code 128 (GS1-128)</option>
                  <option value="EAN13">EAN-13 (Bán lẻ GTIN-13)</option>
                  <option value="EAN8">EAN-8</option>
                  <option value="UPCA">UPC-A</option>
                  <option value="Code39">Code 39</option>
                  <option value="ITF">ITF-14 (Thùng carton)</option>
                  <option value="DataMatrix">GS1 DataMatrix (2D Dược phẩm)</option>
                  <option value="QR">QR Code</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-slate-600 text-xs block mb-1">Độ phóng đại (Mag)</span>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={(draftField as BarcodeField).mag || 2}
                    onChange={e =>
                      setDraftField({
                        ...draftField,
                        mag: parseInt(e.target.value) || 2
                      } as BarcodeField)
                    }
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono"
                  />
                </div>
                <div>
                  <span className="text-slate-600 text-xs block mb-1">Chiều cao vạch (Dots)</span>
                  <input
                    type="number"
                    value={(draftField as BarcodeField).barHeightDots || 50}
                    onChange={e =>
                      setDraftField({
                        ...draftField,
                        barHeightDots: parseInt(e.target.value) || 50
                      } as BarcodeField)
                    }
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono"
                  />
                </div>
              </div>

              <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={(draftField as BarcodeField).humanReadable}
                  onChange={e =>
                    setDraftField({
                      ...draftField,
                      humanReadable: e.target.checked
                    } as BarcodeField)
                  }
                  className="w-3.5 h-3.5 text-blue-600 rounded"
                />
                In dòng số người đọc được (Human Readable text)
              </label>
            </div>
          )}

          {/* GENERAL TAB (Screenshot 7_3) */}
          {activeTab === 'general' && (
            <div className="space-y-3">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">Field Name</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <input
                  type="text"
                  value={draftField.name}
                  onChange={e => setDraftField({ ...draftField, name: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono text-slate-800"
                />
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">Position and Size</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="grid grid-cols-2 gap-3 pl-2">
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">X Position (mm)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={draftField.xMm}
                      onChange={e => setDraftField({ ...draftField, xMm: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">Y Position (mm)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={draftField.yMm}
                      onChange={e => setDraftField({ ...draftField, yMm: parseFloat(e.target.value) || 0 })}
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">Width (mm)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={draftField.widthMm}
                      onChange={e => setDraftField({ ...draftField, widthMm: parseFloat(e.target.value) || 1 })}
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold"
                    />
                  </div>
                  <div>
                    <span className="text-xs text-slate-600 block mb-1">Height (mm)</span>
                    <input
                      type="number"
                      step="0.1"
                      value={draftField.heightMm}
                      onChange={e => setDraftField({ ...draftField, heightMm: parseFloat(e.target.value) || 1 })}
                      className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs font-mono font-semibold"
                    />
                  </div>
                </div>
              </div>

              <div>
                <span className="text-xs text-slate-600 block mb-1 font-medium">Orientation (Degrees)</span>
                <select
                  value={draftField.rotation}
                  onChange={e => setDraftField({ ...draftField, rotation: parseInt(e.target.value) as any })}
                  className="w-32 bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800"
                >
                  <option value={0}>0</option>
                  <option value={90}>90</option>
                  <option value={180}>180</option>
                  <option value={270}>270</option>
                </select>
              </div>

              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="font-medium text-slate-700 text-xs">Features</span>
                  <div className="flex-1 h-px bg-slate-300" />
                </div>
                <div className="grid grid-cols-2 gap-4 pl-2">
                  <div className="space-y-1">
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                      <input type="radio" name="printedStatus" defaultChecked className="w-3.5 h-3.5 text-blue-600" />
                      Printed
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700">
                      <input type="radio" name="printedStatus" className="w-3.5 h-3.5 text-blue-600" />
                      Non-Printed
                    </label>
                    <label className="flex items-center gap-1.5 cursor-pointer text-xs text-slate-700 pt-1">
                      <input
                        type="checkbox"
                        checked={draftField.inverse}
                        onChange={e => setDraftField({ ...draftField, inverse: e.target.checked })}
                        className="w-3.5 h-3.5 text-blue-600 rounded"
                      />
                      Field Inverse
                    </label>
                  </div>

                  <div>
                    <span className="text-xs text-slate-600 block mb-1">Field Transparency</span>
                    <select className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-xs text-slate-800">
                      <option value="Default">Default</option>
                      <option value="Opaque">Opaque</option>
                      <option value="Transparent">Transparent</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dialog Actions */}
        <div className="flex justify-end gap-2 p-3 border-t border-slate-300 bg-[#f0f0f0]">
          <button
            onClick={handleOk}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            OK
          </button>
          <button
            onClick={onClose}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleApply}
            className="w-20 py-1 bg-white hover:bg-slate-100 active:bg-slate-200 border border-slate-400 rounded text-[13px] font-medium text-slate-800 shadow-sm"
          >
            Apply
          </button>
        </div>
      </div>
    </div>
  );
};
