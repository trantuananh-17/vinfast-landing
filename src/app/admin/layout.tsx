import { AdminLayoutClient } from "@/components/admin/admin-layout-client";
import { requireAuth } from "@/lib/session";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { role } = await requireAuth();
  return <AdminLayoutClient role={role}>{children}</AdminLayoutClient>;
}