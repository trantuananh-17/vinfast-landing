import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="bg-[#10213d] px-4 py-10 text-[#dbe5f1] sm:px-6">
      <div className="mx-auto max-w-7xl">
        <strong className="text-lg">VINFAST VÂN CANH</strong>
        <p className="mt-2">
          Đại lý xe máy điện 3S · 58–60 đường 422B, Sơn Đồng, Hà Nội
        </p>
        <p className="mt-2 text-sm text-[#dbe5f1]/80">
          Thông tin sản phẩm tham khảo từ{" "}
          <Link
            href="https://vinfastauto.com/vn_vi/cho-xe-may-dien"
            className="underline"
            target="_blank"
            rel="noopener noreferrer"
          >
            VinFast Việt Nam
          </Link>
          . Website đại lý, không phải trang chủ hãng.
        </p>
      </div>
    </footer>
  );
}