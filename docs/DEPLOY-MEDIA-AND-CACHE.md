# Deploy: ảnh nhanh + cache marketing (TanStack Query)

## Ảnh / media production

1. **S3 cùng region với EC2** — `AWS_REGION=ap-southeast-1`, bucket `vinfast-vc-media-sg`.
2. **`next.config.ts`**: production dùng `next/image` (chỉ bật `unoptimized` trong dev). `minimumCacheTTL` ≥ 86400.
3. **Proxy `/api/media/*`**: `Cache-Control: public, max-age=31536000, immutable` + ETag (đã cấu hình).
4. **Tùy chọn sau (nhanh nhất)**: CloudFront trước S3 hoặc signed URL trực tiếp S3; giảm hop qua app.
5. **Static** (`public/assets` logo/icon): giữ local, không đưa S3.

## Cache dữ liệu marketing (SEO + SPA)

| Lớp | Mục đích |
|-----|----------|
| RSC `revalidate = 60` + tag `revalidatePath` | HTML đầy đủ cho crawler |
| `getPublic*` (`landing-api.ts`) | Server fetch có `LANDING_API_KEY`, không lộ key |
| BFF `/api/marketing/*` | Browser + TanStack Query; `Cache-Control: s-maxage=60, stale-while-revalidate=300` |
| TanStack Query | Client cache 5 phút; hydrate từ RSC trên home + tin tức |

### Luồng

```
RSC page → prefetch (server QueryClient) → HTML + dehydrate
Client → useLanding*Query → /api/marketing/* → landing-api (key nội bộ)
```

### Files chính

- `src/lib/landing-api-types.ts` — types dùng client + server
- `src/lib/landing-api-client.ts` + `landing-queries.client.ts`
- `src/lib/landing-prefetch.server.ts`
- `src/app/api/marketing/**`
- `src/hooks/use-landing-queries.ts`

### Mở rộng SEO

- PDP / blog chi tiết: prefetch + `HydrationBoundary` tương tự home.
- JSON-LD trên RSC từ cùng data đã fetch (không cần query client).
- Khi admin publish: giữ `revalidateTag` hiện có để ISR + BFF đồng bộ.