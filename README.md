# VinFast Vân Canh — Next.js + Hono + PostgreSQL

Landing đại lý xe máy điện 3S: marketing site, blog, form liên hệ, admin quản trị xe/blog/ưu đãi/liên hệ.

## Yêu cầu

- Node 20+
- Docker (chỉ Postgres)

## Khởi chạy local

```bash
cp .env.example .env
docker compose up -d
pnpm db:migrate
# Lần đầu: ALLOW_PUBLIC_SIGNUP=true trong .env để tạo admin khi seed
pnpm db:seed
pnpm dev
```

`db:seed` = bảng màu mặc định + **toàn bộ xe** (`scripts/seed-vehicles-data.ts`) + **admin** (`SEED_ADMIN_*`). Chỉ tạo admin riêng: `pnpm db:seed-admin`. Bỏ admin trong seed: `SEED_ADMIN_SKIP=true`.

Mở [http://localhost:3000](http://localhost:3000).

- Admin: `/admin` — đăng nhập tại `/login`
- API health: `/api/health`
- Public API cần header `X-Landing-Key` (chỉ dùng server-side / Server Actions)

## Cấu trúc

- `src/app/(marketing)` — landing + `/tin-tuc`
- `src/app/admin` — quản trị
- `src/app/api/[[...route]]` — Hono BFF
- `src/app/api/auth` — better-auth
- `legacy/` (gitignore) — HTML gốc tùy chọn; catalogue xe đã snapshot trong `scripts/seed-vehicles-data.ts`

## Ảnh (media)

- Catalog tĩnh: `public/assets/` (seed `/assets/...`).
- Admin upload: `uploads/` trên máy chủ, serve qua `/api/media/...`; backup cloud qua `pnpm worker` + rclone → Google Drive. Xem [docs/DEPLOY-LOCAL-MEDIA-GDRIVE.md](docs/DEPLOY-LOCAL-MEDIA-GDRIVE.md).
- Admin xe: nhiều **màu**, mỗi màu một ảnh + select xem trước; blog dùng upload riêng.

## Scripts

| Lệnh | Mô tả |
|------|--------|
| `npm run dev` | Dev server |
| `npm run db:migrate` | Áp migration Drizzle |
| `pnpm db:seed` | Xe + admin |
| `pnpm db:seed-admin` | Chỉ tài khoản admin |

Xem thêm [docs/SECURITY.md](docs/SECURITY.md).

## UI audit (Playwright MCP + multi-agent)

1. Bật MCP: file `.cursor/mcp.json` → reload Cursor.
2. `pnpm ui-audit:auth` sau khi DB + dev server chạy.
3. Quy trình 3 agent: xem [AGENTS.md](AGENTS.md), registry [docs/ui-audit/pages-registry.md](docs/ui-audit/pages-registry.md), báo cáo [docs/ui-audit/tickets/triage/report.md](docs/ui-audit/tickets/triage/report.md).