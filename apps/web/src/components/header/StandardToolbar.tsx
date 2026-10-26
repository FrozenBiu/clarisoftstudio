import React from 'react';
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
  ZoomIn,
  ZoomOut,
  HelpCircle,
  Settings
} from 'lucide-react';
import { toast } from 'sonner';
import { CiffDocument } from '@claritysoft/ciff-engine';
import {
  ClarisoftRotateLeftIcon,
  ClarisoftRotateRightIcon,
  ClarisoftAlignCenterHIcon,
  ClarisoftAlignCenterVIcon,
  ClarisoftAlignLeftIcon,
  ClarisoftAlignRightIcon,
  ClarisoftAlignTopIcon,
  ClarisoftAlignBottomIcon
} from './ClarisoftIcons';
import { AlignmentType } from '../../types/studio';

interface StandardToolbarProps {
  document: CiffDocument | null;
  selectedFieldId: string | null;
  selectedFieldIds?: string[];
  zoom: number;
  onNewClick: () => void;
  onOpenCiff: () => void;
  onSaveCiff: () => void;
  onOpenDownloadModal: () => void;
  onOpenOptionsModal: () => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onCutSelected?: () => void;
  onCopySelected?: () => void;
  onPaste?: () => void;
  canPaste?: boolean;
  onAlign: (type: AlignmentType) => void;
  onOpenSpacing?: (direction: 'horizontal' | 'vertical') => void;
  onRotate: (direction: 'left' | 'right') => void;
  onZoomChange: (z: number) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  isPropertiesOpen?: boolean;
}

export const StandardToolbar: React.FC<StandardToolbarProps> = ({
  document: doc,
  selectedFieldId,
  selectedFieldIds = [],
  zoom,
  onNewClick,
  onOpenCiff,
  onSaveCiff,
  onOpenDownloadModal,
  onOpenOptionsModal,
  onDeleteSelected,
  onDuplicateSelected,
  onCutSelected,
  onCopySelected,
  onPaste,
  canPaste = false,
  onAlign,
  onOpenSpacing,
  onRotate,
  onZoomChange,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  isPropertiesOpen = false
}) => {
  const isMultiSelected = !!doc && selectedFieldIds.length >= 2;
  return (
    <div className="flex items-center gap-1 px-2 py-1 bg-[#f0f0f0] border-b border-slate-300 overflow-x-auto select-none">
      {/* New */}
      <button
        onClick={onNewClick}
        className="p-1.5 rounded hover:bg-slate-200 text-slate-700"
        title="New Document (Ctrl+N)"
      >
        <FileText className="w-4 h-4 text-blue-600" />
      </button>

      {/* Open */}
      <button
        onClick={onOpenCiff}
        className="p-1.5 rounded hover:bg-slate-200 text-slate-700"
        title="Open CIFF Document (Ctrl+O)"
      >
        <FolderOpen className="w-4 h-4 text-amber-500 fill-amber-400" />
      </button>

      {/* Save */}
      <button
        onClick={onSaveCiff}
        disabled={!doc}
        className={`p-1.5 rounded text-slate-700 ${
          !doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Save CIFF (Ctrl+S)"
      >
        <Save className="w-4 h-4 text-blue-700" />
      </button>

      {/* Print */}
      <button
        onClick={() => toast.info('In bản tin thử nghiệm ra máy in')}
        disabled={!doc}
        className={`p-1.5 rounded text-slate-700 ${
          !doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Print"
      >
        <Printer className="w-4 h-4 text-slate-700" />
      </button>

      {/* Download */}
      <button
        onClick={onOpenDownloadModal}
        disabled={!doc}
        className={`p-1.5 rounded text-slate-700 ${
          !doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Download to coder memory"
      >
        <Download className="w-4 h-4 text-emerald-600" />
      </button>

      <div className="h-5 w-px bg-slate-400 mx-1" />

      {/* Cut, Copy, Paste, Delete */}
      <button
        onClick={onCutSelected || onDeleteSelected}
        disabled={!doc || selectedFieldIds.length === 0 || isPropertiesOpen}
        className={`p-1.5 rounded text-slate-700 ${
          !doc || selectedFieldIds.length === 0 || isPropertiesOpen ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title={isPropertiesOpen ? "Đóng hộp thoại Properties để cắt" : "Cut (Ctrl+X)"}
      >
        <Scissors className="w-4 h-4" />
      </button>
      <button
        onClick={onCopySelected || onDuplicateSelected}
        disabled={!doc || selectedFieldIds.length === 0}
        className={`p-1.5 rounded text-slate-700 ${
          !doc || selectedFieldIds.length === 0 ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Copy (Ctrl+C)"
      >
        <Copy className="w-4 h-4" />
      </button>
      <button
        onClick={onPaste || onDuplicateSelected}
        disabled={!doc || !canPaste}
        className={`p-1.5 rounded text-slate-700 ${
          !doc || !canPaste ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Paste (Ctrl+V)"
      >
        <ClipboardPaste className="w-4 h-4" />
      </button>
      <button
        onClick={onDeleteSelected}
        disabled={!doc || selectedFieldIds.length === 0 || isPropertiesOpen}
        className={`p-1.5 rounded text-slate-700 ${
          !doc || selectedFieldIds.length === 0 || isPropertiesOpen ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title={isPropertiesOpen ? "Đóng hộp thoại Properties để xoá" : "Delete (Del)"}
      >
        <Trash2 className="w-4 h-4 text-red-600" />
      </button>

      <div className="h-5 w-px bg-slate-400 mx-1" />

      {/* Undo, Redo */}
      <button
        onClick={onUndo}
        disabled={!doc || !canUndo}
        className={`p-1.5 rounded text-slate-700 ${
          !doc || !canUndo ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Undo (Ctrl+Z)"
      >
        <Undo2 className="w-4 h-4" />
      </button>
      <button
        onClick={onRedo}
        disabled={!doc || !canRedo}
        className={`p-1.5 rounded text-slate-700 ${
          !doc || !canRedo ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Redo (Ctrl+Shift+Z)"
      >
        <Redo2 className="w-4 h-4" />
      </button>

      <div className="h-5 w-px bg-slate-400 mx-1" />

      {/* Alignment (Requires 2+ fields selected) */}
      <button
        onClick={() => onAlign('center')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Align Center Horizontally (Theo giữa tâm chiều ngang trường chuẩn)"
      >
        <ClarisoftAlignCenterHIcon />
      </button>
      <button
        onClick={() => onAlign('middle')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Align Center Vertically (Theo giữa tâm chiều dọc trường chuẩn)"
      >
        <ClarisoftAlignCenterVIcon />
      </button>
      <button
        onClick={() => onAlign('left')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Align Left (Theo cạnh trái trường chuẩn)"
      >
        <ClarisoftAlignLeftIcon />
      </button>
      <button
        onClick={() => onAlign('right')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Align Right (Theo cạnh phải trường chuẩn)"
      >
        <ClarisoftAlignRightIcon />
      </button>
      <button
        onClick={() => onAlign('top')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Align Top (Theo cạnh trên trường chuẩn)"
      >
        <ClarisoftAlignTopIcon />
      </button>
      <button
        onClick={() => onAlign('bottom')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Align Bottom (Theo cạnh dưới trường chuẩn)"
      >
        <ClarisoftAlignBottomIcon />
      </button>

      {/* Spacing Buttons (Requires 2+ fields selected) */}
      <button
        onClick={() => onOpenSpacing?.('horizontal')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Field Spacing Horizontally (Căn khoảng cách theo chiều ngang)"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M 2 2 L 2 14 M 14 2 L 14 14 M 4 8 L 12 8 M 6 6 L 4 8 L 6 10 M 10 6 L 12 8 L 10 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <button
        onClick={() => onOpenSpacing?.('vertical')}
        disabled={!isMultiSelected}
        className={`p-1.5 rounded text-slate-700 ${
          !isMultiSelected ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Field Spacing Vertically (Căn khoảng cách theo chiều dọc)"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M 2 2 L 14 2 M 2 14 L 14 14 M 8 4 L 8 12 M 6 6 L 8 4 L 10 6 M 6 10 L 8 12 L 10 10" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Rotate */}
      <div className="h-5 w-px bg-slate-400 mx-1" />
      <button
        onClick={() => onRotate('left')}
        disabled={!doc || !selectedFieldId}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Lật trái 90° (Rotate Left)"
      >
        <ClarisoftRotateLeftIcon />
      </button>
      <button
        onClick={() => onRotate('right')}
        disabled={!doc || !selectedFieldId}
        className={`p-1.5 rounded text-slate-700 flex items-center justify-center ${
          !doc || !selectedFieldId ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Lật phải 90° (Rotate Right)"
      >
        <ClarisoftRotateRightIcon />
      </button>

      {/* Zoom In/Out */}
      <div className="h-5 w-px bg-slate-400 mx-1" />
      <button
        onClick={() => onZoomChange(Math.min(5.0, zoom + 0.25))}
        disabled={!doc}
        className={`p-1.5 rounded text-slate-700 ${
          !doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Zoom In"
      >
        <ZoomIn className="w-4 h-4" />
      </button>
      <button
        onClick={() => onZoomChange(Math.max(0.25, zoom - 0.25))}
        disabled={!doc}
        className={`p-1.5 rounded text-slate-700 ${
          !doc ? 'opacity-35 cursor-not-allowed' : 'hover:bg-slate-200'
        }`}
        title="Zoom Out"
      >
        <ZoomOut className="w-4 h-4" />
      </button>

      {/* Options & Help */}
      <div className="h-5 w-px bg-slate-400 mx-1" />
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
  );
};
