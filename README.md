# Axo

Bot Discord có hệ thống ticket, kiểm duyệt lời mời và spam, tin nhắn chào thành viên, thông báo boost và trò chuyện AI.

## Cài đặt và chạy

1. Cài Node.js từ phiên bản 18.17 trở lên cùng với npm. Mở terminal tại thư mục dự án và cài các gói theo `package-lock.json`.

   ```bash
   npm ci
   ```

2. Trong Discord Developer Portal, bật **Server Members Intent** và **Message Content Intent** ở phần **Bot**. Thêm bot vào máy chủ với phạm vi `bot` và `applications.commands`.
3. Tạo tệp `.env` ở thư mục gốc và điền token Discord. Nếu dùng AI chat, điền khóa của nhà cung cấp được chọn trong `config.json`.

   ```dotenv
   DISCORD_TOKEN=your_discord_bot_token
   # GROQ_API_KEY=your_groq_api_key
   # OPENAI_API_KEY=your_openai_api_key
   ```

4. Cập nhật các ID máy chủ, kênh, danh mục và vai trò trong [config.json](config.json) cho máy chủ của bạn. Giữ các ID Discord dưới dạng chuỗi JSON.
5. Chạy bot từ thư mục gốc.

   ```bash
   node index.js
   ```

## Cấu hình tính năng

| Mục trong `config.json` | Dùng để cấu hình |
| --- | --- |
| `welcome`, `greeting`, `boost` | Kênh chào mừng, vai trò được nhắc và thông báo boost |
| `info`, `rule` | Kênh và nội dung bài đăng thông tin, nội quy |
| `ticket` | Danh mục ticket, kênh đặt nút mở ticket và vai trò hỗ trợ |
| `inviteModeration`, `spamTrap` | Vai trò được phép gửi lời mời Discord và kênh bẫy spam |
| `aiChat` | Máy chủ, kênh chat, nhà cung cấp, model và hướng dẫn trả lời |

Dùng `GROQ_API_KEY` khi `aiChat.provider` là `groq`, hoặc `OPENAI_API_KEY` khi là `openai`. Chọn `aiChat.model` tương ứng. Bot phản hồi trong kênh AI đã cấu hình và khi được nhắc tên hoặc được trả lời trong các kênh khác của máy chủ AI.

Cấp quyền theo các tính năng đang sử dụng. Các bài đăng cần quyền xem kênh, đọc lịch sử, gửi tin và nhúng liên kết. Ảnh chào mừng cần quyền đính kèm tệp. Ticket cần quyền quản lý kênh. Kiểm duyệt lời mời và bẫy spam cần quyền quản lý tin nhắn. Bẫy spam còn cần quyền đuổi thành viên và vai trò bot phải cao hơn vai trò của thành viên cần xử lý.

## Lệnh

| Lệnh | Công dụng |
| --- | --- |
| `a?ping`, `/ping` | Kiểm tra phản hồi của bot |
| `a?avatar`, `a?av`, `a?avt` | Xem ảnh đại diện của mình hoặc của người được nhắc trong lệnh |
| `a?closeticket`, `a?ct` | Yêu cầu xóa ticket hiện tại. Người mở ticket hoặc người có quyền quản lý ticket phải xác nhận trong 30 giây. |
| `a?bot off`, `a?bot on` | Tắt hoặc bật lệnh prefix và slash trong kênh đang dùng. Cần quyền Quản lý kênh. |

Để tạo ticket, bấm nút mở ticket trong kênh đã đặt ở `ticket.panelChannelId`.

Ví dụ, gõ `a?bot off` trong kênh chat rồi gõ `a?bot on` ngay tại đó để bật lại. Trạng thái được lưu theo từng kênh sau khi bot khởi động lại. AI chat, kiểm duyệt, thông báo tự động và các nút ticket tiếp tục hoạt động.

## Cấu trúc thư mục

```text
axo/
├── index.js
├── config.json
├── src/
│   ├── commands/
│   │   ├── prefix/
│   │   └── slash/
│   ├── events/
│   ├── features/
│   │   ├── ai-chat/
│   │   ├── channel-commands/
│   │   ├── moderation/
│   │   └── tickets/
│   └── loaders/
├── assets/
├── data/
└── .local/
```

`assets/` chứa ảnh chào mừng. `data/` lưu lịch sử AI, trạng thái bài đăng và danh sách kênh đã tắt lệnh bot. `.local/` chứa nhật ký và tệp nén npm cục bộ.
