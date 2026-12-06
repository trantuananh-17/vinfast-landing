import type { Metadata } from "next";
import { Providers } from "@/components/providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "VinFast Vân Canh | Đại lý xe máy điện 3S",
  description:
    "Đại lý xe máy điện VinFast 3S Vân Canh — tư vấn, lái thử, bảo hành và dịch vụ.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}