import React, { useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { CiffDocument, CiffField, UsbExporter, CiffSerializer } from '@claritysoft/ciff-engine';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { PropertyInspector } from './components/PropertyInspector';
import { SelectCoderModal } from './components/modals/SelectCoderModal';
import { DownloadModal } from './components/modals/DownloadModal';
import { OptionsModal } from './components/modals/OptionsModal';
import { FieldPropertiesModal } from './components/modals/FieldPropertiesModal';
import { CoderProfile } from './lib/coderProfiles';
import { generateNextFieldName } from './lib/fieldUtils';

const INITIAL_DOC: CiffDocument = {
  version: '1.0',
  header: {
    units: 'HundredthsOfMM',
    versionInfo: 'Version 4.510 SP20',
    lastDownloaded: new Date().toISOString()
  },
  targetPrinter: {
    model: 'DataFlex 6330(53mm)',
    dpi: 300,
    printheadWidthMm: 53.33,
    printheadHeightMm: 75.0
  },
  jobMetadata: {
    jobCode: 'SKU_COFFEE_250G',
    description: 'Cà phê rang xay 250g'
  },
  fields: [
    {
      id: 'FLD_TITLE',
      name: 'DefaultText',
      type: 'TEXT_FIXED',
      xMm: 5.0,
      yMm: 6.0,
      widthMm: 44.0,
      heightMm: 7.0,
      rotation: 0,
      fontFace: 'Arial',
      fontSizeDots: 26,
      bold: true,
      content: 'CA PHE RANG XAY 250G'
    },
    {
      id: 'FLD_MFG',
      name: 'Date00',
      type: 'TEXT_VARIABLE',
      xMm: 5.0,
      yMm: 15.0,
      widthMm: 30.0,
      heightMm: 5.0,
      rotation: 0,
      fontFace: 'Courier',
      fontSizeDots: 22,
      content: 'NSX: 18/10/2026',
      variableConfig: {
        source: 'CLOCK',
        formatString: 'DD/MM/YYYY'
      }
    },
    {
      id: 'FLD_EXP',
      name: 'Date01',
      type: 'TEXT_VARIABLE',
      xMm: 5.0,
      yMm: 21.0,
      widthMm: 30.0,
      heightMm: 5.0,
      rotation: 0,
      fontFace: 'Courier',
      fontSizeDots: 22,
      content: '{EXPIRY:+365d}',
      variableConfig: {
        source: 'EXPIRY',
        formatString: 'DD/MM/YYYY',
        offsetDays: 365
      }
    },
    {
      id: 'FLD_BARCODE',
      name: 'PrimaryBarcode',
      type: 'BARCODE',
      xMm: 5.0,
      yMm: 28.0,
      widthMm: 42.0,
      heightMm: 14.0,
      rotation: 0,
      symbology: 'EAN13',
      mag: 2,
      barHeightDots: 55,
      humanReadable: true,
      humanReadablePos: 'BELOW',
      dataContent: '8934567890128'
    },
    {
      id: 'FLD_FRAME',
      name: 'Box00',
      type: 'GRAPHIC',
      xMm: 2.0,
      yMm: 2.0,
      widthMm: 49.0,
      heightMm: 46.0,
      rotation: 0,
      shape: 'OUTLINE_BOX',
      lineWidthDots: 2
    }
  ]
};

export function App() {
  // Bắt đầu với doc = null để hiển thị nền cam trơn chuẩn CLARiSOFT gốc khi chưa tạo bản tin
  const [doc, setDoc] = useState<CiffDocument | null>(null);
  const [showToolbar, setShowToolbar] = useState<boolean>(true);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(2.0); // 200% default matching screenshots
  const [snapToGrid, setSnapToGrid] = useState<boolean>(true);
  const [screenBgColor, setScreenBgColor] = useState<string>('#f39200'); // Classic CLARiSOFT Orange
  const [cursorCoords, setCursorCoords] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Modal dialog states
  const [isSelectCoderOpen, setIsSelectCoderOpen] = useState<boolean>(false);
  const [isDownloadOpen, setIsDownloadOpen] = useState<boolean>(false);
  const [isOptionsOpen, setIsOptionsOpen] = useState<boolean>(false);
  const [isPropertiesOpen, setIsPropertiesOpen] = useState<boolean>(false);

  const selectedField = doc ? (doc.fields.find(f => f.id === selectedFieldId) || null) : null;

  const handleAddField = (field: CiffField) => {
    if (!doc) {
      toast.info('Vui lòng tạo mới (Ctrl+N) hoặc mở bản tin trước.');
      return;
    }
    setDoc(prev => (prev ? {
      ...prev,
      fields: [...prev.fields, field]
    } : null));
    setSelectedFieldId(field.id);
    toast.success(`Đã thêm: ${field.name}`);
  };

  const handleUpdateField = (updated: CiffField) => {
    setDoc(prev => (prev ? {
      ...prev,
      fields: prev.fields.map(f => (f.id === updated.id ? updated : f))
    } : null));
  };

  const handleDeleteSelected = () => {
    if (!selectedFieldId || !doc) return;
    setDoc(prev => (prev ? {
      ...prev,
      fields: prev.fields.filter(f => f.id !== selectedFieldId)
    } : null));
    setSelectedFieldId(null);
    toast.info('Đã xóa phần tử');
  };

  const handleDuplicateSelected = () => {
    if (!selectedField) return;
    const duplicated: CiffField = {
      ...selectedField,
      id: `${selectedField.id}_copy_${Date.now().toString().slice(-4)}`,
      name: generateNextFieldName(doc?.fields || []),
      xMm: Number((selectedField.xMm + 2.0).toFixed(2)),
      yMm: Number((selectedField.yMm + 2.0).toFixed(2))
    };
    handleAddField(duplicated);
  };

  const handleSelectCoderConfirm = (coder: CoderProfile, width: number, height: number) => {
    const fullModelName = coder.mode ? `${coder.model} - ${coder.mode}` : coder.model;
    if (!doc) {
      // Khởi tạo bản tin mới hoàn toàn trống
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
          description: 'New Message'
        },
        fields: []
      };
      setDoc(newDoc);
      toast.success(`Đã tạo bản tin mới cho máy in ${fullModelName} (${width}x${height}mm)`);
    } else {
      setDoc(prev => (prev ? {
        ...prev,
        header: {
          ...prev.header,
          designedFor: fullModelName
        },
        targetPrinter: {
          model: coder.model,
          dpi: coder.dpi,
          printheadWidthMm: width,
          printheadHeightMm: height
        }
      } : null));
      toast.success(`Đã chọn coder: ${fullModelName} (${width}x${height}mm)`);
    }
  };

  // Keyboard Shortcuts: Delete, Duplicate, Nudge
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        handleDeleteSelected();
      } else if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        handleDuplicateSelected();
      } else if (e.key === 'n' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setIsSelectCoderOpen(true);
      } else if (e.key === 'p' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setIsDownloadOpen(true);
      } else if (e.key === 'u' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toast.info('User Level: Administrator (Full Access)');
      } else if (e.key === 'i' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toast.info('Language: English (en.clang.xml)');
      } else if (e.key === 'F1') {
        e.preventDefault();
        toast.info('CLARiSOFT Help & Documentation');
      } else if (selectedField && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 0.1 : 0.5;
        let newX = selectedField.xMm;
        let newY = selectedField.yMm;
        if (e.key === 'ArrowUp') newY -= step;
        if (e.key === 'ArrowDown') newY += step;
        if (e.key === 'ArrowLeft') newX -= step;
        if (e.key === 'ArrowRight') newX += step;
        handleUpdateField({
          ...selectedField,
          xMm: Number(newX.toFixed(2)),
          yMm: Number(newY.toFixed(2))
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedField, selectedFieldId, doc]);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#f0f0f0] overflow-hidden select-none font-sans text-[13px]">
      <Toaster position="bottom-right" richColors />

      {/* Top Header & Double Toolbar */}
      <Header
        document={doc}
        onDocumentChange={setDoc}
        onNewClick={() => setIsSelectCoderOpen(true)}
        zoom={zoom}
        onZoomChange={setZoom}
        onOpenDownloadModal={() => setIsDownloadOpen(true)}
        onOpenOptionsModal={() => setIsOptionsOpen(true)}
        onOpenPropertiesModal={() => setIsPropertiesOpen(true)}
        onDeleteSelected={handleDeleteSelected}
        onDuplicateSelected={handleDuplicateSelected}
        selectedFieldId={selectedFieldId}
        showToolbar={showToolbar}
        onToggleToolbar={() => setShowToolbar(!showToolbar)}
      />

      {/* Studio Workspace Layout */}
      <div className="flex flex-1 overflow-hidden relative">
        {/* Left CLARiSOFT Toolbox */}
        <Toolbar
          onAddField={handleAddField}
          selectedField={selectedField}
          onOpenProperties={() => setIsPropertiesOpen(true)}
          snapToGrid={snapToGrid}
          onToggleSnap={() => setSnapToGrid(!snapToGrid)}
          hasDocument={!!doc}
          coderModel={doc?.targetPrinter.model}
          existingFields={doc?.fields || []}
        />

        {/* Center Orange Canvas Workspace with Millimeter Rulers */}
        <CanvasWorkspace
          document={doc}
          selectedFieldId={selectedFieldId}
          onSelectField={setSelectedFieldId}
          onUpdateField={handleUpdateField}
          onDoubleClickField={() => setIsPropertiesOpen(true)}
          zoom={zoom}
          snapToGrid={snapToGrid}
          screenBgColor={screenBgColor}
          onCursorMove={(x, y) => setCursorCoords({ x, y })}
        />

        {/* Right Property Inspector Panel */}
        <PropertyInspector
          field={selectedField}
          onChange={handleUpdateField}
          onOpenModal={() => setIsPropertiesOpen(true)}
          dpi={doc?.targetPrinter.dpi || 300}
          coderModel={doc?.targetPrinter.model}
          targetPrinter={doc?.targetPrinter}
        />
      </div>

      {/* Classic Bottom Status Bar matching screenshots 1, 3 */}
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
        isOpen={isSelectCoderOpen}
        onClose={() => setIsSelectCoderOpen(false)}
        onConfirm={handleSelectCoderConfirm}
        currentCoder={doc?.targetPrinter.model || 'DataFlex 6330(53mm)'}
        currentWidth={doc?.targetPrinter.printheadWidthMm || 53.33}
        currentHeight={doc?.targetPrinter.printheadHeightMm || 75.0}
      />

      <DownloadModal
        isOpen={isDownloadOpen}
        onClose={() => setIsDownloadOpen(false)}
        jobCode={doc?.jobMetadata.jobCode || ''}
        coderModel={doc?.targetPrinter.model || 'DataFlex 6330(53mm)'}
        onDownload={() => {}}
      />

      <OptionsModal
        isOpen={isOptionsOpen}
        onClose={() => setIsOptionsOpen(false)}
        snapToGrid={snapToGrid}
        onToggleSnap={() => setSnapToGrid(!snapToGrid)}
        screenBgColor={screenBgColor}
        onScreenBgChange={setScreenBgColor}
      />

      <FieldPropertiesModal
        isOpen={isPropertiesOpen}
        field={selectedField}
        onClose={() => setIsPropertiesOpen(false)}
        onSave={handleUpdateField}
        coderModel={doc?.targetPrinter.model}
        existingFields={doc?.fields || []}
      />
    </div>
  );
}

export default App;
