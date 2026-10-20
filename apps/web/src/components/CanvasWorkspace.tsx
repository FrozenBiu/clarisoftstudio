import React, { useRef, useState, useEffect } from 'react';
import { CiffDocument, CiffField, TextField, BarcodeField, GraphicField } from '@claritysoft/ciff-engine';
import { renderBarcodeDataUrl } from '../lib/barcode-renderer';
import { isCijCoder, CIJ_FORMATS } from '../lib/coderProfiles';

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

  const [cursorPos, setCursorPos] = useState<{ xMm: number; yMm: number }>({ xMm: 0, yMm: 0 });

  const printheadWidthPx = doc ? doc.targetPrinter.printheadWidthMm * MM_TO_PX * zoom : 0;
  const printheadHeightPx = doc ? doc.targetPrinter.printheadHeightMm * MM_TO_PX * zoom : 0;

  // Kiểm tra trường có vượt ra ngoài vùng in của bản tin không
  const isFieldOutOfBounds = (f: CiffField): boolean => {
    if (!doc) return false;
    const maxW = doc.targetPrinter.printheadWidthMm;
    const maxH = doc.targetPrinter.printheadHeightMm;
    const tolerance = 0.05; // 0.05mm dung sai số thực
    const isRotated = f.rotation === 90 || f.rotation === 270;
    const boundW = isRotated ? f.heightMm : f.widthMm;
    const boundH = isRotated ? f.widthMm : f.heightMm;
    return (
      f.xMm < -tolerance ||
      f.yMm < -tolerance ||
      (f.xMm + boundW) > (maxW + tolerance) ||
      (f.yMm + boundH) > (maxH + tolerance)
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
    }
  };

  const handleMouseUp = () => {
    setDraggingId(null);
    setDragStart(null);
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
          {doc && (() => {
            const isCij = isCijCoder(doc.targetPrinter.model);
            const cijFmt = isCij
              ? CIJ_FORMATS.find(f => Math.abs(f.heightMm - doc.targetPrinter.printheadHeightMm) < 0.1)
              : null;
            const dotsCount = cijFmt
              ? cijFmt.heightDots
              : (isCij ? Math.max(5, Math.round(doc.targetPrinter.printheadHeightMm / 0.423)) : 0);

            return (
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
                {/* CIJ Dot Matrix Guide Lines (Như ảnh 3 & 4 của CLARiSOFT) */}
                {isCij && dotsCount > 0 && (
                  <div className="absolute inset-0 pointer-events-none flex flex-col justify-between overflow-hidden opacity-30 select-none">
                    {Array.from({ length: dotsCount }).map((_, idx) => (
                      <div
                        key={idx}
                        className="w-full border-b border-dotted border-slate-600"
                        style={{ height: `${printheadHeightPx / dotsCount}px` }}
                      />
                    ))}
                  </div>
                )}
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
                let finalFontSize: number;

                if (isCij) {
                  // Với máy CIJ: cỡ chữ tự động lấp đầy vừa vặn 92% chiều cao khung in dot
                  finalFontSize = Math.max(6, height * 0.92);
                } else {
                  // Với máy TrueType (DataFlex, TIJ, Laser...): cỡ chữ chuẩn theo pt
                  const pt = tf.fontSizePt || tf.pitch || 11;
                  finalFontSize = pt * (25.4 / 72) * MM_TO_PX * zoom;
                }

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

                    // Bù trừ dịch chuyển toạ độ khi xoay để góc trên-trái (Bounding Box) luôn khớp toạ độ (left, top)
                    let rotationTransform = 'none';
                    if (field.rotation === 90) {
                      rotationTransform = `translate(${height}px, 0px) rotate(90deg)`;
                    } else if (field.rotation === 180) {
                      rotationTransform = `translate(${width}px, ${height}px) rotate(180deg)`;
                    } else if (field.rotation === 270) {
                      rotationTransform = `translate(0px, ${width}px) rotate(270deg)`;
                    }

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
                          transform: rotationTransform,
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
                          fontFamily: isCij
                            ? "'Courier New', Courier, monospace"
                            : (tf.fontFace || 'Arial, sans-serif'),
                          fontSize: `${finalFontSize}px`,
                          fontWeight: isCij ? 'bold' : (tf.bold ? 'bold' : 'normal'),
                          fontStyle: tf.italic ? 'italic' : 'normal',
                          lineHeight: 1,
                          letterSpacing: isCij ? '0.04em' : 'normal',
                          display: 'flex',
                          alignItems: 'center',
                          color: isOutOfBounds ? '#dc2626' : undefined
                        }}
                        className="w-full h-full overflow-hidden whitespace-nowrap select-none"
                      >
                        {tf.content}
                      </div>
                    )}


                </div>
              );
            })}
          </div>
        );
      })()}
        </div>
      </div>
    </div>
  );
};
