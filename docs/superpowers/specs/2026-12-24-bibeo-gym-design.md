# Bibeo Gym — Đặc tả Thiết kế Hệ thống (Design Specification)

- **Ngày tạo**: 2026-12-24
- **Phiên bản**: 1.0
- **Phạm vi**: Ứng dụng web tập gym toàn diện chuẩn PWA (Desktop & Mobile), kiến trúc Offline-first (IndexedDB) kèm đồng bộ đa thiết bị qua Supabase.

---

## 1. Mục tiêu & Nguyên tắc Thiết kế

**Bibeo Gym** được thiết kế cho người tập gym sử dụng hằng ngày trên cả điện thoại (tại phòng tập) và máy tính (lập lịch, xem phân tích tiến độ).

### Nguyên tắc cốt lõi
1. **Tốc độ phòng gym là số 1**: Mọi thao tác trong buổi tập (nhập kg/rep, tick set, bấm giờ nghỉ) ghi tức thì vào IndexedDB (`0ms` độ trễ), nút bấm cao tối thiểu `44px`, tự bật bàn phím số trên điện thoại, thao tác thuận tiện bằng 1 tay.
2. **Offline-first & Cloud-ready**: Hoạt động hoàn chỉnh khi phòng gym yếu/mất sóng và khi người dùng chưa cấu hình Supabase (**Local Mode**). Khi điền `VITE_SUPABASE_URL` và `VITE_SUPABASE_ANON_KEY`, dữ liệu tự động gộp và đồng bộ đa thiết bị.
3. **Thông minh & Tạo động lực tự nhiên**: Vượt xa sổ ghi chép truyền thống nhờ 6 tính năng điểm nhấn (Bản đồ phục hồi cơ bắp, Tự động điều phối lịch khi nghỉ 1 ngày, Trợ lý tăng tiến thông minh, Hệ thống RPG & Thẻ tổng kết, Thanh đòn đĩa tạ 2D + bíp 3-2-1, Nhiệm vụ tuần + Khiên giữ chuỗi).
4. **Dữ liệu chuẩn hóa nội bộ**: Mọi khối lượng lưu nội bộ theo `kg`; giao diện tự chuyển đổi hiển thị `kg` / `lb` theo cài đặt để không bao giờ sai lệch lịch sử khi đổi đơn vị.

---

## 2. Công nghệ & Kiến trúc Tổng thể

### 2.1 Tech Stack
- **Frontend**: React 19, TypeScript (strict), Vite.
- **Styling & Icons**: Tailwind CSS v4 (Dark Mode mặc định, Light Mode toggle tức thì), `lucide-react`.
- **Charts**: `recharts` (biểu đồ đường 1RM/cân nặng, cột volume tuần, biểu đồ Radar cân bằng nhóm cơ).
- **Local Database**: `dexie` (IndexedDB wrapper) cho lưu trữ offline-first và khôi phục buổi tập đang diễn ra.
- **Cloud Backend (Optional / Ready-to-connect)**: `@supabase/supabase-js` (Supabase Auth Email/Password + PostgreSQL + Row Level Security).
- **PWA**: `vite-plugin-pwa` (manifest, service worker precache static assets, cài ra màn hình chính iOS/Android).
- **Testing**: `vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `fake-indexeddb`.

### 2.2 Cấu trúc Thư mục & Phân tách Trách nhiệm
```text
src/
├── domain/                       # Thuật toán thuần TypeScript (không phụ thuộc React/DOM)
│   ├── types.ts                  # Toàn bộ type/interface lõi của ứng dụng
│   ├── calculations.ts           # Epley 1RM, volume, kg/lb, BMI/BMR/TDEE, Macro
│   ├── plateCalculator.ts        # Tính tổ hợp đĩa tạ chuẩn thi đấu mỗi bên thanh đòn
│   ├── recoveryEngine.ts         # Tính % hồi phục 10 nhóm cơ + gợi ý "Hôm nay tập gì?"
│   ├── overloadEngine.ts         # Gợi ý tăng tiến tạ/rep từ lịch sử + RPE, cảnh báo Deload
│   ├── adaptiveScheduleEngine.ts # Tự động điều phối lịch tuần khi nghỉ 1 ngày (Shift / Merge)
│   └── gamificationEngine.ts     # XP/Level, hạng sức mạnh, quy đổi volume vui, Weekly Quests
├── data/                         # Lưu trữ cục bộ, dữ liệu mẫu & đồng bộ Supabase
│   ├── db.ts                     # Khai báo Dexie IndexedDB (10 bảng đồng bộ + 2 bảng cục bộ)
│   ├── seed.ts                   # 60 bài tập song ngữ, 4 giáo án mẫu, 35+ thực phẩm gym VN
│   ├── supabaseClient.ts         # Khởi tạo Supabase an toàn (null khi chưa cấu hình .env)
│   ├── syncEngine.ts             # Hàng đợi đồng bộ offline, kéo/đẩy last-write-wins, merge
│   ├── repository.ts             # API đọc/ghi thống nhất cho UI (ghi local + enqueue sync)
│   └── backup.ts                 # Xuất/Nhập JSON kèm kiểm tra schema nghiêm ngặt
├── hooks/                        # React hooks dùng chung (theme, wakeLock, restAudio, liveQuery)
├── components/
│   ├── layout/                   # AppShell (Mobile BottomNav / Desktop Sidebar / ActiveWorkoutBar)
│   ├── ui/                       # Button, Card, Modal, Tabs, Badge, Toast, NumberInput
│   └── shared/                   # PlateCalculatorModal, MuscleHeatmapSvg, WorkoutShareCardCanvas
├── features/
│   ├── dashboard/                # Tổng quan: RPG Card, Heatmap, Adaptive Schedule, Quests, Quick Macros
│   ├── workout/                  # ActiveWorkoutView, RestTimer, OverloadBanner, SummaryModal
│   ├── exercises/                # ExerciseLibrary, ExerciseFormModal, RoutineBuilder, ScheduleEditor
│   ├── progress/                 # StrengthCharts, StrengthTiers, RadarBalance, Calendar, BodyMetrics, TdeeCalc
│   ├── nutrition/                # MacroOverview, MealLogger, CustomFoodModal, HydrationTracker
│   └── settings/                 # ProfileSettings, ThemeUnits, SupabaseAuthPanel, BackupPanel
supabase/
└── schema.sql                    # SQL tạo bảng + index + Row Level Security (RLS)
```

---

## 3. Giao diện & Trải nghiệm Desktop / Mobile

### 3.1 Điều hướng Thích ứng
- **Mobile (`< 1024px`)**:
  - **Bottom Navigation Bar** cố định 5 tab: `Tổng quan`, `Tập luyện`, `Bài tập`, `Tiến độ`, `Dinh dưỡng`.
  - **Compact Header**: Tên ứng dụng, chấm trạng thái đồng bộ (Local / Đã đồng bộ / Đang chờ mạng), nút mở nhanh **Đĩa tạ 2D**, nút **Dark/Light**, nút **Cài đặt**.
- **Desktop (`>= 1024px`)**:
  - **Sidebar trái cố định (`256px`)** chứa 5 tab chính, nút mở nhanh Đĩa tạ 2D, Cài đặt, công tắc Dark/Light và trạng thái đồng bộ.
  - **Vùng nội dung chính (`max-w-7xl`)** tự mở rộng thành lưới 2–3 cột (xem bản đồ cơ song song lịch tuần & nhiệm vụ; nhập bảng set rộng rãi hỗ trợ phím `Tab`/`Enter`).
- **Active Workout Floating Bar**: Khi đang có buổi tập chưa kết thúc và người dùng chuyển sang tab khác, một thanh gọn nổi phía trên Bottom Nav (mobile) hoặc góc dưới (desktop) hiển thị tên buổi tập, đồng hồ buổi tập và đồng hồ đếm giờ nghỉ đang chạy — chạm 1 lần để quay lại màn hình tập.

### 3.2 Hệ thống Màu sắc & Ngôn ngữ
- **Dark Mode (mặc định)**: Nền sâu dịu mắt (`#0B0F17`, bề mặt thẻ `#131A26`, viền `#232D3F`), nhấn màu xanh ngọc (`#10B981`) cho set hoàn thành/nhóm cơ sẵn sàng, hổ phách (`#F59E0B`) cho kỷ lục PR/cảnh báo hồi phục, đỏ san hô (`#EF4444`) cho nhóm cơ đang mỏi.
- **Light Mode**: Nền sáng sạch (`#F8FAFC`, bề mặt `#FFFFFF`, viền `#E2E8F0`) giữ nguyên bảng màu nhấn tương phản cao.
- **Ngôn ngữ**: Toàn bộ giao diện tiếng Việt; tên bài tập hiển thị song ngữ ngắn gọn (VD: `Đẩy ngực ngang — Barbell Bench Press`).

---

## 4. Đặc tả Chi tiết Các Chức năng & Thuật toán

### 4.1 Nhật ký Buổi tập (Workout Logger)
- **Khởi tạo buổi tập**: Bắt đầu từ (a) Buổi tập hôm nay theo lịch tuần (hoặc lịch đã điều chỉnh bù), (b) Bất kỳ giáo án nào, (c) Gợi ý "Hôm nay tập gì?" từ bản đồ hồi phục, hoặc (d) Buổi tập tự do.
- **Bảng Set tối ưu 1 tay**:
  - Các loại set: `W` (Warm-up — không tính vào PR và volume hiệu quả), `N` (Working), `D` (Drop set), `F` (Failure).
  - Cột: Loại set, `Trước đó` (tự điền tham chiếu từ buổi gần nhất có bài đó), `kg/lb`, `Reps`, `RPE` (6–10, tùy chọn nhanh), nút Check lớn (`44x44px`).
  - Tự động lưu vào bảng `active_workout` sau mỗi thao tác.
- **Tự tính 1RM & Kỷ lục PR**:
  - Công thức Epley: `est1RM = reps === 1 ? weight : weight * (1 + reps / 30)` (áp dụng cho set `N`/`D`/`F` đã hoàn thành).
  - Phát hiện 3 loại PR theo từng bài tập: `max_weight`, `max_est_1rm`, `max_set_volume`. Gắn huy hiệu PR ngay trên set khi vượt lịch sử.
- **Đồng hồ nghỉ & Âm thanh 3-2-1**:
  - Tự động chạy khi tick hoàn thành một set (thời gian nghỉ lấy theo bài hoặc mặc định `90s`).
  - Nút `-15s`, `+15s`, `Bỏ qua`, đổi preset nhanh (`60s` / `90s` / `120s` / `180s`).
  - **Web Audio API Synthesizer**: Phát tiếng bíp ngắn tần số `660Hz` ở giây `3`, `2`, `1` và tiếng chuông `880Hz` khi về `0` (chạy 100% offline, bật/tắt trong Cài đặt). Kết hợp `navigator.vibrate([120, 60, 120])` trên thiết bị hỗ trợ.
  - **Screen Wake Lock**: Nút giữ sáng màn hình (`navigator.wakeLock.request('screen')`) kèm tự xin lại quyền khi quay lại tab (`visibilitychange`), tự ẩn/bỏ qua êm nếu trình duyệt không hỗ trợ.
- **Thẻ Tổng kết Buổi tập & Tải ảnh PNG**:
  - Hiển thị tổng thời lượng, tổng số set, tổng volume + **quy đổi vật thể vui** (Honda Wave `100kg`, Đàn Piano `300kg`, Ô tô Sedan `1.400kg`, Voi châu Phi `6.000kg`, Xe buýt `12.000kg`, Cá voi xanh `130.000kg`), danh sách PR mới, XP nhận được & thông báo lên cấp.
  - Nút **Tải ảnh PNG** vẽ trực tiếp thẻ tổng kết lên `<canvas>` 2D (`1080×1350px` chuẩn mạng xã hội) để xuất file sắc nét, không phụ thuộc DOM screenshot.

### 4.2 Trợ lý Tăng tiến Thông minh (`overloadEngine.ts`)
- Phân tích tối đa **3 buổi gần nhất** của từng bài tập (chỉ xét các set `N`/`D`/`F` đã hoàn thành).
- **Quy tắc Double Progression**:
  - Bước tăng tạ tiêu chuẩn: `+2.5 kg` cho bài Compound dùng thanh đòn/máy, `+2 kg` (hoặc `+1.25 kg`) cho bài Dumbbell/Isolation.
  - Nếu buổi gần nhất toàn bộ working set đạt hoặc vượt `repRangeMax` (mặc định `12`, hoặc lấy theo giáo án) và RPE trung bình `<= 8.5`: đề xuất **Tăng tạ** (`weight + step`) ở mức `repRangeMin` (mặc định `8`).
  - Nếu chưa chạm `repRangeMax` và RPE trung bình `<= 8.5`: đề xuất **Giữ tạ, tăng `+1 rep`**.
  - Nếu RPE trung bình `>= 9.5` hoặc số rep giảm so với buổi trước đó: đề xuất **Giữ nguyên mức tạ/rep** để ổn định kỹ thuật.
  - Có nút **1 chạm áp dụng** điền thẳng tạ & rep gợi ý cho các set chưa hoàn thành của bài đó.
- **Cảnh báo Chững tạ & Nhắc Deload**:
  - Cảnh báo chững tạ trên bài tập khi `est1RM` không tăng trong **3 buổi liên tiếp** dù RPE trung bình `>= 9`.
  - Gợi ý tuần **Deload** (giảm ~30–40% volume hoặc ~10–15% tạ trong 1 tuần) khi người dùng tập liên tục `>= 4` tuần với tổng volume tăng đều không có tuần giảm tải.

### 4.3 Bản đồ Cơ thể Phục hồi (`recoveryEngine.ts` + `MuscleHeatmapSvg`)
- **10 nhóm cơ chuẩn**: `chest` (Ngực), `back` (Lưng xô), `shoulders` (Vai), `biceps` (Tay trước), `triceps` (Tay sau), `quads` (Đùi trước), `hamstrings` (Đùi sau), `glutes` (Mông), `calves` (Bắp chân), `core` (Bụng/Core).
- **Cửa sổ hồi phục tiêu chuẩn**:
  - Nhóm cơ lớn (`chest`, `back`, `quads`, `hamstrings`, `glutes`): `72 giờ`.
  - Nhóm cơ nhỏ (`shoulders`, `biceps`, `triceps`, `calves`, `core`): `48 giờ`.
- **Tính điểm sẵn sàng (`readiness`: 0–100%)**:
  - Xét các buổi tập trong `96 giờ` gần nhất. Mỗi working set đóng góp độ mỏi `baseLoad = 9` cho nhóm cơ chính (`primaryMuscle`) và `4` cho mỗi nhóm cơ phụ (`secondaryMuscles`), nhân với hệ số RPE (`0.75 + (rpe - 6) * 0.08`, mặc định RPE 8 → `0.91`), suy giảm tuyến tính theo thời gian đã trôi qua so với cửa sổ hồi phục (`remainingFactor = max(0, 1 - hoursElapsed / windowHours)`).
  - `readiness = clamp(round(100 - totalFatigue), 0, 100)`.
  - Phân màu SVG 2 mặt (Trước & Sau): `< 40%` Đỏ (Đang mỏi), `40–79%` Vàng hổ phách (Đang hồi), `>= 80%` Xanh ngọc (Sẵn sàng).
- **Tính năng "Hôm nay tập gì?"**: Chọn 2–3 nhóm cơ có `readiness >= 80%` và có số set tích lũy trong 7 ngày qua thấp nhất, rồi tự động ghép 5–6 bài tập phù hợp (ưu tiên Compound trước, Isolation sau) thành buổi tập sẵn sàng chạy 1 chạm.

### 4.4 Tự động Điều phối Lịch Tuần khi Nghỉ 1 Ngày (`adaptiveScheduleEngine.ts`)
- Người dùng gán lịch tập chuẩn 7 ngày (`Mon` → `Sun`: mỗi ngày gắn `routineId` hoặc `null` = Ngày nghỉ).
- **Kích hoạt**:
  1. Tự động phát hiện nếu có ngày tập đã lên lịch trong tuần hiện tại (`dayIndex < todayIndex`) mà chưa có buổi tập hoàn thành.
  2. Hoặc người dùng chủ động bấm nút **"Hôm nay bận / Nghỉ 1 ngày"** trên trang Tổng quan / Tập luyện.
- **Thuật toán 3 trường hợp**:
  - **Trường hợp A — Dịch chuyển thông minh (Smart Shift)** *(áp dụng khi còn ít nhất 1 ngày nghỉ trống trong các ngày còn lại của tuần)*:
    - Tìm cách sắp xếp các buổi còn lại (bao gồm buổi bị nghỉ) vào các ngày còn lại trong tuần sao cho **tổng điểm xung đột nhóm cơ giữa 2 ngày liên tiếp nhỏ nhất** (kiểm tra cả nhóm cơ của ngày liền trước ngày nghỉ).
    - **Kết quả**: Bảo toàn **100%** tổng số set mục tiêu trong tuần và giữ nguyên khả năng tăng tiến tạ.
  - **Trường hợp B — Tái phân bổ bảo toàn tăng cơ (Smart Hypertrophy Merge)** *(áp dụng khi không còn ngày nghỉ trống, nhưng còn ít nhất 1 buổi tập khác trong tuần)*:
    - Tính tổng số set mục tiêu theo từng nhóm cơ của cả tuần gốc và xác định lượng thiếu hụt do buổi bị nghỉ gây ra.
    - Tách các bài tập của buổi bị nghỉ theo thứ tự ưu tiên: **Bài Compound đa khớp** → **Bài Isolation của nhóm cơ chưa có trong các ngày còn lại**.
    - Ghép các bài ưu tiên (2–3 set/bài) sang các buổi còn lại có **ít xung đột nhóm cơ chính nhất** (ví dụ ghép bài Lưng/Pull vào ngày Chân/Legs hoặc Push thành buổi *Hybrid*).
    - **Chống quá tải & Junk Volume**: Giới hạn tổng số working set mỗi buổi sau khi ghép ở ngưỡng chất lượng cao (`<= 22 sets`, tương đương ~60–75 phút). Nếu vượt ngưỡng, tự động cắt giảm nhẹ `1 set` ở các bài Isolation đã vượt đủ volume tuần (giữ tối thiểu `2 sets/bài`), **không cắt set của bài Compound chủ lực**.
    - Tính toán **Chỉ số bảo toàn tăng trưởng (`preservationScore`: %)** = tỷ lệ effective sets được bảo toàn trên tổng số sets mục tiêu của tuần, cùng ước tính thời lượng mỗi buổi.
  - **Trường hợp C — Cuối tuần (không còn ngày nào trong tuần hiện tại)**:
    - Đề xuất ưu tiên chuyển nhóm cơ bị thiếu lên **Thứ 2 tuần kế tiếp** và hiển thị nút sử dụng **Khiên bảo vệ chuỗi (Streak Shield)** nếu người dùng có sẵn.
- **Lưu trữ & Hoàn tác**: Kế hoạch điều chỉnh chỉ lưu cho **tuần ISO hiện tại** (`weekKey`, VD `2026-W52`) trong `weekly_schedules.adaptedPlan` — hoàn toàn không làm thay đổi giáo án gốc cho các tuần sau, và người dùng có thể bấm **Khôi phục lịch gốc** bất cứ lúc nào.

### 4.5 Hệ thống RPG, Sức mạnh & Nhiệm vụ Tuần (`gamificationEngine.ts`)
- **XP & Cấp độ**:
  - Mỗi buổi tập hoàn thành: `XP = 100 + min(300, floor(totalVolumeKg / 200)) + (newPrCount * 50) + (completedWorkingSets * 10)`.
  - Công thức cấp độ: `level = floor(sqrt(totalXp / 250)) + 1`.
  - Danh hiệu: Lv 1–2 *Tân Binh*, Lv 3–5 *Người Tập Sắt*, Lv 6–9 *Chiến Binh Sắt*, Lv 10–14 *Kẻ Phá Giới Hạn*, Lv 15–19 *Titan Phòng Gym*, Lv 20+ *Huyền Thoại Sắt*.
- **Xếp hạng Sức mạnh Chuẩn (Strength Tiers)**:
  - Đánh giá 5 bài chuẩn (`Barbell Bench Press`, `Barbell Back Squat`, `Conventional Deadlift`, `Overhead Press`, `Barbell Row`) theo tỷ lệ `est1RM / bodyWeightKg` phân theo giới tính (`male` / `female`): *Đồng → Bạc → Vàng → Bạch Kim → Kim Cương*.
- **Biểu đồ Radar Cân bằng Cơ bắp**: Tổng hợp working sets trong 28 ngày gần nhất theo 6 trục: *Đẩy (Ngực/Tay sau)*, *Kéo (Lưng/Tay trước)*, *Chân (Đùi trước/Đùi sau/Mông/Bắp chân)*, *Vai*, *Tay*, *Core*.
- **Nhiệm vụ Tuần (Weekly Quests) & Streak Shield**:
  - Tự sinh 3 nhiệm vụ cố định theo `weekKey` (`YYYY-Www`):
    1. Hoàn thành `N` buổi tập trong tuần (lấy theo số buổi trên lịch tuần, mặc định `3`).
    2. Phá ít nhất `1` kỷ lục PR hoặc đạt mốc tổng volume tuần (dựa trên lịch sử hoặc mặc định `10.000 kg`).
    3. Đạt mục tiêu nước uống hoặc Protein ít nhất `3` ngày trong tuần.
  - Hoàn thành từng nhiệm vụ cộng `+50 XP`; hoàn thành cả 3 nhiệm vụ thưởng thêm `+150 XP` và `+1 Khiên bảo vệ chuỗi` (tích lũy tối đa `3` khiên). Khiên tự động/tùy chọn kích hoạt để bảo toàn chuỗi tuần tập nếu bị gián đoạn.

### 4.6 Thư viện Bài tập, Tiến độ, Dinh dưỡng & Thanh đòn 2D
- **Thư viện Bài tập & Giáo án**:
  - 60 bài tập có sẵn (đầy đủ 10 nhóm cơ, 6 loại dụng cụ: `barbell`, `dumbbell`, `machine`, `cable`, `bodyweight`, `kettlebell`), mỗi bài có tên Việt–Anh, `primaryMuscle`, `secondaryMuscles`, `isCompound`, hướng dẫn 3 bước.
  - 4 giáo án mẫu sẵn có: *Push / Pull / Legs (6 buổi)*, *Upper / Lower (4 buổi)*, *Full Body (3 buổi)*, *Bro Split (5 buổi)*.
  - Cho phép tạo/sửa/xóa bài tập riêng và giáo án riêng.
- **Tiến độ, Lịch sử & Chỉ số Cơ thể**:
  - Biểu đồ 1RM, mức tạ cao nhất, volume từng buổi theo bài tập; biểu đồ cột tổng volume theo tuần.
  - Lịch tháng tương tác hiển thị các ngày đã tập (bấm vào xem chi tiết toàn bộ bài & set của buổi đó).
  - Nhật ký cân nặng, % mỡ, số đo (ngực, eo, bắp tay, đùi) + biểu đồ xu hướng.
  - Máy tính **BMI / BMR / TDEE** (Mifflin-St Jeor) với nút **Áp dụng sang Dinh dưỡng**.
- **Dinh dưỡng & Nước uống**:
  - Mục tiêu Calo & Macro theo chế độ (*Tăng cơ +300 kcal*, *Giữ cân*, *Giảm mỡ -400 kcal*) hoặc tùy chỉnh tay.
  - Ghi bữa ăn theo 4 khung (`Sáng`, `Trưa`, `Tối`, `Phụ / Trước-Sau tập`), kho **35+ thực phẩm gym Việt Nam** có sẵn (tính theo khẩu phần/100g), tạo món ăn riêng, nút **Chép bữa hôm qua**.
  - Theo dõi nước uống với mục tiêu tự gợi ý (`35 ml × cân nặng kg`), nút cộng nhanh `+250ml`, `+500ml`, `+750ml`.
- **Máy tính Đĩa tạ 2D (`plateCalculator.ts` + `PlateCalculatorModal`)**:
  - Chọn thanh đòn (`20 kg`, `15 kg`, `10 kg` hoặc `45 lb`, `35 lb`).
  - Vẽ trực quan thanh đòn + các đĩa màu IPF chuẩn thi đấu (`25kg` Đỏ, `20kg` Xanh dương, `15kg` Vàng, `10kg` Xanh lá, `5kg` Trắng, `2.5kg` Đen, `1.25kg` Bạc).
  - Hỗ trợ 2 chiều: nhập tổng tạ để tìm tổ hợp đĩa tối ưu mỗi bên (báo phần dư nếu không khớp bội số nhỏ nhất) HOẶC chạm trực tiếp vào đĩa để lắp/tháo và tính tổng khối lượng ngay lập tức.

---

## 5. Mô hình Dữ liệu & Kiến trúc Đồng bộ Offline-first

### 5.1 Các bảng dữ liệu (IndexedDB & Supabase PostgreSQL)
Mọi bản ghi đồng bộ đều có 4 trường hệ thống chuẩn: `id: string (UUID)`, `userId: string | null`, `updatedAt: string (ISO 8601)`, `deletedAt: string | null` (soft-delete).

| Bảng | Đồng bộ Cloud | Mục đích & Trường chính |
|---|---|---|
| `user_profiles` | Có | `displayName`, `sex`, `heightCm`, `age`, `activityLevel`, `unit ('kg'|'lb')`, `theme ('dark'|'light')`, `soundEnabled`, `wakeLockEnabled`, `nutritionGoal` (calo/P/C/F/waterMl/mode), `rpg` (totalXp, streakWeeks, streakShields, lastActiveWeek) |
| `exercises` | Có | `nameVi`, `nameEn`, `primaryMuscle`, `secondaryMuscles[]`, `equipment`, `isCompound`, `instructions[]`, `isCustom` |
| `routines` | Có | `name`, `description`, `isTemplate`, `exercises[]` (`exerciseId`, `targetSets`, `repRangeMin`, `repRangeMax`, `restSeconds`) |
| `weekly_schedules` | Có | `days` (`Record<0..6, string \| null>`), `adaptedWeekKey`, `adaptedPlan` (kế hoạch bù tuần hiện tại, nếu có) |
| `workouts` | Có | `routineId`, `name`, `startedAt`, `completedAt`, `durationSeconds`, `totalVolumeKg`, `xpEarned`, `prCount`, `notes`, `exercises[]` (JSONB gồm từng bài và mảng `sets[]`: `type`, `weightKg`, `reps`, `rpe`, `completed`, `isPr`) |
| `body_metrics` | Có | `date` (`YYYY-MM-DD`), `weightKg`, `bodyFatPct`, `chestCm`, `waistCm`, `armCm`, `thighCm`, `notes` |
| `nutrition_logs` | Có | `date` (`YYYY-MM-DD`), `entries[]` (`id`, `mealSlot`, `foodName`, `grams`, `calories`, `protein`, `carbs`, `fat`) |
| `custom_foods` | Có | `name`, `servingLabel`, `servingGrams`, `calories`, `protein`, `carbs`, `fat` |
| `hydration_logs` | Có | `date` (`YYYY-MM-DD`), `amountMl`, `goalMl` |
| `weekly_quests` | Có | `weekKey` (`YYYY-Www`), `quests[]` (`id`, `type`, `title`, `target`, `current`, `completed`, `claimed`), `bonusClaimed` |
| `active_workout` | Cục bộ | Bản nháp buổi tập đang diễn ra (singleton key `'current'`), ghi tức thì mọi thao tác |
| `sync_queue` | Cục bộ | Hàng đợi các bản ghi thay đổi khi offline (`table`, `recordId`, `operation`, `enqueuedAt`) |

### 5.2 Luồng Đồng bộ & 2 Chế độ Vận hành
1. **Local Mode (khi chưa có `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`)**:
   - `supabaseClient.ts` trả về `null`; mọi đọc/ghi hoạt động bình thường trên IndexedDB.
   - Màn hình Cài đặt hiển thị trạng thái *Chế độ cục bộ* kèm hướng dẫn 3 bước ngắn (tạo project Supabase miễn phí → chạy `supabase/schema.sql` → điền `.env`).
2. **Cloud Sync Mode (khi đã cấu hình `.env` & đăng nhập Supabase Auth)**:
   - **Gộp lần đầu (Initial Merge)**: Ngay khi đăng nhập lần đầu trên một thiết bị, `syncEngine` kéo dữ liệu Cloud về và gộp với dữ liệu cục bộ theo nguyên tắc **Last-Write-Wins (`updatedAt` mới hơn thắng)**, đồng thời đẩy các bản ghi chỉ có ở máy lên Cloud để người dùng không bao giờ mất dữ liệu đã tập từ trước.
   - **Đồng bộ nền tự động**: Mọi thao tác lưu qua `repository.ts` ghi IndexedDB trước, đẩy vào `sync_queue`, sau đó nếu có mạng và đã đăng nhập sẽ flush ngay lên Supabase (debounce `1.5s`). Khi trình duyệt chuyển từ `offline` sang `online` hoặc quay lại tab, `syncEngine` tự động flush queue và pull thay đổi mới từ thiết bị khác (`updated_at > lastSyncedAt`).
3. **Bảo mật Supabase (`supabase/schema.sql`)**:
   - Bật **Row Level Security (RLS)** trên toàn bộ 10 bảng đồng bộ với policy `auth.uid() = user_id` cho `SELECT / INSERT / UPDATE / DELETE`.

---

## 6. Xử lý Lỗi, Tương thích & Bảo toàn Dữ liệu

1. **Khôi phục buổi tập dở dang**: Mở lại app bất kỳ lúc nào nếu `active_workout` tồn tại sẽ hiện thanh/banner khôi phục nguyên trạng thời gian, các set đã tick và bài tập đang dở.
2. **Graceful Degradation cho Web APIs**: `WakeLock`, `Web Audio`, `Vibration`, `Canvas.toBlob` đều được bọc kiểm tra khả năng hỗ trợ và `try/catch` an toàn — không bao giờ làm sập giao diện trên Safari/iOS hoặc trình duyệt desktop.
3. **Lỗi mạng & Đồng bộ**: Mọi lỗi HTTP/mạng từ Supabase chỉ cập nhật trạng thái đồng bộ (*Đang chờ đồng bộ — N mục chưa đẩy*), giữ nguyên bản ghi trong `sync_queue` và tự thử lại sau; tuyệt đối không chặn thao tác nhập liệu của người dùng.
4. **Sao lưu & Khôi phục JSON**: Tệp xuất có trường `schemaVersion: 1`, `exportedAt` và toàn bộ bảng người dùng. Khi nhập file, hàm `validateBackupPayload()` kiểm tra cấu trúc bắt buộc trước khi ghi vào IndexedDB và báo lỗi cụ thể bằng tiếng Việt nếu file không hợp lệ.

---

## 7. Chiến lược Kiểm thử (Verification & Testing)

1. **Unit Tests (Vitest)** cho 100% logic nghiệp vụ trong `src/domain/` & `src/data/`:
   - `calculations.test.ts`: Epley 1RM, volume (loại trừ warm-up set), chuyển đổi kg/lb, BMI/BMR/TDEE/Macro.
   - `plateCalculator.test.ts`: Các mốc tạ chuẩn, tạ lẻ có dư, thanh đòn 20kg/15kg, chế độ lb.
   - `recoveryEngine.test.ts`: Độ mỏi theo nhóm cơ chính/phụ, suy giảm theo thời gian 48h/72h, gợi ý "Hôm nay tập gì?".
   - `overloadEngine.test.ts`: Gợi ý tăng tạ vs tăng rep vs giữ mức, phát hiện chững tạ & nhắc Deload.
   - `adaptiveScheduleEngine.test.ts`: Trường hợp A (Shift tận dụng ngày nghỉ, tránh trùng cơ liên tiếp), Trường hợp B (Merge giữ bài Compound, cắt nhẹ Isolation để không vượt 22 sets, tính `preservationScore`), Trường hợp C (Nghỉ Chủ Nhật → chuyển ưu tiên sang tuần sau).
   - `gamificationEngine.test.ts`: Tính XP/Level, Strength Tiers theo cân nặng & giới tính, quy đổi volume vui, chấm tiến độ Weekly Quests & Streak Shield.
   - `syncEngine.test.ts` & `backup.test.ts`: Gộp Last-Write-Wins, xử lý soft-delete, validate JSON backup.
2. **Component / Integration Tests (React Testing Library + `fake-indexeddb`)**:
   - Luồng ghi set, phát hiện PR, hoàn thành buổi tập → lưu vào IndexedDB & cập nhật XP.
   - Luồng bấm "Hôm nay bận / Nghỉ 1 ngày" → xem trước & áp dụng lịch bù tuần.
   - Luồng mở máy tính đĩa tạ 2D và ghi nhanh bữa ăn / nước uống.
3. **Kiểm tra Build & Responsive UI Thực tế**:
   - Chạy `npm test`, `npm run typecheck`, `npm run build` đều xanh 100%.
   - Mở trình duyệt kiểm tra thực tế giao diện Dark/Light trên cả kích thước Desktop (`1440×900`) và Mobile (`390×844`) để xác nhận không vỡ layout, thao tác mượt mọi tab.
