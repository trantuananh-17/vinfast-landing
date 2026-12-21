import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { z } from "zod";
import type { AuthVariables } from "@/server/hono/middleware/session";
import {
  countUnreadAdminNotifications,
  listAdminNotificationsForUser,
  markAdminNotificationRead,
  markAllAdminNotificationsRead,
} from "@/server/lib/admin-notification-inbox";
import {
  ADMIN_NOTIFY_CHANNEL,
  createAdminNotifySubscriber,
} from "@/server/lib/admin-notifications";

export const adminNotificationsRouter = new Hono<{ Variables: AuthVariables }>()
  .get("/recent", async (c) => {
    const userId = c.get("user").id;
    const [items, unreadCount] = await Promise.all([
      listAdminNotificationsForUser(userId, 20),
      countUnreadAdminNotifications(userId),
    ]);
    return c.json({ items, unreadCount });
  })
  .post(
    "/read",
    zValidator(
      "json",
      z.object({
        notificationId: z.string().uuid().optional(),
        all: z.boolean().optional(),
      }),
    ),
    async (c) => {
      const userId = c.get("user").id;
      const body = c.req.valid("json");
      if (body.all || !body.notificationId) {
        const marked = await markAllAdminNotificationsRead(userId);
        return c.json({ ok: true, marked });
      }
      await markAdminNotificationRead(userId, body.notificationId);
      const unreadCount = await countUnreadAdminNotifications(userId);
      return c.json({ ok: true, unreadCount });
    },
  )
  .get("/stream", (c) => {
    return streamSSE(c, async (stream) => {
      const sub = createAdminNotifySubscriber();
      let closed = false;

      const cleanup = async () => {
        if (closed) return;
        closed = true;
        sub.removeAllListeners("message");
        try {
          await sub.unsubscribe(ADMIN_NOTIFY_CHANNEL);
          await sub.quit();
        } catch {
          /* ignore */
        }
      };

      stream.onAbort(() => {
        void cleanup();
      });

      try {
        await sub.subscribe(ADMIN_NOTIFY_CHANNEL);
      } catch (err) {
        console.error("[admin-notify] subscribe failed", err);
        await stream.writeSSE({
          event: "error",
          data: JSON.stringify({ message: "Redis unavailable" }),
        });
        return;
      }

      sub.on("message", (_channel, message) => {
        void stream.writeSSE({ event: "contact", data: message });
      });

      const heartbeat = setInterval(() => {
        void stream.writeSSE({ event: "ping", data: "" });
      }, 25_000);

      stream.onAbort(() => {
        clearInterval(heartbeat);
      });

      await new Promise<void>((resolve) => {
        stream.onAbort(() => resolve());
      });

      clearInterval(heartbeat);
      await cleanup();
    });
  });