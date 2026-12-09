# UI triage — 2026-12-09

Phạm vi quét: **marketing + auth + admin** — nguồn `docs/ui-audit/tickets/raw/_index.json`, ticket **TICKET-001 … TICKET-017** (+ TICKET-000 summary marketing/auth).

## Executive summary (3–5 bullet)

- **Ba lỗi hydration major (riêng root cause):** trang chủ `VehicleCatalog` (ISSUE-001), PDP hero `VehiclePdpHeroBanner` (ISSUE-003), shell admin `SidebarMenuItem` trên mọi màn `/admin/*` (ISSUE-007). Không gộp thành một bug vì stack/file khác nhau; ưu tiên sửa PDP + home trước go-live marketing.
- **Registry audit PDP sai slug** (`klara-s` → 404; seed thực `amio-s`) và **404 marketing tiếng Anh** gộp UX tin + xe (ISSUE-002, ISSUE-005).
- **Admin:** URL Facebook placeholder `https://abc` (ISSUE-010, major copy/data); nháy empty state danh sách xe/blog (ISSUE-011); **a11y gộp** — link \"Sửa\" trùng tên bảng (ISSUE-008) và control form thiếu name (ISSUE-009 từ TICKET-011/012 + quét TICKET-017).
- **Nội dung công khai:** blog seed Lorem/mock (ISSUE-004); copy EN lẻ trong nav PDP admin (ISSUE-012, nit).
- **Sạch checklist (không ticket mở):** anchor home, `/tin-tuc`, login, contacts admin, landing promo, PDP features admin — chi tiết từng page bên dưới.

---

## Theo từng page (pageId)

### Trang chủ marketing (`marketing-home`, `/`)

- **Vấn đề:**
  - **Major — ISSUE-001:** Hydration error sau hydrate; stack `vehicle-catalog.tsx` (~155–177) quanh Button/Link thẻ xe. Combobox \"Mẫu xe quan tâm\" tại `#lienhe` đổi accessible name sau hydrate (liên quan có thể Radix Select).
  - **Nit — ISSUE-006:** Link logo header/footer không có accessible name trên node `link`.
- **Đề xuất:** Đồng bộ SSR/client catalog + Select liên hệ; `aria-label` trên `site-brand.tsx`.
- **Tickets gốc:** TICKET-001, TICKET-006
- **Effort:** M (hydration), S (logo)

---

### Anchor header trên home (`marketing-home-anchors`, `/#xe`, `/#uudai`, …)

- **Vấn đề:** Không phát hiện issue — hash đổi đúng, scroll tới đúng section id.
- **Đề xuất:** Giữ trong regression khi đổi `SiteHeader` / offset scroll.
- **Tickets gốc:** TICKET-000 (closed)
- **Effort:** —

---

### Danh sách tin tức (`marketing-news-list`, `/tin-tuc`)

- **Vấn đề:** Không phát hiện issue — grid 6 bài, không overflow/ảnh vỡ.
- **Đề xuất:** Không action.
- **Tickets gốc:** TICKET-000
- **Effort:** —

---

### Chi tiết tin tức (`marketing-news-detail`)

**Path bài seed:** `/tin-tuc/khai-truong-vinfast-van-canh`

- **Vấn đề — ISSUE-004 (minor, copy):** Body công khai có Lorem/demo, heading test layout, nhãn \"mock\".
- **Đề xuất:** Sửa seed hoặc unpublish (DECISION-001).
- **Tickets gốc:** TICKET-004
- **Effort:** M

**Path 404:** `/tin-tuc/bai-viet-khong-ton-tai-xyz`

- **Vấn đề — ISSUE-005 (minor, ux):** 404 Next.js tiếng Anh; thiếu CTA VN.
- **Đề xuất:** `not-found.tsx` trong layout marketing / nhánh tin.
- **Tickets gốc:** TICKET-005
- **Effort:** M (gộp với PDP 404)

---

### Trang chi tiết xe PDP (`marketing-pdp`)

**Registry (sai):** `/xe/klara-s`

- **Vấn đề — ISSUE-002 (major):** 404 — slug không có trong DB sau seed.
- **Đề xuất:** Cập nhật `pages-registry.md`; slug mẫu `amio-s` hoặc lấy từ admin (DECISION-002).
- **Tickets gốc:** TICKET-002
- **Effort:** S

**Slug hoạt động:** `/xe/amio-s`

- **Vấn đề — ISSUE-003 (major):** Hydration tại `vehicle-pdp-hero-banner.tsx` (~142).
- **Đề xuất:** Đồng nhất state animation SSR/client (`useReducedMotion` trong effect).
- **Tickets gốc:** TICKET-003
- **Effort:** S

- **Vấn đề — ISSUE-005:** 404 PDP cùng pattern copy EN (khi slug lỗi).
- **Tickets gốc:** TICKET-002, TICKET-005
- **Effort:** (trong ISSUE-005)

---

### Đăng nhập (`auth-login`, `/login`)

- **Vấn đề:** Không phát hiện issue — form, validation HTML5; `?reason=forbidden` → \"Không có quyền truy cập.\".
- **Đề xuất:** Không action.
- **Tickets gốc:** TICKET-000
- **Effort:** —

---

### Tổng quan admin (`admin-dashboard`, `/admin`)

- **Vấn đề:**
  - **Major — ISSUE-007:** Hydration sidebar (`SidebarMenuItem`) — ảnh hưởng mọi trang admin kèm layout này.
  - **Nit — ISSUE-013:** Chỉ 3 shortcut card; thiếu Banner/Ưu đãi/Cài đặt so với sidebar.
  - **Minor — ISSUE-014:** Nút \"Thông báo\" header không mở panel/empty state.
- **Đề xuất:** Sửa sidebar hydration; chốt mở rộng dashboard vs hướng dẫn (DECISION-004); implement hoặc ẩn thông báo (DECISION-003).
- **Tickets gốc:** TICKET-007, TICKET-015, TICKET-016
- **Effort:** M + S + M

---

### Yêu cầu liên hệ (`admin-contacts`, `/admin/contacts`)

- **Vấn đề:** Không ticket mở — empty state \"Không có yêu cầu liên hệ\" hợp lệ; pagination disabled khi rỗng. **ISSUE-007** (hydration sidebar) vẫn có thể hiện trên dev overlay.
- **Đề xuất:** Không action riêng; regression khi có dữ liệu contacts.
- **Tickets gốc:** TICKET-017 (summary)
- **Effort:** —

---

### Danh sách bài viết (`admin-blog-list`, `/admin/blog-posts`)

- **Vấn đề:**
  - **Minor — ISSUE-008:** Mọi link \"Sửa\" cùng tên (6 dòng).
  - **Minor — ISSUE-011:** Nháy \"Không có bài viết\" trước khi API trả 6 bài.
  - **ISSUE-007:** Hydration sidebar (dev).
- **Đề xuất:** aria-label theo tiêu đề bài; loading state trước empty.
- **Tickets gốc:** TICKET-009, TICKET-017, TICKET-007
- **Effort:** S

---

### Viết bài mới (`admin-blog-new`, `/admin/blog-posts/new`)

- **Vấn đề:**
  - **Minor — ISSUE-009:** Combobox Loại bài / Trạng thái không có name (cùng TICKET-012 pattern trên trang edit).
  - **ISSUE-007:** Hydration sidebar.
- **Đề xuất:** Gắn label → control trong blog form chung.
- **Tickets gốc:** TICKET-012, TICKET-017, TICKET-007
- **Effort:** (trong ISSUE-009)

---

### Sửa bài viết (`admin-blog-edit`, `/admin/blog-posts/{id}`)

- **Vấn đề:** **ISSUE-009** — hai combobox thiếu name; **ISSUE-007** sidebar.
- **Đề xuất:** Như ISSUE-009.
- **Tickets gốc:** TICKET-012, TICKET-007
- **Effort:** M (batch form admin)

---

### Banner landing (`admin-landing-banner`, `/admin/landing/banner`)

- **Vấn đề:** **ISSUE-009** — switch bật nội dung chữ slide không có accessible name; **ISSUE-007** sidebar. Form 2 slide, preview/save load OK.
- **Đề xuất:** `aria-label` per slide trên Switch.
- **Tickets gốc:** TICKET-011, TICKET-017, TICKET-007
- **Effort:** (trong ISSUE-009)

---

### Ưu đãi landing (`admin-landing-promo`, `/admin/landing/promo`)

- **Vấn đề:** Không ticket mở — theme + banner mẫu load ~3s, không overflow. **ISSUE-007** sidebar dev only.
- **Đề xuất:** Không action.
- **Tickets gốc:** TICKET-017
- **Effort:** —

---

### Thông tin đại lý (`admin-settings-info`, `/admin/settings/information`)

- **Vấn đề:**
  - **Major — ISSUE-010:** Facebook = `https://abc` (placeholder seed).
  - **ISSUE-007** sidebar.
- **Đề xuất:** Sửa seed + validate URL; đồng bộ footer.
- **Tickets gốc:** TICKET-010, TICKET-007
- **Effort:** S

---

### Bảng màu xe (`admin-settings-colors`, `/admin/settings/vehicle-colors`)

- **Vấn đề:** **ISSUE-009 (nit phần)** — ô tên màu mới thiếu accessible name; CRUD 9 màu hoạt động. **ISSUE-007** sidebar.
- **Đề xuất:** Label cho input tên màu trong batch ISSUE-009.
- **Tickets gốc:** TICKET-017, TICKET-007
- **Effort:** (trong ISSUE-009)

---

### Danh sách xe (`admin-vehicles-list`, `/admin/vehicles`)

- **Vấn đề:**
  - **Major — ISSUE-007:** Hydration SidebarMenuItem (evidence TICKET-007).
  - **Minor — ISSUE-008:** 20+ link \"Sửa\" trùng tên.
  - **Minor — ISSUE-011:** Nháy \"Không có xe\" trước khi có 23 xe.
- **Đề xuất:** Sửa sidebar; aria-label \"Sửa {tên xe}\"; skeleton/loading.
- **Tickets gốc:** TICKET-007, TICKET-008, TICKET-013
- **Effort:** M + S + S

---

### Thêm xe (`admin-vehicles-new`, `/admin/vehicles/new`)

- **Vấn đề:** **ISSUE-009** — combobox phân khúc thiếu name; `VehicleForm` sections load OK. **ISSUE-007** sidebar.
- **Đề xuất:** Gắn label trong vehicle form.
- **Tickets gốc:** TICKET-017, TICKET-007
- **Effort:** (trong ISSUE-009)

---

### Sửa xe / catalog (`admin-vehicles-edit`, `/admin/vehicles/{id}`)

- **Vấn đề:** **ISSUE-009** — combobox màu; **ISSUE-012** — subnav EN \"Catalog\"; tab PDP OK. **ISSUE-007** sidebar.
- **Đề xuất:** Việt hoá nav (ISSUE-012); label combobox.
- **Tickets gốc:** TICKET-014, TICKET-017, TICKET-007
- **Effort:** S + M

---

### PDP admin — Tóm tắt (`admin-vehicles-pdp-summary`, `…/pdp-summary`)

- **Vấn đề:** **ISSUE-009** — một số textbox thiếu name; **ISSUE-012** subnav EN; **ISSUE-007** sidebar. Form chỉ số load OK.
- **Đề xuất:** Batch ISSUE-009 / ISSUE-012.
- **Tickets gốc:** TICKET-017, TICKET-014, TICKET-007
- **Effort:** S

---

### PDP admin — Tính năng (`admin-vehicles-pdp-features`, `…/pdp-features`)

- **Vấn đề:** Không ticket mở — upload/tính năng load OK. **ISSUE-007** sidebar dev.
- **Đề xuất:** Không action.
- **Tickets gốc:** TICKET-017
- **Effort:** —

---

### PDP admin — Điểm nổi bật (`admin-vehicles-pdp-highlights`, `…/pdp-highlights`)

- **Vấn đề:** **ISSUE-012** — \"Carousel highlights\", heading \"Slides\"; **ISSUE-007** sidebar.
- **Đề xuất:** Dịch nhãn admin PDP.
- **Tickets gốc:** TICKET-014, TICKET-007
- **Effort:** S

---

### PDP admin — Thông số (`admin-vehicles-pdp-specs`, `…/pdp-specs`)

- **Vấn đề:** **ISSUE-012** — subnav EN (cùng TICKET-014); nhóm thông số + lưu ý load OK. **ISSUE-007** sidebar.
- **Đề xuất:** Cùng ISSUE-012.
- **Tickets gốc:** TICKET-014, TICKET-017, TICKET-007
- **Effort:** S

---

## Cần bạn chốt

- [ ] **DECISION-001** — Mock/Lorem blog published: thay copy, unpublish test, hay giữ staging? (ISSUE-004)
- [ ] **DECISION-002** — Slug PDP registry: chỉ sửa docs `amio-s` hay seed Klara? (ISSUE-002)
- [ ] **DECISION-003** — Nút Thông báo: ẩn, empty popover, hay inbox tối thiểu? (ISSUE-014)
- [ ] **DECISION-004** — Dashboard shortcut: mở rộng admin-only hay giữ 3 card? (ISSUE-013)
- [ ] **Implement:** Đánh dấu `status: approved` trong `issues.json` cho issue sẽ sửa + Agent 3 nghiệm thu.

---

## Đề xuất thứ tự sprint

1. **ISSUE-003** — Hydration PDP hero (S, mọi PDP public).
2. **ISSUE-001** — Hydration trang chủ catalog/form (M).
3. **ISSUE-007** — Hydration admin sidebar (M, một lần cho cả shell).
4. **ISSUE-010** — Facebook URL seed/validate (S, ảnh hưởng footer).
5. **ISSUE-002** — Registry slug + DECISION-002 (S).
6. **ISSUE-005** — Not-found tiếng Việt marketing (M).
7. **ISSUE-011** — Loading vs empty xe/blog (S).
8. **ISSUE-008** + **ISSUE-009** — A11y bảng + form admin (S–M, một PR batch được).
9. **ISSUE-014** — Thông báo sau DECISION-003 (M hoặc ẩn S).
10. **ISSUE-004**, **ISSUE-012**, **ISSUE-013**, **ISSUE-006** — Copy/dashboard/logo (S–M, theo ưu tiên demo).

---

## Bảng issue (gộp hydration / a11y trùng pattern)

| ID | Severity | pageId chính | Gộp từ tickets |
|----|----------|----------------|----------------|
| ISSUE-001 | major | marketing-home | TICKET-001 |
| ISSUE-002 | major | marketing-pdp | TICKET-002 |
| ISSUE-003 | major | marketing-pdp | TICKET-003 |
| ISSUE-004 | minor | marketing-news-detail | TICKET-004 |
| ISSUE-005 | minor | marketing-news-detail | TICKET-005, TICKET-002 |
| ISSUE-006 | nit | marketing-home | TICKET-006 |
| ISSUE-007 | major | admin shell | TICKET-007 |
| ISSUE-008 | minor | admin-vehicles-list + blog-list | TICKET-008, TICKET-009 |
| ISSUE-009 | minor | nhiều form admin | TICKET-011, TICKET-012 + TICKET-017 nits |
| ISSUE-010 | major | admin-settings-info | TICKET-010 |
| ISSUE-011 | minor | admin-vehicles-list + blog-list | TICKET-013, TICKET-017 |
| ISSUE-012 | nit | admin PDP nav | TICKET-014 |
| ISSUE-013 | nit | admin-dashboard | TICKET-015 |
| ISSUE-014 | minor | admin header | TICKET-016 |

Chi tiết machine-readable: `docs/ui-audit/tickets/triage/issues.json`. Mọi issue `status: proposed` cho tới khi bạn approve.

**Ảnh:** `docs/ui-audit/screenshots/TICKET-001.png`, `TICKET-007.png`; TICKET-002.png dùng cho PDP 404/hydration.

**Tóm tắt quét đóng:** TICKET-000 (marketing anchors, news list, login), TICKET-017 (admin pages không ticket riêng).