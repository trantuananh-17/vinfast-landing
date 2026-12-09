import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function MarketingNotFound() {
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-lg flex-col items-center justify-center px-4 py-16 text-center">
      <p className="text-sm font-medium text-muted-foreground">Lỗi 404</p>
      <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
        Không tìm thấy trang
      </h1>
      <p className="mt-3 text-muted-foreground">
        Nội dung bạn tìm có thể đã được di chuyển hoặc không còn tồn tại.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Về trang chủ</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/tin-tuc">Xem tin tức</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/#xe">Danh mục xe</Link>
        </Button>
      </div>
    </div>
  );
}