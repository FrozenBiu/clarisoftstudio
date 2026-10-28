import React from 'react';
import { CiffDocument } from '@claritysoft/ciff-engine';
import { toast } from 'sonner';
import { useCiffFileIO } from '../hooks/useCiffFileIO';
import { MenuBar } from './header/MenuBar';
import { StandardToolbar } from './header/StandardToolbar';
import { FormatToolbar } from './header/FormatToolbar';
import { AlignmentType } from '../types/studio';

interface HeaderProps {
  document: CiffDocument | null;
  onDocumentChange: (doc: CiffDocument) => void;
  onLoadDocument?: (doc: CiffDocument, filePath?: string) => void;
  onNewClick: () => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onOpenDownloadModal: () => void;
  onOpenOptionsModal: () => void;
  onOpenPropertiesModal: () => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onCutSelected?: () => void;
  onCopySelected?: () => void;
  onPaste?: () => void;
  canPaste?: boolean;
  selectedFieldId: string | null;
  selectedFieldIds?: string[];
  showToolbar?: boolean;
  onToggleToolbar?: () => void;
  onAlign?: (type: AlignmentType) => void;
  onOpenSpacing?: (direction: 'horizontal' | 'vertical') => void;
  onRotate?: (direction: 'left' | 'right') => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onOpenChangeCoderModal?: () => void;
  onOpenSubImagePreview?: () => void;
  onOpenFilePropertiesModal?: () => void;
  isPropertiesOpen?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  document: doc,
  onDocumentChange,
  onLoadDocument,
  onNewClick,
  zoom,
  onZoomChange,
  onOpenDownloadModal,
  onOpenOptionsModal,
  onOpenPropertiesModal,
  onOpenFilePropertiesModal,
  onDeleteSelected,
  onDuplicateSelected,
  onCutSelected,
  onCopySelected,
  onPaste,
  canPaste = false,
  selectedFieldId,
  selectedFieldIds = [],
  showToolbar = true,
  onToggleToolbar,
  onAlign,
  onOpenSpacing,
  onRotate,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onOpenChangeCoderModal,
  onOpenSubImagePreview,
  isPropertiesOpen = false
}) => {
  const { saveCiff, openCiff, exportUsb } = useCiffFileIO();

  const handleOpenCiff = () => {
    openCiff((parsed, filePath) => {
      if (onLoadDocument) {
        onLoadDocument(parsed, filePath);
      } else {
        onDocumentChange(parsed);
      }
    });
  };

  const handleAlign = (type: AlignmentType) => {
    if (onAlign) {
      onAlign(type);
      return;
    }
    if (!doc || !selectedFieldId) {
      toast.info('Hãy chọn một phần tử trước khi căn lề');
      return;
    }
    const field = doc.fields.find((f) => f.id === selectedFieldId);
    if (!field) return;

    const printW = doc.targetPrinter.printheadWidthMm;
    const printH = doc.targetPrinter.printheadHeightMm;
    const isRotated = field.rotation === 90 || field.rotation === 270;
    const boundW = isRotated ? field.heightMm : field.widthMm;
    const boundH = isRotated ? field.widthMm : field.heightMm;

    let newX = field.xMm;
    let newY = field.yMm;
    if (type === 'left') newX = 0;
    if (type === 'center') newX = Number(((printW - boundW) / 2).toFixed(2));
    if (type === 'right') newX = Number((printW - boundW).toFixed(2));
    if (type === 'top') newY = 0;
    if (type === 'middle') newY = Number(((printH - boundH) / 2).toFixed(2));
    if (type === 'bottom') newY = Number((printH - boundH).toFixed(2));

    const updated = { ...field, xMm: newX, yMm: newY };
    onDocumentChange({
      ...doc,
      fields: doc.fields.map((f) => (f.id === updated.id ? updated : f))
    });
    toast.success(`Đã căn chỉnh: ${type}`);
  };

  const handleRotate = (direction: 'left' | 'right') => {
    if (onRotate) {
      onRotate(direction);
      return;
    }
    if (!doc || !selectedFieldId) {
      toast.info('Hãy chọn một phần tử trước khi xoay');
      return;
    }
    const field = doc.fields.find((f) => f.id === selectedFieldId);
    if (!field) return;

    const currentRotation = field.rotation || 0;
    const angleDelta = direction === 'left' ? -90 : 90;
    const nextRotation = ((currentRotation + angleDelta + 360) % 360) as 0 | 90 | 180 | 270;

    const updated = { ...field, rotation: nextRotation };
    onDocumentChange({
      ...doc,
      fields: doc.fields.map((f) => (f.id === updated.id ? updated : f))
    });
    toast.success(`Đã xoay: ${nextRotation}°`);
  };

  return (
    <div className="bg-[#f0f0f0] border-b border-slate-400 select-none flex flex-col relative z-50 font-sans text-[13px]">
      {/* 1. Menu Bar */}
      <MenuBar
        document={doc}
        onNewClick={onNewClick}
        onOpenCiff={handleOpenCiff}
        onSaveCiff={() => saveCiff(doc)}
        onSaveAsCiff={() => saveCiff(doc, true)}
        onExportUsb={() => exportUsb(doc)}
        onOpenDownloadModal={onOpenDownloadModal}
        onOpenOptionsModal={onOpenOptionsModal}
        onOpenPropertiesModal={onOpenPropertiesModal}
        onOpenFilePropertiesModal={onOpenFilePropertiesModal}
        onDeleteSelected={onDeleteSelected}
        onDuplicateSelected={onDuplicateSelected}
        onCutSelected={onCutSelected}
        onCopySelected={onCopySelected}
        onPaste={onPaste}
        canPaste={canPaste}
        onAlign={handleAlign}
        onOpenSpacing={onOpenSpacing}
        onRotate={handleRotate}
        selectedFieldId={selectedFieldId}
        selectedFieldIds={selectedFieldIds}
        showToolbar={showToolbar}
        onToggleToolbar={onToggleToolbar}
        zoom={zoom}
        onZoomChange={onZoomChange}
        onUndo={onUndo}
        onRedo={onRedo}
        canUndo={canUndo}
        canRedo={canRedo}
        onOpenSubImagePreview={onOpenSubImagePreview}
        isPropertiesOpen={isPropertiesOpen}
      />

      {/* 2 & 3. Toolbars */}
      {showToolbar && (
        <>
          <StandardToolbar
            document={doc}
            selectedFieldId={selectedFieldId}
            selectedFieldIds={selectedFieldIds}
            zoom={zoom}
            onNewClick={onNewClick}
            onOpenCiff={handleOpenCiff}
            onSaveCiff={() => saveCiff(doc)}
            onOpenDownloadModal={onOpenDownloadModal}
            onOpenOptionsModal={onOpenOptionsModal}
            onDeleteSelected={onDeleteSelected}
            onDuplicateSelected={onDuplicateSelected}
            onCutSelected={onCutSelected}
            onCopySelected={onCopySelected}
            onPaste={onPaste}
            canPaste={canPaste}
            onAlign={handleAlign}
            onOpenSpacing={onOpenSpacing}
            onRotate={handleRotate}
            onZoomChange={onZoomChange}
            onUndo={onUndo}
            onRedo={onRedo}
            canUndo={canUndo}
            canRedo={canRedo}
            isPropertiesOpen={isPropertiesOpen}
          />

          <FormatToolbar
            document={doc}
            zoom={zoom}
            onZoomChange={onZoomChange}
            onDocumentChange={onDocumentChange}
            onExportUsb={() => exportUsb(doc)}
            onOpenChangeCoderModal={onOpenChangeCoderModal || (() => {})}
            onOpenSubImagePreview={onOpenSubImagePreview}
          />
        </>
      )}
    </div>
  );
};
