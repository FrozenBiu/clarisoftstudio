# Antigravity Agent Rules: Electron + React + CIFF Engine Architecture

## 1. Core Architecture & Process Boundaries (Monorepo)

Dự án là pnpm monorepo gồm hai package chính:
- `packages/ciff-engine`: Core parser, serializer, validator và USB packaging logic. Pure TypeScript, độc lập hoàn toàn với Electron và DOM.
- `apps/web`: Ứng dụng desktop đóng gói bằng Electron + React.

### Ranh giới tiến trình (Process Boundaries):
- **Main Process (`apps/web/electron/main.cjs`)**:
  - Chạy môi trường Node.js.
  - Quản lý OS APIs, window lifecycle, hệ thống file thực, quét ổ USB (`Get-CimInstance Win32_LogicalDisk`), ghi file trực tiếp.
  - Xử lý bất đồng bộ qua `ipcMain.handle(...)`.
- **Preload Bridge (`apps/web/electron/preload.cjs`)**:
  - Secure bridge duy nhất kết nối Main và Renderer.
  - TUYỆT ĐỐI không đưa business logic vào đây.
  - Chỉ expose hàm có kiểm soát thông qua `contextBridge.exposeInMainWorld('electronAPI', ...)`.
- **Renderer (`apps/web/src/`)**:
  - Web runtime (Chromium + React + Vite).
  - TUYỆT ĐỐI KHÔNG import trực tiếp các module Node.js (`fs`, `child_process`, `path`) hay electron modules.
  - Mọi thao tác phần cứng/OS đều phải gọi thông qua `window.electronAPI`.
- **Security Defaults**:
  - Luôn duy trì `contextIsolation: true`, `nodeIntegration: false`, `sandbox: false` (chỉ mở quyền cần thiết cho preload bridge).

## 2. Type-Safe IPC Contract (Single Source of Truth)

- Định nghĩa duy nhất tại: `apps/web/src/types/electron.d.ts`.
- Mọi channel mới hoặc dữ liệu gửi qua IPC đều phải được khai báo kiểu rõ ràng trong interface `ElectronAPI`:
  ```ts
  export interface ElectronAPI {
    isElectron: boolean;
    // ... các method trả về Promise<ResultType>
  }
  ```
- Không sử dụng `any` cho payloads hay IPC handlers.

## 3. Package Management & Dependencies

- BẮT BUỘC dùng `pnpm` để cài đặt, cập nhật và quản lý packages. Tuyệt đối không dùng npm hoặc yarn.
- Khi cài thư viện cho web: `pnpm --filter web add <pkg>`.
- Khi cài thư viện cho ciff-engine: `pnpm --filter @claritysoft/ciff-engine add <pkg>`.

## 4. UI & Frontend Guidelines

- Sử dụng Tailwind CSS, Lucide icons và Sonner để hiển thị toast notification (TUYỆT ĐỐI KHÔNG dùng `alert()`).
- State management: Ưu tiên state nội bộ component hoặc store nhẹ, chỉ gọi IPC sang Main khi cần đọc/ghi file hoặc tương tác thiết bị ngoại vi.

## 5. Verification Commands

- Trước khi hoàn thành tác vụ, luôn chạy kiểm tra tính toàn vẹn:
  ```bash
  pnpm typecheck
  pnpm test
  ```
