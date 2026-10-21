import React from 'react';
import { Settings, Sliders, Type, Barcode, Shapes, Maximize2, AlertTriangle } from 'lucide-react';
import { CiffField, TextField, BarcodeField, GraphicField } from '@claritysoft/ciff-engine';
import { isCijCoder } from '../lib/coderProfiles';
import { CIJ_FONTS, getCijFontByName, calculateCijTextBounds, calculateFieldTextBounds } from '../lib/cijFonts';
import { useSystemFonts } from '../hooks/useSystemFonts';

interface PropertyInspectorProps {
  field: CiffField | null;
  onChange: (updated: CiffField) => void;
  onOpenModal: () => void;
  dpi: number;
  coderModel?: string;
  targetPrinter?: {
    printheadWidthMm: number;
    printheadHeightMm: number;
  };
}

export const PropertyInspector: React.FC<PropertyInspectorProps> = ({
  field,
  onChange,
  onOpenModal,
  dpi,
  coderModel,
  targetPrinter
}) => {
  const systemFonts = useSystemFonts();
  if (!field) {
    return (
      <aside className="w-80 bg-[#f8f9fa] border-l border-slate-300 p-6 flex flex-col items-center justify-center text-center text-slate-500 select-none text-[13px]">
        <Settings className="w-12 h-12 mb-3 opacity-30 stroke-[1.5]" />
        <p className="font-semibold text-slate-700 text-[14px]">Chưa chọn phần tử</p>
        <p className="text-slate-500 mt-1 leading-relaxed text-[12px]">
          Nhấp hoặc nhấp đúp vào bất kỳ phần tử trên bản tin để mở bảng thuộc tính chi tiết.
        </p>
      </aside>
    );
  }

  const handleNumChange = (key: keyof CiffField, val: string) => {
    const num = parseFloat(val);
    if (!isNaN(num)) {
      onChange({ ...field, [key]: num } as CiffField);
    }
  };

  const isRotated = field.rotation === 90 || field.rotation === 270;
  const boundW = isRotated ? field.heightMm : field.widthMm;
  const boundH = isRotated ? field.widthMm : field.heightMm;

  const isOutOfBounds = !field.nonPrinted && targetPrinter && (
    field.xMm < -0.05 ||
    field.yMm < -0.05 ||
    (field.xMm + boundW) > (targetPrinter.printheadWidthMm + 0.05) ||
    (field.yMm + boundH) > (targetPrinter.printheadHeightMm + 0.05)
  );

  const isTextField = field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE';

  return (
    <aside className="w-80 bg-[#f8f9fa] border-l border-slate-300 flex flex-col h-full text-[13px] z-20 shadow-sm overflow-y-auto font-sans">
      {/* Panel Title */}
      <div className="px-4 py-2.5 border-b border-slate-300 flex items-center justify-between bg-gradient-to-r from-slate-100 to-slate-200">
        <div className="flex items-center gap-2 font-bold text-slate-800 text-[14px]">
          {field.type === 'BARCODE' ? (
            <Barcode className="w-4 h-4 text-blue-600" />
          ) : field.type === 'GRAPHIC' ? (
            <Shapes className="w-4 h-4 text-indigo-600" />
          ) : (
            <Type className="w-4 h-4 text-emerald-600" />
          )}
          <span className="truncate max-w-[140px]">{field.name || field.id}</span>
        </div>

        <button
          onClick={onOpenModal}
          className="flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 bg-white border border-slate-300 px-2 py-0.5 rounded shadow-sm hover:bg-slate-50 transition-colors"
          title="Mở hộp thoại thuộc tính chuẩn CLARiSOFT"
        >
          <Maximize2 className="w-3 h-3" />
          <span>Properties</span>
        </button>
      </div>

      {/* Out of Bounds Warning Banner */}
      {isOutOfBounds && (
        <div className="bg-red-50 border-b border-red-300 p-2.5 text-red-700 text-[12px] flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 text-red-600 flex-shrink-0" />
          <span>Ngoài vùng in của bản tin! Thông tin sẽ bị mất khi nạp máy in.</span>
        </div>
      )}

      <div className="p-4 space-y-4">
        {/* Geometry & Coordinates */}
        <div>
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1">
            <Sliders className="w-3.5 h-3.5" /> Toạ Độ & Kích Thước (mm)
          </label>
          <div className="grid grid-cols-2 gap-2 mt-1.5">
            <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
              <span className="text-[11px] text-slate-400 block font-mono">X Position (mm)</span>
              <input
                type="number"
                step="0.5"
                value={field.xMm}
                onChange={e => handleNumChange('xMm', e.target.value)}
                className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px]"
              />
            </div>
            <div className="bg-white border border-slate-300 rounded px-2.5 py-1 shadow-sm">
              <span className="text-[11px] text-slate-400 block font-mono">Y Position (mm)</span>
              <input
                type="number"
                step="0.5"
                value={field.yMm}
                onChange={e => handleNumChange('yMm', e.target.value)}
                className="w-full bg-transparent font-mono font-bold text-slate-800 focus:outline-none text-[13px]"
              />
            </div>
            <div className={`border border-slate-300 rounded px-2.5 py-1 shadow-sm ${isTextField ? 'bg-slate-100 cursor-not-allowed' : 'bg-white'}`}>
              <span className="text-[11px] text-slate-400 block font-mono">Width (mm)</span>
              <input
                type="number"
                step="0.5"
                value={field.widthMm}
                readOnly={isTextField}
                disabled={isTextField}
                onChange={e => handleNumChange('widthMm', e.target.value)}
                className={`w-full bg-transparent font-mono font-bold text-[13px] focus:outline-none ${isTextField ? 'text-slate-500 cursor-not-allowed' : 'text-slate-800'}`}
              />
            </div>
            <div className={`border border-slate-300 rounded px-2.5 py-1 shadow-sm ${isTextField ? 'bg-slate-100 cursor-not-allowed' : 'bg-white'}`}>
              <span className="text-[11px] text-slate-400 block font-mono">Height (mm)</span>
              <input
                type="number"
                step="0.5"
                value={field.heightMm}
                readOnly={isTextField}
                disabled={isTextField}
                onChange={e => handleNumChange('heightMm', e.target.value)}
                className={`w-full bg-transparent font-mono font-bold text-[13px] focus:outline-none ${isTextField ? 'text-slate-500 cursor-not-allowed' : 'text-slate-800'}`}
              />
            </div>
          </div>
        </div>

        {/* Orientation & Inverse */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[12px] text-slate-600 font-medium block mb-1">Góc Xoay (Degrees)</label>
            <select
              value={field.rotation}
              onChange={e => onChange({ ...field, rotation: Number(e.target.value) as any })}
              className="w-full bg-white border border-slate-300 rounded px-2.5 py-1.5 font-medium text-slate-800 focus:outline-none text-[13px]"
            >
              <option value={0}>0° (Ngang)</option>
              <option value={90}>90° (Đứng)</option>
              <option value={180}>180° (Ngược)</option>
              <option value={270}>270°</option>
            </select>
          </div>

          <div>
            <label className="text-[12px] text-slate-600 font-medium block mb-1">In Âm Bản (Inverse)</label>
            <button
              onClick={() => onChange({ ...field, inverse: !field.inverse })}
              className={`w-full py-1.5 px-2 rounded font-medium border text-center transition-colors text-[13px] ${
                field.inverse
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
              }`}
            >
              {field.inverse ? 'Bật (Chữ Trắng)' : 'Tắt'}
            </button>
          </div>
        </div>

        {/* Text Specific Settings */}
        {(field.type === 'TEXT_FIXED' || field.type === 'TEXT_VARIABLE') && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                Thuộc Tính Văn Bản (Text)
              </label>
              {(field as TextField).textCategory && (
                <span className="text-[10px] px-1.5 py-0.5 bg-blue-100 text-blue-700 font-semibold rounded">
                  {(field as TextField).textCategory}
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[12px] text-slate-600 block">Nội dung hiển thị</span>
                {(field as TextField).textCategory === 'Merge Field' && (
                  <button
                    onClick={onOpenModal}
                    className="text-[11px] text-blue-600 hover:underline font-medium"
                  >
                    Cấu hình Merge...
                  </button>
                )}
              </div>
              <input
                type="text"
                disabled={(field as TextField).textCategory === 'Merge Field'}
                value={(field as TextField).content}
                onChange={e => {
                  const newContent = e.target.value.replace(/[\r\n]+/g, ' ');
                  const isCij = isCijCoder(coderModel);
                  const currentFont = (field as TextField).fontFace || (isCij ? '5 high International' : 'Arial');
                  const currentPtOrDots = isCij
                    ? ((field as TextField).fontSizeDots || 5)
                    : ((field as TextField).fontSizePt || 11);
                  const widthPct = (field as TextField).widthPercentage || 100;
                  const bounds = calculateFieldTextBounds(newContent, currentFont, currentPtOrDots, isCij, !!(field as TextField).bold, widthPct);

                  onChange({
                    ...field,
                    content: newContent,
                    defaultText: newContent,
                    widthMm: bounds.widthMm,
                    heightMm: bounds.heightMm,
                    ...(isCij ? { fontSizeDots: bounds.dots } : {})
                  } as TextField);
                }}
                className={`w-full border border-slate-300 rounded px-2.5 py-1.5 font-mono text-[13px] focus:outline-none ${
                  (field as TextField).textCategory === 'Merge Field'
                    ? 'bg-slate-100 text-slate-600 cursor-not-allowed'
                    : 'bg-white text-slate-800'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-2 items-start">
              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">Font</span>
                <select
                  value={(field as TextField).fontFace || (isCijCoder(coderModel) ? '5 high International' : 'Arial')}
                  onChange={e => {
                    const val = e.target.value;
                    const isCij = isCijCoder(coderModel);
                    const currentContent = (field as TextField).content || 'DefaultText';
                    const currentPtOrDots = isCij
                      ? ((field as TextField).fontSizeDots || 5)
                      : ((field as TextField).fontSizePt || 11);
                    const widthPct = (field as TextField).widthPercentage || 100;
                    const bounds = calculateFieldTextBounds(currentContent, val, currentPtOrDots, isCij, !!(field as TextField).bold, widthPct);

                    onChange({
                      ...field,
                      fontFace: val,
                      widthMm: bounds.widthMm,
                      heightMm: bounds.heightMm,
                      ...(isCij ? { fontSizeDots: bounds.dots } : {})
                    } as TextField);
                  }}
                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-slate-800 focus:outline-none text-[12px] h-[30px]"
                >
                  {isCijCoder(coderModel) ? (
                    CIJ_FONTS.map(f => (
                      <option key={f.name} value={f.name}>
                        {f.name}
                      </option>
                    ))
                  ) : (
                    (() => {
                      const currentFace = (field as TextField).fontFace;
                      const fontsToRender = currentFace && !systemFonts.includes(currentFace)
                        ? [currentFace, ...systemFonts]
                        : systemFonts;
                      return fontsToRender.map(f => (
                        <option key={f} value={f}>
                          {f}
                        </option>
                      ));
                    })()
                  )}
                </select>

                {/* Checkbox Bold nằm ở dưới phần chọn font */}
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-700 text-[12px] mt-2 select-none">
                  <input
                    type="checkbox"
                    checked={!!(field as TextField).bold}
                    onChange={e => {
                      const newBold = e.target.checked;
                      const isCij = isCijCoder(coderModel);
                      const currentContent = (field as TextField).content || 'DefaultText';
                      const currentFont = (field as TextField).fontFace || 'Arial';
                      const currentPt = (field as TextField).fontSizePt || 11;
                      const bounds = calculateFieldTextBounds(currentContent, currentFont, currentPt, isCij, newBold);
                      onChange({
                        ...field,
                        bold: newBold,
                        widthMm: bounds.widthMm,
                        heightMm: bounds.heightMm
                      } as TextField);
                    }}
                    className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer"
                  />
                  <span>Bold</span>
                </label>
              </div>

              <div>
                <span className="text-[12px] text-slate-600 block mb-1 font-medium">Font size</span>
                {isCijCoder(coderModel) ? (
                  <input
                    type="text"
                    disabled
                    value={
                      (field as TextField).fontSizeDots ||
                      getCijFontByName((field as TextField).fontFace).dots
                    }
                    className="w-full bg-slate-100 border border-slate-300 rounded px-2 py-1 font-mono font-bold text-slate-700 cursor-not-allowed text-[12px] h-[30px]"
                  />
                ) : (
                  <input
                    type="number"
                    step="1"
                    min="1"
                    max="144"
                    value={(field as TextField).fontSizePt || (field as TextField).pitch || 11}
                    onChange={e => {
                      const pt = parseFloat(e.target.value) || 1;
                      const currentContent = (field as TextField).content || 'DefaultText';
                      const currentFont = (field as TextField).fontFace || 'Arial';
                      const bounds = calculateFieldTextBounds(currentContent, currentFont, pt, false, !!(field as TextField).bold);
                      onChange({
                        ...field,
                        fontSizePt: pt,
                        pitch: pt,
                        widthMm: bounds.widthMm,
                        heightMm: bounds.heightMm
                      } as TextField);
                    }}
                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 font-mono font-semibold text-slate-800 focus:outline-none text-[12px] h-[30px]"
                  />
                )}
              </div>
            </div>

            {/* Variable Expiry / Clock / Counter Config */}
            {(field as TextField).variableConfig && (
              <div className="p-3 bg-blue-50/80 rounded-md border border-blue-200 space-y-2">
                <span className="text-[11px] font-bold text-blue-800 uppercase tracking-wider block">
                  Cấu Hình Biến Động ({(field as TextField).variableConfig?.source})
                </span>

                {(field as TextField).variableConfig?.source === 'EXPIRY' && (
                  <div>
                    <span className="text-[12px] text-slate-700 block mb-1">
                      Số ngày bù Hạn dùng (Offset Days)
                    </span>
                    <div className="flex gap-1.5 items-center">
                      <input
                        type="number"
                        value={(field as TextField).variableConfig?.offsetDays || 0}
                        onChange={e => {
                          const days = parseInt(e.target.value) || 0;
                          const tf = field as TextField;
                          onChange({
                            ...tf,
                            content: `{EXPIRY:+${days}d}`,
                            variableConfig: {
                              ...tf.variableConfig!,
                              offsetDays: days
                            }
                          });
                        }}
                        className="w-20 bg-white border border-blue-300 rounded px-2 py-1 font-mono font-bold text-blue-900 focus:outline-none text-[13px]"
                      />
                      <div className="flex gap-1 text-[11px]">
                        {[30, 90, 180, 365].map(d => (
                          <button
                            key={d}
                            onClick={() => {
                              const tf = field as TextField;
                              onChange({
                                ...tf,
                                content: `{EXPIRY:+${d}d}`,
                                variableConfig: {
                                  ...tf.variableConfig!,
                                  offsetDays: d
                                }
                              });
                            }}
                            className="px-1.5 py-0.5 bg-white border border-blue-200 rounded text-blue-700 hover:bg-blue-100 font-medium"
                          >
                            +{d}d
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Barcode Specific Settings */}
        {field.type === 'BARCODE' && (
          <div className="pt-2 border-t border-slate-300 space-y-3">
            <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Thuộc Tính Mã Vạch
            </label>

            <div>
              <span className="text-[12px] text-slate-600 block mb-1">Dữ liệu mã vạch</span>
              <input
                type="text"
                value={(field as BarcodeField).dataContent}
                onChange={e => onChange({ ...field, dataContent: e.target.value } as BarcodeField)}
                className="w-full bg-white border border-slate-300 rounded p-2 font-mono text-slate-800 text-[13px] focus:outline-none"
              />
            </div>

            <div>
              <span className="text-[12px] text-slate-600 block mb-1">Chuẩn mã vạch</span>
              <select
                value={(field as BarcodeField).symbology}
                onChange={e => onChange({ ...field, symbology: e.target.value as any } as BarcodeField)}
                className="w-full bg-white border border-slate-300 rounded px-2 py-1.5 text-slate-800 focus:outline-none font-medium text-[13px]"
              >
                <option value="Code128">Code 128 (GS1)</option>
                <option value="EAN13">EAN-13 (Tiêu chuẩn bán lẻ)</option>
                <option value="EAN8">EAN-8</option>
                <option value="UPCA">UPC-A</option>
                <option value="Code39">Code 39</option>
                <option value="ITF">ITF-14 (Thùng carton)</option>
                <option value="DataMatrix">GS1 DataMatrix (Dược phẩm)</option>
                <option value="QR">QR Code</option>
              </select>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[13px] text-slate-700 font-medium">Chữ người đọc (Human Readable)</span>
              <input
                type="checkbox"
                checked={(field as BarcodeField).humanReadable}
                onChange={e =>
                  onChange({
                    ...field,
                    humanReadable: e.target.checked
                  } as BarcodeField)
                }
                className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500"
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
};
