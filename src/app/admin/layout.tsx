import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { AdminTopBar } from "@/components/admin/admin-top-bar";
import { AppSidebar } from "@/components/admin/app-sidebar";
import { requireAuth } from "@/lib/session";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { role } = await requireAuth();
  return (
    <SidebarProvider defaultOpen className="h-svh min-h-0 overflow-hidden">
      <AppSidebar role={role} />
      <SidebarInset
        data-admin-shell
        className="flex h-svh flex-col overflow-hidden bg-[#f7f8fa]"
      >
        <AdminTopBar />
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">
          <div className="flex min-h-full flex-1 flex-col">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}