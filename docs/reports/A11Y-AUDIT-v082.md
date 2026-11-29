# Báo cáo Kiểm toán Ứng dụng & Khả năng truy cập (A11y) — v0.8.2

**Nhánh:** `ag/audit-a11y-v082` · **Phiên bản:** `0.8.1` → `0.8.2` · **Ngày:** 29/11/2026

## 1. Tóm tắt đánh giá kiến trúc & sức khỏe ứng dụng (`v0.8.1` → `v0.8.2`)

- **Kiến trúc phân lớp rõ ràng theo `AGENTS.md §1b`:**
  - `src/lib/**` (logic thuần, 0 phụ thuộc React/Dexie) + `src/sw/**` đạt **202/202 test Vitest xanh** across 18 file test.
  - `src/db/**` dùng Dexie v2 với 9 bảng IndexedDB + tombstone (`deletedAt`) đầy đủ.
  - `src/components/ui/**` và `src/components/screens/**` tuân thủ chặt Material 3 token (`@theme` trong `src/index.css`), **0 mã màu hex thô / font-size px thô / shadow thô** trong `src/components/screens/*.tsx` (`DESIGN §8 #7`).
  - **Offline-first 100%:** Font `Be Vietnam Pro` (`@fontsource-variable` / `@fontsource`), icon `lucide-react`, CSS và toàn bộ 71 tài nguyên tĩnh (916,07 KiB) được precache bởi `dist/sw.js`; không có yêu cầu CDN ngoài khi chạy.
  - **Bảo mật khóa:** GitHub PAT và Gemini API key chỉ lưu cục bộ, không xuất hiện trong bản xuất JSON hay đồng bộ GitHub.
- **Điểm yếu phát hiện trong đợt kiểm toán thực tế trên Chrome (`v0.8.1`) và đã khắc phục hoàn toàn ở `v0.8.2`:**
  1. **Thứ bậc tiêu đề & `<h1>` (`axe-core`: 7 vi phạm — 5 `page-has-heading-one`, 2 `heading-order`):** `TreeProfileScreen` (mobile) thiếu `<h1>`; `LotADetailScreen` thiếu `<h1>` và nhảy cấp; `EmptyState` cứng `<h3>` gây nhảy `h1 → h3` ở các tab rỗng; `TopAppBar` bản preview trong `DesignShowcaseScreen` render trùng `<h1>`.
  2. **Modal / BottomSheet không cách ly nền (`modalBgExposed` trên 12/12 overlay):** Khi mở `BottomSheet`, `Dialog`, `PhotoLightbox`, phần `#root` và các lớp overlay nằm dưới không được gắn `inert`/`aria-hidden="true"`, khiến người dùng trình đọc màn hình / bàn phím vẫn chạm được nền; đồng thời `useFocusTrap` có lỗi khôi phục `body.style.overflow` khi đóng modal lồng nhau.
  3. **Bàn phím & Focus Trap (`a11y-debugging`):**
     - `BottomSheet` đặt `tabIndex={0}` tĩnh trên khối nội dung cuộn không tương tác (`hitScrollableDiv: true`).
     - 6 ô `<input type="file" className="sr-only">` bị lọt vào thứ tự `Tab` (1×1 px vô hình) và tạo nút trùng tên trên accessibility tree (ví dụ `getByRole('button', { name: 'Gửi AI' })` khớp 2 nút trong `AiChatSheet`).
     - `SegmentedButton` gắn `role="tablist"`/`role="tab"` nhưng chưa xử lý phím `ArrowLeft`/`ArrowRight`/`Home`/`End` và roving `tabIndex` theo WAI-ARIA.
     - `DateField` không có `<label htmlFor>` gắn với `<input>` và mất khung focus rõ khi focus bằng bàn phím; `TextField`/`SelectField` dùng vòng sáng quá mờ.
     - Thiếu skip link (`Chuyển đến nội dung chính`) và cập nhật động `document.title` khi chuyển màn hình SPA.
  4. **ARIA & Live Region:**
     - `NavBar` & `NavRail` đặt `aria-label` trực tiếp trên `<span>` không có role (`prohibitedAriaLabel` trên toàn bộ màn hình có thanh điều hướng).
     - `Snackbar` chỉ mount `aria-live="polite"` khi có thông báo thay vì giữ vùng live cố định trong DOM.
     - Thiếu `aria-expanded` (khuyến cáo mùa, chọn lẻ cây, lịch sử AI, ảnh cây AI), `aria-pressed` (nút hiện/ẩn token & API key), `aria-describedby` (3 công tắc `role="switch"` trong Cài đặt), `aria-live="polite"` (`NumberStepper`, kết quả cắt tỉa, mức phóng đại `PhotoLightbox`).
     - `PhotoLightbox` chưa hỗ trợ phím `+`/`-`/`0` để phóng to/thu nhỏ và thiếu `motion-reduce:transition-none`.
  5. **Khoảng trống SPEC 1.2 & UX:**
     - **SPEC M4 [1.2] "Ghi giá mua":** Màn `Tra cứu → Vật tư` chưa có nút **"Ghi giá mua"** trên thẻ vật tư để mở nhanh `LogFormSheet` điền sẵn vật tư/loại công việc và lưu giá thật của vườn (bao gồm cả nhóm `vat_tu` như Béc tưới gốc).
     - `AiMemoryManager` ghi cứng giới hạn 240 ký tự thay vì dùng `AI_MEMORY.maxLength` (280) từ `src/lib/ai/memory.ts` và chưa hiện bộ đếm ký tự.
     - `LotADetailScreen` thiếu cảnh báo `dirty` (Xác nhận bỏ thay đổi) khi đóng biểu mẫu sửa Lô A.
     - `SettingsScreen` hộp thoại xem trước nhập JSON thiếu dòng số lượng **Việc cần làm (`tasks`)**.
  6. **Cảnh báo Build Vite:** Loại bỏ 3 cảnh báo `[INEFFECTIVE_DYNAMIC_IMPORT]` trong `src/hooks/useOrchardData.ts` (`github.ts`, `exportImport.ts`, `merge.ts`).

---

## 2. Tiêu chí nghiệm thu & Kết quả Trước / Sau

### Bảng so sánh Trước (`v0.8.1`) vs Sau (`v0.8.2`)

| Hạng mục kiểm toán (Chrome thật) | Trước (`v0.8.1`) | Sau (`v0.8.2`) |
|---|---:|---:|
| Vi phạm `axe-core` (`wcag2a/aa/21aa/22aa` + `best-practice`) | **7** (5 `page-has-heading-one`, 2 `heading-order`) | **0** (29/29 màn hình & viewport đạt) |
| Lighthouse Mobile (Perf / A11y / Best Practices) | 99 / 100 / 100 | **99 / 100 / 100** (LCP 1,1 s · CLS 0,063 · TBT 30 ms) |
| Overlay làm lộ nền (`modalBgExposed`) | **12/12** overlay | **0/12** (`#root` + lớp dưới đều `inert`) |
| `aria-label` bị cấm trên `<span>` (`NavBar`/`NavRail`) | **16** màn hình & viewport | **0** |
| `<input type="file">` ẩn lọt vào Tab / trùng nút | Có (6 màn hình) | **0** (`hidden tabIndex={-1} aria-hidden="true"`) |
| `BottomSheet` Tab dừng vào khối cuộn `<div>` | Có (`hitScrollableDiv: true`) | **Không** (`hitScrollableDiv: false`) |
| `SegmentedButton` điều hướng mũi tên / Home / End | Không hoạt động | **Hoạt động đủ** (`ArrowRight/Left/Up/Down/Home/End`) |
| `DateField` có `<label htmlFor>` + viền focus 3 px | Không (`hasLabelFor: false`, `outline: none`) | **Đạt** (`hasLabelFor: true`, `3px solid`) |
| Skip link + tiêu đề trang động (`document.title`) | Chưa có | **Đạt** (skip link 255×48 px → `#main-content`, 8 tiêu đề động) |
| Nút **Ghi giá mua** trên thẻ Vật tư (SPEC M4) | Chưa có | **Đạt E2E** (Urê Phú Mỹ + Béc tưới gốc hiển thị giá vườn mua) |
| Lỗi console / page error / Chrome CDP `Audits` | 0 / 0 / 0 | **0 / 0 / 0** |
| Cảnh báo Vite build (`INEFFECTIVE_DYNAMIC_IMPORT`) | 3 cảnh báo | **0 cảnh báo** |

### Danh sách hạng mục đã hoàn tất

- [x] **Modal/Overlay `inert` & bẫy focus an toàn khi lồng nhau:** `src/hooks/useFocusTrap.ts`, `src/components/ui/BottomSheet.tsx`, `src/components/ui/Dialog.tsx`, `src/components/ui/PhotoLightbox.tsx` (thêm phím `+`/`-`/`0`, `aria-live`, `overscroll-contain`, `motion-reduce:transition-none`).
- [x] **Thứ bậc tiêu đề chuẩn trên toàn bộ 29 trạng thái (mobile & desktop split-pane):** `src/components/ui/EmptyState.tsx`, `src/components/ui/TopAppBar.tsx`, `src/components/ui/Banner.tsx`, `src/components/screens/TreeProfileScreen.tsx`, `src/components/screens/LotADetailScreen.tsx`, `src/components/screens/LogTimeline.tsx`, `src/components/screens/OverviewScreen.tsx`, `src/components/screens/AiChatSheet.tsx`, `src/components/screens/AiMemoryManager.tsx`, `src/components/screens/DesignShowcaseScreen.tsx`.
- [x] **Điều hướng bàn phím, biểu mẫu, skip link & tiêu đề SPA:** `src/components/ui/SegmentedButton.tsx`, `src/components/ui/DateField.tsx`, `src/components/ui/TextField.tsx`, `src/components/ui/SelectField.tsx`, `src/components/ui/NumberStepper.tsx`, `src/components/ui/NavBar.tsx`, `src/components/ui/NavRail.tsx`, `src/components/ui/Snackbar.tsx`, `src/App.tsx`, `src/index.css`.
- [x] **Loại bỏ `<input type="file">` vô hình khỏi Tab/AXTree trên 6 màn hình:** `TreeProfileScreen.tsx`, `LotADetailScreen.tsx`, `PruningScreen.tsx`, `QuickPhotoSheet.tsx`, `AiChatSheet.tsx`, `SettingsScreen.tsx`.
- [x] **Hoàn thiện SPEC M4 "Ghi giá mua" & tinh chỉnh UX:** `src/components/screens/ReferenceScreen.tsx`, `src/components/screens/LogFormSheet.tsx`, `src/components/screens/LogTimeline.tsx`, `src/components/screens/AiMemoryManager.tsx`, `src/components/screens/LotADetailScreen.tsx`, `src/components/screens/SettingsScreen.tsx`.
- [x] **Dọn 3 cảnh báo Vite dynamic import:** `src/hooks/useOrchardData.ts`.
- [x] **Tăng phiên bản ứng dụng:** `package.json`, `package-lock.json` (`0.8.1` → `0.8.2`).

---

## 3. Lệnh đã chạy

```bash
npm ci                 # PASS (488 packages)
npm run lint           # PASS (0 errors, 0 warnings)
npm run typecheck      # PASS (tsconfig.app + tsconfig.sw + tsconfig.node)
npm test               # PASS (18/18 test files, 202/202 tests passed in 2.23s)
npm run build          # PASS (0 dynamic import warnings; dist/sw.js precache 71 entries, 916.07 KiB)
verify_after.mjs       # PASS (TOTAL_FAILURES=0 across 29 screens/overlays/viewports; Lighthouse Mobile 99/100/100)
```

- Kiểm tra ranh giới sở hữu theo `AGENTS.md §1b`: **0 file** thuộc `src/lib/**`, `src/sw/**`, `AGENTS.md`, `docs/SPEC.md`, `docs/TASKS.md`, `docs/muctieu-goc.md` bị sửa đổi.
- Kiểm tra `DESIGN §8 #7` (không hex/px/shadow thô trong `src/components/screens/*.tsx`): **0 vi phạm**.

---

## 4. Ảnh chụp màn hình

Tất cả ảnh chụp định dạng WebP, kích thước < 400 KB (điện thoại `390×844` ở `deviceScaleFactor: 3`; máy tính `1280×800`):

- Hồ sơ cây SR01 trên điện thoại (`<h1>` chuẩn, không lỗi `heading-order` trên các tab rỗng):
  ![Hồ sơ cây SR01 điện thoại](img/A11Y-tree-profile-h1-mobile.webp)
- Màn Tra cứu → Vật tư trên điện thoại với nút **Ghi giá mua** và giá vườn mua vừa lưu:
  ![Tra cứu vật tư nút Ghi giá mua điện thoại](img/A11Y-supplies-ghi-gia-mua-mobile.webp)
- Máy tính `1280×800` hiện rõ skip link **Chuyển đến nội dung chính** (`255×48 px`) khi bấm `Tab`:
  ![Skip link máy tính 1280x800](img/A11Y-skip-link-desktop.webp)
- Máy tính `1280×800` bố cục 2 cột màn Tra cứu → Vật tư:
  ![Tra cứu vật tư máy tính 1280x800](img/A11Y-supplies-desktop.webp)

---

## 5. Thay đổi ngoài phạm vi / Thư viện thêm

- **Không thêm bất kỳ thư viện runtime hoặc devDependency nào** vào `package.json`.
- Bộ công cụ chạy kiểm toán Playwright/axe-core/Lighthouse được cài hoàn toàn ngoài repo trong thư mục scratch tạm thời và không commit vào repo.

---

## 6. Câu hỏi / Ghi chú cho reviewer (Claude & Gemini)

1. **Ghi chú PR #29 mục 🟡 #1 (`src/hooks/geminiRetry.ts`):** Antigravity giữ nguyên `src/hooks/geminiRetry.ts` và không đụng `src/lib/**` để tôn trọng ranh giới `AGENTS.md §1b`. Khi Claude mở nhánh `claude/*` chuyển logic retry sang `src/lib/ai/retry.ts`, Antigravity sẵn sàng đổi import ở `AiChatSheet.tsx` và `SettingsScreen.tsx` ngay sau đó.
2. **Tài liệu `README.md`:** Hiện `README.md` mô tả tới mốc T04; đề xuất Claude/chủ repo cập nhật bổ sung T05 (Việc cần làm & thông báo), T06 (Trợ lý AI Gemini), T07 (3 cây mặc định, Danh mục vật tư, Ghi nhớ AI tự học) trong đợt cập nhật tài liệu kế tiếp.
3. **Cảnh báo `npm audit`:** Có 4 lỗ hổng mức moderate từ devDependency `glob@11.1.0` (chỉ ảnh hưởng lúc build/tooling, không đóng gói vào `dist/`); để nguyên `package-lock.json` tránh tự ý nâng major ngoài phạm vi.
