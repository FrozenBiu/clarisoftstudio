import React, { useState } from 'react';
import { toast } from 'sonner';
import { CiffDocument } from '@claritysoft/ciff-engine';
import { AlignmentType } from '../../types/studio';

interface MenuBarProps {
  document: CiffDocument | null;
  onNewClick: () => void;
  onOpenCiff: () => void;
  onSaveCiff: () => void;
  onSaveAsCiff?: () => void;
  onExportUsb: () => void;
  onOpenDownloadModal: () => void;
  onOpenOptionsModal: () => void;
  onOpenPropertiesModal: () => void;
  onDeleteSelected: () => void;
  onDuplicateSelected: () => void;
  onCutSelected?: () => void;
  onCopySelected?: () => void;
  onPaste?: () => void;
  canPaste?: boolean;
  onAlign: (type: AlignmentType) => void;
  onOpenSpacing?: (direction: 'horizontal' | 'vertical') => void;
  onRotate: (direction: 'left' | 'right') => void;
  selectedFieldId: string | null;
  selectedFieldIds?: string[];
  showToolbar: boolean;
  onToggleToolbar?: () => void;
  zoom: number;
  onZoomChange: (z: number) => void;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndo?: boolean;
  canRedo?: boolean;
  onOpenSubImagePreview?: () => void;
  onOpenFilePropertiesModal?: () => void;
  isPropertiesOpen?: boolean;
}

export const MenuBar: React.FC<MenuBarProps> = ({
  document: doc,
  onNewClick,
  onOpenCiff,
  onSaveCiff,
  onSaveAsCiff,
  onExportUsb,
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
  onAlign,
  onOpenSpacing,
  onRotate,
  selectedFieldId,
  selectedFieldIds = [],
  showToolbar,
  onToggleToolbar,
  onZoomChange,
  onUndo,
  onRedo,
  canUndo = false,
  canRedo = false,
  onOpenSubImagePreview,
  isPropertiesOpen = false
}) => {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);

  const closeMenu = () => setActiveMenu(null);

  return (
    <div className="flex items-center px-2 py-0.5 border-b border-slate-300 bg-[#f5f6f7] text-[13px] relative select-none">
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
            <div className="absolute top-full left-0 mt-0.5 w-52 bg-white border border-slate-300 shadow-xl py-1 z-[100] text-[13px]">
              <button
                onClick={() => {
                  onNewClick();
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
              >
                <span>New...</span>
                <span className="text-slate-400 text-xs">Ctrl+N</span>
              </button>
              <button
                onClick={() => {
                  onOpenCiff();
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
              >
                <span>Open...</span>
                <span className="text-slate-400 text-xs">Ctrl+O</span>
              </button>
              <button
                onClick={() => {
                  if (!doc) return;
                  onSaveCiff();
                  closeMenu();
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
                  if (onSaveAsCiff) {
                    onSaveAsCiff();
                  } else {
                    onSaveCiff();
                  }
                  closeMenu();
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
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
              >
                <span>User Level...</span>
                <span className="text-slate-400 text-xs">Ctrl+U</span>
              </button>
              <button
                onClick={() => {
                  toast.info('Date Calculations: Hỗ trợ tự động tính hạn dùng (Sell By / Use By offset)');
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
              >
                Date Calculations...
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  onExportUsb();
                  closeMenu();
                }}
                disabled={!doc}
                className={`w-full text-left px-4 py-1.5 ${
                  !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                Export to USB...
              </button>
              <button
                onClick={() => {
                  onOpenDownloadModal();
                  closeMenu();
                }}
                disabled={!doc}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Download...</span>
                <span className="text-slate-400 text-xs">Ctrl+P</span>
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  if (!doc) return;
                  if (onOpenFilePropertiesModal) onOpenFilePropertiesModal();
                  closeMenu();
                }}
                disabled={!doc}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Properties...</span>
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
            <div className="absolute top-full left-0 mt-0.5 w-52 bg-white border border-slate-300 shadow-xl py-1 z-[100] text-[13px]">
              <button
                onClick={() => {
                  onUndo?.();
                  closeMenu();
                }}
                disabled={!doc || !canUndo}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  !doc || !canUndo ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Undo</span>
                <span className="text-slate-400 text-xs">Ctrl+Z</span>
              </button>
              <button
                onClick={() => {
                  onRedo?.();
                  closeMenu();
                }}
                disabled={!doc || !canRedo}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  !doc || !canRedo ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Redo</span>
                <span className="text-slate-400 text-xs">Ctrl+Shift+Z</span>
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  (onCutSelected || onDeleteSelected)();
                  closeMenu();
                }}
                disabled={selectedFieldIds.length === 0 || isPropertiesOpen}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  selectedFieldIds.length === 0 || isPropertiesOpen ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Cut</span>
                <span className="text-slate-400 text-xs">Ctrl+X</span>
              </button>
              <button
                onClick={() => {
                  (onCopySelected || onDuplicateSelected)();
                  closeMenu();
                }}
                disabled={selectedFieldIds.length === 0}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  selectedFieldIds.length === 0 ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Copy</span>
                <span className="text-slate-400 text-xs">Ctrl+C</span>
              </button>
              <button
                onClick={() => {
                  (onPaste || onDuplicateSelected)();
                  closeMenu();
                }}
                disabled={!canPaste}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  !canPaste ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Paste</span>
                <span className="text-slate-400 text-xs">Ctrl+V</span>
              </button>
              <button
                onClick={() => {
                  onDeleteSelected();
                  closeMenu();
                }}
                disabled={selectedFieldIds.length === 0 || isPropertiesOpen}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  selectedFieldIds.length === 0 || isPropertiesOpen ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Delete</span>
                <span className="text-slate-400 text-xs">Del</span>
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  onDuplicateSelected();
                  closeMenu();
                }}
                disabled={selectedFieldIds.length === 0}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  selectedFieldIds.length === 0 ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Duplicate</span>
                <span className="text-slate-400 text-xs">Ctrl+D</span>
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
            <div className="absolute top-full left-0 mt-0.5 w-48 bg-white border border-slate-300 shadow-xl py-1 z-[100] text-[13px]">
              <button
                onClick={() => {
                  onToggleToolbar?.();
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
              >
                <span>Toolbar</span>
                <span>{showToolbar ? '✓' : ''}</span>
              </button>
              <button
                onClick={() => {
                  if (onOpenSubImagePreview) onOpenSubImagePreview();
                  closeMenu();
                }}
                disabled={!doc}
                className={`w-full text-left px-4 py-1.5 flex items-center justify-between ${
                  !doc ? 'text-slate-400 cursor-not-allowed' : 'hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span>Sub Image Preview...</span>
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  onZoomChange(1.0);
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
              >
                Zoom 100%
              </button>
              <button
                onClick={() => {
                  onZoomChange(2.0);
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
              >
                Zoom 200%
              </button>
            </div>
          )}
        </div>

        {/* Format Menu */}
        <div className="relative">
          <button
            onClick={() => setActiveMenu(activeMenu === 'format' ? null : 'format')}
            className={`px-2 py-0.5 rounded hover:bg-slate-200 transition-colors ${
              activeMenu === 'format' ? 'bg-slate-300' : ''
            }`}
          >
            Format
          </button>
          {activeMenu === 'format' && (
            <div className="absolute top-full left-0 mt-0.5 w-60 bg-white border border-slate-300 shadow-xl py-1 z-[100] text-[13px]">
              <button
                onClick={() => {
                  onAlign('left');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Align Left
              </button>
              <button
                onClick={() => {
                  onAlign('center');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Center Horizontally
              </button>
              <button
                onClick={() => {
                  onAlign('right');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Align Right
              </button>
              <button
                onClick={() => {
                  onAlign('top');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Align Top
              </button>
              <button
                onClick={() => {
                  onAlign('middle');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Center Vertically
              </button>
              <button
                onClick={() => {
                  onAlign('bottom');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Align Bottom
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  onOpenSpacing?.('horizontal');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Field Spacing Horizontally...
              </button>
              <button
                onClick={() => {
                  onOpenSpacing?.('vertical');
                  closeMenu();
                }}
                disabled={selectedFieldIds.length < 2}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Field Spacing Vertically...
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  onRotate('left');
                  closeMenu();
                }}
                disabled={!selectedFieldId}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Rotate Left 90°
              </button>
              <button
                onClick={() => {
                  onRotate('right');
                  closeMenu();
                }}
                disabled={!selectedFieldId}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Rotate Right 90°
              </button>
              <div className="h-px bg-slate-200 my-1" />
              <button
                onClick={() => {
                  onOpenPropertiesModal();
                  closeMenu();
                }}
                disabled={!selectedFieldId}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white disabled:opacity-40"
              >
                Field Properties...
              </button>
            </div>
          )}
        </div>

        {/* Tools Menu */}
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
            <div className="absolute top-full left-0 mt-0.5 w-48 bg-white border border-slate-300 shadow-xl py-1 z-[100] text-[13px]">
              <button
                onClick={() => {
                  onOpenOptionsModal();
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
              >
                Options...
              </button>
              <button
                onClick={() => {
                  toast.info('Language: English (en.clang.xml)');
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
              >
                <span>Language...</span>
                <span className="text-slate-400 text-xs">Ctrl+I</span>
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
            <div className="absolute top-full left-0 mt-0.5 w-56 bg-white border border-slate-300 shadow-xl py-1 z-[100] text-[13px]">
              <button
                onClick={() => {
                  toast.info('CLARiSOFT Help & Documentation');
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white flex items-center justify-between"
              >
                <span>CLARiSOFT Help</span>
                <span className="text-slate-400 text-xs">F1</span>
              </button>
              <button
                onClick={() => {
                  toast.info('ClariSoft Studio v1.0 - Videojet / CLARiTY Message Designer');
                  closeMenu();
                }}
                className="w-full text-left px-4 py-1.5 hover:bg-blue-600 hover:text-white"
              >
                About ClariSoft Studio
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
