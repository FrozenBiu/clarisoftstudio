# Kế hoạch phân tích và tái tạo ứng dụng CLARiSOFT

Tài liệu này cung cấp lộ trình từng bước (chia theo các Phase cụ thể) để Agent kết hợp với công cụ dịch ngược (Ghidra/rea) phân tích thư mục cài đặt `C:\Program Files (x86)\CLARICOM`, giải mã cấu trúc file bản tin và giao thức máy in nhằm mục đích tái tạo lại ứng dụng.

---

## Giai đoạn 1: Khảo sát tài nguyên & Định dạng dữ liệu mẫu

### Mục tiêu
* Xác định công nghệ cơ sở dữ liệu (`CLARiSOFT DB`).
* Tìm kiếm file bản tin mẫu trong thư mục `Data`.
* Kiểm tra định dạng lưu trữ (magic bytes, nén zlib, XML hay nhị phân thô).

### Prompt thực thi cho Agent
```text
Truy cập thư mục `C:\Program Files (x86)\CLARICOM` và thực hiện các nhiệm vụ sau:
1. Liệt kê cấu trúc các file trong thư mục `Data` và `CLARiSOFT DB` (ghi rõ tên file, đuôi mở rộng, kích thước).
2. Đọc nội dung file `CLARiSOFT\Release.txt` và `CLARiSOFT\Version.txt` để lấy thông tin phiên bản và các module phụ trợ.
3. Trong thư mục `Data`, tìm các file bản tin mẫu (ví dụ: đuôi .csn, .cst, .ci, .xml, .lbl). Đọc các byte đầu tiên (magic bytes / header) của các file này để xác định xem file là dạng nén zlib (bắt đầu bằng 78 9C hoặc 78 DA), dạng zip, XML hay binary struct. Báo cáo lại kết quả chi tiết.
```

---

## Giai đoạn 2: Phân tích cấu trúc lưu trữ bản tin (Serialization)

### Mục tiêu
* Dịch ngược logic tạo và lưu file bản tin trong `CLARiSOFT.exe`.
* Bóc tách các trường thuộc tính: Tọa độ X/Y, đối tượng văn bản (Text), biến số động (Date/Time, Counter), mã vạch (Barcode), ma trận font.

### Prompt thực thi cho Agent
```text
Sử dụng công cụ rea kết nối Ghidra để phân tích file `C:\Program Files (x86)\CLARICOM\CLARiSOFT\CLARiSOFT.exe`:
1. Tìm kiếm các chuỗi tĩnh (Strings) chứa phần mở rộng file bản tin đã phát hiện ở Giai đoạn 1 và các từ khóa: "Format", "Layout", "Field", "Variable", "Barcode", "Matrix".
2. Tìm các cross-references (Xrefs) đến các hàm nén/giải nén của zlib.dll (nếu có sử dụng) hoặc các API ghi file (CreateFileW, WriteFile).
3. Decompile hàm serialize / deserialize dữ liệu bản tin. Trích xuất cấu trúc dữ liệu (struct/schema) của từng đối tượng phần tử được vẽ trên bản tin.
```

---

## Giai đoạn 3: Phân tích giao thức truyền thông máy in

### Mục tiêu
* Dịch ngược module điều khiển in `CLARiSOFT Print Manager.exe`.
* Xác định cơ chế truyền dữ liệu (TCP/IP socket hay RS232 Serial Port).
* Giải mã cấu trúc khung truyền (Frame), danh sách mã lệnh (Commands) và thuật toán kiểm tra toàn vẹn (Checksum/CRC).

### Prompt thực thi cho Agent
```text
Sử dụng công cụ rea kết nối Ghidra để phân tích file `C:\Program Files (x86)\CLARICOM\CLARiSOFT\CLARiSOFT Print Manager.exe`:
1. Kiểm tra bảng Import Table xem tiến trình này sử dụng API mạng (ws2_32.dll: socket, connect, send) hay Serial Port (CreateFileW dạng COMx, SetCommState).
2. Tìm các chuỗi ký tự thể hiện giao thức máy in (ví dụ: CLARiNET, Header gói tin, mã lệnh PRINT, SELECT, STATUS, ACK, NAK).
3. Decompile hàm đóng gói buffer trước khi gửi xuống thiết bị. Xác định cấu trúc khung truyền:
   - Header / Magic byte
   - Command ID
   - Payload length
   - Dữ liệu bản tin
   - Thuật toán Checksum / CRC / XOR (nếu có)
```

---

## Giai đoạn 4: Tổng hợp tài liệu đặc tả kỹ thuật (Specification)

### Mục tiêu
* Đóng gói toàn bộ kiến trúc thu được thành tài liệu kỹ thuật hoàn chỉnh để tiến hành lập trình phiên bản mới.

### Prompt thực thi cho Agent
```text
Dựa trên kết quả thu được từ Giai đoạn 1 đến Giai đoạn 3, hãy lập tài liệu đặc tả kỹ thuật (Technical Specification) để tái tạo ứng dụng:
1. Data Model Specification: Định nghĩa cấu trúc file bản tin dưới dạng JSON Schema hoặc Struct rõ ràng.
2. Communication Protocol Specification: Mô tả chi tiết giao thức điều khiển máy in (khung truyền dữ liệu, bảng mã lệnh, thuật toán tính CRC, luồng bắt tay gửi nhận bản tin).
3. Software Architecture Recommendation: Đề xuất kiến trúc phần mềm mới (Frontend thiết kế bản tin dạng canvas, Backend quản lý kết nối thiết bị và engine sinh bản tin) đảm bảo tương thích 100% với định dạng và máy in hiện tại.
```