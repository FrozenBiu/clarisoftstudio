import { create } from 'zustand';
import { CiffDocument, CiffField } from '@claritysoft/ciff-engine';
import { toast } from 'sonner';
import { StudioState, AlignmentType, ModalVisibilityState, CursorCoords } from '../types/studio';
import { CoderProfile } from '../lib/coderProfiles';
import { generateNextFieldName, syncAllMergeFields } from '../lib/fieldUtils';

export const useStudioStore = create<StudioState>((set, get) => ({
  document: null,
  selectedFieldId: null,
  selectedFieldIds: [],
  clipboard: [],
  zoom: 2.0,
  snapToGrid: true,
  screenBgColor: '#f39200',
  cursorCoords: { x: 0, y: 0 },
  showToolbar: true,
  modals: {
    isSelectCoderOpen: false,
    isDownloadOpen: false,
    isOptionsOpen: false,
    isPropertiesOpen: false
  },

  setDocument: (doc) => {
    if (!doc) {
      set({ document: null, selectedFieldId: null, selectedFieldIds: [] });
      return;
    }
    const synced = syncAllMergeFields(doc.fields, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      }
    });
  },
  setSelectedFieldId: (id) =>
    set({
      selectedFieldId: id,
      selectedFieldIds: id ? [id] : []
    }),
  setSelectedFieldIds: (ids) =>
    set({
      selectedFieldIds: ids,
      selectedFieldId: ids.length > 0 ? ids[0] : null
    }),
  toggleSelectFieldId: (id) => {
    const { selectedFieldIds } = get();
    if (selectedFieldIds.includes(id)) {
      const next = selectedFieldIds.filter((fId) => fId !== id);
      set({
        selectedFieldIds: next,
        selectedFieldId: next.length > 0 ? next[0] : null
      });
    } else {
      const next = [...selectedFieldIds, id];
      set({
        selectedFieldIds: next,
        selectedFieldId: next[0]
      });
    }
  },
  setZoom: (zoom) => set({ zoom }),
  setSnapToGrid: (snap) => set({ snapToGrid: snap }),
  setScreenBgColor: (color) => set({ screenBgColor: color }),
  setCursorCoords: (coords) => set({ cursorCoords: coords }),
  setShowToolbar: (show) => set({ showToolbar: show }),

  setModalOpen: (modal, isOpen) =>
    set((state) => ({
      modals: {
        ...state.modals,
        [modal]: isOpen
      }
    })),

  addField: (field: CiffField) => {
    const { document: doc } = get();
    if (!doc) {
      toast.info('Vui lòng tạo mới (Ctrl+N) hoặc mở bản tin trước.');
      return;
    }
    const synced = syncAllMergeFields([...doc.fields, field], doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      },
      selectedFieldId: field.id
    });
    toast.success(`Đã thêm: ${field.name}`);
  },

  updateField: (updated: CiffField) => {
    const { document: doc } = get();
    if (!doc) return;
    const mapped = doc.fields.map((f) => (f.id === updated.id ? updated : f));
    const synced = syncAllMergeFields(mapped, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      }
    });
  },

  updateFields: (updatedList: CiffField[]) => {
    const { document: doc } = get();
    if (!doc) return;
    const updateMap = new Map(updatedList.map((f) => [f.id, f]));
    const mapped = doc.fields.map((f) => updateMap.get(f.id) || f);
    const synced = syncAllMergeFields(mapped, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      }
    });
  },

  deleteSelectedField: () => {
    const { document: doc, selectedFieldIds } = get();
    if (!doc || selectedFieldIds.length === 0) return;
    const deleteSet = new Set(selectedFieldIds);
    set({
      document: {
        ...doc,
        fields: doc.fields.filter((f) => !deleteSet.has(f.id))
      },
      selectedFieldId: null,
      selectedFieldIds: []
    });
    toast.info(`Đã xóa ${selectedFieldIds.length} phần tử`);
  },

  duplicateSelectedField: () => {
    const { document: doc, selectedFieldIds } = get();
    if (!doc || selectedFieldIds.length === 0) return;
    const targets = doc.fields.filter((f) => selectedFieldIds.includes(f.id));

    const accumulatedFields = [...doc.fields];
    const duplicatedFields: CiffField[] = [];

    targets.forEach((target, idx) => {
      const newName = generateNextFieldName(accumulatedFields);
      const newId = `${target.type.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${idx}`;
      const duplicated: CiffField = JSON.parse(JSON.stringify(target));
      duplicated.id = newId;
      duplicated.name = newName;
      duplicated.xMm = Number((target.xMm + 2.0).toFixed(2));
      duplicated.yMm = Number((target.yMm + 2.0).toFixed(2));

      accumulatedFields.push(duplicated);
      duplicatedFields.push(duplicated);
    });

    const synced = syncAllMergeFields(accumulatedFields, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      },
      selectedFieldIds: duplicatedFields.map((f) => f.id),
      selectedFieldId: duplicatedFields.length > 0 ? duplicatedFields[0].id : null
    });
    toast.success(`Đã nhân bản ${duplicatedFields.length} trường`);
  },

  copySelectedFields: () => {
    const { document: doc, selectedFieldIds } = get();
    if (!doc || selectedFieldIds.length === 0) return;
    const targets = doc.fields.filter((f) => selectedFieldIds.includes(f.id));
    const cloned = JSON.parse(JSON.stringify(targets)) as CiffField[];
    set({ clipboard: cloned });
    toast.info(`Đã sao chép ${cloned.length} trường`);
  },

  cutSelectedFields: () => {
    const { document: doc, selectedFieldIds } = get();
    if (!doc || selectedFieldIds.length === 0) return;
    const targets = doc.fields.filter((f) => selectedFieldIds.includes(f.id));
    const cloned = JSON.parse(JSON.stringify(targets)) as CiffField[];
    const deleteSet = new Set(selectedFieldIds);
    set({
      clipboard: cloned,
      document: {
        ...doc,
        fields: doc.fields.filter((f) => !deleteSet.has(f.id))
      },
      selectedFieldId: null,
      selectedFieldIds: []
    });
    toast.info(`Đã cắt ${cloned.length} trường`);
  },

  pasteFields: () => {
    const { document: doc, clipboard } = get();
    if (!doc || clipboard.length === 0) return;

    const accumulatedFields = [...doc.fields];
    const pastedFields: CiffField[] = [];

    clipboard.forEach((source, idx) => {
      const newName = generateNextFieldName(accumulatedFields);
      const newId = `${source.type.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}_${idx}`;

      const cloned: CiffField = JSON.parse(JSON.stringify(source));
      cloned.id = newId;
      cloned.name = newName;
      cloned.xMm = Number((source.xMm + 2.0).toFixed(2));
      cloned.yMm = Number((source.yMm + 2.0).toFixed(2));

      accumulatedFields.push(cloned);
      pastedFields.push(cloned);
    });

    const synced = syncAllMergeFields(accumulatedFields, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      },
      selectedFieldIds: pastedFields.map((f) => f.id),
      selectedFieldId: pastedFields.length > 0 ? pastedFields[0].id : null
    });
    toast.success(`Đã dán ${pastedFields.length} trường`);
  },

  alignSelectedField: (align: AlignmentType) => {
    const { document: doc, selectedFieldIds } = get();
    if (!doc || selectedFieldIds.length < 2) return;

    const refId = selectedFieldIds[0];
    const refField = doc.fields.find((f) => f.id === refId);
    if (!refField) return;

    const isRefRot = refField.rotation === 90 || refField.rotation === 270;
    const refW = isRefRot ? refField.heightMm : refField.widthMm;
    const refH = isRefRot ? refField.widthMm : refField.heightMm;
    const refLeft = refField.xMm;
    const refRight = refField.xMm + refW;
    const refCenterX = refField.xMm + refW / 2;
    const refTop = refField.yMm;
    const refBottom = refField.yMm + refH;
    const refCenterY = refField.yMm + refH / 2;

    const targetIds = new Set(selectedFieldIds.slice(1));

    const updated = doc.fields.map((f) => {
      if (!targetIds.has(f.id)) return f;
      const isRot = f.rotation === 90 || f.rotation === 270;
      const fW = isRot ? f.heightMm : f.widthMm;
      const fH = isRot ? f.widthMm : f.heightMm;

      let newX = f.xMm;
      let newY = f.yMm;

      switch (align) {
        case 'left':
          newX = refLeft;
          break;
        case 'center': // Giữa tâm theo chiều ngang
          newX = Number((refCenterX - fW / 2).toFixed(2));
          break;
        case 'right':
          newX = Number((refRight - fW).toFixed(2));
          break;
        case 'top':
          newY = refTop;
          break;
        case 'middle': // Giữa tâm theo chiều dọc
          newY = Number((refCenterY - fH / 2).toFixed(2));
          break;
        case 'bottom':
          newY = Number((refBottom - fH).toFixed(2));
          break;
      }

      return { ...f, xMm: newX, yMm: newY };
    });

    const synced = syncAllMergeFields(updated, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      }
    });
    toast.success(`Đã căn gióng theo trường chuẩn: ${refField.name}`);
  },

  spaceSelectedFields: (direction: 'horizontal' | 'vertical', spacingMm: number) => {
    const { document: doc, selectedFieldIds } = get();
    if (!doc || selectedFieldIds.length < 2) return;

    const refId = selectedFieldIds[0];
    const refField = doc.fields.find((f) => f.id === refId);
    if (!refField) return;

    const selectedFields = selectedFieldIds
      .map((id) => doc.fields.find((f) => f.id === id))
      .filter((f): f is CiffField => !!f);

    const positions = new Map<string, { xMm: number; yMm: number }>();

    if (direction === 'horizontal') {
      // Sắp xếp các trường từ trái qua phải theo X
      const sorted = [...selectedFields].sort((a, b) => a.xMm - b.xMm);
      const refIdx = sorted.findIndex((f) => f.id === refId);

      // Trường chuẩn giữ nguyên toạ độ X
      positions.set(refId, { xMm: refField.xMm, yMm: refField.yMm });

      // Căn các trường bên phải trường chuẩn
      for (let i = refIdx + 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const prevPos = positions.get(prev.id) || { xMm: prev.xMm, yMm: prev.yMm };
        const prevRot = prev.rotation === 90 || prev.rotation === 270;
        const prevW = prevRot ? prev.heightMm : prev.widthMm;
        const newX = Number((prevPos.xMm + prevW + spacingMm).toFixed(2));
        positions.set(sorted[i].id, { xMm: newX, yMm: sorted[i].yMm });
      }

      // Căn các trường bên trái trường chuẩn
      for (let i = refIdx - 1; i >= 0; i--) {
        const next = sorted[i + 1];
        const nextPos = positions.get(next.id) || { xMm: next.xMm, yMm: next.yMm };
        const curr = sorted[i];
        const currRot = curr.rotation === 90 || curr.rotation === 270;
        const currW = currRot ? curr.heightMm : curr.widthMm;
        const newX = Number((nextPos.xMm - spacingMm - currW).toFixed(2));
        positions.set(curr.id, { xMm: newX, yMm: curr.yMm });
      }
    } else {
      // Sắp xếp các trường từ trên xuống dưới theo Y
      const sorted = [...selectedFields].sort((a, b) => a.yMm - b.yMm);
      const refIdx = sorted.findIndex((f) => f.id === refId);

      // Trường chuẩn giữ nguyên toạ độ Y
      positions.set(refId, { xMm: refField.xMm, yMm: refField.yMm });

      // Căn các trường bên dưới trường chuẩn
      for (let i = refIdx + 1; i < sorted.length; i++) {
        const prev = sorted[i - 1];
        const prevPos = positions.get(prev.id) || { xMm: prev.xMm, yMm: prev.yMm };
        const prevRot = prev.rotation === 90 || prev.rotation === 270;
        const prevH = prevRot ? prev.widthMm : prev.heightMm;
        const newY = Number((prevPos.yMm + prevH + spacingMm).toFixed(2));
        positions.set(sorted[i].id, { xMm: sorted[i].xMm, yMm: newY });
      }

      // Căn các trường bên trên trường chuẩn
      for (let i = refIdx - 1; i >= 0; i--) {
        const next = sorted[i + 1];
        const nextPos = positions.get(next.id) || { xMm: next.xMm, yMm: next.yMm };
        const curr = sorted[i];
        const currRot = curr.rotation === 90 || curr.rotation === 270;
        const currH = currRot ? curr.widthMm : curr.heightMm;
        const newY = Number((nextPos.yMm - spacingMm - currH).toFixed(2));
        positions.set(curr.id, { xMm: curr.xMm, yMm: newY });
      }
    }

    const updated = doc.fields.map((f) => {
      const pos = positions.get(f.id);
      if (pos) {
        return { ...f, xMm: pos.xMm, yMm: pos.yMm };
      }
      return f;
    });

    const synced = syncAllMergeFields(updated, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      }
    });
    toast.success(`Đã căn khoảng cách ${spacingMm} mm theo trường chuẩn: ${refField.name}`);
  },

  nudgeSelectedField: (dxMm: number, dyMm: number) => {
    const { document: doc, selectedFieldIds } = get();
    if (!doc || selectedFieldIds.length === 0) return;
    const setIds = new Set(selectedFieldIds);
    const updated = doc.fields.map((f) => {
      if (!setIds.has(f.id)) return f;
      return {
        ...f,
        xMm: Number((f.xMm + dxMm).toFixed(2)),
        yMm: Number((f.yMm + dyMm).toFixed(2))
      };
    });
    const synced = syncAllMergeFields(updated, doc.targetPrinter.model);
    set({
      document: {
        ...doc,
        fields: synced
      }
    });
  },

  rotateSelectedField: (angleDelta: 90 | -90) => {
    const { document: doc, selectedFieldId, updateField } = get();
    if (!doc || !selectedFieldId) return;
    const target = doc.fields.find((f) => f.id === selectedFieldId);
    if (!target) return;

    const currentRotation = target.rotation || 0;
    const nextRotation = ((currentRotation + angleDelta + 360) % 360) as 0 | 90 | 180 | 270;
    updateField({ ...target, rotation: nextRotation });
  },

  setDateCalculations: (templates: import('../lib/dateFormatter').DateCalculationTemplate[]) => {
    const { document: doc } = get();
    if (!doc) return;
    set({
      document: {
        ...doc,
        jobMetadata: {
          ...doc.jobMetadata,
          dateCalculations: templates
        }
      }
    });
  },

  selectCoderConfirm: (coder: CoderProfile, width: number, height: number) => {
    const { document: doc } = get();
    const fullModelName = coder.mode ? `${coder.model} - ${coder.mode}` : coder.model;

    if (!doc) {
      const newDoc: CiffDocument = {
        version: '1.0',
        header: {
          units: 'HundredthsOfMM',
          versionInfo: 'Version 4.510 SP20',
          designedFor: fullModelName,
          lastDownloaded: new Date().toISOString()
        },
        targetPrinter: {
          model: coder.model,
          dpi: coder.dpi,
          printheadWidthMm: width,
          printheadHeightMm: height
        },
        jobMetadata: {
          jobCode: 'UNTITLED',
          description: 'New Message',
          dateCalculations: []
        },
        fields: []
      };
      set({ document: newDoc });
      toast.success(`Đã tạo bản tin mới cho máy in ${fullModelName} (${width}x${height}mm)`);
    } else {
      set({
        document: {
          ...doc,
          header: {
            ...doc.header,
            designedFor: fullModelName
          },
          targetPrinter: {
            model: coder.model,
            dpi: coder.dpi,
            printheadWidthMm: width,
            printheadHeightMm: height
          }
        }
      });
      toast.success(`Đã chọn coder: ${fullModelName} (${width}x${height}mm)`);
    }
  }
}));
