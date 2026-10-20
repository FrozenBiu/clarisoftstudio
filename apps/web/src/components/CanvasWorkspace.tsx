import React, { useRef, useState, useEffect } from 'react';
import { CiffDocument, CiffField, TextField, BarcodeField, GraphicField } from '@claritysoft/ciff-engine';
import { renderBarcodeDataUrl } from '../lib/barcode-renderer';
import { isCijCoder } from '../lib/coderProfiles';

interface CanvasWorkspaceProps {
  document: CiffDocument | null;
  selectedFieldId: string | null;
  onSelectField: (id: string | null) => void;
  onUpdateField: (updated: CiffField) => void;
  onDoubleClickField: (field: CiffField) => void;
  zoom: number;
  snapToGrid: boolean;
  screenBgColor?: string;
  onCursorMove?: (xMm: number, yMm: number) => void;
}

// 1mm = 6 pixels at 100% zoom
const MM_TO_PX = 6.0;

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  document: doc,
  selectedFieldId,
  onSelectField,
  onUpdateField,
  onDoubleClickField,
  zoom,
  snapToGrid,
  screenBgColor = '#f39200',
  onCursorMove
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [barcodeImages, setBarcodeImages] = useState<Record<string, string>>({});

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const [resizingId, setResizingId] = useState<string | null>(null);
  const [resizeHandle, setResizeHandle] = useState<string | null>(null);
  const [resizeStart, setResizeStart] = useState<{ x: number; y: number; origW: number; origH: number; origX: number; origY: number } | null>(null);

  const [cursorPos, setCursorPos] = useState<{ xMm: number; yMm: number }>({ xMm: 0, yMm: 0 });

  const printheadWidthPx = doc ? doc.targetPrinter.printheadWidthMm * MM_TO_PX * zoom : 0;
  const printheadHeightPx = doc ? doc.targetPrinter.printheadHeightMm * MM_TO_PX * zoom : 0;

  // Kiểm tra trường có vượt ra ngoài vùng in của bản tin không
  const isFieldOutOfBounds = (f: CiffField): boolean => {
    if (!doc) return false;
    const maxW = doc.targetPrinter.printheadWidthMm;
    const maxH = doc.targetPrinter.printheadHeightMm;
    const tolerance = 0.05; // 0.05mm dung sai số thực
    return (
      f.xMm < -tolerance ||
      f.yMm < -tolerance ||
      (f.xMm + f.widthMm) > (maxW + tolerance) ||
      (f.yMm + f.heightMm) > (maxH + tolerance)
    );
  };

  // Render barcodes
  useEffect(() => {
    if (!doc) {
      setBarcodeImages({});
      return;
    }
    const renderAll = async () => {
      const urls: Record<string, string> = {};
      for (const f of doc.fields) {
        if (f.type === 'BARCODE') {
          const bf = f as BarcodeField;
          urls[bf.id] = await renderBarcodeDataUrl(bf.symbology, bf.dataContent, {
            mag: bf.mag,
            height: Math.round(bf.barHeightDots / 3.2),
            includetext: bf.humanReadable
          });
        }
      }
      setBarcodeImages(urls);
    };
    renderAll();
  }, [doc?.fields]);

  // Handle Drag Move & Resize
  const handleMouseMove = (e: React.MouseEvent) => {
    const container = containerRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      const rawX = (e.clientX - rect.left - 28 + container.scrollLeft) / (MM_TO_PX * zoom);
      const rawY = (e.clientY - rect.top - 28 + container.scrollTop) / (MM_TO_PX * zoom);
      const curX = Math.round(rawX);
      const curY = Math.round(rawY);
      setCursorPos({ xMm: curX, yMm: curY });
      onCursorMove?.(curX, curY);
    }

    if (draggingId && dragStart) {
      const deltaX = (e.clientX - dragStart.x) / (MM_TO_PX * zoom);
      const deltaY = (e.clientY - dragStart.y) / (MM_TO_PX * zoom);

      let newX = dragStart.origX + deltaX;
      let newY = dragStart.origY + deltaY;

      if (snapToGrid) {
        newX = Math.round(newX * 2) / 2; // Snap 0.5mm
        newY = Math.round(newY * 2) / 2;
      }

      if (doc) {
        // Cho phép kéo ra ngoài vùng in để báo đỏ (như CLARiSOFT gốc), giới hạn theo vùng canvas
        const maxX = Math.max(doc.targetPrinter.printheadWidthMm + 100, 200);
        const maxY = Math.max(doc.targetPrinter.printheadHeightMm + 100, 200);
        newX = Math.max(-20, Math.min(maxX, Number(newX.toFixed(2))));
        newY = Math.max(-20, Math.min(maxY, Number(newY.toFixed(2))));

        const f = doc.fields.find(field => field.id === draggingId);
        if (f) {
          onUpdateField({ ...f, xMm: newX, yMm: newY });
        }
      }
    } else if (resizingId && resizeStart && resizeHandle && doc) {
      const deltaW = (e.clientX - resizeStart.x) / (MM_TO_PX * zoom);
      const deltaH = (e.clientY - resizeStart.y) / (MM_TO_PX * zoom);

      let newW = Math.max(2, resizeStart.origW + (resizeHandle.includes('e') ? deltaW : 0));
      let newH = Math.max(2, resizeStart.origH + (resizeHandle.includes('s') ? deltaH : 0));

      if (snapToGrid) {
        newW = Math.round(newW * 2) / 2;
        newH = Math.round(newH * 2) / 2;
      }

      const f = doc.fields.find(field => field.id === resizingId);
      if (f) {
        onUpdateField({ ...f, widthMm: Number(newW.toFixed(2)), heightMm: Number(newH.toFixed(2)) });
      }
    }
  };

  const handleMouseUp = () => {
    setDraggingId(null);
    setDragStart(null);
    setResizingId(null);
    setResizeHandle(null);
    setResizeStart(null);
  };

  // Generate Millimeter Ruler Ticks (10, 20, 30, ...)
  const renderRulerX = () => {
    const ticks = [];
    const maxMm = doc ? Math.max(300, Math.ceil(doc.targetPrinter.printheadWidthMm + 100)) : 300;
    for (let mm = 0; mm <= maxMm; mm += 1) {
      if (mm % 5 !== 0 && zoom < 1.5) continue;
      const left = mm * MM_TO_PX * zoom;
      const isMajor = mm % 10 === 0;
      const isMid = mm % 5 === 0;
      ticks.push(
        <div key={mm} className="absolute top-0 flex flex-col items-center" style={{ left: `${left}px` }}>
          <div className={`w-px ${isMajor ? 'h-3.5 bg-slate-800' : isMid ? 'h-2 bg-slate-500' : 'h-1 bg-slate-400'}`} />
          {isMajor && <span className="text-[10px] text-slate-800 font-mono mt-0.5 leading-none select-none">{mm}</span>}
        </div>
      );
    }
    return ticks;
  };

  const renderRulerY = () => {
    const ticks = [];
    const maxMm = doc ? Math.max(200, Math.ceil(doc.targetPrinter.printheadHeightMm + 100)) : 200;
    for (let mm = 0; mm <= maxMm; mm += 1) {
      if (mm % 5 !== 0 && zoom < 1.5) continue;
      const top = mm * MM_TO_PX * zoom;
      const isMajor = mm % 10 === 0;
      const isMid = mm % 5 === 0;
      ticks.push(
        <div key={mm} className="absolute left-0 flex items-center" style={{ top: `${top}px` }}>
          <div className={`h-px ${isMajor ? 'w-3.5 bg-slate-800' : isMid ? 'w-2 bg-slate-500' : 'w-1 bg-slate-400'}`} />
          {isMajor && <span className="text-[10px] text-slate-800 font-mono ml-0.5 leading-none select-none">{mm}</span>}
        </div>
      );
    }
    return ticks;
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onClick={() => onSelectField(null)}
      style={{ backgroundColor: screenBgColor }}
      className="flex-1 overflow-auto relative select-none cursor-default min-h-[500px]"
    >
      {/* Top Sticky Bar: Corner (mm) + Horizontal Ruler (X) */}
      <div className="sticky top-0 left-0 z-30 flex h-7 bg-[#f0f0f0] border-b border-slate-400 select-none shadow-sm min-w-max">
        {/* Corner Indicator (mm) */}
        <div className="sticky left-0 z-40 w-7 h-7 min-w-[28px] bg-[#e2e8f0] border-r border-slate-400 flex items-center justify-center text-[10px] font-mono font-bold text-slate-700 shadow-sm">
          mm
        </div>
        {/* Horizontal Ruler Ticks */}
        <div className="relative h-full w-[2500px]">
          {renderRulerX()}
        </div>
      </div>

      {/* Main Body: Vertical Ruler (Y) + Printable Canvas Area */}
      <div className="flex relative min-w-max">
        {/* Left Sticky Vertical Ruler */}
        <div className="sticky left-0 z-20 w-7 min-w-[28px] bg-[#f0f0f0] border-r border-slate-400 shadow-sm select-none">
          <div className="relative w-full h-[2500px]">
            {renderRulerY()}
          </div>
        </div>

        {/* Printable Canvas Workspace (Orange Background with White Printable Box at X=0, Y=0) */}
        <div className="relative p-0 m-0" style={{ width: '2500px', height: '2500px' }}>
          {doc && (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                width: `${printheadWidthPx}px`,
                height: `${printheadHeightPx}px`,
                backgroundImage: snapToGrid
                  ? `radial-gradient(circle, #94a3b8 1px, transparent 1px)`
                  : 'none',
                backgroundSize: `${MM_TO_PX * zoom * 5}px ${MM_TO_PX * zoom * 5}px`
              }}
              className="overflow-visible cursor-crosshair bg-white border border-slate-400 shadow-lg"
            >
              {doc.fields.map(field => {
                const isSelected = field.id === selectedFieldId;
                const isOutOfBounds = isFieldOutOfBounds(field);
                const left = field.xMm * MM_TO_PX * zoom;
                const top = field.yMm * MM_TO_PX * zoom;
                const width = field.widthMm * MM_TO_PX * zoom;
                const height = field.heightMm * MM_TO_PX * zoom;

                // Tỷ lệ font chữ chuẩn CLARiSOFT:
                // 1. Máy CIJ: in phun liên tục theo giọt mực -> cỡ chữ là dots (5, 7, 9, 12, 16, 24, 32 dots)
                // 2. Máy TTO / TIJ: in nét liền -> cỡ chữ là font size (pt)
                const tf = field as TextField;
                const isCij = isCijCoder(doc.targetPrinter.model);
                let baseFontSize: number;

                if (isCij) {
                  const dots = tf.fontSizeDots || 7;
                  baseFontSize = dots * 0.32 * MM_TO_PX * zoom;
                } else {
                  const pt = tf.fontSizePt || tf.pitch || 11;
                  baseFontSize = pt * (25.4 / 72) * MM_TO_PX * zoom;
                }

                // Giới hạn chữ không bị tràn ra ngoài khung (bounding box)
                const maxAllowedH = height * 0.90;
                const charLen = Math.max(1, tf.content ? tf.content.length : 1);
                const maxAllowedW = (width - 2) / (charLen * 0.50);
                const finalFontSize = Math.max(8, Math.min(baseFontSize, maxAllowedH, maxAllowedW > 6 ? maxAllowedW : baseFontSize));

                // Báo đỏ khi phần tử nằm ngoài vùng in bản tin (như phần mềm gốc CLARiSOFT)
                const textColorClass = isOutOfBounds
                  ? 'text-[#dc2626]'
                  : field.inverse
                  ? 'text-white'
                  : 'text-slate-900';

                const outlineClass = isOutOfBounds
                  ? isSelected
                    ? 'outline outline-1 outline-red-600 outline-dashed z-20'
                    : 'outline outline-1 outline-red-500/80 outline-dashed'
                  : isSelected
                  ? 'outline outline-1 outline-blue-600 outline-dashed z-20'
                  : 'hover:outline hover:outline-1 hover:outline-slate-400';

                const handleBgClass = isOutOfBounds ? 'bg-red-600' : 'bg-blue-600';

                return (
                  <div
                    key={field.id}
                    onClick={e => {
                      e.stopPropagation();
                      onSelectField(field.id);
                    }}
                    onDoubleClick={e => {
                      e.stopPropagation();
                      onSelectField(field.id);
                      onDoubleClickField(field);
                    }}
                    onMouseDown={e => {
                      e.stopPropagation();
                      onSelectField(field.id);
                      setDraggingId(field.id);
                      setDragStart({
                        x: e.clientX,
                        y: e.clientY,
                        origX: field.xMm,
                        origY: field.yMm
                      });
                    }}
                    style={{
                      left: `${left}px`,
                      top: `${top}px`,
                      width: `${width}px`,
                      height: `${height}px`,
                      transform: `rotate(${field.rotation}deg)`,
                      transformOrigin: 'top left'
                    }}
                    className={`absolute cursor-move select-none ${
                      field.inverse ? 'bg-slate-900 p-0.5' : ''
                    } ${textColorClass} ${outlineClass}`}
                  >
                    {/* Content Rendering */}
                    {field.type === 'BARCODE' ? (
                      <div className={`w-full h-full flex flex-col items-center justify-center p-0.5 ${isOutOfBounds ? 'border border-red-500' : ''}`}>
                        {barcodeImages[field.id] ? (
                          <img
                            src={barcodeImages[field.id]}
                            alt={field.name}
                            className={`w-full h-full object-contain pointer-events-none ${isOutOfBounds ? 'sepia hue-rotate-[-50deg] saturate-[300%]' : ''}`}
                          />
                        ) : (
                          <div className={`w-full h-full ${isOutOfBounds ? 'bg-red-50 text-red-600' : 'bg-slate-100 text-slate-800'} flex items-center justify-center text-[12px] font-mono`}>
                            {(field as BarcodeField).dataContent}
                          </div>
                        )}
                      </div>
                    ) : field.type === 'GRAPHIC' ? (
                      <div className="w-full h-full">
                        {(field as GraphicField).shape === 'LINE' ? (
                          <div
                            className={`w-full ${isOutOfBounds ? 'bg-red-600' : 'bg-slate-900'}`}
                            style={{ height: `${(field as GraphicField).lineWidthDots || 2}px` }}
                          />
                        ) : (
                          <div
                            className={`w-full h-full ${isOutOfBounds ? 'border-red-600' : 'border-slate-900'}`}
                            style={{ borderWidth: `${(field as GraphicField).lineWidthDots || 2}px` }}
                          />
                        )}
                      </div>
                    ) : (
                      <div
                        style={{
                          fontFamily: tf.fontFace || 'Arial, sans-serif',
                          fontSize: `${finalFontSize}px`,
                          fontWeight: tf.bold ? 'bold' : 'normal',
                          fontStyle: tf.italic ? 'italic' : 'normal',
                          lineHeight: 1.15,
                          display: 'flex',
                          alignItems: 'center',
                          color: isOutOfBounds ? '#dc2626' : undefined
                        }}
                        className="w-full h-full overflow-hidden whitespace-nowrap px-0.5"
                      >
                        {tf.content}
                      </div>
                    )}

                  {/* 8 Selection Handles (Blue when normal, Red when Out Of Bounds) */}
                  {isSelected && (
                    <>
                      {/* Top-Left */}
                      <div className={`absolute -top-1 -left-1 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-nw-resize`} />
                      {/* Top-Middle */}
                      <div className={`absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-n-resize`} />
                      {/* Top-Right */}
                      <div className={`absolute -top-1 -right-1 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-ne-resize`} />
                      {/* Middle-Left */}
                      <div className={`absolute top-1/2 -left-1 -translate-y-1/2 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-w-resize`} />
                      {/* Middle-Right */}
                      <div
                        onMouseDown={e => {
                          e.stopPropagation();
                          setResizingId(field.id);
                          setResizeHandle('e');
                          setResizeStart({
                            x: e.clientX,
                            y: e.clientY,
                            origW: field.widthMm,
                            origH: field.heightMm,
                            origX: field.xMm,
                            origY: field.yMm
                          });
                        }}
                        className={`absolute top-1/2 -right-1 -translate-y-1/2 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-e-resize`}
                      />
                      {/* Bottom-Left */}
                      <div className={`absolute -bottom-1 -left-1 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-sw-resize`} />
                      {/* Bottom-Middle */}
                      <div
                        onMouseDown={e => {
                          e.stopPropagation();
                          setResizingId(field.id);
                          setResizeHandle('s');
                          setResizeStart({
                            x: e.clientX,
                            y: e.clientY,
                            origW: field.widthMm,
                            origH: field.heightMm,
                            origX: field.xMm,
                            origY: field.yMm
                          });
                        }}
                        className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-s-resize`}
                      />
                      {/* Bottom-Right */}
                      <div
                        onMouseDown={e => {
                          e.stopPropagation();
                          setResizingId(field.id);
                          setResizeHandle('se');
                          setResizeStart({
                            x: e.clientX,
                            y: e.clientY,
                            origW: field.widthMm,
                            origH: field.heightMm,
                            origX: field.xMm,
                            origY: field.yMm
                          });
                        }}
                        className={`absolute -bottom-1 -right-1 w-2.5 h-2.5 ${handleBgClass} border border-white cursor-se-resize shadow`}
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        )}
        </div>
      </div>
    </div>
  );
};
