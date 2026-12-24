# Bibeo Gym — Trợ lý Tập Gym Thông Minh (PWA Desktop & Mobile)

Ứng dụng web tập gym toàn diện, ưu tiên tốc độ thao tác 1 tay tại phòng tập, hoạt động **100% Offline-first** bằng IndexedDB (Dexie) và sẵn sàng đồng bộ đa thiết bị qua **Supabase**.

## Tính năng nổi bật

- **Nhật ký buổi tập trực tiếp (Workout Logger)**: Nhập set/rep/tạ/RPE 1 tay, hỗ trợ nhãn set (`W`/`N`/`D`/`F`), nhớ mức tạ buổi trước, tự tính Epley 1RM & phát hiện PR, đồng hồ đếm giờ nghỉ có bíp đếm ngược **3-2-1** (Web Audio offline) + rung, giữ sáng màn hình (Wake Lock), tự khôi phục buổi tập dở khi tải lại trang.
- **Tự động điều phối lịch tuần khi nghỉ 1 ngày (Adaptive Missed-Day Scheduler)**: Tự phát hiện buổi lỡ hoặc bấm *"Hôm nay bận / Nghỉ 1 ngày"* để tự tính lại lịch tuần theo 2 chiến lược khoa học (**Smart Shift** tận dụng ngày nghỉ trống bảo toàn 100% volume, hoặc **Smart Hypertrophy Merge** ưu tiên giữ bài đa khớp Compound và tinh gọn bài phụ ≤ 22 sets/buổi để tránh junk volume).
- **Bản đồ cơ thể phục hồi 2 mặt (Interactive Muscle Heatmap SVG)**: Theo dõi độ mỏi/sẵn sàng của 10 nhóm cơ và gợi ý *"Hôm nay tập gì?"* chỉ với 1 chạm.
- **Trợ lý Tăng tiến Thông minh (Smart Overload Coach)**: Chủ động tính mục tiêu kg/rep buổi tới từ lịch sử + RPE, cảnh báo chững tạ và nhắc lịch Deload.
- **Hệ thống RPG Sức mạnh & Thẻ tổng kết PNG**: Tăng XP/Level, xếp hạng sức mạnh Big 5 (*Đồng → Kim Cương*), biểu đồ Radar cân bằng cơ 28 ngày, Nhiệm vụ Tuần + Khiên bảo vệ chuỗi (Streak Shield), và xuất thẻ ảnh PNG kèm quy đổi tổng tạ vui nhộn.
- **Thư viện 60 bài tập song ngữ & 4 giáo án mẫu**: Push/Pull/Legs, Upper/Lower, Full Body, Bro Split, tự thêm bài tập và giáo án riêng.
- **Thanh đòn Đĩa tạ 2D chuẩn thi đấu IPF**: Nhập tạ mục tiêu hoặc chạm từng đĩa màu chuẩn để tính tổng 2 chiều (`kg`/`lb`).
- **Tiến độ, Cơ thể, TDEE & Dinh dưỡng Việt Nam**: Biểu đồ 1RM/Volume tuần, lịch tập theo tháng, cân nặng & số đo, máy tính BMI/BMR/TDEE, kho 36 thực phẩm gym Việt Nam, chép bữa hôm qua và theo dõi nước uống.

## Chạy cục bộ (Local Mode — không cần API key)

```bash
npm install
npm run dev
```

Mở trình duyệt tại URL Vite hiển thị (mặc định `http://localhost:5173`).

## Bật đồng bộ đa thiết bị với Supabase (Miễn phí)

1. Tạo project miễn phí tại [supabase.com](https://supabase.com).
2. Mở **SQL Editor** trên Supabase, dán toàn bộ nội dung file [`supabase/schema.sql`](./supabase/schema.sql) và bấm **Run** (tạo 10 bảng + bật bảo mật Row Level Security).
3. Copy `.env.example` thành `.env` và điền 2 giá trị từ **Project Settings → API**:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. Chạy lại `npm run dev` (hoặc deploy lên Vercel / Netlify / Cloudflare Pages) rồi mở **Cài đặt → Đồng bộ Cloud** để đăng nhập và gộp dữ liệu tự động giữa máy tính và điện thoại.

## Kiểm thử & Build Production

```bash
npm test
npm run typecheck
npm run build
```
