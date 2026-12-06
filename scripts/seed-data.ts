import {
  longBangGia,
  longBaoDuong,
  longCamNang,
  longKhaiTruong,
  longSoSanhFelizEvo,
  longUuDai,
} from "./blog-mock-content";

export const blogSeedData = [
  {
    slug: "khai-truong-vinfast-van-canh",
    title:
      "VinFast Vân Canh trân trọng kính mời Quý khách tham dự lễ khai trương",
    excerpt:
      "Không gian 3S tại Vân Canh — trải nghiệm xe, tư vấn pin và chương trình khai trương 06/12/2026. Bài viết chi tiết lịch trình và hướng dẫn đến showroom.",
    tags: ["Sự kiện", "Showroom"],
    coverImageSrc: "/assets/feliz.webp",
    bodyMd: longKhaiTruong,
    featuredRank: 1,
    publishedAt: "2026-12-04T08:00:00.000Z",
  },
  {
    slug: "bang-gia-thang-12-2026",
    title: "VinFast cập nhật giá bán xe máy điện tháng 12/2026",
    excerpt:
      "Giải thích phương án kèm pin vs thuê pin, bảng giá tham khảo và cách đọc giá trên website đại lý — bài viết dài để bạn preview layout tin tức.",
    tags: ["Tin VinFast", "Giá xe"],
    coverImageSrc: "/assets/feliz-2025.webp",
    bodyMd: longBangGia,
    featuredRank: 2,
    publishedAt: "2026-12-02T10:30:00.000Z",
  },
  {
    slug: "chon-xe-may-dien-theo-nhu-cau",
    title: "Mua xe máy điện: Chọn theo nhu cầu, không chỉ theo xu hướng",
    excerpt:
      "Cẩm nang đầy đủ: quãng đường, ngân sách tổng, điều kiện sạc và checklist trước khi ký hợp đồng — kèm ảnh minh họa từ kho assets.",
    tags: ["Cẩm nang xe điện"],
    coverImageSrc: "/assets/model-6-0.webp",
    bodyMd: longCamNang,
    featuredRank: 3,
    publishedAt: "2026-12-04T14:00:00.000Z",
  },
  {
    slug: "qua-khai-truong-06-20-12",
    title: "Tuần lễ khai trương: Mua xe điện, nhận quà hấp dẫn",
    excerpt:
      "Quà tặng, điều kiện áp dụng và FAQ về đặt cọc, thuê pin — nội dung mock dài để kiểm tra đọc trên mobile và desktop.",
    tags: ["Ưu đãi", "Khai trương"],
    coverImageSrc: "/assets/evo.webp",
    bodyMd: longUuDai,
    featuredRank: 4,
    publishedAt: "2026-12-04T09:00:00.000Z",
  },
  {
    slug: "bao-duong-xe-may-dien-dinh-ky",
    title: "Bảo dưỡng xe máy điện định kỳ: Việc cần làm và lịch hẹn tại 3S",
    excerpt:
      "Hướng dẫn chu kỳ kiểm tra pin, phanh, lốp và dịch vụ VinFast Vân Canh hỗ trợ — bài viết phục vụ preview phần dịch vụ & blog.",
    tags: ["Dịch vụ", "Cẩm nang xe điện"],
    coverImageSrc: "/assets/model-12-0.webp",
    bodyMd: longBaoDuong,
    featuredRank: 5,
    publishedAt: "2026-11-28T11:00:00.000Z",
  },
  {
    slug: "so-sanh-feliz-ii-evo-grand-ii",
    title: "Feliz II hay Evo Grand II? So sánh chi tiết cho người mới",
    excerpt:
      "Hai mẫu trung-cao cấp được hỏi nhiều tại showroom — so sánh phong cách, đối tượng và gợi ý thử xe trước khi quyết định.",
    tags: ["So sánh", "Feliz", "Evo"],
    coverImageSrc: "/assets/model-11-0.webp",
    bodyMd: longSoSanhFelizEvo,
    featuredRank: 6,
    publishedAt: "2026-12-01T16:00:00.000Z",
  },
];