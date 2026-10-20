import React, { useState } from 'react';
import {
  FileText,
  FolderOpen,
  Save,
  Printer,
  Download,
  Scissors,
  Copy,
  ClipboardPaste,
  Trash2,
  Undo2,
  Redo2,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignVerticalJustifyStart,
  AlignVerticalJustifyCenter,
  AlignVerticalJustifyEnd,
  ZoomIn,
  ZoomOut,
  HelpCircle,
  HardDrive,
  Settings,
  Scale
} from 'lucide-react';
import { toast } from 'sonner';
import { CiffDocument, CiffSerializer, UsbExporter } from '@claritysoft/ciff-engine';
import JSZip from 'jszip';
import { ZOOM_LEVELS, CODER_CATALOG, isTijMultiHeadCoder, TIJ_TEMPLATES, isCijCoder, CIJ_FORMATS } from '../lib/coderProfiles';

// Icon Lật Trái / Lật Phải đặc trưng phong cách Videojet CLARiSOFT gốc
const ClarisoftRotateLeftIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4">
    {/* Vách đứng tam giác xanh lá đậm bên trái */}
    <polygon points="1.5,13.5 1.5,3.5 4.5,13.5" fill="#15803d" />
    {/* Sườn đồi cỏ xanh lá mạ trải sang phải */}
    <polygon points="4.5,13.5 14.5,13.5 4.5,7" fill="#4ade80" />
    {/* Mũi tên xanh dương xoay/lật về bên trái */}
    <path d="M7.5 3L3.5 6.5L7.5 8L6 6.5L7.5 3Z" fill="#1d4ed8" />
  </svg>
);

const ClarisoftRotateRightIcon: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-4 h-4">
    {/* Vách đứng tam giác xanh lá đậm bên phải */}
    <polygon points="14.5,13.5 14.5,3.5 11.5,13.5" fill="#15803d" />
    {/* Sườn đồi cỏ xanh lá mạ trải sang trái */}
    <polygon points="11.5,13.5 1.5,13.5 11.5,7" fill="#4ade80" />
    {/* Mũi tên xanh dương xoay/lật về bên phải */}
    <path d="M8.5 3L12.5 6.5L8.5 8L10 6.5L8.5 3Z" fill="#1d4ed8" />
  </svg>
);

interface HeaderProps {
  document: CiffDocument | null;
  onDocumentChange: (doc: CiffDocument) => void;
  onNewClick: () => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onOpenDownloadModal: () => void;
  onOpenOptionsModal: () => void;
  onOpenPropertiesModal: () => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  selectedFieldId: string | null;
  showToolbar?: boolean;
  onToggleToolbar?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  document: doc,
  onDocumentChange,
  onNewClick,
  zoom,
  onZoomChange,
  onOpenDownloadModal,
  onOpenOptionsModal,
  onOpenPropertiesModal,
  onDeleteSelected,
  onDuplicateSelected,
  selectedFieldId,
  showToolbar = true,
  onToggleToolbar
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  // Export to CIFF
  const handleSaveCiff = async () => {
    if (!doc) {
      toast.info('Chưa có bản tin nào để lưu. Vui lòng tạo mới (Ctrl+N)');
      return;
    }
    try {
      const xml = CiffSerializer.serialize(doc);
      if (window.electronAPI) {
        const res = await window.electronAPI.saveCiff({
          defaultName: `${doc.jobMetadata.jobCode || 'TEMPLATE'}.ciff`,
          content: xml
        });
        if (res.success) {
          toast.success(`Đã lưu bản tin tại: ${res.filePath}`);
        }
        return;
      }

      // Browser fallback
      const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `${doc.jobMetadata.jobCode || 'TEMPLATE'}.ciff`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Đã xuất file ${doc.jobMetadata.jobCode}.ciff`);
    } catch (err: any) {
      toast.error(`Lỗi lưu CIFF: ${err.message}`);
    }
  };

  // Open CIFF
  const handleOpenCiff = async () => {
    if (window.electronAPI) {
      try {
        const res = await window.electronAPI.openCiff();
        if (res.success && res.content) {
          const parsed = CiffSerializer.deserialize(res.content);
          if (res.fileName) {
            parsed.jobMetadata.jobCode = res.fileName.replace(/\.(ciff|xml)$/i, '');
          }
          onDocumentChange(parsed);
          toast.success(`Đã nạp bản tin: ${res.fileName} (${parsed.fields.length} phần tử)`);
        }
      } catch (err: any) {
        toast.error(`Lỗi mở file: ${err.message}`);
      }
    } else {
      const input = window.document.createElement('input');
      input.type = 'file';
      input.accept = '.ciff,.xml';
      input.onchange = (e: any) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = evt => {
          try {
            const buffer = evt.target?.result as ArrayBuffer;
            const uint8 = new Uint8Array(buffer);
            let text = '';
            if (uint8.length >= 2 && uint8[0] === 0xff && uint8[1] === 0xfe) {
              text = new TextDecoder('utf-16le').decode(uint8);
            } else if (uint8.length >= 2 && uint8[0] === 0xfe && uint8[1] === 0xff) {
              text = new TextDecoder('utf-16be').decode(uint8);
            } else {
              text = new TextDecoder('utf-8').decode(uint8);
            }
            if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
            const parsed = CiffSerializer.deserialize(text);
            if (file.name) {
              parsed.jobMetadata.jobCode = file.name.replace(/\.(ciff|xml)$/i, '');
            }
            onDocumentChange(parsed);
            toast.success(`Đã nạp bản tin: ${file.name} (${parsed.fields.length} phần tử)`);
          } catch (err: any) {
            toast.error(`Lỗi phân tích file CIFF: ${err.message}`);
          }
        };
        reader.readAsArrayBuffer(file);
      };
      input.click();
    }
  };

  // Export direct to USB
  const handleExportUsb = async () => {
    try {
      const xml = CiffSerializer.serialize(doc);
      if (window.electronAPI) {
        const drives = await window.electronAPI.detectUsbDrives();
        if (drives && drives.length > 0) {
          const target = drives[0];
          const res = await window.electronAPI.writeToUsb({
            driveLetter: target.letter,
            jobCode: doc.jobMetadata.jobCode,
            ciffContent: xml
          });
          if (res.success) {
            toast.success(
              `Đã xuất thẳng vào USB (${target.letter}) thành công! (Thư mục gốc & /JOBS/)`,
              { duration: 5000 }
            );
            return;
          }
        }
      }

      // Fallback ZIP
      const files = UsbExporter.generateUsbPackage(doc);
      const zip = new JSZip();
      files.forEach(f => zip.file(f.relativePath, f.content));
      const blob = await zip.generateAsync({ type: 'blob' });
      const url = URL.createObjectURL(blob);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = `USB_${doc.jobMetadata.jobCode || 'JOB'}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Đã tải gói USB ZIP');
    } catch (err: any) {
      toast.error(`Lỗi xuất USB: ${err.message}`);
    }
  };

  // Align operations
  const handleAlign = (type: 'left' | 'center' | 'right' | 'top' | 'middle' | 'bottom') => {
    if (!doc || !selectedFieldId) {
      toast.info('Hãy chọn một phần tử trước khi căn lề');
      return;
    }
    const field = doc.fields.find(f => f.id === selectedFieldId);
    if (!field) return;

    let updated = { ...field };
    const printW = doc.targetPrinter.printheadWidthMm;
    const printH = doc.targetPrinter.printheadHeightMm;

    const isRotated = field.rotation === 90 || field.rotation === 270;
    const boundW = isRotated ? field.heightMm : field.widthMm;
    const boundH = isRotated ? field.widthMm : field.heightMm;

    if (type === 'left') updated.xMm = 0;
    if (type === 'center') updated.xMm = Number(((printW - boundW) / 2).toFixed(2));
    if (type === 'right') updated.xMm = Number((printW - boundW).toFixed(2));
    if (type === 'top') updated.yMm = 0;
    if (type === 'middle') updated.yMm = Number(((printH - boundH) / 2).toFixed(2));
    if (type === 'bottom') updated.yMm = Number((printH - boundH).toFixed(2));

    onDocumentChange({
      ...doc,
      fields: doc.fields.map(f => (f.id === updated.id ? updated : f))
    });
    toast.success(`Đã căn chỉnh: ${type}`);
  };

  // Xoay / Lật trường (Rotate Left 90° / Rotate Right 90°)
  const handleRotate = (direction: 'left' | 'right') => {
    if (!doc || !selectedFieldId) {
      toast.info('Hãy chọn một phần tử trước khi xoay');
      return;
    }
    const field = doc.fields.find(f => f.id === selectedFieldId);
    if (!field) return;

    const currentRotation = field.rotation || 0;
    let nextRotation: 0 | 90 | 180 | 270;
    if (direction === 'left') {
      // Xoay trái 90 độ (ngược chiều kim đồng hồ)
      nextRotation = ((currentRotation - 90 + 360) % 360) as 0 | 90 | 180 | 270;
    } else {
      // Xoay phải 90 độ (thuận chiều kim đồng hồ)
      nextRotation = ((currentRotation + 90) % 360) as 0 | 90 | 180 | 270;
    }

    const updated = { ...field, rotation: nextRotation };
    onDocumentChange({
      ...doc,
      fields: doc.fields.map(f => (f.id === updated.id ? updated : f))
    });
    toast.success(`Đã xoay: ${nextRotation}°`);
  };

  return (
    <div className="bg-[#f0f0f0] border-b border-slate-400 select-none flex flex-col z-30 font-sans text-[13px]">
      {/* 1. Windows Menu Bar (File, Edit, View, Tools, Help) */}
      <div className="flex items-center px-2 py-0.5 border-b border-slate-300 bg-[#f5f6f7] text-[13px] relative">
        <div className="flex items-center gap-1 font-normal text-slate-800">
          {/* File Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'file' ? null : 'file')}
              className={`px-2 py-0.5 rounded hover:bg-slate-200 transition-colors ${
                activeMenu === 'file' ? 'bg-slate-300' : ''
              }`}
            >
              File
            </button>
            {activeMenu === 'file' && (
              <div className="absolute top-full left-0 mt-0.5 w-52 bg-white border border-slate-300 shadow-xl py-1 z-50 text-[13px]">
                <button
                  onClick={() => {
                    onNewClick();
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                >
                  <span>New...</span>
                  <span className="text-slate-400 text-xs">Ctrl+N</span>
                </button>
                <button
                  onClick={() => {
                    handleOpenCiff();
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                >
                  <span>Open...</span>
                  <span className="text-slate-400 text-xs">Ctrl+O</span>
                </button>
                <button
                  onClick={() => {
                    if (!doc) return;
                    handleSaveCiff();
                    setActiveMenu(null);
                  }}
                  disabled={!doc}
                  className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                    !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  <span>Save</span>
                  <span className="text-slate-400 text-xs">Ctrl+S</span>
                </button>
                <button
                  onClick={() => {
                    if (!doc) return;
                    handleSaveCiff();
                    setActiveMenu(null);
                  }}
                  disabled={!doc}
                  className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                    !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  <span>Save As...</span>
                </button>
                <div className="h-px bg-slate-200 my-1" />
                <button
                  onClick={() => {
                    toast.info('User Level: Administrator (Full Access)');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                >
                  <span>User Level...</span>
                  <span className="text-slate-400 text-xs">Ctrl+U</span>
                </button>
                <button
                  onClick={() => {
                    toast.info('Date Calculations: Hỗ trợ tự động tính hạn dùng (Sell By / Use By offset)');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Date Calculations...
                </button>
                <button
                  onClick={() => {
                    onNewClick();
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Select Coder...
                </button>
                <button
                  onClick={() => {
                    if (!doc) return;
                    onOpenPropertiesModal();
                    setActiveMenu(null);
                  }}
                  disabled={!doc}
                  className={`w-full text-left px-4 py-1.5 ${
                    !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  Properties...
                </button>
                <div className="h-px bg-slate-200 my-1" />
                <button
                  onClick={() => {
                    if (!doc) return;
                    toast.info('Print Preview: Xem trước bản tin theo độ phân giải đầu in thực');
                    setActiveMenu(null);
                  }}
                  disabled={!doc}
                  className={`w-full text-left px-4 py-1.5 ${
                    !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  Print Preview
                </button>
                <button
                  onClick={() => {
                    if (!doc) return;
                    onOpenDownloadModal();
                    setActiveMenu(null);
                  }}
                  disabled={!doc}
                  className={`w-full text-left px-4 py-1.5 ${
                    !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  Job Download
                </button>
                <button
                  onClick={() => {
                    if (!doc) return;
                    handleExportUsb();
                    setActiveMenu(null);
                  }}
                  disabled={!doc}
                  className={`w-full text-left px-4 py-1.5 ${
                    !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  Export To USB Drive...
                </button>
                <div className="h-px bg-slate-200 my-1" />
                <button
                  onClick={() => {
                    window.close();
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Exit
                </button>
              </div>
            )}
          </div>

          {/* Edit Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'edit' ? null : 'edit')}
              className={`px-2 py-0.5 rounded hover:bg-slate-200 transition-colors ${
                activeMenu === 'edit' ? 'bg-slate-300' : ''
              }`}
            >
              Edit
            </button>
            {activeMenu === 'edit' && (
              <div className="absolute top-full left-0 mt-0.5 w-48 bg-white border border-slate-300 shadow-xl py-1 z-50 text-[13px]">
                <button
                  onClick={() => {
                    if (!doc || !selectedFieldId) return;
                    onDuplicateSelected();
                    setActiveMenu(null);
                  }}
                  disabled={!doc || !selectedFieldId}
                  className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                    !doc || !selectedFieldId ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  <span>Duplicate</span>
                  <span className="text-slate-400 text-xs">Ctrl+D</span>
                </button>
                <button
                  onClick={() => {
                    if (!doc || !selectedFieldId) return;
                    onDeleteSelected();
                    setActiveMenu(null);
                  }}
                  disabled={!doc || !selectedFieldId}
                  className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                    !doc || !selectedFieldId ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  <span>Delete</span>
                  <span className="text-slate-400 text-xs">Del</span>
                </button>
                <div className="h-px bg-slate-200 my-1" />
                <button
                  onClick={() => {
                    if (!doc) return;
                    onOpenPropertiesModal();
                    setActiveMenu(null);
                  }}
                  disabled={!doc}
                  className={`w-full text-left px-4 py-1.5 ${
                    !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                  }`}
                >
                  Properties...
                </button>
              </div>
            )}
          </div>

          {/* View Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'view' ? null : 'view')}
              className={`px-2 py-0.5 rounded hover:bg-slate-200 transition-colors ${
                activeMenu === 'view' ? 'bg-slate-300' : ''
              }`}
            >
              View
            </button>
            {activeMenu === 'view' && (
              <div className="absolute top-full left-0 mt-0.5 w-44 bg-white border border-slate-300 shadow-xl py-1 z-50 text-[13px]">
                {onToggleToolbar && (
                  <>
                    <button
                      onClick={() => {
                        onToggleToolbar();
                        setActiveMenu(null);
                      }}
                      className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                    >
                      <span>Toolbar</span>
                      <span className="text-xs font-bold text-blue-600">{showToolbar ? '✓' : ''}</span>
                    </button>
                    <div className="h-px bg-slate-200 my-1" />
                  </>
                )}
                <button
                  onClick={() => {
                    onZoomChange(1.0);
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Actual Size (100%)
                </button>
                <button
                  onClick={() => {
                    onZoomChange(2.0);
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Fit 200%
                </button>
                <button
                  onClick={() => {
                    onZoomChange(4.0);
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Zoom 400%
                </button>
              </div>
            )}
          </div>

          {/* Tools Menu (Screenshot 6_1 & Menu #128) */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'tools' ? null : 'tools')}
              className={`px-2 py-0.5 rounded hover:bg-slate-200 transition-colors ${
                activeMenu === 'tools' ? 'bg-slate-300' : ''
              }`}
            >
              Tools
            </button>
            {activeMenu === 'tools' && (
              <div className="absolute top-full left-0 mt-0.5 w-56 bg-white border border-slate-300 shadow-xl py-1 z-50 text-[13px]">
                {/* Alignment Submenu */}
                <div className="px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between cursor-pointer group relative">
                  <span>Alignment</span>
                  <span className="text-xs">▶</span>
                  <div className="hidden group-hover:block absolute left-full top-0 w-48 bg-white border border-slate-300 shadow-xl py-1 z-50 text-slate-800 text-[13px]">
                    <button
                      onClick={() => { handleAlign('left'); setActiveMenu(null); }}
                      className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                    >
                      Align Left
                    </button>
                    <button
                      onClick={() => { handleAlign('center'); setActiveMenu(null); }}
                      className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                    >
                      Center Horizontally
                    </button>
                    <button
                      onClick={() => { handleAlign('right'); setActiveMenu(null); }}
                      className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                    >
                      Align Right
                    </button>
                    <div className="h-px bg-slate-200 my-1" />
                    <button
                      onClick={() => { handleAlign('top'); setActiveMenu(null); }}
                      className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                    >
                      Align Top
                    </button>
                    <button
                      onClick={() => { handleAlign('middle'); setActiveMenu(null); }}
                      className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                    >
                      Center Vertically
                    </button>
                    <button
                      onClick={() => { handleAlign('bottom'); setActiveMenu(null); }}
                      className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                    >
                      Align Bottom
                    </button>
                  </div>
                </div>

                {/* Rotation Submenu */}
                <div className="px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between cursor-pointer group relative">
                  <span>Rotation</span>
                  <span className="text-xs">▶</span>
                  <div className="hidden group-hover:block absolute left-full top-0 w-36 bg-white border border-slate-300 shadow-xl py-1 z-50 text-slate-800 text-[13px]">
                    {[0, 90, 180, 270].map(deg => (
                      <button
                        key={deg}
                        onClick={() => {
                          if (selectedFieldId) {
                            const field = doc.fields.find(f => f.id === selectedFieldId);
                            if (field) {
                              onDocumentChange({
                                ...doc,
                                fields: doc.fields.map(f => (f.id === field.id ? { ...field, rotation: deg as any } : f))
                              });
                              toast.success(`Đã xoay: ${deg}°`);
                            }
                          }
                          setActiveMenu(null);
                        }}
                        className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                      >
                        Rotate {deg}°
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={() => {
                    toast.info('Field Order: Tự động sắp xếp thứ tự in các trường');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Field Order
                </button>

                <div className="h-px bg-slate-200 my-1" />

                <button
                  onClick={() => {
                    toast.info('Ngôn ngữ hiện tại: English (en.clang.xml)');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                >
                  <span>Select Language...</span>
                  <span className="text-slate-400 text-xs">Ctrl+I</span>
                </button>

                <div className="h-px bg-slate-200 my-1" />

                <button
                  onClick={() => {
                    onOpenOptionsModal();
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                >
                  <span>Options...</span>
                </button>

                <button
                  onClick={() => {
                    toast.info('Start of Day: 00:00 (Claricom.INI)');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
                >
                  <span>Start of Day</span>
                  <span className="text-slate-400 text-xs">Ctrl+D</span>
                </button>
              </div>
            )}
          </div>

          {/* Help Menu */}
          <div className="relative">
            <button
              onClick={() => setActiveMenu(activeMenu === 'help' ? null : 'help')}
              className={`px-2 py-0.5 rounded hover:bg-slate-200 transition-colors ${
                activeMenu === 'help' ? 'bg-slate-300' : ''
              }`}
            >
              Help
            </button>
            {activeMenu === 'help' && (
              <div className="absolute top-full left-0 mt-0.5 w-52 bg-white border border-slate-300 shadow-xl py-1 z-50 text-[13px]">
                <button
                  onClick={() => {
                    toast.info('CLARiSOFT Help (F1)');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Contents
                </button>
                <button
                  onClick={() => {
                    toast.info('License: Demonstration Mode (Full Features Unlocked)');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  License...
                </button>
                <button
                  onClick={() => {
                    toast.info('Upgrade CLARiSOFT');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  Upgrade...
                </button>
                <div className="h-px bg-slate-200 my-1" />
                <button
                  onClick={() => {
                    toast.info('CLARiSOFT Studio v4.510 SP20 - NextGen Desktop Edition');
                    setActiveMenu(null);
                  }}
                  className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
                >
                  About CLARiSOFT...
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {showToolbar && (
        <>
          {/* 2. Toolbar Row 1: Classic Action Buttons (Screenshot 1, 4, 5_1, 8) */}
          <div className="flex items-center gap-0.5 px-2 py-1 border-b border-slate-300 bg-[#e8ebee]">
            {/* New (Spark on document) */}
            <button
              onClick={onNewClick}
              className="p-1.5 rounded hover:bg-slate-200 text-slate-700"
              title="New Message (Ctrl+N)"
            >
              <FileText className="w-4 h-4 text-blue-600" />
            </button>

            {/* Open */}
            <button
              onClick={handleOpenCiff}
              className="p-1.5 rounded hover:bg-slate-200 text-slate-700"
              title="Open CIFF Document (Ctrl+O)"
            >
              <FolderOpen className="w-4 h-4 text-amber-500 fill-amber-400" />
            </button>

            {/* Save */}
            <button
              onClick={handleSaveCiff}
              disabled={!doc}
              className={`p-1.5 rounded text-slate-700 ${!doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Save CIFF (Ctrl+S)"
            >
              <Save className="w-4 h-4 text-blue-700" />
            </button>

            {/* Print */}
            <button
              onClick={() => toast.info('In bản tin thử nghiệm ra máy in')}
              disabled={!doc}
              className={`p-1.5 rounded text-slate-700 ${!doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Print"
            >
              <Printer className="w-4 h-4 text-slate-700" />
            </button>

            {/* Download to coder memory (Two pages with green arrow, Screenshot 5_1) */}
            <button
              onClick={onOpenDownloadModal}
              disabled={!doc}
              className={`p-1.5 rounded text-slate-700 relative ${!doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Download to coder memory"
            >
              <div className="relative">
                <Download className="w-4 h-4 text-emerald-600" />
              </div>
            </button>

            <div className="h-5 w-px bg-slate-400 mx-1" />

            {/* Cut, Copy, Paste, Delete */}
            <button
              onClick={onDeleteSelected}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Cut"
            >
              <Scissors className="w-4 h-4" />
            </button>
            <button
              onClick={onDuplicateSelected}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Copy"
            >
              <Copy className="w-4 h-4" />
            </button>
            <button
              onClick={onDuplicateSelected}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Paste"
            >
              <ClipboardPaste className="w-4 h-4" />
            </button>
            <button
              onClick={onDeleteSelected}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Delete"
            >
              <Trash2 className="w-4 h-4 text-red-600" />
            </button>

            <div className="h-5 w-px bg-slate-400 mx-1" />

            {/* Undo, Redo */}
            <button
              onClick={() => toast.info('Undo')}
              disabled={!doc}
              className={`p-1.5 rounded text-slate-700 ${!doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => toast.info('Redo')}
              disabled={!doc}
              className={`p-1.5 rounded text-slate-700 ${!doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>

            <div className="h-5 w-px bg-slate-400 mx-1" />

            {/* Alignment Tools (Screenshot 8) */}
            <button
              onClick={() => handleAlign('left')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Align Left"
            >
              <AlignLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleAlign('center')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Center Horizontally"
            >
              <AlignCenter className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleAlign('right')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Align Right"
            >
              <AlignRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleAlign('top')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Align Top"
            >
              <AlignVerticalJustifyStart className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleAlign('middle')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Center Vertically"
            >
              <AlignVerticalJustifyCenter className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleAlign('bottom')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 ${!doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Align Bottom"
            >
              <AlignVerticalJustifyEnd className="w-4 h-4" />
            </button>

            {/* 2 Nút Lật Trái, Lật Phải (Rotate Left, Rotate Right) */}
            <div className="h-5 w-px bg-slate-400 mx-1" />

            <button
              onClick={() => handleRotate('left')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
                !doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
              }`}
              title="Lật trái 90° (Rotate Left)"
            >
              <ClarisoftRotateLeftIcon />
            </button>
            <button
              onClick={() => handleRotate('right')}
              disabled={!doc || !selectedFieldId}
              className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
                !doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
              }`}
              title="Lật phải 90° (Rotate Right)"
            >
              <ClarisoftRotateRightIcon />
            </button>

            <div className="h-5 w-px bg-slate-400 mx-1" />

            {/* Zoom In, Out */}
            <button
              onClick={() => onZoomChange(Math.min(5.0, zoom + 0.25))}
              disabled={!doc}
              className={`p-1.5 rounded text-slate-700 ${!doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))}
              disabled={!doc}
              className={`p-1.5 rounded text-slate-700 ${!doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'}`}
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>

            <div className="h-5 w-px bg-slate-400 mx-1" />

            {/* Options */}
            <button
              onClick={onOpenOptionsModal}
              className="p-1.5 rounded hover:bg-slate-200 text-slate-700"
              title="CLARiSOFT Options"
            >
              <Settings className="w-4 h-4 text-blue-600" />
            </button>

            <button
              onClick={() => toast.info('CLARiSOFT Help')}
              className="p-1.5 rounded hover:bg-slate-200 text-slate-700"
              title="Help"
            >
              <HelpCircle className="w-4 h-4 text-blue-600" />
            </button>
          </div>

          {/* 3. Toolbar Row 2: Zoom dropdown, Coder profile, Format, Direct USB button (Screenshot 1, 4) */}
          <div className={`flex items-center gap-2 px-3 py-1 bg-[#f4f5f7] border-b border-slate-300 text-[13px] ${
            !doc ? 'opacity-40' : ''
          }`}>
            {/* Zoom Dropdown (Screenshot 4: 25% to 500%) */}
            <div className="flex items-center gap-1">
              <ZoomIn className="w-3.5 h-3.5 text-slate-600" />
              <select
                disabled={!doc}
                value={zoom}
                onChange={e => onZoomChange(parseFloat(e.target.value))}
                className={`bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] font-mono text-slate-800 focus:outline-none ${
                  !doc ? 'cursor-not-allowed bg-slate-100' : 'cursor-pointer'
                }`}
              >
                {ZOOM_LEVELS.map(z => (
                  <option key={z.value} value={z.value}>
                    {z.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="h-4 w-px bg-slate-300 mx-1" />

            {/* Coder Model Selector Dropdown */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-600 text-[12px]">Coder:</span>
              <select
                value={doc ? doc.targetPrinter.model : ''}
                disabled={!doc}
                onChange={e => {
                  if (!doc) return;
                  const selected = CODER_CATALOG.find(c => c.model === e.target.value);
                  if (selected) {
                    onDocumentChange({
                      ...doc,
                      targetPrinter: {
                        model: selected.model,
                        dpi: selected.dpi,
                        printheadWidthMm: selected.defaultWidthMm,
                        printheadHeightMm: selected.defaultHeightMm
                      }
                    });
                    toast.success(`Đã đổi coder: ${selected.model}`);
                  }
                }}
                className={`bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] font-medium text-slate-800 focus:outline-none max-w-[260px] ${
                  !doc ? 'cursor-not-allowed bg-slate-100' : 'cursor-pointer'
                }`}
              >
                {!doc ? (
                  <option value="">(Chưa có bản tin)</option>
                ) : (
                  Array.from(new Set(CODER_CATALOG.map(c => c.model))).map(m => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Format / Template Dropdown */}
            <div className="flex items-center gap-1.5">
              {doc && isTijMultiHeadCoder(doc.targetPrinter.model) ? (
                <>
                  <span className="text-slate-600 text-[12px]">Template:</span>
                  <select
                    disabled={!doc}
                    onChange={(e) => {
                      if (!doc) return;
                      const tpl = TIJ_TEMPLATES.find((t) => t.id === e.target.value);
                      if (tpl) {
                        onDocumentChange({
                          ...doc,
                          targetPrinter: {
                            ...doc.targetPrinter,
                            printheadHeightMm: tpl.defaultHeightMm,
                          },
                        });
                        toast.info(`Đã đổi chế độ: ${tpl.label} (${tpl.defaultHeightMm}mm)`);
                      }
                    }}
                    className="bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] text-slate-800 focus:outline-none cursor-pointer max-w-[240px]"
                  >
                    {TIJ_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </>
              ) : doc && isCijCoder(doc.targetPrinter.model) ? (
                <>
                  <span className="text-slate-600 text-[12px]">Format:</span>
                  <select
                    disabled={!doc}
                    value={
                      CIJ_FORMATS.find(
                        (f) =>
                          Math.abs(f.heightMm - doc.targetPrinter.printheadHeightMm) < 0.1
                      )?.id || '5-high'
                    }
                    onChange={(e) => {
                      if (!doc) return;
                      const fmt = CIJ_FORMATS.find((f) => f.id === e.target.value);
                      if (fmt) {
                        onDocumentChange({
                          ...doc,
                          targetPrinter: {
                            ...doc.targetPrinter,
                            printheadHeightMm: fmt.heightMm,
                            printheadWidthMm: fmt.widthMm,
                          },
                        });
                        toast.info(`Đã đổi khung in: ${fmt.name} (${fmt.widthMm}x${fmt.heightMm}mm)`);
                      }
                    }}
                    className="bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] text-slate-800 focus:outline-none cursor-pointer max-w-[160px]"
                  >
                    {CIJ_FORMATS.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </>
              ) : (
                <>
                  <span className="text-slate-600 text-[12px]">Format:</span>
                  <select
                    disabled
                    className="bg-slate-100 border border-slate-300 rounded px-2 py-0.5 text-[12px] text-slate-600 opacity-80 cursor-not-allowed focus:outline-none"
                  >
                    <option value="Default">Default</option>
                  </select>
                </>
              )}
            </div>

            {/* Direct Export to USB */}
            <div className="ml-auto flex items-center gap-2">
              <span className="text-slate-500 text-[12px] font-mono">Job:</span>
              <input
                type="text"
                disabled={!doc}
                value={doc?.jobMetadata.jobCode || ''}
                placeholder={!doc ? '(No Document)' : ''}
                onChange={e => {
                  if (!doc) return;
                  onDocumentChange({
                    ...doc,
                    jobMetadata: { ...doc.jobMetadata, jobCode: e.target.value }
                  });
                }}
                className={`w-28 bg-white border border-slate-300 rounded px-2 py-0.5 text-[12px] font-mono font-semibold text-slate-800 ${
                  !doc ? 'opacity-50 cursor-not-allowed bg-slate-100' : ''
                }`}
              />

              <button
                onClick={handleExportUsb}
                disabled={!doc}
                className={`flex items-center gap-1.5 px-3 py-1 text-white rounded text-[12px] font-semibold shadow-sm transition-colors ${
                  !doc
                    ? 'bg-amber-600 opacity-40 cursor-not-allowed'
                    : 'bg-amber-600 hover:bg-amber-700 active:bg-amber-800'
                }`}
                title="Ghi trực tiếp bản tin vào USB cắm trên máy tính"
              >
                <HardDrive className="w-3.5 h-3.5" />
                <span>Xuất USB</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
