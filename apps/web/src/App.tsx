import React from 'react';
import { Toaster, toast } from 'sonner';
import { Header } from './components/Header';
import { Toolbar } from './components/Toolbar';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { PropertyInspector } from './components/PropertyInspector';
import { SelectCoderModal } from './components/modals/SelectCoderModal';
import { DownloadModal, DownloadActionParams } from './components/modals/DownloadModal';
import { JobConfirmationModal } from './components/modals/JobConfirmationModal';
import { ExportProgressModal } from './components/modals/ExportProgressModal';
import { OptionsModal } from './components/modals/OptionsModal';
import { FieldPropertiesModal } from './components/modals/FieldPropertiesModal';
import { FieldSpacingModal } from './components/modals/FieldSpacingModal';
import { SubImagePreviewModal } from './components/modals/SubImagePreviewModal';
import { FilePropertiesModal } from './components/modals/FilePropertiesModal';
import { useStudioStore } from './store/useStudioStore';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { CiffSerializer, TextField, GraphicField } from '@claritysoft/ciff-engine';
import { ExportedUsbFile, FontUsageInfo } from './types/electron';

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
    currentFilePath,
    isDirty,
    loadDocument,
    history,
    future,
    undo,
    redo,
    saveSnapshot,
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
    selectCoderConfirm,
    selectCoderMode,
    openSelectCoderModal,
    setActiveSubImage
  } = useStudioStore();

  const [spacingModal, setSpacingModal] = React.useState<{
    isOpen: boolean;
    direction: 'horizontal' | 'vertical';
  }>({
    isOpen: false,
    direction: 'horizontal'
  });

  // Quản lý Modal Xác nhận (Job Selection Confirmation) & Tiến trình (Progress)
  const [isConfirmationOpen, setIsConfirmationOpen] = React.useState<boolean>(false);
  const [isProgressOpen, setIsProgressOpen] = React.useState<boolean>(false);
  const [pendingActionParams, setPendingActionParams] = React.useState<DownloadActionParams | null>(null);

  const [progressStatus, setProgressStatus] = React.useState<string>('Preparing...');
  const [progressPercent, setProgressPercent] = React.useState<number>(0);
  const [isExportCompleted, setIsExportCompleted] = React.useState<boolean>(false);
  const [isExportError, setIsExportError] = React.useState<boolean>(false);
  const [exportErrorMessage, setExportErrorMessage] = React.useState<string>('');
  const [exportedFiles, setExportedFiles] = React.useState<ExportedUsbFile[]>([]);

  // Khi người dùng bấm 'Current image' trên DownloadModal
  const handleConfirmCurrentImage = (params: DownloadActionParams) => {
    setPendingActionParams(params);
    setModalOpen('isDownloadOpen', false);
    setIsConfirmationOpen(true);
  };

  // Khi người dùng bấm 'Ok' trên JobSelectionConfirmationModal
  const handleExecuteDownloadOrExport = async () => {
    if (!doc || !pendingActionParams) return;
    setIsConfirmationOpen(false);
    setIsProgressOpen(true);
    setIsExportCompleted(false);
    setIsExportError(false);
    setExportErrorMessage('');
    setExportedFiles([]);
    setProgressPercent(10);
    setProgressStatus('Đang khởi tạo gói dữ liệu bản tin...');

    // Đồng bộ fields sang subImages nếu có
    let docToSerialize = doc;
    if (doc.subImages && doc.subImages.length > 0) {
      const activeIdx = doc.activeSubImageIndex ?? 0;
      const syncedSubImages = doc.subImages.map((sub, i) =>
        i === activeIdx ? { ...sub, fields: doc.fields } : sub
      );
      docToSerialize = { ...doc, subImages: syncedSubImages };
    }
    const ciffXml = CiffSerializer.serialize(docToSerialize);
    const jobCode = doc.jobMetadata.jobCode || 'TEMPLATE';

    if (pendingActionParams.mode === 'printToFile') {
      const drive = pendingActionParams.selectedDrive;
      if (!drive) {
        setIsExportError(true);
        setExportErrorMessage('Chưa chọn ổ đĩa USB!');
        return;
      }

      // 1. Thu thập danh sách font CHỈ mà bản tin thực sự dùng (kèm phân tích biến thể Regular, Bold, Italic)
      const allFields = [
        ...doc.fields,
        ...(doc.subImages ? doc.subImages.flatMap((s) => s.fields || []) : [])
      ];

      const usedFontsMap = new Map<string, FontUsageInfo>();
      for (const f of allFields) {
        if (f.type === 'TEXT_FIXED' || f.type === 'TEXT_VARIABLE') {
          const tf = f as TextField;
          const fam = tf.fontFace || 'Arial';
          const key = fam.toLowerCase().trim();
          const isBold = !!tf.bold;
          const isItalic = !!tf.italic;

          const existing = usedFontsMap.get(key) || {
            family: fam,
            hasRegular: false,
            hasBold: false,
            hasItalic: false,
            hasBoldItalic: false
          };

          if (isBold && isItalic) {
            existing.hasBoldItalic = true;
          } else if (isBold) {
            existing.hasBold = true;
          } else if (isItalic) {
            existing.hasItalic = true;
          } else {
            existing.hasRegular = true;
          }

          usedFontsMap.set(key, existing);
        }
      }
      const usedFonts = Array.from(usedFontsMap.values());

      // 2. Thu thập danh sách graphics trong bản tin
      const usedGraphics: Array<{ name: string; bitmapBase64?: string }> = [];
      for (const f of doc.fields) {
        if (f.type === 'GRAPHIC') {
          const gf = f as GraphicField;
          if (gf.bitmapBase64) {
            usedGraphics.push({ name: gf.name || 'Graphic', bitmapBase64: gf.bitmapBase64 });
          }
        }
      }

      setProgressPercent(35);
      setProgressStatus(`Đang xuất bản tin Jobs/${jobCode}.ciff sang ${drive}...`);

      if (window.electronAPI?.exportUsbPackage) {
        try {
          setProgressPercent(60);
          setProgressStatus(`Đang sao chép font (${usedFonts.length} font) và graphics...`);
          const res = await window.electronAPI.exportUsbPackage({
            driveLetter: drive,
            jobCode,
            ciffContent: ciffXml,
            usedFonts,
            usedGraphics
          });

          if (res.success) {
            setProgressPercent(100);
            setProgressStatus('Completed...');
            setIsExportCompleted(true);
            setExportedFiles(res.files || []);
            toast.success(`Đã xuất thành công gói bản tin sang USB (${drive})`);
          } else {
            setIsExportError(true);
            setExportErrorMessage(res.error || 'Lỗi khi ghi ra USB');
            toast.error(`Lỗi xuất USB: ${res.error}`);
          }
        } catch (err: any) {
          setIsExportError(true);
          setExportErrorMessage(err.message || 'Lỗi ngoại lệ khi xuất USB');
          toast.error(`Lỗi ngoại lệ: ${err.message}`);
        }
      } else {
        // Fallback trình duyệt nếu không có Electron
        setProgressPercent(100);
        setProgressStatus('Completed...');
        setIsExportCompleted(true);
        toast.info('Trình duyệt web: Đã tạo gói xuất');
      }
    } else {
      // Chế độ Download hoặc Download and Select qua TCP/IP
      const ip = pendingActionParams.printerIp || '192.168.1.100';
      const port = pendingActionParams.printerPort || 3001;
      const isSelect = pendingActionParams.mode === 'select';

      setProgressPercent(40);
      setProgressStatus(`Đang kết nối tới máy in qua TCP/IP (${ip}:${port})...`);

      if (window.electronAPI?.sendTcpJob) {
        try {
          setProgressPercent(70);
          setProgressStatus(isSelect ? `Đang gửi lệnh nạp và chọn bản tin (SEL|${jobCode}|)...` : 'Đang gửi bản tin tới máy in...');
          const res = await window.electronAPI.sendTcpJob({
            ip,
            port,
            jobCode,
            ciffContent: ciffXml,
            selectAfterDownload: isSelect
          });

          if (res.success) {
            setProgressPercent(100);
            setProgressStatus('Completed...');
            setIsExportCompleted(true);
            toast.success(res.message || 'Đã nạp bản tin thành công tới máy in');
          } else {
            setIsExportError(true);
            setExportErrorMessage(res.error || res.message || 'Không nhận được ACK từ máy in');
            toast.error(res.error || 'Lỗi truyền TCP');
          }
        } catch (err: any) {
          setIsExportError(true);
          setExportErrorMessage(err.message || 'Lỗi kết nối TCP');
          toast.error(`Lỗi socket: ${err.message}`);
        }
      } else {
        setIsExportError(true);
        setExportErrorMessage('Giao tiếp mạng TCP/IP chỉ hoạt động trên môi trường ứng dụng Desktop (Electron).');
      }
    }
  };

  // Attach global keyboard shortcuts
  useKeyboardShortcuts();

  // Đồng bộ tiêu đề ứng dụng theo đường dẫn file đang mở và trạng thái đã lưu / chưa lưu
  React.useEffect(() => {
    let title = 'CLARiSOFT';
    if (doc) {
      const fileDisplay = currentFilePath || `${doc.jobMetadata.jobCode || 'UNTITLED'}.ciff`;
      title = `CLARiSOFT - ${fileDisplay}${isDirty ? '*' : ''}`;
    }
    window.document.title = title;
    window.electronAPI?.setTitle?.(title);
  }, [doc, currentFilePath, isDirty]);

  const canUndo = history.length > 0;
  const canRedo = future.length > 0;
  const selectedField = doc ? doc.fields.find((f) => f.id === selectedFieldId) || null : null;

  return (
    <div className="flex flex-col h-screen w-screen bg-[#f0f0f0] overflow-hidden select-none font-sans text-[13px]">
      <Toaster position="bottom-right" richColors />

      {/* Top Header & Double Toolbar */}
      <Header
        document={doc}
        onDocumentChange={setDocument}
        onLoadDocument={loadDocument}
        onNewClick={() => openSelectCoderModal('new')}
        onOpenChangeCoderModal={() => openSelectCoderModal('change')}
        onOpenSubImagePreview={() => setModalOpen('isSubImagePreviewOpen', true)}
        zoom={zoom}
        onZoomChange={setZoom}
        onOpenDownloadModal={() => setModalOpen('isDownloadOpen', true)}
        onOpenOptionsModal={() => setModalOpen('isOptionsOpen', true)}
        onOpenPropertiesModal={() => setModalOpen('isPropertiesOpen', true)}
        onOpenFilePropertiesModal={() => setModalOpen('isFilePropertiesOpen', true)}
        isPropertiesOpen={modals.isPropertiesOpen}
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
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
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
          onSaveSnapshot={saveSnapshot}
          onDoubleClickField={() => setModalOpen('isPropertiesOpen', true)}
          zoom={zoom}
          snapToGrid={snapToGrid}
          screenBgColor={screenBgColor}
          onCursorMove={(x, y) => setCursorCoords({ x, y })}
          onPaste={pasteFields}
          canPaste={clipboard.length > 0}
          onOpenDateCalculations={() => {
            if (doc) {
              toast.info('Date Calculations: Quản lý công thức tính hạn dùng (Sell By / Use By offset)');
            }
          }}
          onOpenChangeCoderModal={() => openSelectCoderModal('change')}
          onOpenFilePropertiesModal={() => setModalOpen('isFilePropertiesOpen', true)}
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
          <div className="flex items-center gap-2">
            <span className="text-slate-600 font-sans">
              {doc ? doc.targetPrinter.model : 'Chưa có bản tin (Nhấn Ctrl+N để tạo mới)'}
            </span>
            {doc?.targetPrinter.mode && (
              <span
                className={`px-1.5 py-0.2 text-[10px] rounded font-semibold tracking-wide ${
                  doc.targetPrinter.mode === 'Continuous'
                    ? 'bg-blue-100 text-blue-700 border border-blue-300'
                    : 'bg-purple-100 text-purple-700 border border-purple-300'
                }`}
              >
                {doc.targetPrinter.mode === 'Continuous' ? 'In động (Continuous)' : 'In tĩnh (Intermittent)'}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-6">
          <button
            type="button"
            onClick={() => setModalOpen('isSubImagePreviewOpen', true)}
            disabled={!doc}
            title="Xem trước & chỉnh sửa các Sub-Image (Sub Image Preview)"
            className={`px-2 py-0.5 rounded border transition-colors flex items-center gap-1.5 ${
              doc?.subImages && doc.subImages.length > 1
                ? 'bg-blue-50 border-blue-400 text-blue-700 hover:bg-blue-100 cursor-pointer font-semibold shadow-xs'
                : 'hover:bg-slate-200 border-transparent text-slate-700 cursor-pointer'
            }`}
          >
            <span>Sub-Image {(doc?.activeSubImageIndex ?? 0) + 1}</span>
            {doc?.subImages && doc.subImages.length > 1 && (
              <span className="text-[10px] bg-blue-600 text-white px-1.5 py-0.2 rounded-full font-bold">
                {(doc?.activeSubImageIndex ?? 0) + 1} / {doc.subImages.length}
              </span>
            )}
          </button>
          <span className="w-24 text-right">
            {cursorCoords.x}, {cursorCoords.y} mm
          </span>
        </div>
      </div>

      {/* Dialog Modals */}
      <SubImagePreviewModal
        isOpen={modals.isSubImagePreviewOpen}
        onClose={() => setModalOpen('isSubImagePreviewOpen', false)}
        document={doc}
        activeSubImageIndex={doc?.activeSubImageIndex ?? 0}
        onSelectSubImage={setActiveSubImage}
      />

      <SelectCoderModal
        isOpen={modals.isSelectCoderOpen}
        onClose={() => setModalOpen('isSelectCoderOpen', false)}
        onConfirm={selectCoderConfirm}
        currentCoder={doc?.targetPrinter.model || 'DataFlex 6330(53mm)'}
        currentMode={doc?.targetPrinter.mode}
        currentWidth={doc?.targetPrinter.printheadWidthMm || 53.33}
        currentHeight={doc?.targetPrinter.printheadHeightMm || 75.0}
        currentFormat={doc?.targetPrinter.formatName}
        mode={selectCoderMode}
      />

      <DownloadModal
        isOpen={modals.isDownloadOpen}
        onClose={() => setModalOpen('isDownloadOpen', false)}
        jobCode={doc?.jobMetadata.jobCode || ''}
        coderModel={doc?.targetPrinter.model || 'DataFlex 6330(53mm)'}
        onConfirmCurrentImage={handleConfirmCurrentImage}
      />

      <JobConfirmationModal
        isOpen={isConfirmationOpen}
        onClose={() => setIsConfirmationOpen(false)}
        onConfirm={handleExecuteDownloadOrExport}
        doc={doc}
      />

      <ExportProgressModal
        isOpen={isProgressOpen}
        onClose={() => setIsProgressOpen(false)}
        statusText={progressStatus}
        progressPercent={progressPercent}
        isCompleted={isExportCompleted}
        isError={isExportError}
        errorMessage={exportErrorMessage}
        exportedFiles={exportedFiles}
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

      <FilePropertiesModal
        isOpen={modals.isFilePropertiesOpen}
        onClose={() => setModalOpen('isFilePropertiesOpen', false)}
        document={doc}
        onUpdateDocument={setDocument}
        onSelectSubImage={setActiveSubImage}
      />
    </div>
  );
}

export default App;
