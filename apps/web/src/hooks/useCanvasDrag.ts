import { useState, RefObject } from 'react';
import { CiffDocument, CiffField } from '@claritysoft/ciff-engine';
import { DragStartInfo } from '../types/canvas';

interface UseCanvasDragOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  zoom: number;
  snapToGrid: boolean;
  mmToPx: number;
  doc: CiffDocument | null;
  selectedFieldIds: string[];
  onUpdateField: (field: CiffField, recordHistory?: boolean) => void;
  onUpdateFields?: (fields: CiffField[], recordHistory?: boolean) => void;
  onCursorMove?: (xMm: number, yMm: number) => void;
  onSaveSnapshot?: (customDoc?: CiffDocument) => void;
}

export function useCanvasDrag({
  containerRef,
  zoom,
  snapToGrid,
  mmToPx,
  doc,
  selectedFieldIds,
  onUpdateField,
  onUpdateFields,
  onCursorMove,
  onSaveSnapshot
}: UseCanvasDragOptions) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragStart, setDragStart] = useState<DragStartInfo | null>(null);
  const initialDocRef = useState<{ doc: CiffDocument | null }>({ doc: null })[0];

  const startDrag = (field: CiffField, clientX: number, clientY: number) => {
    setDraggingId(field.id);
    if (!doc) return;

    initialDocRef.doc = JSON.parse(JSON.stringify(doc));

    // Nếu trường đang kéo thuộc danh sách được chọn -> kéo toàn bộ nhóm được chọn
    const isSelectedGroup = selectedFieldIds.includes(field.id);
    const targetFields = isSelectedGroup
      ? doc.fields.filter((f) => selectedFieldIds.includes(f.id))
      : [field];

    setDragStart({
      x: clientX,
      y: clientY,
      items: targetFields.map((f) => ({
        id: f.id,
        origX: f.xMm,
        origY: f.yMm
      }))
    });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const container = containerRef.current;
    if (container) {
      const rect = container.getBoundingClientRect();
      const rawX = (e.clientX - rect.left - 28 + container.scrollLeft) / (mmToPx * zoom);
      const rawY = (e.clientY - rect.top - 28 + container.scrollTop) / (mmToPx * zoom);
      const curX = Math.round(rawX);
      const curY = Math.round(rawY);
      onCursorMove?.(curX, curY);
    }

    if (draggingId && dragStart && doc) {
      let deltaX = (e.clientX - dragStart.x) / (mmToPx * zoom);
      let deltaY = (e.clientY - dragStart.y) / (mmToPx * zoom);

      if (snapToGrid) {
        deltaX = Math.round(deltaX * 2) / 2; // Snap 0.5mm
        deltaY = Math.round(deltaY * 2) / 2;
      }

      const updated = dragStart.items
        .map((item) => {
          const f = doc.fields.find((field) => field.id === item.id);
          if (!f) return null;
          const newX = Number((item.origX + deltaX).toFixed(2));
          const newY = Number((item.origY + deltaY).toFixed(2));
          return { ...f, xMm: newX, yMm: newY };
        })
        .filter((f): f is CiffField => !!f);

      if (updated.length > 0) {
        if (onUpdateFields && updated.length > 1) {
          onUpdateFields(updated, false);
        } else {
          updated.forEach((f) => onUpdateField(f, false));
        }
      }
    }
  };

  const handleMouseUp = () => {
    if (draggingId && dragStart && initialDocRef.doc) {
      // Kiểm tra xem có trường nào thay đổi toạ độ thực tế so với ban đầu
      const hasMoved = dragStart.items.some((item) => {
        const cur = doc?.fields.find((f) => f.id === item.id);
        return cur && (cur.xMm !== item.origX || cur.yMm !== item.origY);
      });
      if (hasMoved && onSaveSnapshot) {
        onSaveSnapshot(initialDocRef.doc);
      }
    }
    initialDocRef.doc = null;
    setDraggingId(null);
    setDragStart(null);
  };

  return {
    draggingId,
    startDrag,
    handleMouseMove,
    handleMouseUp
  };
}
