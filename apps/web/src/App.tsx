import React from 'react';
import { Toaster } from 'sonner';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { PropertyInspector } from './components/PropertyInspector';
import { SelectCoderModal } from './components/modals/SelectCoderModal';
import { DownloadModal } from './components/modals/DownloadModal';
import { OptionsModal } from './components/modals/OptionsModal';
import { FieldPropertiesModal } from './components/modals/FieldPropertiesModal';
import { FieldSpacingModal } from './components/modals/FieldSpacingModal';
import { useStudioStore } from './store/useStudioStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';

export function App() {
  const {
    document: doc,
    selectedFieldId,
    selectedFieldIds,
    zoom,
    snapToGrid,
    screenBgColor,
    cursorCoords,
    showToolbar,
    modals,
    setDocument,
    setSelectedFieldId,
    setSelectedFieldIds,
    toggleSelectFieldId,
    setZoom,
    setSnapToGrid,
    setScreenBgColor,
    setCursorCoords,
    setShowToolbar,
    setModalOpen,
    addField,
    updateField,
    updateFields,
    deleteSelectedField,
    duplicateSelectedField,
    copySelectedFields,
    cutSelectedFields,
    pasteFields,
    clipboard,
    alignSelectedField,
    spaceSelectedFields,
    rotateSelectedField,
    setDateCalculations,
    selectCoderConfirm
  } = useStudioStore();

  const [spacingModal, setSpacingModal] = React.useState<{
    isOpen: boolean;
    direction: 'horizontal' | 'vertical';
  }>({
    isOpen: false,
    direction: 'horizontal'
  });

  // Attach global keyboard shortcuts
  useKeyboardShortcuts();

  const selectedField = doc ? doc.fields.find((f) => f.id === selectedFieldId) || null : null;

  return (
    <div className="flex flex-col h-screen w-screen bg-[#f0f0f0] overflow-hidden select-none font-sans text-[13px]">
      <Toaster position="bottom-right" richColors />

      {/* Top Header & Double Toolbar */}
      <Header
        document={doc}
        onDocumentChange={setDocument}
        onNewClick={() => setModalOpen('isSelectCoderOpen', true)}
        zoom={zoom}
        onZoomChange={setZoom}
        onOpenDownloadModal={() => setModalOpen('isDownloadOpen', true)}
        onOpenOptionsModal={() => setModalOpen('isOptionsOpen', true)}
        onOpenPropertiesModal={() => setModalOpen('isPropertiesOpen', true)}
        onDeleteSelected={deleteSelectedField}
        onDuplicateSelected={duplicateSelectedField}
        onCutSelected={cutSelectedFields}
        onCopySelected={copySelectedFields}
        onPaste={pasteFields}
        canPaste={clipboard.length > 0}
        selectedFieldId={selectedFieldId}
        selectedFieldIds={selectedFieldIds}
        showToolbar={showToolbar}
        onToggleToolbar={() => setShowToolbar(!showToolbar)}
        onAlign={alignSelectedField}
        onOpenSpacing={(direction) => setSpacingModal({ isOpen: true, direction })}
        onRotate={(dir) => rotateSelectedField(dir === 'left' ? -90 : 90)}
      />

      {/* Studio Workspace Layout */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left CLARiSOFT Toolbox */}
        <Toolbar
          onAddField={addField}
          selectedField={selectedField}
          onOpenProperties={() => setModalOpen('isPropertiesOpen', true)}
          snapToGrid={snapToGrid}
          onToggleSnap={() => setSnapToGrid(!snapToGrid)}
          hasDocument={!!doc}
          coderModel={doc?.targetPrinter.model}
          existingFields={doc?.fields || []}
        />

        {/* Center Canvas Workspace with Millimeter Rulers */}
        <CanvasWorkspace
          document={doc}
          selectedFieldId={selectedFieldId}
          selectedFieldIds={selectedFieldIds}
          onSelectField={setSelectedFieldId}
          onToggleSelectField={toggleSelectFieldId}
          onSelectMultipleFields={setSelectedFieldIds}
          onUpdateField={updateField}
          onUpdateFields={updateFields}
          onDoubleClickField={() => setModalOpen('isPropertiesOpen', true)}
          zoom={zoom}
          snapToGrid={snapToGrid}
          screenBgColor={screenBgColor}
          onCursorMove={(x, y) => setCursorCoords({ x, y })}
        />

        {/* Right Property Inspector Panel */}
        <PropertyInspector
          field={selectedField}
          onChange={updateField}
          onOpenModal={() => setModalOpen('isPropertiesOpen', true)}
          dpi={doc?.targetPrinter.dpi || 300}
          coderModel={doc?.targetPrinter.model}
          targetPrinter={doc?.targetPrinter}
          customCalculations={doc?.jobMetadata.dateCalculations || []}
          onUpdateCustomCalculations={setDateCalculations}
        />
      </div>

      {/* Classic Bottom Status Bar */}
      <div className="h-6 bg-[#f0f0f0] border-t border-slate-300 px-3 flex items-center justify-between text-[12px] text-slate-700 font-mono z-30">
        <div className="flex items-center gap-4">
          <span className="font-sans font-medium">Ready</span>
          <span className="text-slate-400">|</span>
          <span className="text-slate-600 font-sans">
            {doc ? doc.targetPrinter.model : 'Chưa có bản tin (Nhấn Ctrl+N để tạo mới)'}
          </span>
        </div>

        <div className="flex items-center gap-6">
          <span>Sub-Image 1</span>
          <span className="w-24 text-right">
            {cursorCoords.x}, {cursorCoords.y} mm
          </span>
        </div>
      </div>

      {/* Dialog Modals */}
      <SelectCoderModal
        isOpen={modals.isSelectCoderOpen}
        onClose={() => setModalOpen('isSelectCoderOpen', false)}
        onConfirm={selectCoderConfirm}
        currentCoder={doc?.targetPrinter.model || 'DataFlex 6330(53mm)'}
        currentWidth={doc?.targetPrinter.printheadWidthMm || 53.33}
        currentHeight={doc?.targetPrinter.printheadHeightMm || 75.0}
      />

      <DownloadModal
        isOpen={modals.isDownloadOpen}
        onClose={() => setModalOpen('isDownloadOpen', false)}
        jobCode={doc?.jobMetadata.jobCode || ''}
        coderModel={doc?.targetPrinter.model || 'DataFlex 6330(53mm)'}
        onDownload={() => {}}
      />

      <OptionsModal
        isOpen={modals.isOptionsOpen}
        onClose={() => setModalOpen('isOptionsOpen', false)}
        snapToGrid={snapToGrid}
        onToggleSnap={() => setSnapToGrid(!snapToGrid)}
        screenBgColor={screenBgColor}
        onScreenBgChange={setScreenBgColor}
      />

      <FieldPropertiesModal
        isOpen={modals.isPropertiesOpen}
        field={selectedField}
        onClose={() => setModalOpen('isPropertiesOpen', false)}
        onSave={updateField}
        coderModel={doc?.targetPrinter.model}
        existingFields={doc?.fields || []}
        customCalculations={doc?.jobMetadata.dateCalculations || []}
        onUpdateCustomCalculations={setDateCalculations}
      />

      <FieldSpacingModal
        isOpen={spacingModal.isOpen}
        direction={spacingModal.direction}
        onClose={() => setSpacingModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={(spacingMm) => spaceSelectedFields(spacingModal.direction, spacingMm)}
      />
    </div>
  );
}

export default App;
