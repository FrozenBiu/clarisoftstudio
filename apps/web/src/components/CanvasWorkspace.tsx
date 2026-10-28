import React, { useRef } from 'react';
import { CiffDocument, CiffField } from '@claritysoft/ciff-engine';
import { isCijCoder, isTijMultiHeadCoder, CIJ_FORMATS } from '../lib/coderProfiles';
import { useCanvasDrag } from '../hooks/useCanvasDrag';
import { useBarcodeRender } from '../hooks/useBarcodeRender';
import { CanvasRuler } from './canvas/CanvasRuler';
import { CanvasFieldItem } from './canvas/CanvasFieldItem';

import { Clipboard } from 'lucide-react';
import { toast } from 'sonner';
import { isAnyModalOpen } from '../hooks/useModalEscHandler';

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
  onSaveSnapshot?: (customDoc?: CiffDocument) => void;
  onPaste?: () => void;
  canPaste?: boolean;
  onOpenDateCalculations?: () => void;
  onOpenChangeCoderModal?: () => void;
  onOpenFilePropertiesModal?: () => void;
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
  onCursorMove,
  onSaveSnapshot,
  onPaste,
  canPaste = false,
  onOpenDateCalculations,
  onOpenChangeCoderModal,
  onOpenFilePropertiesModal
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const isCij = isCijCoder(doc?.targetPrinter.model);
  const barcodeImages = useBarcodeRender(doc?.fields, isCij);
  const [marquee, setMarquee] = React.useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
    isCtrl: boolean;
  } | null>(null);
  const [contextMenu, setContextMenu] = React.useState<{ x: number; y: number } | null>(null);

  const { startDrag, handleMouseMove, handleMouseUp } = useCanvasDrag({
    containerRef,
    zoom,
    snapToGrid,
    mmToPx: MM_TO_PX,
    doc,
    selectedFieldIds,
    isCij,
    onUpdateField,
    onUpdateFields,
    onCursorMove,
    onSaveSnapshot
  });

  const getCanvasMmCoords = (clientX: number, clientY: number) => {
    if (!containerRef.current) return { x: 0, y: 0 };
    const rect = containerRef.current.getBoundingClientRect();
    const rawX = (clientX - rect.left - 28 + containerRef.current.scrollLeft) / (MM_TO_PX * zoom);
    const rawY = (clientY - rect.top - 28 + containerRef.current.scrollTop) / (MM_TO_PX * zoom);
    return { x: rawX, y: rawY };
  };

  // Lắng nghe sự kiện phím Esc và MouseUp toàn cục để không bao giờ bị kẹt marquee
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAnyModalOpen()) return;
        setMarquee(null);
        setContextMenu(null);
        onSelectField(null);
        if (onSelectMultipleFields) onSelectMultipleFields([]);
      }
    };

    const handleGlobalMouseUp = () => {
      setMarquee(null);
    };

    const handleGlobalClick = () => {
      setContextMenu(null);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('click', handleGlobalClick);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('click', handleGlobalClick);
    };
  }, [onSelectField, onSelectMultipleFields]);

  const handleWorkspaceMouseDown = (e: React.MouseEvent) => {
    if (contextMenu) setContextMenu(null);
    if (e.button !== 0) return; // Only left click
    if (!doc) return; // Tuyệt đối không tạo marquee khi chưa mở bản tin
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

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (e.clientX - rect.left < 28 || e.clientY - rect.top < 28) return;
    setContextMenu({ x: e.clientX, y: e.clientY });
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
    if (marquee) {
      if (doc) {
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
      }
      setMarquee(null);
    }
  };

  const activeSub = doc?.subImages && doc.subImages.length > 1
    ? doc.subImages[doc.activeSubImageIndex ?? 0]
    : null;
  const orientation = (activeSub?.orientation as any) || doc?.targetPrinter.orientation || 0;
  const isRotated90or270 = orientation === 90 || orientation === 270;

  const baseWidthMm = activeSub?.maxImageWidthMm || activeSub?.widthMm || doc?.targetPrinter.maxImageWidthMm || doc?.targetPrinter.printheadWidthMm || 53.33;
  const baseHeightMm = activeSub?.maxImageHeightMm || activeSub?.heightMm || doc?.targetPrinter.maxImageHeightMm || doc?.targetPrinter.printheadHeightMm || 75.0;

  // Khi góc quay là 90 hoặc 270 độ: Hoán đổi Width và Height của vùng làm việc Canvas chuẩn CLARiSOFT
  const effectiveWidthMm = isRotated90or270 ? baseHeightMm : baseWidthMm;
  const effectiveHeightMm = isRotated90or270 ? baseWidthMm : baseHeightMm;

  // Tính toán toạ độ mép phải xa nhất và mép dưới xa nhất của toàn bộ nội dung in
  let maxFieldRightMm = 0;
  let maxFieldBottomMm = 0;
  if (doc?.fields) {
    for (const f of doc.fields) {
      if (f.nonPrinted) continue;
      const isRot = f.rotation === 90 || f.rotation === 270;
      const bw = isRot ? f.heightMm : f.widthMm;
      const bh = isRot ? f.widthMm : f.heightMm;
      const right = f.xMm + bw;
      const bottom = f.yMm + bh;
      if (right > maxFieldRightMm) maxFieldRightMm = right;
      if (bottom > maxFieldBottomMm) maxFieldBottomMm = bottom;
    }
  }

  // Với dòng máy in phun liên tục CIJ: Chiều dài bản tin tự động mở rộng vừa bằng nội dung in nếu dài hơn mặc định
  const finalWidthMm = isCij && !isRotated90or270
    ? Math.max(effectiveWidthMm, maxFieldRightMm)
    : effectiveWidthMm;

  const finalHeightMm = isCij && isRotated90or270
    ? Math.max(effectiveHeightMm, maxFieldBottomMm)
    : effectiveHeightMm;

  const printheadWidthPx = doc ? finalWidthMm * MM_TO_PX * zoom : 0;
  const printheadHeightPx = doc ? finalHeightMm * MM_TO_PX * zoom : 0;

  const isFieldOutOfBounds = (f: CiffField): boolean => {
    if (!doc || f.nonPrinted) return false;
    const tolerance = 0.05;
    const isRotated = f.rotation === 90 || f.rotation === 270;
    const boundW = isRotated ? f.heightMm : f.widthMm;
    const boundH = isRotated ? f.widthMm : f.heightMm;

    // Không được âm toạ độ (vượt qua lề trên hoặc lề trái)
    if (f.xMm < -tolerance || f.yMm < -tolerance) return true;

    if (isCij) {
      // Đối với CIJ, chiều in liên tục (X khi không xoay, Y khi xoay 90/270) tự động mở rộng theo nội dung.
      // Chỉ kiểm tra nghiêm ngặt giới hạn chiều cao ma trận dot (đầu phun)
      if (!isRotated90or270) {
        return f.yMm + boundH > effectiveHeightMm + tolerance;
      } else {
        return f.xMm + boundW > effectiveWidthMm + tolerance;
      }
    }

    // Các dòng máy in khác (DataFlex, TIJ, Large Character) có kích thước vật lý cố định
    return (
      f.xMm + boundW > effectiveWidthMm + tolerance ||
      f.yMm + boundH > effectiveHeightMm + tolerance
    );
  };

  const maxRulerX = doc ? Math.max(300, Math.ceil(finalWidthMm + 100)) : 300;
  const maxRulerY = doc ? Math.max(200, Math.ceil(finalHeightMm + 100)) : 200;

  return (
    <div
      ref={containerRef}
      onMouseDown={handleWorkspaceMouseDown}
      onMouseMove={handleWorkspaceMouseMove}
      onMouseUp={handleWorkspaceMouseUp}
      onContextMenu={handleContextMenu}
      style={{ backgroundColor: screenBgColor }}
      className="flex-1 overflow-auto relative select-none cursor-default min-h-[500px]"
    >
      {/* Top Sticky Bar: Corner (mm) + Horizontal Ruler (X) */}
      <div className="sticky top-0 left-0 z-10 flex h-7 bg-[#f0f0f0] border-b border-slate-400 select-none shadow-sm min-w-max">
        <div className="sticky left-0 z-20 w-7 h-7 min-w-[28px] bg-[#e2e8f0] border-r border-slate-400 flex items-center justify-center text-[10px] font-mono font-bold text-slate-700 shadow-sm">
          mm
        </div>
        <div className="relative h-full w-[2500px]">
          <CanvasRuler orientation="horizontal" maxMm={maxRulerX} zoom={zoom} mmToPx={MM_TO_PX} />
        </div>
      </div>

      {/* Main Body: Vertical Ruler (Y) + Printable Canvas Area */}
      <div className="flex relative min-w-max">
        <div className="sticky left-0 z-10 w-7 min-w-[28px] bg-[#f0f0f0] border-r border-slate-400 shadow-sm select-none">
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
            const isTij = isTijMultiHeadCoder(doc.targetPrinter.model);
            const cijFmt = isCij
              ? CIJ_FORMATS.find((f) => Math.abs(f.heightMm - doc.targetPrinter.printheadHeightMm) < 0.1)
              : null;
            const dotsCount = cijFmt
              ? cijFmt.heightDots
              : isCij
              ? Math.max(5, Math.round(doc.targetPrinter.printheadHeightMm / 0.423))
              : 0;

            // Dòng TIJ (8520/8510): mỗi đầu in cao 12.7mm (1/2 inch)
            const tijHeadHeightMm = 12.7;
            const tijCombinedHeadsCount = isTij
              ? Math.round(doc.targetPrinter.printheadHeightMm / tijHeadHeightMm)
              : 1;

            const isCanvasInverse = !!(doc.targetPrinter.inverse);

            return (
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  top: 0,
                  width: `${printheadWidthPx}px`,
                  height: `${printheadHeightPx}px`,
                  backgroundColor: isCanvasInverse ? '#000000' : '#ffffff',
                  backgroundImage: snapToGrid
                    ? `radial-gradient(circle, ${isCanvasInverse ? '#475569' : '#94a3b8'} 1px, transparent 1px)`
                    : 'none',
                  backgroundSize: `${MM_TO_PX * zoom * 5}px ${MM_TO_PX * zoom * 5}px`
                }}
                className="overflow-visible cursor-crosshair border border-slate-400 shadow-lg relative"
              >
                {/* Orientation & Size Indicator Badge */}
                {orientation !== 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '4px',
                      right: '6px',
                      zIndex: 40,
                      pointerEvents: 'none'
                    }}
                    className="bg-slate-900/80 text-white text-[10px] px-2 py-0.5 rounded shadow select-none flex items-center gap-1.5 font-mono border border-slate-700"
                  >
                    <span className="text-amber-400 font-bold">{orientation}°</span>
                    <span className="text-slate-300">
                      {finalWidthMm.toFixed(2)} x {finalHeightMm.toFixed(2)} mm
                    </span>
                  </div>
                )}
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

                {/* TIJ Multi-Head Combined Boundary Guide Lines (Đường ranh giới đỏ gạch-chấm giữa các đầu in ghép) */}
                {isTij && tijCombinedHeadsCount > 1 && (
                  <div className="absolute inset-0 pointer-events-none z-10 overflow-hidden select-none">
                    {Array.from({ length: tijCombinedHeadsCount - 1 }).map((_, idx) => {
                      const boundaryYMm = (idx + 1) * tijHeadHeightMm;
                      const topPx = boundaryYMm * MM_TO_PX * zoom;
                      return (
                        <div
                          key={idx}
                          className="absolute left-0 w-full"
                          style={{ top: `${topPx}px` }}
                        >
                          <svg className="w-full h-[2px] overflow-visible block">
                            <line
                              x1="0"
                              y1="1"
                              x2="100%"
                              y2="1"
                              stroke="#ef4444"
                              strokeWidth="1.5"
                              strokeDasharray="16 4 3 4"
                            />
                          </svg>
                        </div>
                      );
                    })}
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
                    isCanvasInverse={isCanvasInverse}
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

      {/* Floating Context Menu chuẩn CLARiSOFT */}
      {contextMenu && (
        <div
          style={{
            position: 'fixed',
            left: `${contextMenu.x}px`,
            top: `${contextMenu.y}px`,
            zIndex: 100
          }}
          className="bg-white border border-slate-300 rounded shadow-xl py-1 w-52 text-[12px] text-slate-800 font-sans select-none"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={() => {
              if (canPaste && onPaste) onPaste();
              setContextMenu(null);
            }}
            disabled={!canPaste}
            className="w-full px-3 py-1.5 flex items-center gap-2 hover:bg-blue-600 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-800 disabled:cursor-not-allowed text-left"
          >
            <Clipboard className="w-3.5 h-3.5 text-slate-500" />
            <span>Paste</span>
          </button>
          <div className="h-px bg-slate-200 my-1" />
          <button
            onClick={() => {
              if (!doc) return;
              if (onOpenDateCalculations) onOpenDateCalculations();
              setContextMenu(null);
            }}
            disabled={!doc}
            className="w-full px-3 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-800 disabled:cursor-not-allowed text-left"
          >
            Date Calculations...
          </button>
          <button
            onClick={() => {
              if (!doc) return;
              toast.info('Data Sources: Quản lý nguồn dữ liệu người dùng / máy in');
              setContextMenu(null);
            }}
            disabled={!doc}
            className="w-full px-3 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-800 disabled:cursor-not-allowed text-left"
          >
            Data Sources...
          </button>
          <button
            onClick={() => {
              if (!doc) return;
              if (onOpenChangeCoderModal) onOpenChangeCoderModal();
              setContextMenu(null);
            }}
            disabled={!doc}
            className="w-full px-3 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-800 disabled:cursor-not-allowed text-left"
          >
            Select Coder...
          </button>
          <button
            onClick={() => {
              if (!doc) return;
              if (onOpenFilePropertiesModal) onOpenFilePropertiesModal();
              setContextMenu(null);
            }}
            disabled={!doc}
            className="w-full px-3 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-slate-800 disabled:cursor-not-allowed text-left font-medium"
          >
            Properties...
          </button>
          <div className="h-px bg-slate-200 my-1" />
          <div className="px-3 py-1 text-slate-400 cursor-not-allowed select-none">
            Problem Details
          </div>
        </div>
      )}
    </div>
  );
};
