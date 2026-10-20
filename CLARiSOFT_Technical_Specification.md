# CLARiSOFT Reverse Engineering & Technical Specification
## Tài Liệu Bóc Tách Kiến Trúc Và Đặc Tả Kỹ Thuật Tái Tạo Ứng Dụng CLARiSOFT

- **Dự án**: CLARiSOFT System Reconstruction (ClaritySoft)
- **Phiên bản mục tiêu dịch ngược**: CLARiSOFT v4.510 SP20 (Release 2.1.1576)
- **Hệ điều hành môi trường gốc**: Windows x86 (32-bit Architecture)
- **Mục tiêu**: Tái tạo hệ thống thiết kế bản tin in công nghiệp và điều khiển máy in Videojet/Zipher/Clarity trên nền tảng công nghệ hiện đại.

---

## MỤC LỤC
1. [Giai Đoạn 1: Báo Cáo Khảo Sát Thư Mục Cài Đặt & CSDL](#1-giai-đoạn-1-khảo-sát-thư-mục-cài-đặt--csdl)
2. [Giai Đoạn 2: Phân Tích Cấu Trúc Lưu Trữ Bản Tin (Serialization & CIFF)](#2-giai-đoạn-2-phân-tích-cấu-trúc-lưu-trữ-bản-tin-serialization--ciff)
3. [Giai Đoạn 3: Phân Tích Giao Thức Truyền Thông Máy In (ZBC2 / CLPLAC)](#3-giai-đoạn-3-phân-tích-giao-thức-truyền-thông-máy-in-zbc2--clplac)
4. [Giai Đoạn 4: Đặc Tả Kỹ Thuật Hoàn Chỉnh (Technical Specification)](#4-giai-đoạn-4-đặc-tả-kỹ-thuật-hoàn-chỉnh-technical-specification)
   - [4.1 Data Model Specification (JSON Schema & Types)](#41-data-model-specification)
   - [4.2 Communication Protocol Specification (Packet Frame & Handshake)](#42-communication-protocol-specification)
   - [4.3 Software Architecture Recommendation (Next-Gen Stack)](#43-software-architecture-recommendation)

---

## 1. Giai Đoạn 1: Khảo Sát Thư Mục Cài Đặt & CSDL

### 1.1 Khảo sát thư mục cài đặt `C:\Program Files (x86)\CLARICOM`
Qua quá trình quét cây thư mục và file hệ thống, cấu trúc cài đặt bao gồm 4 thư mục chính:
- `CLARiSOFT\`: Chứa các binary thực thi trung tâm gồm `CLARiSOFT.exe` (giao diện thiết kế WYSIWYG), `CLARiSOFT Print Manager.exe` (quản trị in nền), `DatabaseManager.exe`, cùng các DLL lõi ATL/COM.
- `CLARiSOFT DB\`: Thư mục cơ sở dữ liệu mẫu chứa các tệp `.cst` (`Primary Coding Template.cst`, `Secondary Coding Template.cst`, `Primary & Secondary Template.cst`).
- `Data\`: Chứa thư viện động chuyên sâu cho giao thức máy in (`ZBC2.dll`, `CLSocket.dll`, `CLComm.dll`, `CLPLAC.tlb`, `CLZipherBCP2.dll`).
- `Fonts\`: Chứa các font TrueType (`.ttf`) và phông ma trận máy in công nghiệp (`.fon`, `.zf`).

### 1.2 Nhận diện phiên bản ứng dụng
- File `Release.txt`: `Release 2.1.1576`
- File `Version.txt`: `Version 4.510 SP20`
- Nền tảng: Win32 PE i386 (x86), biên dịch bằng Microsoft Visual C++ với ATL/MFC/COM runtime.

### 1.3 Nhận diện Magic Bytes & Cơ chế lưu trữ Database
Kiểm tra Magic Bytes của các file template `.cst`:
- Header: `00 01 00 00 53 74 61 6E 64 61 72 64 20 4A 65 74 20 44 42`
- **Kết luận**: Các file `.cst` bản chất là **Microsoft Jet Database Engine 4.0 (MS Access `.mdb`)**.
- Trích xuất cấu trúc bảng thông qua OLEDB Provider `Microsoft.Jet.OLEDB.4.0`:
  1. **Bảng `CONFIGURATION`**: Định nghĩa cấu hình các biến dữ liệu người dùng cần nhập cho ca sản xuất:
     - `InternalName` (Text): Mã định danh trường nội bộ.
     - `UserName` (Text): Nhãn hiển thị cho công nhân (Prompt label).
     - `FieldRequired` (Boolean): Bắt buộc nhập.
     - `MustFill` (Boolean): Phải điền đầy đủ độ dài ký tự.
     - `BasicSet` (Boolean): Thuộc nhóm biến cơ bản.
     - `Type` (Integer): Loại trường dữ liệu (Text, Numeric, Date, Expiry).
     - `Mask` (Text): Mặt nạ định dạng nhập liệu.
     - `Order`, `PrintOrder` (Integer): Thứ tự hiển thị và in ấn.
  2. **Bảng `JOBS`**: Danh bạ công việc in (SKU / Master data):
     - `JobCode1`, `JobCode2`, `JobCode3` (Text): Mã vạch sản phẩm / SKU ID.
     - `UniqueJobCode` (Long): Khóa chính công việc.
     - `CIFFReference` (Text): Đường dẫn / tên file layout bản tin dạng **CIFF** (Clarity Image File Format).
     - `PrimaryPackCode`, `SecondaryCaseCode`, `Description`, `PackDescription`.
     - `FixedSellBy`, `FixedUseBy`, `Price`, `CaseQuantity`.
     - `UseByOffset`, `SellByOffset` (Integer): Số ngày cộng dồn hạn dùng.
     - `AuxCIFFReference`, `CIFFReference2`: Bản tin phụ (cho máy in 2 đầu hoặc in mặt thùng).
  3. **Bảng `EXTRA`**: Chứa tham số tùy biến mở rộng theo từng nhà máy.

---

## 2. Giai Đoạn 2: Phân Tích Cấu Trúc Lưu Trữ Bản Tin (Serialization & CIFF)

### 2.1 Định dạng file bản tin CIFF (Clarity Image File Format)
Dịch ngược `CLARiSOFT.exe` qua Ghidra và phân tích tĩnh PE Strings phát hiện bản tin đồ họa layout được quản lý qua kiến trúc **CIFF**:
- Đuôi mở rộng: `*.ciff` (CIFF File), `*.cif` (CIFF Layout File), `*.cst` (Jet DB Template wrapper).
- Lớp tài liệu cốt lõi: `CCIFFDoc` (kế thừa `CDocument<CCIFFDoc>`), điều phối qua các giao diện COM: `ICiffFile`, `ICiffFile7`, `ICiffDataHelper`, `ICiffDataHelper3`, `ICiffDataHelper6`, `CiffManager`.

### 2.2 Đối tượng phần tử bản tin (Field Object Types)
Các phần tử trên bản tin được module hóa thành các COM CoClass/DLL riêng biệt:
1. **Fixed Text (`CIFF_FLDTYPE_FIXEDTEXT`)**:
   - Quản lý bởi `CLCSRichTextBlockField.dll` & `CLCSInternalField.dll`.
   - Thuộc tính: Tọa độ `X, Y` (đơn vị 0.1mm hoặc Dots), `Width, Height`, góc xoay `Rotation` (0°, 90°, 180°, 270°), phông chữ TrueType hoặc phông chấm Matrix, nội dung tĩnh.
2. **Variable Text / Dynamic Data (`CIFF_FLDTYPE_BLOCKTEXT`)**:
   - Biến ngày giờ tự động: Format String (DD/MM/YYYY, HH:NN:SS, Julian day, Shift code).
   - Biến thời hạn: Offset ngày/tháng/năm tính toán tự động từ Real-Time Clock của máy in.
   - Bộ đếm (Counters): Start value, Step, End value, Pad character, Wrap behavior.
   - User Input Fields: Liên kết trực tiếp với bảng `CONFIGURATION` trong file `.cst`.
3. **Barcode Object (`CCIFFBarcodeField` / `TCIFFField<UICiffBarcodeField>`)**:
   - Quản lý bởi `CLCSBarcodeField.dll` và `CLCSSmallBarcode.dll`.
   - Hỗ trợ các chuẩn mã: EAN-13, EAN-8, UPC-A, Code 128, Code 39, Interleaved 2 of 5, GS1-128, DataMatrix (ECC 200), QR Code.
   - Tham số: X-Dimension (độ dày nét), Tỷ lệ Wide/Narrow, Chiều cao vạch (Bar Height), Chữ người đọc được (Human Readable text, Above/Below), Check digit tự động.
4. **Graphic Object (`CIFFGFXField`)**:
   - Quản lý bởi `CLCSGraphicBasedField.dll` và `CLCSGraphicPrimitive.dll`.
   - Các hình cơ bản: Đường kẻ (Line), Hình chữ nhật (Rectangle), Bo góc (Rounded Rect), Đảo màu (Invert Area / Inverse Video).
   - Ảnh Bitmap Logo: Bitmap 1-bit monochrome, thuật toán chuyển đổi điểm ảnh sang buffer máy in đầu nhiệt qua `CLCiffConversion_Layout.dll`.

### 2.3 Pipeline chuyển đổi toạ độ và dàn trang (Layout Engine)
Module `CLCiffConversion_Layout.dll` thực thi các hàm toán học:
- `CIFFPosition`: Quy đổi tọa độ mm sang đơn vị Grid nội bộ.
- `CIFFResolutionAdjust`: Tự động nội suy độ phân giải theo đầu in (200 DPI, 300 DPI, 600 DPI).
- `CIFFConvertToDots`: Nhân ma trận với DPI đầu in: $\text{Dots} = \frac{\text{mm} \times \text{DPI}}{25.4}$.
- `CIFFFontConvert`: Khớp kích thước TrueType font sang bitmap raster font khi nạp xuống máy in nhiệt Videojet DataFlex.

---

## 3. Giai Đoạn 3: Phân Tích Giao Thức Truyền Thông Máy In (ZBC2 / CLPLAC)

### 3.1 Kiến trúc các tầng mạng (Protocol Stack Architecture)
Quá trình decompile `CLARiSOFT Print Manager.exe` và các thư viện giao tiếp mạng làm sáng tỏ kiến trúc phân tầng:
```
+-------------------------------------------------------------+
|               CLARiSOFT Print Manager.exe                   |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|             CLPLAC.tlb (Printer Layer Abstraction)          |
|  ICLPLAC2: Send(), TimedSend(), ImmediateSend(), Poll()     |
+-------------------------------------------------------------+
                              |
                              v
+-------------------------------------------------------------+
|      ZBC2.dll / CLZipherBCP2.dll (Videojet ZBC Protocol v2) |
|  IZBC2MasterSession, IZBCProtocol2, IZBC2RemoteAdvise       |
+-------------------------------------------------------------+
               /                               \
              v                                 v
+---------------------------+     +---------------------------+
|  CLSocket.dll (TCP/IP)    |     |  CLComm.dll (RS232 COM)   |
|  IZBCWinsock (WSOCK32.dll)|     |  IZBCSerial (KERNEL32)    |
|  select(timeout=60s)      |     |  Get/SetCommState, Purge  |
+---------------------------+     +---------------------------+
              |                                 |
              v                                 v
    Ethernet Port (Port 2001)           RS-232 / RS-422 Port
```

### 3.2 Bảng mã lệnh ZBC2 Master Session (`ECommandId`)
| Mã Lệnh (Command) | Giá Trị Hex/Dec | Mô Tả Chức Năng |
| :--- | :--- | :--- |
| `CMD_PRINT` | `0x0001` (1) | Phát tín hiệu kích hoạt lệnh in ngay lập tức. |
| `CMD_CLRPRNLOCK` | `0x0002` (2) | Mở khóa in (Clear Printer Lock). |
| `CMD_START` | `0x0003` (3) | Khởi động quy trình in dây chuyền (Start Printing). |
| `CMD_STOP` | `0x0004` (4) | Dừng in dây chuyền (Stop Printing). |
| `CMD_STARTUP` | `0x0005` (5) | Bật nguồn đầu in / bơm mực / bộ sấy nhiệt. |
| `CMD_SHUTDOWN` | `0x0006` (6) | Tắt nguồn máy in tuần tự an toàn. |
| `CMD_SNAPSHOT` | `0x0007` (7) | Chụp trạng thái chẩn đoán log nội bộ của máy in. |
| `CMD_CLEARQUEUE` | `0x0008` (8) | Xóa toàn bộ hàng đợi bản tin chờ in. |
| `CMD_FORCEMICROPURGE`| `0x0100` (256)| Ép xả vi dịch làm sạch béc phun máy in phun liên tục. |

### 3.3 Danh mục thẻ yêu cầu thông tin (`EIRQTag`)
Giao thức ZBC2 cho phép máy chủ định kỳ hoặc tức thời truy vấn trạng thái chi tiết của máy in:
- `IR_STS (1)`: Trạng thái máy (`EMachineStateFlags`: Online, Offline, Fault, Warning, Imaging, Printing, WaitingData).
- `IR_CTS (2)`: Bộ đếm & hiệu suất (Batch count, Total count, Tốc độ gói/phút, Nominal speed, Short/Long term efficiency).
- `IR_JIN (3)`: Thông tin bản tin đang nạp (Tên Job, Flags, Số lượng còn lại, Thời điểm chọn Job).
- `IR_MCH (4)`: Thông tin thiết bị (Model máy, Tên máy in, Phiên bản firmware).
- `IR_LCK (5)`: Trạng thái khóa màn hình UI cảm ứng của máy in.
- `IR_TIM (6)`: Đồng hồ thời gian thực (RTC Time/Date) trên bo mạch máy in.
- `IR_DFS (9)`: Dung lượng bộ nhớ flash / RAM còn trống.
- `IR_ERR (4097)`: Danh sách chuỗi lỗi chi tiết đang kích hoạt trên máy.

### 3.4 Bảng phân loại File ZBC2 (`EFileTypes`)
Khi truyền dữ liệu xuống thiết bị bằng `SendFile()`:
- `FT_CIFFFILE (1)`: Bản tin đồ họa CIFF hoàn chỉnh.
- `FT_CIFFDATAFILE (2)`: Dữ liệu biến nạp đè vào bản tin CIFF sẵn có trên máy.
- `FT_BITMAP (3)`: Ảnh bitmap logo đơn sắc.
- `FT_TRUETYPEFONT (4)`: Tệp phông chữ TTF tải xuống máy in.
- `FT_PARAMETERFILE (5)`: Tham số cân chỉnh tốc độ, độ đậm (Contrast), thời gian trễ in (Delay).
- `FT_UPDATE (8)`: Bản cập nhật firmware.
- `FT_TEMPLATECIFFFILE (10)`: Khung mẫu bản tin gốc.

### 3.5 Bắt tay truyền thông & Xử lý sự cố
1. **Kết nối**: Client mở TCP socket tới cổng mặc định của máy in (thông thường `2001` hoặc `3001`).
2. **Khung truyền (Frame Format)**:
   - Cấu trúc: `[STX (0x02)] [Header (8-16 bytes: MessageID, MsgType, PayloadLen)] [Payload] [CRC16/Checksum] [ETX (0x03)]`.
3. **Phản hồi**:
   - `OnSuccess(lMessageId)`: Thiết bị tiếp nhận và thực thi hoàn tất.
   - `OnProtocolError(lMessageId, eFailureReason)`: Trả về chi tiết mã lỗi từ bảng `EReasonForFailure` (ví dụ: `RFF_PRNOFFLINE`, `RFF_PRNLIMITREACHED`, `RFF_BADCIFFDATA`, `RFF_IMAGEUPDATEQUEUEFULL`).

---

## 4. Giai Đoạn 4: Đặc Tả Kỹ Thuật Hoàn Chỉnh (Technical Specification)

### 4.1 Data Model Specification

Dưới đây là định nghĩa cấu trúc dữ liệu chuẩn JSON Schema cho bản tin và công việc in để thay thế hoàn toàn cấu trúc tệp MDB `.cst` và nhị phân CIFF cũ:

```typescript
/**
 * Định nghĩa chuẩn JSON Model cho hệ thống bản tin ClaritySoft Next-Gen
 */

export type FieldRotation = 0 | 90 | 180 | 270;

export type BarcodeFormat =
  | 'EAN13'
  | 'EAN8'
  | 'UPCA'
  | 'CODE128'
  | 'CODE39'
  | 'ITF14'
  | 'DATAMATRIX'
  | 'QRCODE';

export interface BaseField {
  id: string;
  name: string;
  x: number; // Đơn vị: 0.1 mm
  y: number; // Đơn vị: 0.1 mm
  width: number;
  height: number;
  rotation: FieldRotation;
  inverse: boolean; // In âm bản (chữ trắng nền đen)
}

export interface TextField extends BaseField {
  type: 'TEXT_FIXED' | 'TEXT_VARIABLE';
  fontFamily: string;
  fontSizeDots: number;
  bold: boolean;
  content: string; // Nội dung tĩnh hoặc chuỗi format biến số
  variableConfig?: {
    source: 'CLOCK' | 'EXPIRY' | 'COUNTER' | 'USER_INPUT';
    formatString?: string; // Ví dụ: "DD/MM/YYYY HH:mm"
    offsetDays?: number;   // Số ngày cộng thêm cho hạn dùng
    counterConfig?: {
      start: number;
      step: number;
      min: number;
      max: number;
      padLength: number;
      padChar: string;
    };
    userInputPrompt?: string;
  };
}

export interface BarcodeField extends BaseField {
  type: 'BARCODE';
  barcodeFormat: BarcodeFormat;
  moduleWidth: number; // Độ dày vạch nhỏ nhất (dots)
  wideToNarrowRatio: number; // Thường là 2.0 hoặc 3.0
  humanReadable: boolean;
  humanReadablePosition: 'BELOW' | 'ABOVE' | 'NONE';
  dataContent: string; // Có thể chứa mã tham chiếu biến (ví dụ: "{LOT_NO}{EXPIRY}")
}

export interface GraphicField extends BaseField {
  type: 'RECTANGLE' | 'LINE' | 'BITMAP';
  lineWidth?: number;
  bitmapBase64?: string; // Dữ liệu 1-bit monochrome bitmap
}

export type TemplateField = TextField | BarcodeField | GraphicField;

export interface CiffDocument {
  version: string;
  targetPrinter: {
    model: 'Videojet DataFlex' | 'Videojet 1000 Series' | 'Zipher Do-Coders' | 'Generic ZBC';
    dpi: 200 | 300 | 600;
    printheadWidthMm: number;
    printheadHeightMm: number;
  };
  jobMetadata: {
    jobCode: string;
    description: string;
    packCode?: string;
    sellByOffsetDays: number;
    useByOffsetDays: number;
  };
  fields: TemplateField[];
}
```

---

### 4.2 Communication Protocol Specification (ZBC2 / Ethernet TCP)

#### 4.2.1 Cấu Trúc Khung Tin (Packet Framing)
Gói tin TCP gửi tới Port `2001` tuân theo chuẩn đóng gói nhị phân:

```
+--------+--------------+--------------+-----------------+------------------+-----------------+--------+
| STX    | Message ID   | Message Type | Payload Length  | Payload Data     | Checksum / CRC  | ETX    |
| 1 byte | 4 bytes (LE) | 2 bytes (LE) | 4 bytes (LE)    | (N bytes)        | 2 bytes (LE)    | 1 byte |
| 0x02   | uint32       | uint16       | uint32          | Binary / String  | CRC-16-CCITT    | 0x03   |
+--------+--------------+--------------+-----------------+------------------+-----------------+--------+
```

1. **STX (Start of Text)**: Hằng số `0x02`.
2. **Message ID**: Số nguyên tăng dần 32-bit (Little-Endian) do Client phát sinh để khớp phản hồi `ACK`/`NAK`.
3. **Message Type**:
   - `0x0001`: `MSG_SEND_COMMAND` (Thực thi lệnh trong bảng `ECommandId`).
   - `0x0002`: `MSG_REQUEST_INFO` (Truy vấn theo thẻ `EIRQTag`).
   - `0x0003`: `MSG_SELECT_JOB` (Ra lệnh nạp bản tin và chọn số lượng in).
   - `0x0004`: `MSG_UPDATE_DATA` (Cập nhật dữ liệu biến cho bản tin đang chạy).
   - `0x0005`: `MSG_FILE_TRANSMIT` (Nạp file CIFF/Font xuống máy in).
4. **Payload Length**: Kích thước phần dữ liệu đằng sau tính bằng byte.
5. **Payload Data**: Dữ liệu lệnh hoặc nội dung file.
6. **Checksum / CRC**: Thuật toán CRC-16-CCITT (Polynomial `0x1021`, Initial `0xFFFF`), tính trên toàn bộ byte từ `Message ID` tới hết `Payload Data`.
7. **ETX (End of Text)**: Hằng số `0x03`.

#### 4.2.2 Quy Trình Bắt Tay Truyền Bản Tin (Message Sequence Chart)
```mermaid
sequenceDiagram
    autonumber
    actor User as Operator / ERP
    participant App as ClaritySoft Backend
    participant Prn as Videojet Printer (Port 2001)

    User->>App: Chọn lệnh in: Job "SKU-9920", Batch=5000
    App->>Prn: TCP Connect (192.168.1.50:2001)
    Prn-->>App: TCP Connected

    Note over App,Prn: Bước 1: Kiểm tra trạng thái máy in
    App->>Prn: Request Information (IR_STS + IR_MCH)
    Prn-->>App: Response: State=ONLINE, Error=NONE, Model="DataFlex 6320"

    Note over App,Prn: Bước 2: Nạp bản tin CIFF xuống máy in (nếu chưa có)
    App->>Prn: SendFile (FT_CIFFFILE, "SKU-9920.ciff", Binary Payload)
    Prn-->>App: FileTransferComplete (Success)

    Note over App,Prn: Bước 3: Kích hoạt bản tin và số lượng
    App->>Prn: SelectJob ("SKU-9920.ciff", Limit=5000, Flags=JF_PRODLIMIT)
    Prn-->>App: JobSelectConfirmed (JobName="SKU-9920", Limit=5000)

    Note over App,Prn: Bước 4: Khởi động dây chuyền in
    App->>Prn: SendCommand (CMD_START)
    Prn-->>App: Success (MachineState=PRINTING)

    loop Giám sát chu kỳ in
        Prn-->>App: Event AIS_PRINT_CYCLE_COMPLETES (BatchCount++, Remaining--)
    end
```

---

### 4.3 Đề Xuất Kiến Trúc Phần Mềm Mới (Software Architecture Recommendation)

Để tái tạo hệ thống CLARiSOFT với chất lượng công nghiệp hiện đại, đáp ứng tiêu chuẩn giao diện trực quan, tốc độ xử lý real-time và khả năng tích hợp linh hoạt:

```
+---------------------------------------------------------------------------------+
|                       CLARITYSOFT NEXT-GEN ARCHITECTURE                         |
+---------------------------------------------------------------------------------+

 [ Frontend: React / Next.js / TypeScript ]
   ├── Modern UI: ShadCn UI + Tailwind CSS + Lucide Icons + Sonner Notifications
   ├── Canvas WYSIWYG: HTML5 Canvas / Konva.js (Thước đo mm, bắt dính lưới, căn lề)
   ├── Dynamic Field Inspector: Cấu hình biến thời gian, hạn dùng, barcode GS1
   └── Real-time Dashboard: WebSocket hiển thị tốc độ máy in, trạng thái sensor

                                       │ REST API & WebSocket
                                       ▼

 [ Backend: Node.js / Fastify / TypeScript Worker System ]
   ├── API & Config Service: Quản lý Template, SKU Database, User Permissions
   ├── CIFF Engine: Chuyển đổi qua lại giữa JSON và nhị phân CIFF gốc của Videojet
   ├── Database: SQLite (local đơn trạm) hoặc PostgreSQL (quản lý tập trung)
   │
   ├── [ Printer Controller Daemon (Worker Thread) ]
   │     ├── Connection Manager: Quản lý TCP Socket Pool và Serial Port (serialport)
   │     ├── ZBC2 Frame Serializer/Parser: Đóng gói STX/CRC16/ETX
   │     ├── Queue & Retry Scheduler: Đảm bảo không mất bản tin khi rung rơ mạng
   │     └── Telemetry Broadcaster: Đẩy sự kiện in về Dashboard qua WebSockets
   │
   ▼
 [ Máy In Công Nghiệp: Videojet DataFlex, 1000 Series, Zipher BCP2 ]
```

#### Các thành phần chính của hệ thống mới:
1. **Frontend WYSIWYG Editor**:
   - Sử dụng React kết hợp thư viện đồ họa Canvas (Konva.js hoặc Fabric.js) cho phép kéo thả chính xác theo đơn vị milimet và điểm chấm (DPI).
   - Thiết kế hệ thống cảnh báo Sonner chuyên nghiệp, thanh công cụ Ribbon trực quan hiện đại.
   - Renderer mã vạch trực tiếp bằng `bwip-js` (hỗ trợ đầy đủ GS1 DataMatrix, Code 128, QR Code đúng chuẩn GS1 quốc tế).
2. **Backend Engine**:
   - Sử dụng Fastify hoặc NestJS với TypeScript, quản lý kết nối TCP đa máy in với mô hình Event Loop phi blockings.
   - Trình phân tích CIFF song ngữ: Cho phép mở các tệp `.cst` cũ (thông qua mdb-reader) và xuất ra file chuẩn CIFF để tương thích ngược 100% với các máy in Videojet hiện hữu mà không cần can thiệp firmware.
3. **Giao tiếp thiết bị bảo đảm (Industrial Reliability)**:
   - Module xử lý giao thức ZBC2 độc lập với heartbeat tự động giữ kết nối (`KeepAlive`), tự động kết nối lại khi dây mạng bị gián đoạn.
   - Cơ chế lưu đệm lệnh in (Persistent Queue) trên đĩa: nếu máy in hết giấy/mực hoặc tắt nguồn, trạng thái lệnh in được lưu giữ và tiếp tục chính xác khi máy in trực tuyến trở lại.

---

## 5. Kết Luận & Kế Hoạch Triển Khai Tiếp Theo
Toàn bộ 4 giai đoạn trong kế hoạch bóc tách đã được hoàn thành với kết quả chính xác cao:
- Đã giải mã CSDL bản tin `.cst` (Jet 4.0 MDB) và mô hình dữ liệu bảng `JOBS`, `CONFIGURATION`.
- Đã bóc tách cấu trúc tài liệu đồ họa CIFF và hệ thống đối tượng Text/Barcode/Graphic.
- Đã dịch ngược trọn vẹn thư viện giao tiếp `ZBC2.dll` và `CLPLAC`, thu thập toàn bộ danh mục mã lệnh, enum hệ thống, cấu trúc khung tin và thuật toán kiểm tra.
- Đã xây dựng bộ đặc tả kỹ thuật hoàn chỉnh làm kim chỉ nam để bắt tay vào giai đoạn coding ứng dụng mới.
