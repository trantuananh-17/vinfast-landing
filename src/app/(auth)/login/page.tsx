"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData(e.currentTarget);
    let res;
    try {
      res = await authClient.signIn.email({
        email: String(fd.get("email")),
        password: String(fd.get("password")),
      });
    } catch {
      setError(
        "Không kết nối được máy chủ đăng nhập. Mở site cùng URL với dev server (vd. http://localhost:3000) và kiểm tra pnpm dev đang chạy.",
      );
      return;
    } finally {
      setPending(false);
    }
    if (res.error) {
      setError(res.error.message ?? "Đăng nhập thất bại");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  return (
    <form
      onSubmit={onSubmit}
      className="w-full max-w-md space-y-4 rounded-xl border bg-card p-8 shadow-sm"
    >
      <div>
        <h1 className="text-2xl font-bold">Đăng nhập quản trị</h1>
        <p className="text-sm text-muted-foreground">VinFast Vân Canh</p>
      </div>
      {params.get("reason") && (
        <p className="text-sm text-destructive">Không có quyền truy cập.</p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required />
      </div>
      <div>
        <Label htmlFor="password">Mật khẩu</Label>
        <Input id="password" name="password" type="password" required />
      </div>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "Đang đăng nhập..." : "Đăng nhập"}
      </Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/40 px-4">
      <Suspense>
        <LoginForm />
      </Suspense>
    </div>
  );
}