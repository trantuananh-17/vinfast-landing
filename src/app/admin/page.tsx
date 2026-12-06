import Link from "next/link";
import {
  EntityContainer,
  EntityHeader,
} from "@/components/admin/entity-components";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuth } from "@/lib/session";

export default async function AdminDashboardPage() {
  await requireAuth();
  return (
    <EntityContainer
      variant="plain"
      header={
        <EntityHeader title="Tổng quan" />
      }
    >
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Xe trưng bày</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/admin/vehicles" className="font-semibold text-primary">
              Quản lý danh mục →
            </Link>
          </CardContent>
        </Card>
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Blog</CardTitle>
          </CardHeader>
          <CardContent>
            <Link
              href="/admin/blog-posts"
              className="font-semibold text-primary"
            >
              Bài viết →
            </Link>
          </CardContent>
        </Card>
        <Card className="shadow-none">
          <CardHeader>
            <CardTitle className="text-base">Liên hệ</CardTitle>
          </CardHeader>
          <CardContent>
            <Link href="/admin/contacts" className="font-semibold text-primary">
              Yêu cầu khách →
            </Link>
          </CardContent>
        </Card>
      </div>
    </EntityContainer>
  );
}