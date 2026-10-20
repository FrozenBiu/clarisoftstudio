import React, { useRef, useState, useEffect } from 'react';
import { CiffDocument, CiffField, TextField, BarcodeField, GraphicField } from '@claritysoft/ciff-engine';
import { renderBarcodeDataUrl } from '../lib/barcode-renderer';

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
      const rawX = (e.clientX - rect.left - 28) / (MM_TO_PX * zoom);
      const rawY = (e.clientY - rect.top - 28) / (MM_TO_PX * zoom);
      const curX = Math.max(0, Math.round(rawX));
      const curY = Math.max(0, Math.round(rawY));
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
        newX = Math.max(0, Math.min(doc.targetPrinter.printheadWidthMm, Number(newX.toFixed(2))));
        newY = Math.max(0, Math.min(doc.targetPrinter.printheadHeightMm, Number(newY.toFixed(2))));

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
    // Ruler length covers entire scrollable canvas width (e.g. 300mm)
    const maxMm = doc ? Math.max(300, Math.ceil(doc.targetPrinter.printheadWidthMm + 100)) : 300;
    for (let mm = 0; mm <= maxMm; mm += 5) {
      const left = mm * MM_TO_PX * zoom;
      ticks.push(
        <div key={mm} className="absolute top-0 flex flex-col items-center" style={{ left: `${left}px` }}>
          <div className={`w-px bg-slate-400 ${mm % 10 === 0 ? 'h-3 bg-slate-800' : 'h-1.5'}`} />
          {mm % 10 === 0 && <span className="text-[11px] text-slate-800 font-mono mt-0.5 leading-none">{mm}</span>}
        </div>
      );
    }
    return ticks;
  };

  const renderRulerY = () => {
    const ticks = [];
    const maxMm = doc ? Math.max(200, Math.ceil(doc.targetPrinter.printheadHeightMm + 100)) : 200;
    for (let mm = 0; mm <= maxMm; mm += 5) {
      const top = mm * MM_TO_PX * zoom;
      ticks.push(
        <div key={mm} className="absolute left-0 flex items-center" style={{ top: `${top}px` }}>
          <div className={`h-px bg-slate-400 ${mm % 10 === 0 ? 'w-3 bg-slate-800' : 'w-1.5'}`} />
          {mm % 10 === 0 && <span className="text-[11px] text-slate-800 font-mono ml-0.5 leading-none">{mm}</span>}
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
      {/* Top Ruler (Horizontal) */}
      <div className="sticky top-0 left-0 right-0 h-7 bg-[#f0f0f0] border-b border-slate-400 z-20 flex pl-7 shadow-sm">
        <div className="relative h-full w-[2500px]">{renderRulerX()}</div>
      </div>

      {/* Left Ruler (Vertical) */}
      <div className="sticky left-0 top-0 bottom-0 w-7 bg-[#f0f0f0] border-r border-slate-400 z-10 flex flex-col pt-0 shadow-sm float-left">
        <div className="relative w-full h-[2500px]">{renderRulerY()}</div>
      </div>

      {/* Ruler Corner Indicator (mm) */}
      <div className="fixed top-[88px] left-[110px] w-7 h-7 bg-[#e2e8f0] border-r border-b border-slate-400 z-30 flex items-center justify-center text-[10px] font-mono font-bold text-slate-700 shadow-sm">
        mm
      </div>

      {/* Printable Canvas (White Box matching screenshots 1, 3, 7_1) */}
      {doc && (
        <div className="p-0 m-0">
          <div
            style={{
              width: `${printheadWidthPx}px`,
              height: `${printheadHeightPx}px`,
              backgroundImage: snapToGrid
                ? `radial-gradient(circle, #94a3b8 1px, transparent 1px)`
                : 'none',
              backgroundSize: `${MM_TO_PX * zoom * 5}px ${MM_TO_PX * zoom * 5}px`
            }}
            className="relative overflow-visible cursor-crosshair bg-white border border-slate-400 shadow-lg ml-0 mt-0"
          >
            {doc.fields.map(field => {
              const isSelected = field.id === selectedFieldId;
              const left = field.xMm * MM_TO_PX * zoom;
              const top = field.yMm * MM_TO_PX * zoom;
              const width = field.widthMm * MM_TO_PX * zoom;
              const height = field.heightMm * MM_TO_PX * zoom;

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
                    field.inverse ? 'bg-slate-900 text-white p-0.5' : 'text-slate-900'
                  } ${
                    isSelected
                      ? 'outline outline-1 outline-blue-600 outline-dashed z-20'
                      : 'hover:outline hover:outline-1 hover:outline-slate-400'
                  }`}
                >
                  {/* Content Rendering */}
                  {field.type === 'BARCODE' ? (
                    <div className="w-full h-full flex flex-col items-center justify-center p-0.5">
                      {barcodeImages[field.id] ? (
                        <img
                          src={barcodeImages[field.id]}
                          alt={field.name}
                          className="w-full h-full object-contain pointer-events-none"
                        />
                      ) : (
                        <div className="w-full h-full bg-slate-100 flex items-center justify-center text-[12px] font-mono">
                          {(field as BarcodeField).dataContent}
                        </div>
                      )}
                    </div>
                  ) : field.type === 'GRAPHIC' ? (
                    <div className="w-full h-full">
                      {(field as GraphicField).shape === 'LINE' ? (
                        <div
                          className="w-full bg-slate-900"
                          style={{ height: `${(field as GraphicField).lineWidthDots || 2}px` }}
                        />
                      ) : (
                        <div
                          className="w-full h-full border-slate-900"
                          style={{ borderWidth: `${(field as GraphicField).lineWidthDots || 2}px` }}
                        />
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        fontFamily: (field as TextField).fontFace || 'Arial',
                        fontSize: `${Math.max(12, ((field as TextField).fontSizeDots / 2.3) * zoom)}px`, // increased font size dots by 2 units
                        fontWeight: (field as TextField).bold ? 'bold' : 'normal',
                        fontStyle: (field as TextField).italic ? 'italic' : 'normal',
                        lineHeight: '1.1'
                      }}
                      className="w-full h-full overflow-hidden whitespace-nowrap"
                    >
                      {(field as TextField).content}
                    </div>
                  )}

                  {/* 8 Blue Selection Handles (Matching Screenshot 7_1 & 6_2) */}
                  {isSelected && (
                    <>
                      {/* Top-Left */}
                      <div className="absolute -top-1 -left-1 w-2.5 h-2.5 bg-blue-600 border border-white cursor-nw-resize" />
                      {/* Top-Middle */}
                      <div className="absolute -top-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-blue-600 border border-white cursor-n-resize" />
                      {/* Top-Right */}
                      <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-600 border border-white cursor-ne-resize" />
                      {/* Middle-Left */}
                      <div className="absolute top-1/2 -left-1 -translate-y-1/2 w-2.5 h-2.5 bg-blue-600 border border-white cursor-w-resize" />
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
                        className="absolute top-1/2 -right-1 -translate-y-1/2 w-2.5 h-2.5 bg-blue-600 border border-white cursor-e-resize"
                      />
                      {/* Bottom-Left */}
                      <div className="absolute -bottom-1 -left-1 w-2.5 h-2.5 bg-blue-600 border border-white cursor-sw-resize" />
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
                        className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-blue-600 border border-white cursor-s-resize"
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
                        className="absolute -bottom-1 -right-1 w-2.5 h-2.5 bg-blue-600 border border-white cursor-se-resize shadow"
                      />
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
