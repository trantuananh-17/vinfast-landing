"use client";

import { format } from "date-fns";
import { vi } from "date-fns/locale";
import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";

function useNow(tickMs = 60_000) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), tickMs);
    return () => window.clearInterval(id);
  }, [tickMs]);
  return now;
}

export function AdminTopBar() {
  const now = useNow();

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#e8edf3] bg-white px-3 md:px-4">
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger className="-ml-1 text-muted-foreground hover:text-foreground" />
        <Separator orientation="vertical" className="hidden h-5 sm:block" />
        <p className="hidden truncate text-sm font-medium text-foreground sm:block">
          Quản trị VinFast Vân Canh
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <p className="text-xs text-muted-foreground sm:text-sm">
          <span className="hidden sm:inline">Thời gian cập nhật: </span>
          {now ? (
            <time dateTime={now.toISOString()}>
              {format(now, "HH:mm · dd/MM/yyyy", { locale: vi })}
            </time>
          ) : (
            <span className="inline-block min-w-[9rem]">—</span>
          )}
        </p>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 text-muted-foreground hover:bg-[#eaf2fc] hover:text-primary"
              aria-label="Thông báo"
            >
              <Bell className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-72 text-sm">
            <p className="px-2 py-1 font-medium text-foreground">Thông báo</p>
            <p className="px-2 pb-2 text-muted-foreground">
              Chưa có thông báo mới. Yêu cầu liên hệ và cập nhật hệ thống sẽ
              hiển thị tại đây trong bản sau.
            </p>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}