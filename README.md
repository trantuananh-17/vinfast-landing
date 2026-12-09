# VinFast Vân Canh — Next.js + Hono + PostgreSQL

Landing đại lý xe máy điện 3S: marketing site, blog, form liên hệ, admin quản trị xe/blog/ưu đãi/liên hệ.

## Yêu cầu

- Node 20+
- Docker (chỉ Postgres — ảnh lưu trong `public/uploads/`)

## Khởi chạy local

```bash
cp .env.example .env
docker compose up -d
npm run db:migrate
npm run db:seed
# Tạm bật đăng ký để tạo admin lần đầu (hoặc dùng seed-admin)
set ALLOW_PUBLIC_SIGNUP=true
npx tsx scripts/seed-admin.ts
set ALLOW_PUBLIC_SIGNUP=false
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000).

- Admin: `/admin` — đăng nhập tại `/login`
- API health: `/api/health`
- Public API cần header `X-Landing-Key` (chỉ dùng server-side / Server Actions)

## Cấu trúc

- `src/app/(marketing)` — landing + `/tin-tuc`
- `src/app/admin` — quản trị
- `src/app/api/[[...route]]` — Hono BFF
- `src/app/api/auth` — better-auth
- `legacy/index.html` — bản HTML gốc tham chiếu

## Ảnh (media)

- File trong `public/uploads/vehicles/` và `public/uploads/blog/` (interface `MediaStorage` tại `src/server/media/` — dễ đổi driver sau).
- Admin xe: nhiều **màu**, mỗi màu một ảnh + select xem trước; blog dùng upload riêng.

## Scripts

| Lệnh | Mô tả |
|------|--------|
| `npm run dev` | Dev server |
| `npm run db:migrate` | Áp migration Drizzle |
| `npm run db:seed` | Seed xe + blog + promo từ legacy |
| `npx tsx scripts/seed-admin.ts` | Tài khoản admin |

Xem thêm [docs/SECURITY.md](docs/SECURITY.md).

## UI audit (Playwright MCP + multi-agent)

1. Bật MCP: file `.cursor/mcp.json` → reload Cursor.
2. `pnpm ui-audit:auth` sau khi DB + dev server chạy.
3. Quy trình 3 agent: xem [AGENTS.md](AGENTS.md), registry [docs/ui-audit/pages-registry.md](docs/ui-audit/pages-registry.md), báo cáo [docs/ui-audit/tickets/triage/report.md](docs/ui-audit/tickets/triage/report.md).