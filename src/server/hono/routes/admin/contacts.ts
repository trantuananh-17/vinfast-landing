import { zValidator } from "@hono/zod-validator";
import { and, desc, eq, ilike, sql, type SQL } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "@/server/db/client";
import { contactSubmissions } from "@/server/db/schema";
import type { AuthVariables } from "@/server/hono/middleware/session";
import {
  decodeAdminCursor,
  encodeAdminCursor,
  type CursorPageResult,
} from "@/server/lib/admin-cursor";
import { logAdminAction } from "@/server/lib/audit";
import { markAdminNotificationReadByContactId } from "@/server/lib/admin-notification-inbox";

export const adminContactsRouter = new Hono<{ Variables: AuthVariables }>()
  .get(
    "/",
    zValidator(
      "query",
      z.object({
        limit: z.coerce.number().min(1).max(100).default(20),
        cursor: z.string().optional(),
        search: z.string().optional(),
        status: z.string().optional(),
      }),
    ),
    async (c) => {
      const { limit, cursor, search, status } = c.req.valid("query");
      const baseFilters: SQL[] = [];
      if (search) {
        baseFilters.push(ilike(contactSubmissions.fullName, `%${search}%`));
      }
      if (status) baseFilters.push(eq(contactSubmissions.status, status));
      const baseWhere =
        baseFilters.length > 0 ? and(...baseFilters) : undefined;

      const decoded = cursor
        ? decodeAdminCursor<{ t: string; id: string }>(cursor)
        : null;
      if (cursor && !decoded) {
        return c.json({ error: "Invalid cursor" }, 400);
      }

      const pageFilters = [...baseFilters];
      if (decoded) {
        pageFilters.push(
          sql`(${contactSubmissions.createdAt}, ${contactSubmissions.id}) < (${decoded.t}::timestamptz, ${decoded.id}::uuid)`,
        );
      }
      const pageWhere =
        pageFilters.length > 0 ? and(...pageFilters) : undefined;
      const take = limit + 1;

      const [rows, totalRow] = await Promise.all([
        db
          .select()
          .from(contactSubmissions)
          .where(pageWhere)
          .orderBy(
            desc(contactSubmissions.createdAt),
            desc(contactSubmissions.id),
          )
          .limit(take),
        db
          .select({ count: sql<number>`count(*)` })
          .from(contactSubmissions)
          .where(baseWhere),
      ]);

      const hasNextPage = rows.length > limit;
      const items = hasNextPage ? rows.slice(0, limit) : rows;
      const last = items[items.length - 1];
      const nextCursor =
        hasNextPage && last
          ? encodeAdminCursor({
              t: last.createdAt.toISOString(),
              id: last.id,
            })
          : null;

      const body: CursorPageResult<(typeof items)[number]> = {
        items,
        total: Number(totalRow[0]?.count ?? 0),
        limit,
        nextCursor,
        hasNextPage,
      };
      return c.json(body);
    },
  )
  .get("/:id", async (c) => {
    const row = await db.query.contactSubmissions.findFirst({
      where: eq(contactSubmissions.id, c.req.param("id")),
    });
    if (!row) return c.json({ error: "Not found" }, 404);
    return c.json(row);
  })
  .patch(
    "/:id",
    zValidator("json", z.object({ status: z.enum(["new", "read", "archived"]) })),
    async (c) => {
      const id = c.req.param("id");
      const { status } = c.req.valid("json");
      const user = c.get("user");
      const [row] = await db
        .update(contactSubmissions)
        .set({ status, updatedAt: new Date() })
        .where(eq(contactSubmissions.id, id))
        .returning();
      if (!row) return c.json({ error: "Not found" }, 404);
      if (status === "read" || status === "archived") {
        await markAdminNotificationReadByContactId(user.id, id);
      }
      await logAdminAction({
        userId: user.id,
        action: "update_status",
        entity: "contact",
        entityId: id,
        meta: { status },
      });
      return c.json(row);
    },
  )
  .delete("/:id", async (c) => {
    const id = c.req.param("id");
    const user = c.get("user");
    const [row] = await db
      .delete(contactSubmissions)
      .where(eq(contactSubmissions.id, id))
      .returning();
    if (!row) return c.json({ error: "Not found" }, 404);
    await markAdminNotificationReadByContactId(user.id, id);
    await logAdminAction({
      userId: user.id,
      action: "delete",
      entity: "contact",
      entityId: id,
    });
    return c.json({ ok: true });
  });