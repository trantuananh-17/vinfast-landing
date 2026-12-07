"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  EntityContainer,
  EntityHeader,
} from "@/components/admin/entity-components";
import { CursorPaginationBar } from "@/components/admin/cursor-pagination-bar";
import { AdminTableSkeleton } from "@/components/admin/admin-table-skeleton";
import { useAdminCursorList } from "@/hooks/use-admin-cursor-list";
import { adminApi } from "@/lib/admin-api";

type Contact = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  interestedModelName: string | null;
  message: string | null;
  status: string;
  createdAt: string;
};

export default function AdminContactsPage() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<Contact | null>(null);
  const list = useAdminCursorList<Contact>({
    queryKey: ["admin", "contacts"],
    resourcePath: "contacts",
  });

  async function markStatus(id: string, status: "read" | "archived") {
    try {
      await adminApi.patch(`contacts/${id}`, { json: { status } });
      toast.success("Đã cập nhật");
      await qc.invalidateQueries({ queryKey: ["admin", "contacts"] });
      setSelected(null);
    } catch {
      toast.error("Cập nhật thất bại");
    }
  }

  return (
    <EntityContainer
      header={
        <EntityHeader title="Yêu cầu liên hệ" />
      }
      pagination={
        <CursorPaginationBar
          entityLabel="yêu cầu liên hệ"
          total={list.total}
          rangeFrom={list.rangeFrom}
          rangeTo={list.rangeTo}
          pageSize={list.pageSize}
          onPageSizeChange={list.changePageSize}
          hasPreviousPage={list.hasPreviousPage}
          hasNextPage={list.hasNextPage}
          onPrevious={list.goPrevious}
          onNext={list.goNext}
          disabled={list.isFetching}
        />
      }
    >
      <Table>
        <TableHeader className="sticky top-0 z-10 bg-background">
            <TableRow>
              <TableHead>Khách hàng</TableHead>
              <TableHead>SĐT</TableHead>
              <TableHead>Mẫu xe</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.isLoading ? (
              <AdminTableSkeleton
                columns={[
                  { skeletonClassName: "h-4 w-36 max-w-full" },
                  { skeletonClassName: "h-4 w-28" },
                  { skeletonClassName: "h-4 w-24" },
                  { skeletonClassName: "h-6 w-16 rounded-full" },
                  { skeletonClassName: "h-4 w-16" },
                ]}
              />
            ) : null}
            {!list.isLoading
              ? list.data?.items.map((c) => (
              <TableRow key={c.id}>
                <TableCell>{c.fullName}</TableCell>
                <TableCell>{c.phone}</TableCell>
                <TableCell>{c.interestedModelName ?? "—"}</TableCell>
                <TableCell>
                  <Badge>{c.status}</Badge>
                </TableCell>
                <TableCell>
                  <Button variant="link" onClick={() => setSelected(c)}>
                    Chi tiết
                  </Button>
                </TableCell>
              </TableRow>
            ))
              : null}
          </TableBody>
        </Table>

      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent>
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle>{selected.fullName}</DialogTitle>
              </DialogHeader>
              <p>SĐT: {selected.phone}</p>
              {selected.email ? <p>Email: {selected.email}</p> : null}
              <p>Mẫu xe: {selected.interestedModelName ?? "Chưa chọn"}</p>
              {selected.message && <p className="text-sm">{selected.message}</p>}
              <div className="flex gap-2 pt-4">
                <Button onClick={() => markStatus(selected.id, "read")}>
                  Đánh dấu đã đọc
                </Button>
                <Button
                  variant="outline"
                  onClick={() => markStatus(selected.id, "archived")}
                >
                  Lưu trữ
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </EntityContainer>
  );
}