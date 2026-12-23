# VPS / production — bảo mật (làm khi deploy)

Checklist này **không** thay `.env` tự động — cấu hình trên server khi setup.

## Secrets (bắt buộc random, không dùng default dev)

```bash
# Ví dụ tạo secret
openssl rand -hex 32
```

| Biến | Ghi chú |
|------|--------|
| `BETTER_AUTH_SECRET` | ≥ 32 byte random |
| `LANDING_API_KEY` | Random dài; tách dev/prod |
| `IP_HASH_PEPPER` | Random; dùng hash IP form liên hệ |

Sau khi `pnpm db:seed-admin` xong:

```env
ALLOW_PUBLIC_SIGNUP=false
```

## Nginx / proxy

- Terminate HTTPS tại nginx; app listen HTTP nội bộ.
- **HSTS** (ví dụ `add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;` sau khi HTTPS ổn định).
- **CSP** — bắt đầu report-only hoặc policy tối thiểu; tinh chỉnh theo script/iframe (map embed).
- **`X-Forwarded-For` / `X-Real-IP`**: chỉ tin header từ **nginx**, strip header do client gửi thẳng vào app. Cấu hình:

```nginx
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;
proxy_set_header Host $host;
```

- Đặt `APP_URL` / `BETTER_AUTH_URL` = URL HTTPS domain chính.

## Header app (đã có trong `next.config.ts`)

- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`

Bổ sung HSTS/CSP chủ yếu trên nginx (hoặc mở rộng `headers()` trong Next).

## Hai hostname (VinFast Vân Canh)

| Host | Env |
|------|-----|
| `https://vinfastvancanh.vn` | `SEO_CANONICAL_URL`, `APP_URL` |
| `https://admin.vinfastvancanh.vn` | `ADMIN_PUBLIC_HOST`, `BETTER_AUTH_URL` |

Chi tiết SEO + nginx: [seo/CONFIG.md](./seo/CONFIG.md).

## Khuyến nghị tiếp theo

- Rate limit đăng nhập (better-auth plugin hoặc nginx `limit_req`).
- Cloudflare Turnstile trên form liên hệ.
- Backup Postgres + monitor `CONTACT_RATE_LIMIT` khi DB chậm.

Chi tiết API/key: [SECURITY.md](./SECURITY.md).