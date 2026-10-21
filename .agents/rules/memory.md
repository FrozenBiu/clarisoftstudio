# Agent Memory Instructions

Bạn có quyền truy cập vào hệ thống bộ nhớ dài hạn thông qua MCP `agentmemory`.

## Quy trình làm việc bắt buộc:

1. **Bắt đầu phiên / Trước khi giải quyết vấn đề phức tạp:**
   - Sử dụng tool `memory_smart_search` hoặc `memory_recall` với từ khóa liên quan đến tác vụ người dùng yêu cầu (ví dụ: `CIFF format`, `Videojet specs`, `IPC contracts`, `USB export`).
   - Kiểm tra các quyết định kiến trúc, quy ước coding hoặc context đã thảo luận trong các phiên làm việc trước.

2. **Trong quá trình làm việc:**
   - Tuân thủ các ràng buộc và thông số đã được ghi nhận trong bộ nhớ dài hạn.

3. **Khi kết thúc tác vụ hoặc có quyết định kỹ thuật mới:**
   - Sử dụng tool `memory_save` để lưu lại các thông tin cốt lõi (ví dụ: đã sửa module nào, thêm cấu hình gì, quy ước IPC vừa thống nhất, lưu ý về định dạng UTF-16LE của máy in Videojet).
   - Không lưu lại các đoạn chat thô vụn vặt; chỉ lưu fact, bugfix và quyết định kiến trúc quan trọng.
