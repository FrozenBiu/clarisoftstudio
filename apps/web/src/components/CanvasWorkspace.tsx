import React, { useRef } from 'react';
import { CiffDocument, CiffField } from '@claritysoft/ciff-engine';
import { isCijCoder, CIJ_FORMATS } from '../lib/coderProfiles';
import { useCanvasDrag } from '../hooks/useCanvasDrag';
import { useBarcodeRender } from '../hooks/useBarcodeRender';
import { CanvasRuler } from './canvas/CanvasRuler';
import { CanvasFieldItem } from './canvas/CanvasFieldItem';

interface CanvasWorkspaceProps {
  document: CiffDocument | null;
  selectedFieldId: string | null;
  selectedFieldIds?: string[];
  onSelectField: (id: string | null) => void;
  onToggleSelectField?: (id: string) => void;
  onSelectMultipleFields?: (ids: string[]) => void;
  onUpdateField: (updated: CiffField) => void;
  onUpdateFields?: (updatedList: CiffField[]) => void;
  onDoubleClickField: (field: CiffField) => void;
  zoom: number;
  snapToGrid: boolean;
  screenBgColor?: string;
  onCursorMove?: (xMm: number, yMm: number) => void;
}

const MM_TO_PX = 6.0;

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  document: doc,
  selectedFieldId,
  selectedFieldIds = [],
  onSelectField,
  onToggleSelectField,
  onSelectMultipleFields,
  onUpdateField,
  onUpdateFields,
  onDoubleClickField,
  zoom,
  snapToGrid,
  screenBgColor = '#f39200',
  onCursorMove
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const barcodeImages = useBarcodeRender(doc?.fields);
  const [marquee, setMarquee] = React.useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    isCtrl: boolean;
  } | null>(null);

  const { startDrag, handleMouseMove, handleMouseUp } = useCanvasDrag({
    containerRef,
    zoom,
    snapToGrid,
    mmToPx: MM_TO_PX,
    doc,
    selectedFieldIds,
    onUpdateField,
    onUpdateFields,
    onCursorMove
  });

  const getCanvasMmCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const rawX = (clientX - rect.left - 28 + containerRef.current.scrollLeft) / (MM_TO_PX * zoom);
    const rawY = (clientY - rect.top - 28 + containerRef.current.scrollTop) / (MM_TO_PX * zoom);
    return { x: rawX, y: rawY };
  };

  const handleWorkspaceMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left click
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    // Ignore clicks on sticky rulers
    if (e.clientX - rect.left < 28 || e.clientY - rect.top < 28) return;

    const coords = getCanvasMmCoords(e.clientX, e.clientY);
    setMarquee({
      startX: coords.x,
      startY: coords.y,
      currentX: coords.x,
      currentY: coords.y,
      isCtrl: e.ctrlKey || e.metaKey
    });
  };

  const handleWorkspaceMouseMove = (e: React.MouseEvent) => {
    handleMouseMove(e);
    if (marquee) {
      const coords = getCanvasMmCoords(e.clientX, e.clientY);
      setMarquee((prev) => (prev ? { ...prev, currentX: coords.x, currentY: coords.y } : null));
    }
  };

  const handleWorkspaceMouseUp = () => {
    handleMouseUp();
    if (marquee && doc) {
      const boxLeft = Math.min(marquee.startX, marquee.currentX);
      const boxRight = Math.max(marquee.startX, marquee.currentX);
      const boxTop = Math.min(marquee.startY, marquee.currentY);
      const boxBottom = Math.max(marquee.startY, marquee.currentY);

      const widthMm = boxRight - boxLeft;
      const heightMm = boxBottom - boxTop;

      // If dragged more than 0.5mm, it's a marquee selection
      if (widthMm > 0.5 || heightMm > 0.5) {
        const intersecting = doc.fields.filter((f) => {
          const isRot = f.rotation === 90 || f.rotation === 270;
          const fW = isRot ? f.heightMm : f.widthMm;
          const fH = isRot ? f.widthMm : f.heightMm;
          const fLeft = f.xMm;
          const fRight = f.xMm + fW;
          const fTop = f.yMm;
          const fBottom = f.yMm + fH;

          return !(
            fRight < boxLeft ||
            fLeft > boxRight ||
            fBottom < boxTop ||
            fTop > boxBottom
          );
        });

        const intersectingIds = intersecting.map((f) => f.id);

        if (marquee.isCtrl) {
          const existingSet = new Set(selectedFieldIds);
          const newIds = [...selectedFieldIds];
          intersectingIds.forEach((id) => {
            if (!existingSet.has(id)) {
              newIds.push(id);
              existingSet.add(id);
            }
          });
          if (onSelectMultipleFields) {
            onSelectMultipleFields(newIds);
          }
        } else {
          if (intersectingIds.length > 0) {
            if (onSelectMultipleFields) {
              onSelectMultipleFields(intersectingIds);
            } else {
              onSelectField(intersectingIds[0]);
            }
          } else {
            onSelectField(null);
          }
        }
      } else {
        // Simple click on empty canvas
        if (!marquee.isCtrl) {
          onSelectField(null);
        }
      }
      setMarquee(null);
    }
  };

  const printheadWidthPx = doc ? doc.targetPrinter.printheadWidthMm * MM_TO_PX * zoom : 0;
  const printheadHeightPx = doc ? doc.targetPrinter.printheadHeightMm * MM_TO_PX * zoom : 0;

  const isFieldOutOfBounds = (f: CiffField): boolean => {
    if (!doc || f.nonPrinted) return false;
    const maxW = doc.targetPrinter.printheadWidthMm;
    const maxH = doc.targetPrinter.printheadHeightMm;
    const tolerance = 0.05;
    const isRotated = f.rotation === 90 || f.rotation === 270;
    const boundW = isRotated ? f.heightMm : f.widthMm;
    const boundH = isRotated ? f.widthMm : f.heightMm;
    return (
      f.xMm < -tolerance ||
      f.yMm < -tolerance ||
      f.xMm + boundW > maxW + tolerance ||
      f.yMm + boundH > maxH + tolerance
    );
  };

  const maxRulerX = doc ? Math.max(300, Math.ceil(doc.targetPrinter.printheadWidthMm + 100)) : 300;
  const maxRulerY = doc ? Math.max(200, Math.ceil(doc.targetPrinter.printheadHeightMm + 100)) : 200;

  return (
    <div
      ref={containerRef}
      onMouseDown={handleWorkspaceMouseDown}
      onMouseMove={handleWorkspaceMouseMove}
      onMouseUp={handleWorkspaceMouseUp}
      style={{ backgroundColor: screenBgColor }}
      className="flex-1 overflow-auto relative select-none cursor-default min-h-[500px]"
    >
      {/* Top Sticky Bar: Corner (mm) + Horizontal Ruler (X) */}
      <div className="sticky top-0 left-0 z-30 flex h-7 bg-[#f0f0f0] border-b border-slate-400 select-none shadow-sm min-w-max">
        <div className="sticky left-0 z-40 w-7 h-7 min-w-[28px] bg-[#e2e8f0] border-r border-slate-400 flex items-center justify-center text-[10px] font-mono font-bold text-slate-700 shadow-sm">
          mm
        </div>
        <div className="relative h-full w-[2500px]">
          <CanvasRuler orientation="horizontal" maxMm={maxRulerX} zoom={zoom} mmToPx={MM_TO_PX} />
        </div>
      </div>

      {/* Main Body: Vertical Ruler (Y) + Printable Canvas Area */}
      <div className="flex relative min-w-max">
        <div className="sticky left-0 z-20 w-7 min-w-[28px] bg-[#f0f0f0] border-r border-slate-400 shadow-sm select-none">
          <div className="relative w-full h-[2500px]">
            <CanvasRuler orientation="vertical" maxMm={maxRulerY} zoom={zoom} mmToPx={MM_TO_PX} />
          </div>
        </div>

        {/* Printable Canvas Workspace */}
        <div className="relative p-0 m-0" style={{ width: '2500px', height: '2500px' }}>
          {/* Marquee Selection Rectangle */}
          {marquee && (() => {
            const boxLeft = Math.min(marquee.startX, marquee.currentX);
            const boxRight = Math.max(marquee.startX, marquee.currentX);
            const boxTop = Math.min(marquee.startY, marquee.currentY);
            const boxBottom = Math.max(marquee.startY, marquee.currentY);

            const leftPx = boxLeft * MM_TO_PX * zoom;
            const topPx = boxTop * MM_TO_PX * zoom;
            const widthPx = (boxRight - boxLeft) * MM_TO_PX * zoom;
            const heightPx = (boxBottom - boxTop) * MM_TO_PX * zoom;

            return (
              <div
                style={{
                  position: 'absolute',
                  left: `${leftPx}px`,
                  top: `${topPx}px`,
                  width: `${widthPx}px`,
                  height: `${heightPx}px`,
                  zIndex: 50,
                  pointerEvents: 'none'
                }}
                className="border border-blue-600 border-dashed bg-blue-500/15"
              />
            );
          })()}

          {doc && (() => {
            const isCij = isCijCoder(doc.targetPrinter.model);
            const cijFmt = isCij
              ? CIJ_FORMATS.find((f) => Math.abs(f.heightMm - doc.targetPrinter.printheadHeightMm) < 0.1)
              : null;
            const dotsCount = cijFmt
              ? cijFmt.heightDots
              : isCij
              ? Math.max(5, Math.round(doc.targetPrinter.printheadHeightMm / 0.423))
              : 0;

            return (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: `${printheadWidthPx}px`,
                  height: `${printheadHeightPx}px`,
                  backgroundImage: snapToGrid
                    ? 'radial-gradient(circle, #94a3b8 1px, transparent 1px)'
                    : 'none',
                  backgroundSize: `${MM_TO_PX * zoom * 5}px ${MM_TO_PX * zoom * 5}px`
                }}
                className="overflow-visible cursor-crosshair bg-white border border-slate-400 shadow-lg"
              >
                {/* CIJ Dot Matrix Guide Lines */}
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

                {doc.fields.map((field) => (
                  <CanvasFieldItem
                    key={field.id}
                    field={field}
                    isSelected={selectedFieldIds.includes(field.id)}
                    isPrimary={selectedFieldIds.length <= 1 || selectedFieldIds[0] === field.id}
                    isOutOfBounds={isFieldOutOfBounds(field)}
                    zoom={zoom}
                    mmToPx={MM_TO_PX}
                    isCij={isCij}
                    barcodeImage={barcodeImages[field.id]}
                    customCalculations={doc.jobMetadata.dateCalculations || []}
                    onSelect={(id, isMulti) => {
                      if (isMulti && onToggleSelectField) {
                        onToggleSelectField(id);
                      } else {
                        onSelectField(id);
                      }
                    }}
                    onDoubleClick={onDoubleClickField}
                    onStartDrag={startDrag}
                  />
                ))}
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};
