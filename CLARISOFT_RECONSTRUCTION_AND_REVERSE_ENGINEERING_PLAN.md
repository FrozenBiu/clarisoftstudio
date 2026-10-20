# Kế Hoạch Nghiên Cứu Phần Mềm Gốc & Tái Tạo 1:1 Ứng Dụng Desktop CLARiSOFT

> **Mục tiêu**: Truy cập trực tiếp vào bản cài đặt phần mềm **CLARiSOFT gốc (v4.510 SP20)** trên máy tính, khai thác toàn bộ giao diện, tài nguyên nhị phân, logic nghiệp vụ từ các DLL lõi và tài liệu hướng dẫn chính thức, sau đó tái tạo phiên bản **Desktop App Electron** đạt chuẩn **1:1 về UI/UX, chức năng và độ tương thích 100% với máy in Videojet**.

---

## I. HIỆN TRẠNG & TÀI NGUYÊN SẴN CÓ TRÊN MÁY

### 1. Phần mềm gốc CLARiSOFT đã phát hiện trên hệ điều hành
- **Đường dẫn thư mục chạy chính**:  
  `C:\Program Files (x86)\CLARICOM\CLARiSOFT\`
  - `CLARiSOFT.exe` (1.68 MB - file thực thi chính, chứa 61 Dialog Templates & 8 Menu Templates).
  - `CLARiSOFT.chm` (File tài liệu Compiled HTML Help chính thức của Videojet).
  - `CLARiSOFT Print Manager.exe` (Bộ quản lý in ấn).
- **Hệ thống DLL lõi & Dữ liệu**:  
  `C:\Program Files (x86)\CLARICOM\Data\`
  - `CLEquipmentData.dll`: Danh mục toàn bộ các dòng máy in Videojet, DPI, khổ in tối đa.
  - `CLCSBarcodeField.dll`: Xử lý toàn bộ logic mã vạch 1D & 2D, quy chuẩn GS1.
  - `CLCSTextBasedField.dll` & `CiffDateFormats.dll`: Xử lý text, ma trận chấm, mặt nạ Date/Time.
  - `CiffMgr.dll`: Cấu trúc và bộ phân tích cú pháp tệp XML CIFF.
  - `ZBC2.dll`, `Enums.tlb`: Tập hợp kiểu dữ liệu và bảng liệt kê (Enums) của hãng.

### 2. Ứng dụng Desktop mới hiện tại của dự án
- **Monorepo (pnpm workspace)**:
  - `packages/ciff-engine`: Thư viện lõi TypeScript đọc/ghi tệp `.ciff` và đóng gói USB.
  - `apps/web`: Ứng dụng React 18 + Vite + Tailwind CSS + Lucide Icons + Sonner Toasts.
  - `apps/web/electron`: Bộ nạp Electron Desktop (`main.cjs`, `preload.cjs`), hỗ trợ Native Dialogs và quét ghi trực tiếp USB qua Win32 WMI.

---

## II. LỘ TRÌNH TRIỂN KHAI 5 GIAI ĐOẠN (CHI TIẾT)

```
┌────────────────────────────────────────────────────────┐
│ GIAI ĐOẠN 1: Bóc Tách Tài Nguyên Win32 & Tài Liệu Gốc   │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│ GIAI ĐOẠN 2: Bóc Tách Logic Nghiệp Vụ Từ Các DLL Lõi    │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│ GIAI ĐOẠN 3: Tái Tạo Giao Diện & Tính Năng Chuẩn 1:1   │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│ GIAI ĐOẠN 4: Hoàn Thiện Tương Tác Native & Xuất USB     │
└──────────────────────────┬─────────────────────────────┘
                           │
┌──────────────────────────▼─────────────────────────────┐
│ GIAI ĐOẠN 5: Đối Chiếu Nhị Phân & Đóng Gói File Cài (.exe)│
└────────────────────────────────────────────────────────┘
```

---

### GIAI ĐOẠN 1: Bóc Tách Tài Nguyên Win32 & Cẩm Nang Hướng Dẫn Gốc

#### Mục tiêu:
Trích xuất toàn bộ bố cục, kích thước pixel, Control ID, nhãn chữ, phím tắt và hình ảnh từ phần mềm gốc mà không cần đoán mò.

#### Các đầu việc cụ thể:
1. **Trích xuất 61 Dialog Templates (`DIALOGEX`) từ `CLARiSOFT.exe`**:
   - Viết script tự động quét và parse cấu trúc `DIALOGEX` từ tài nguyên PE của `CLARiSOFT.exe`.
   - Xuất ra JSON/Markdown gồm:
     - Tên Dialog, kích thước `(cx, cy)`.
     - Danh sách tất cả controls: vị trí `(x, y)`, kích thước `(w, h)`, kiểu control (`Button`, `Edit`, `ComboBox`, `ListBox`, `Static`), Style flags và Caption text tiếng Anh.
2. **Trích xuất 8 Menus & Accelerators (`MENU`, `STRINGTABLE`)**:
   - Bóc tách cấu trúc cây Menu: `File`, `Edit`, `View`, `Tools`, `Help`.
   - Danh sách toàn bộ hotkeys: `Ctrl+N`, `Ctrl+O`, `Ctrl+S`, `Ctrl+D`, `Ctrl+I`, `Del`, v.v.
   - Trích xuất toàn bộ chuỗi thông báo lỗi, cảnh báo trong String Table để đưa vào Sonner toasts.
3. **Trích xuất Bitmaps & Icons gốc**:
   - Trích xuất các biểu tượng Toolbar (chìa khóa license, tờ giấy spark, đĩa mềm, máy in, download 2 tờ giấy mũi tên xanh, bộ nút căn lề alignment).
   - Trích xuất các biểu tượng của 11 nút công cụ **CLARiSOFT Toolbox** (Text, Time, Date, Counter, Price, Barcodes, Logo, Drawing, Text Block, Rich Text).
4. **Giải nén cẩm nang trợ giúp `CLARiSOFT.chm`**:
   - Bóc tách toàn bộ tài liệu HTML từ `CLARiSOFT.chm` thành kho tài liệu cục bộ để tra cứu từng trường tính năng, công thức toán học tính ngày bù hạn dùng, quy tắc mã vạch và tham số in.

---

### GIAI ĐOẠN 2: Bóc Tách Logic Nghiệp Vụ Từ Các Thư Viện Lõi (DLL)

#### Mục tiêu:
Đảm bảo các thuật toán tính toán, danh mục máy in, cấu trúc file CIFF và quy tắc kiểm tra hợp lệ của ứng dụng mới khớp hoàn toàn với hãng.

#### Các đầu việc cụ thể:
1. **Trích xuất Database Coder từ `CLEquipmentData.dll`**:
   - Dump Type Library (COM TLB) của `CLEquipmentData.dll` để lấy toàn bộ:
     - Danh mục máy in: DataFlex 6530, 6420, 6330, 6320, 6230, 2300 Series (2310, 2320, 2330, 2340, 2350, 2351, 2360, 2361), 9550, VJ1550, VJ1650, VJ1860...
     - Chế độ in: `Continuous` (in liên tục) vs `Intermittent` (in gián đoạn).
     - Chiều rộng và chiều cao đầu in chuẩn (`printheadWidthMm`, `printheadHeightMm`).
     - Độ phân giải thực: 180 DPI (Case coders), 200 DPI (CIJ), 300 DPI (Thermal Transfer DataFlex).
2. **Bóc tách thuật toán Barcode & GS1 từ `CLCSBarcodeField.dll`**:
   - Quy tắc tính check-digit: Modulo 10, Modulo 11, GS1 Application Identifiers (AI `(01)`, `(10)`, `(17)`...).
   - Bảng ánh xạ độ rộng module (X-Dimension) và độ phóng đại (Mag 1-6).
   - Quy cách định vị text người đọc được (Human Readable: Below, Above, None).
3. **Bóc tách Date/Time & Counter từ `CiffDateFormats.dll` & `CLCSTextBasedField.dll`**:
   - Các định dạng ngày hỗ trợ: `DD/MM/YYYY`, `MM/DD/YYYY`, `YYYY.MM.DD`, Julian Day `JJJ`, Week of Year `WW`.
   - Quy tắc nhảy giờ ca sản xuất (Start of Day / Shift rollover).
   - Bộ đếm: Rollover limit, Padding character (`'0'`), bước nhảy (`Step`).

---

### GIAI ĐOẠN 3: Tái Tạo Giao Diện & Trải Nghiệm Người Dùng (UI/UX 1:1)

#### Mục tiêu:
Dựng lại giao diện chính xác theo từng pixel dựa trên resource đã bóc tách và các ảnh chụp trong thư mục `source/`, giữ font chữ to rõ (+2 đơn vị) cho người vận hành.

#### Các màn hình & thành phần:
1. **Windows Menu Bar & Double Toolbar (Hàng 1 & Hàng 2)**:
   - Menu chuẩn Windows: `File`, `Edit`, `View`, `Tools`, `Help`.
   - Toolbar Hàng 1: Đầy đủ các icon chuẩn (License Key, New, Open, Save, Print, Download, Cut, Copy, Paste, Delete, Undo, Redo, Align Left/Center/Right/Top/Middle/Bottom, Same Width/Height/Size, Zoom In/Out, Options, Help).
   - Toolbar Hàng 2: Dropdown Zoom (`25%` đến `500%`), Dropdown Coder, Dropdown Format (`Default`), nút bấm **Xuất USB**.
2. **CLARiSOFT Toolbox (Cột công cụ bên trái)**:
   - Khung xám thép đậm đặc trưng với tiêu đề **CLARiSOFT Toolbox**.
   - 11 nút công cụ lớn với biểu tượng và nhãn to rõ (Text, Time, Date, Counter, Price, Sec Barcode, Prim Barcode, Logo, Drawing, Text Block, Rich Text).
3. **Vùng vẽ Canvas & Thước đo Millimeter**:
   - Nền ngoài màu cam ribbon Videojet (`#f39200` / `#ea580c`).
   - Khung in trắng tự động thay đổi theo kích thước của máy in đã chọn.
   - Thước đo Top & Left Ruler vạch chia 5mm, số đo 10, 20, 30, 40...
   - 8 điểm neo hình vuông màu xanh dương (Blue handles) quanh đối tượng khi chọn.
   - Nhấp đúp chuột vào bất kỳ đối tượng để mở ngay hộp thoại thuộc tính.
4. **Thanh trạng thái Bottom Status Bar**:
   - Hiển thị chữ `Ready`, tên Coder, `Sub-Image 1`.
   - Hiển thị tọa độ con trỏ chuột thời gian thực tính bằng mm (`X, Y mm`).
5. **4 Hộp thoại Modal chuẩn 1:1**:
   - **`SelectCoderModal`**: Cây phân cấp Coder, logo CLARiSOFT bên trái, input Image Width/Height mm tự động điền.
   - **`DownloadModal`**: Tùy chọn Real-Time Coder / Windows Printer, số lượng Unlimited, các nút Current image / File / Database Record.
   - **`OptionsModal`**: 6 tabs (Editing, General, Printing, Database Setup, Print Mode, SSCC), chỉnh Snap grid 5mm, đổi màu nền Cam/Trắng, cấu hình IP mạng TCP/IP & Serial.
   - **`FieldPropertiesModal`**: Tabs Text/Barcode, Font, General với đầy đủ Preview trực quan, Font Size Dots, Bold, Justification, In âm bản (Inverse), Tọa độ X/Y mm và góc xoay.

---

### GIAI ĐOẠN 4: Hoàn Thiện Tương Tác Native & Xuất Bản Tin USB

#### Mục tiêu:
Ứng dụng desktop tương tác mượt mà với phần cứng máy tính và ổ đĩa USB, không còn phụ thuộc vào trình duyệt web.

#### Các tính năng:
1. **Native Open / Save Dialog**:
   - Hộp thoại lưu/mở file `.ciff` chuẩn hệ điều hành Windows.
2. **Tự động quét và ghi trực tiếp vào USB Flash Drive**:
   - Sử dụng Win32 WMI (`DriveType = 2` Removable Media).
   - Tự động nhận diện ký tự ổ đĩa USB (ví dụ: `E:\`, `F:\`).
   - Ghi thẳng file bản tin vào:
     - Thư mục gốc: `/<JOB_NAME>.ciff`
     - Thư mục nạp Job của máy in: `/JOBS/<JOB_NAME>.ciff`
3. **Dự phòng gói ZIP USB Package**:
   - Nếu không có USB cắm sẵn, tự động đóng gói file `.zip` kèm file `README_USB.txt` hướng dẫn người dùng định dạng FAT32.
4. **Sẵn sàng module TCP/IP Socket (Cổng 3001)**:
   - Hỗ trợ gửi lệnh và file trực tiếp tới máy in qua mạng nội bộ mà không cần cắm rút USB.

---

### GIAI ĐOẠN 5: Kiểm Thử Đối Chiếu Nhị Phân & Đóng Gói Bộ Cài (.exe)

#### Mục tiêu:
Xác thực file xuất ra tương thích 100% với máy in Videojet và đóng gói thành tệp cài đặt tiện lợi cho người dùng cuối.

#### Các bước thực hiện:
1. **Kiểm thử so khớp file CIFF (Binary / XML Hex Diff)**:
   - Tạo cùng 1 bản tin mẫu trên CLARiSOFT gốc và ứng dụng mới của chúng ta.
   - So sánh từng thẻ XML, các thuộc tính tọa độ, mã vạch và font chữ để đảm bảo máy in nạp thành công 100% không báo lỗi cú pháp.
2. **Đóng gói ứng dụng Desktop bằng `electron-builder`**:
   - Cấu hình file build:
     - Tên ứng dụng: `ClaritySoft Studio`
     - Icon: Logo chuẩn của hãng
     - Target: `NSIS` (Bộ cài đặt Setup `.exe`) hoặc `Portable` (Chạy ngay không cần cài đặt).

---

## IV. TIẾN ĐỘ THỰC HIỆN ĐÃ ĐẠT ĐƯỢC

### 1. Bóc Tách Toàn Diện Tài Nguyên & Logic Nghiệp Vụ Hãng (Hoàn thành 100%)
- [x] **Trích xuất 61 Dialogs PE** từ `CLARiSOFT.exe` lưu tại `clarisoft_extracted_dialogs.json`.
- [x] **Trích xuất 8 Menus & Accelerators** lưu tại `clarisoft_extracted_menus.json`. Menu `#128` là Menu chính đầy đủ command IDs.
- [x] **Trích xuất StringTable** lưu tại `clarisoft_extracted_strings.json`.
- [x] **Trích xuất tất cả Dialogs trong DLLs trường bản tin**:
  - `CLCSTextBasedField.dll`: Dialogs #106 (Text), #111 (Font), #116 (General).
  - `CLCSBarcodeField.dll`: Dialogs #108 (Barcode), #202 (GS1 EAN-128 Builder).
  - `CLAdvDateFormat.dll`: Dialog #201 (`IDD_DATEFORMAT`).
  - `CLJobSelection.dll`: 21 Dialogs.
- [x] **Sao chép và giải mã tập tin cấu hình cốt lõi**:
  - `en.clang.xml` (6.856 dòng, 6.317 chuỗi song ngữ).
  - `Claricom.INI`: Bảng mã hóa phút công nghiệp `[minutecodes]` (`00=AG` ... `59=FP`), giờ `[hourcodes]` (`00=A` ... `23=Z`), thứ `[dayofweekcodes]`, tháng `[monthcodes]`, năm `[yearofdecadecodes]`, ca `[shiftcodes]`.
  - Sao chép logo gốc của hãng `CLARiSOFT LOGO.bmp` vào `apps/web/public/clarisoft_logo.bmp`.

### 2. Tích Hợp Thư Viện Lõi `@claritysoft/ciff-engine` (Hoàn thành 100%)
- [x] `DateCodeCalculator` ([date-codes.ts](file:///e:/VisualStudioCode/MyProjects/ClaritySoft/packages/ciff-engine/src/date-codes.ts)): Tính toán tự động hạn dùng (Offset Days), mã hóa phút `AG-FP`, mã hóa giờ `A-Z`, mã hóa tháng `JA-DE`, ngày Julian `JJJ`.
- [x] `Gs1Helper` ([gs1-helper.ts](file:///e:/VisualStudioCode/MyProjects/ClaritySoft/packages/ciff-engine/src/gs1-helper.ts)): Tính toán Modulo 10 check-digit chuẩn GS1 cho EAN-13, EAN-8, GS1-128, ITF-14, SSCC.

### 3. Tái Tạo Giao Diện 1:1 Chuẩn CLARiSOFT (Hoàn thành 100%)
- [x] **Menu Bar & Double Toolbar** ([Header.tsx](file:///e:/VisualStudioCode/MyProjects/ClaritySoft/apps/web/src/components/Header.tsx)): Chuẩn Menu #128 với đầy đủ phím tắt (`Ctrl+N`, `Ctrl+O`, `Ctrl+S`, `Ctrl+U`, `Ctrl+I`, `Ctrl+D`, `Del`), submenus Alignment và Rotation, tooltip "Download to coder memory" chuẩn ảnh `5_1.png`.
- [x] **CLARiSOFT Toolbox 11 nút** ([Toolbar.tsx](file:///e:/VisualStudioCode/MyProjects/ClaritySoft/apps/web/src/components/Toolbar.tsx)): Font to rõ (+2 đơn vị), icon trực quan, hiệu ứng Win32 chuẩn.
- [x] **Canvas & Millimeter Rulers** ([CanvasWorkspace.tsx](file:///e:/VisualStudioCode/MyProjects/ClaritySoft/apps/web/src/components/CanvasWorkspace.tsx)): Nền cam ribbon `#f39200`, thước đo vạch 5mm, lưới snap 5mm nét đứt, 8 điểm neo xanh dương (blue handles), hiển thị tọa độ thời gian thực (X, Y mm) ở Status bar.
- [x] **Modals chuẩn 1:1**:
  - `SelectCoderModal.tsx`: Tích hợp logo gốc `clarisoft_logo.bmp`, khung viền Win32 sunken beveled frame, cây phân cấp máy in Videojet đầy đủ.
  - `DownloadModal.tsx`: Đầy đủ 5 section theo ảnh chụp `5_2.png`.
  - `OptionsModal.tsx`: Đầy đủ 6 tabs, cấu hình snap grid, đổi màu nền da cam `#f39200`, TCP/IP socket.
  - `FieldPropertiesModal.tsx`: Đầy đủ các tab Text, Font, General, Barcode.

### 4. Build & Kiểm Thử
- [x] Lệnh `pnpm build` biên dịch sạch sẽ toàn bộ `packages/ciff-engine` và `apps/web` (0 lỗi).
- [x] Ứng dụng sẵn sàng chạy desktop ngay qua `pnpm electron:start` hoặc dev mode `pnpm electron`.

---
*Tài liệu này được cập nhật và lưu trữ cục bộ tại:*  
`e:\VisualStudioCode\MyProjects\ClaritySoft\CLARISOFT_RECONSTRUCTION_AND_REVERSE_ENGINEERING_PLAN.md`

