import { requireAdmin } from "@/lib/session";

export default async function VehiclesAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return children;
}