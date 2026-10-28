import { useEffect } from 'react';
import { toast } from 'sonner';
import { useStudioStore } from '../store/useStudioStore';
import { useCiffFileIO } from './useCiffFileIO';

export function useKeyboardShortcuts() {
  const document = useStudioStore((s) => s.document);
  const selectedFieldId = useStudioStore((s) => s.selectedFieldId);
  const deleteSelectedField = useStudioStore((s) => s.deleteSelectedField);
  const duplicateSelectedField = useStudioStore((s) => s.duplicateSelectedField);
  const copySelectedFields = useStudioStore((s) => s.copySelectedFields);
  const cutSelectedFields = useStudioStore((s) => s.cutSelectedFields);
  const pasteFields = useStudioStore((s) => s.pasteFields);
  const nudgeSelectedField = useStudioStore((s) => s.nudgeSelectedField);
  const setModalOpen = useStudioStore((s) => s.setModalOpen);
  const openSelectCoderModal = useStudioStore((s) => s.openSelectCoderModal);
  const undo = useStudioStore((s) => s.undo);
  const redo = useStudioStore((s) => s.redo);
  const { saveCiff, openCiff } = useCiffFileIO();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      // Khi đang mở bất kỳ hộp thoại nào (đặc biệt là FieldPropertiesModal),
      // tuyệt đối không cho phép phím tắt tác động đến các phần tử trên canvas
      const { modals } = useStudioStore.getState();
      const isAnyModalOpen = Object.values(modals).some(Boolean);
      if (isAnyModalOpen) {
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        deleteSelectedField();
      } else if ((e.key === 'z' || e.key === 'Z') && (e.ctrlKey || e.metaKey) && e.shiftKey) {
        e.preventDefault();
        redo();
      } else if (e.key === 'y' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        redo();
      } else if (e.key === 'z' && (e.ctrlKey || e.metaKey) && !e.shiftKey) {
        e.preventDefault();
        undo();
      } else if (e.key === 's' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        saveCiff(document);
      } else if (e.key === 'o' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        openCiff();
      } else if (e.key === 'c' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        copySelectedFields();
      } else if (e.key === 'v' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        pasteFields();
      } else if (e.key === 'x' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        cutSelectedFields();
      } else if (e.key === 'd' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        duplicateSelectedField();
      } else if (e.key === 'n' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        openSelectCoderModal('new');
      } else if (e.key === 'p' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setModalOpen('isDownloadOpen', true);
      } else if (e.key === 'u' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toast.info('User Level: Administrator (Full Access)');
      } else if (e.key === 'i' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        toast.info('Language: English (en.clang.xml)');
      } else if (e.key === 'F1') {
        e.preventDefault();
        toast.info('CLARiSOFT Help & Documentation');
      } else if (selectedFieldId && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 0.1 : 0.5;
        let dx = 0;
        let dy = 0;
        if (e.key === 'ArrowUp') dy = -step;
        if (e.key === 'ArrowDown') dy = step;
        if (e.key === 'ArrowLeft') dx = -step;
        if (e.key === 'ArrowRight') dx = step;
        nudgeSelectedField(dx, dy);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    selectedFieldId,
    document,
    deleteSelectedField,
    duplicateSelectedField,
    copySelectedFields,
    cutSelectedFields,
    pasteFields,
    nudgeSelectedField,
    setModalOpen,
    saveCiff,
    openCiff,
    undo,
    redo
  ]);
}
