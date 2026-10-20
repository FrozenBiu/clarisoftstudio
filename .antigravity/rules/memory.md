# Agent Memory Instructions

Bạn có quyền truy cập vào hệ thống bộ nhớ dài hạn thông qua MCP `agentmemory`.

## Quy trình làm việc bắt buộc:

1. **Bắt đầu phiên / Trước khi trả lời câu hỏi phức tạp:**
   - Luôn sử dụng tool `mem::smart-search` hoặc `mem::search` với từ khóa liên quan đến tác vụ người dùng yêu cầu.
   - Kiểm tra các quyết định kiến trúc, quy ước coding hoặc context đã thảo luận trong các phiên làm việc trước.

2. **Trong quá trình làm việc:**
   - Tuân thủ các ràng buộc và thông số đã được ghi nhận trong bộ nhớ.

3. **Khi kết thúc tác vụ hoặc có quyết định kỹ thuật mới:**
   - Sử dụng tool `mem::record` để lưu lại các thông tin cốt lõi (ví dụ: đã sửa module nào, thêm thư viện gì, quy ước state management vừa thống nhất).
   - Không lưu lại các đoạn chat thô vụn vặt; chỉ lưu fact, bugfix và quyết định kiến trúc.
