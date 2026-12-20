# VPS local + Google Drive (rclone + BullMQ)

## Nguyên tắc

| Lớp | Vai trò |
|-----|--------|
| **`uploads/`** trên VPS | Nguồn chính — admin upload ghi đồng bộ, trả URL ngay |
| **`/api/media/*`** | Serve ảnh từ disk (cache dài) |
| **`backups/db/slot-N.sql.gz`** | Backup PostgreSQL xoay vòng trên VPS (`DB_BACKUP_SLOT_COUNT`, mặc định 5) |
| **Redis + BullMQ** | Job nền: đẩy file media / dump DB lên Drive |
| **rclone** | Đồng bộ lên Google Drive (`RCLONE_REMOTE`) — retry do BullMQ |

User **không đợi** rclone: sau upload chỉ ghi local + `enqueueMediaCloudBackup`.

## Process trên VPS

```bash
docker compose up -d          # postgres + redis
pnpm db:migrate && pnpm start # hoặc pm2
pnpm worker                   # BullMQ → rclone
pnpm cron                     # backup DB 03:00, purge media 04:00 (tuỳ CRON_*)
```

## rclone (một lần)

```bash
rclone config   # remote kiểu Google Drive, ví dụ tên: gdrive_vinfast
# .env:
# RCLONE_REMOTE=gdrive_vinfast:vinfast-vc-backup
# RCLONE_MEDIA_DEST=media
# RCLONE_DB_DEST=db
```

Kiểm tra: `rclone lsd gdrive_vinfast:`

## Di chuyển từ public/uploads

1. Copy ảnh cũ: `public/uploads/*` → `uploads/` (cùng cấu trúc con).
2. URL upload mới: `/api/media/...`. Catalog seed vẫn dùng `/assets/` trong `public/assets/`.

## Retry

- BullMQ: `CLOUD_BACKUP_JOB_ATTEMPTS` (mặc định 5), backoff exponential.
- rclone `copyto` thêm `--retries 3` mỗi lần chạy job.