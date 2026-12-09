/**
 * Cập nhật nội dung bài khai-truong sau khi bỏ đoạn mock (không chạy lại full seed).
 */
import { eq } from "drizzle-orm";
import { longKhaiTruong } from "./blog-mock-content";
import { db, pool } from "../src/server/db/client";
import { blogPosts } from "../src/server/db/schema";

async function main() {
  const updated = await db
    .update(blogPosts)
    .set({
      bodyMd: longKhaiTruong,
      excerpt:
        "Lịch trình, địa điểm và chương trình ngày khai trương VinFast Vân Canh — showroom 3S Sơn Đồng.",
    })
    .where(eq(blogPosts.slug, "khai-truong-vinfast-van-canh"))
    .returning({ id: blogPosts.id });

  console.log(
    updated.length
      ? `Patched blog khai-truong (${updated[0].id}).`
      : "Post not found.",
  );
  await pool.end();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});