import { CiffDocument, CiffField } from '@claritysoft/ciff-engine';
import { CoderProfile } from '../lib/coderProfiles';

export type AlignmentType = 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom';

export interface CursorCoords {
  x: number;
  y: number;
}

export interface ModalVisibilityState {
  isSelectCoderOpen: boolean;
  isDownloadOpen: boolean;
  isOptionsOpen: boolean;
  isPropertiesOpen: boolean;
}

export interface StudioState {
  document: CiffDocument | null;
  selectedFieldId: string | null;
  selectedFieldIds: string[]; // Danh sách các trường đang chọn theo thứ tự (phần tử đầu tiên là trường chuẩn)
  clipboard: CiffField[]; // Danh sách các trường trong bộ nhớ tạm (copy/cut)
  zoom: number;
  snapToGrid: boolean;
  screenBgColor: string;
  cursorCoords: CursorCoords;
  showToolbar: boolean;
  modals: ModalVisibilityState;

  // Actions
  setDocument: (doc: CiffDocument | null) => void;
  setSelectedFieldId: (id: string | null) => void;
  setSelectedFieldIds: (ids: string[]) => void;
  toggleSelectFieldId: (id: string) => void;
  setZoom: (zoom: number) => void;
  setSnapToGrid: (snap: boolean) => void;
  setScreenBgColor: (color: string) => void;
  setCursorCoords: (coords: CursorCoords) => void;
  setShowToolbar: (show: boolean) => void;
  setModalOpen: (modal: keyof ModalVisibilityState, isOpen: boolean) => void;

  // Field manipulation actions
  addField: (field: CiffField) => void;
  updateField: (updated: CiffField) => void;
  updateFields: (updatedList: CiffField[]) => void;
  deleteSelectedField: () => void;
  duplicateSelectedField: () => void;
  copySelectedFields: () => void;
  cutSelectedFields: () => void;
  pasteFields: () => void;
  alignSelectedField: (align: AlignmentType) => void;
  spaceSelectedFields: (direction: 'horizontal' | 'vertical', spacingMm: number) => void;
  nudgeSelectedField: (dxMm: number, dyMm: number) => void;
  rotateSelectedField: (angleDelta: 90 | -90) => void;
  setDateCalculations: (templates: import('../lib/dateFormatter').DateCalculationTemplate[]) => void;
  selectCoderConfirm: (coder: CoderProfile, width: number, height: number) => void;
}
