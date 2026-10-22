import { CiffField } from '@claritysoft/ciff-engine';

export interface DragStartItem {
  id: string;
  origX: number;
  origY: number;
}

export interface DragStartInfo {
  x: number;
  y: number;
  items: DragStartItem[];
}

export interface CanvasDimensions {
  printheadWidthPx: number;
  printheadHeightPx: number;
  dotsCount: number;
  isCij: boolean;
}

export interface FieldItemProps {
  field: CiffField;
  isSelected: boolean;
  isPrimary?: boolean;
  isOutOfBounds: boolean;
  zoom: number;
  mmToPx: number;
  isCij: boolean;
  isCanvasInverse?: boolean;
  barcodeImage?: string;
  customCalculations?: import('../lib/dateFormatter').DateCalculationTemplate[];
  onSelect: (id: string, isMulti?: boolean) => void;
  onDoubleClick: (field: CiffField) => void;
  onStartDrag: (field: CiffField, clientX: number, clientY: number) => void;
}
