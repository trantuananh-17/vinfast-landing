# Bảo mật — VinFast Vân Canh

## API landing key

- Biến `LANDING_API_KEY` — bắt buộc cho `GET/POST /api/public/*` (trừ `GET /api/public/media/*`).
- **Không** đặt trong `NEXT_PUBLIC_*`. Chỉ RSC và Server Actions gắn header.
- Rotate key khi deploy production; tách key dev/prod.

## Phân quyền admin

| Vai trò | Xe | Blog | Liên hệ | Ưu đãi | Upload |
|---------|-----|------|---------|--------|--------|
| `admin` | CRUD | CRUD | đọc/cập nhật | sửa | có |
| `editor` | — | CRUD | đọc/cập nhật | — | có |

Middleware session trên `/api/admin/*`; mutation ghi `admin_audit_log`.

## Form liên hệ

- Honeypot field `website`.
- Rate limit theo `ipHash` (SHA-256 + `IP_HASH_PEPPER`) và `deviceId`.
- Không lưu IP plaintext.

## Gợi ý thêm (production)

- CSP / HSTS (bổ sung trong `next.config.ts`).
- Cloudflare Turnstile trên form liên hệ.
- Giới hạn đăng nhập better-auth (plugin rate limit).
- Upload lưu trong `public/uploads/`. Whitelist MIME, tối đa 10MB.
- `ALLOW_PUBLIC_SIGNUP=false` sau khi tạo admin.
- Backup Postgres định kỳ.