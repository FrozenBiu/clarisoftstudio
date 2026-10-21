---
description: Workflow phát triển tính năng chuẩn Contract-First cho ClariSoft Studio
---

### Quy trình 4 bước Contract-First cho ClariSoft Studio

1. **Bước 1: Định nghĩa Interface & IPC Contract**
   - Xác định hành vi OS/Hệ thống cần thiết (mở file, lưu file CIFF, quét ổ USB, ghi file vào USB,...).
   - Khai báo kiểu TypeScript rõ ràng trong `apps/web/src/types/electron.d.ts` (mở rộng interface `ElectronAPI`).

2. **Bước 2: Cài đặt Handler trong Main Process**
   - Thêm handler trong `apps/web/electron/main.cjs`.
   - Bắt buộc dùng `ipcMain.handle(channel, async (event, args) => ...)` để xử lý bất đồng bộ, trả về Promise kết quả có cấu trúc `{ success, ... }`.

3. **Bước 3: Đăng ký Preload Script**
   - Cập nhật `apps/web/electron/preload.cjs`.
   - Expose hàm wrapper gọi `ipcRenderer.invoke(channel, args)` tương ứng vào `window.electronAPI`.

4. **Bước 4: Tích hợp Giao diện ở Renderer**
   - Sử dụng các component hiện đại tại `apps/web/src/` (Tailwind CSS, Lucide icons, Sonner toast notification).
   - Gọi phương thức thông qua `window.electronAPI?.methodName(...)`. Có cơ chế fallback khi chạy ở chế độ Web thuần (trình duyệt không có Electron).

5. **Bước 5: Kiểm tra tính toàn vẹn (Verification)**
   - Chạy lệnh kiểm tra typecheck và unit test:
     ```bash
     pnpm typecheck
     pnpm test
     ```
