import { useEffect, useRef } from 'react';

// Quản lý ngăn xếp các modal đang mở (Modal Stack) để đảm bảo khi bấm Esc,
// chỉ modal ở trên cùng (top-most) xử lý sự kiện
const modalStack: string[] = [];

export interface UseModalEscOptions {
  isOpen: boolean;
  onClose: () => void;
  modalId?: string;
}

/**
 * Hook quản lý phím Escape chuẩn Desktop UX cho các hộp thoại (Modal / Dialog):
 * - Nếu đang focus vào ô input, textarea hoặc dropdown menu (select / combobox):
 *   -> Bấm Esc sẽ hủy target (blur) ra khỏi phần tử đó, KHÔNG đóng hộp thoại.
 * - Nếu không có ô nhập liệu / dropdown nào đang được chọn:
 *   -> Bấm Esc sẽ đóng hộp thoại (gọi onClose).
 * - Tự động quản lý theo dạng ngăn xếp (stack): Nếu có modal con mở đè lên,
 *   bấm Esc sẽ tương tác với modal con trước, không làm đóng modal cha.
 */
export function useModalEscHandler(options: UseModalEscOptions): void;
export function useModalEscHandler(isOpen: boolean, onClose: () => void, modalId?: string): void;
export function useModalEscHandler(
  arg1: UseModalEscOptions | boolean,
  arg2?: () => void,
  arg3?: string
) {
  const isOpen = typeof arg1 === 'boolean' ? arg1 : arg1.isOpen;
  const onClose = typeof arg1 === 'boolean' ? (arg2 ?? (() => {})) : arg1.onClose;
  const modalId = typeof arg1 === 'boolean' ? arg3 : arg1.modalId;

  const autoIdRef = useRef<string>(
    modalId || `modal_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`
  );
  const currentId = modalId || autoIdRef.current;

  useEffect(() => {
    if (!isOpen) return;

    modalStack.push(currentId);

    return () => {
      const idx = modalStack.lastIndexOf(currentId);
      if (idx !== -1) {
        modalStack.splice(idx, 1);
      }
    };
  }, [isOpen, currentId]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;

      // Chỉ modal ở trên cùng (top-most modal) mới được quyền xử lý Escape
      const topModalId = modalStack[modalStack.length - 1];
      if (topModalId !== currentId) {
        return;
      }

      const activeEl = document.activeElement as HTMLElement | null;

      // Kiểm tra xem người dùng có đang focus vào ô nhập liệu hoặc dropdown hay không
      const isInputOrDropdown =
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.tagName === 'SELECT' ||
          activeEl.getAttribute('role') === 'combobox' ||
          activeEl.getAttribute('role') === 'listbox' ||
          activeEl.getAttribute('role') === 'menu' ||
          activeEl.isContentEditable);

      if (isInputOrDropdown) {
        // Chỉ bỏ target (blur) ra khỏi ô input / dropdown, KHÔNG đóng modal
        e.preventDefault();
        e.stopPropagation();
        activeEl.blur();
        return;
      }

      // Khi không có ô input/dropdown nào đang được focus -> Đóng hộp thoại
      e.preventDefault();
      e.stopPropagation();
      onClose();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, currentId]);
}

/**
 * Kiểm tra xem có bất kỳ modal nào đang mở trên màn hình hay không.
 */
export function isAnyModalOpen(): boolean {
  return modalStack.length > 0;
}
