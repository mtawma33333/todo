import { eq } from "drizzle-orm";
import Elysia, { t } from "elysia";

import { db } from "../lib/db";
import { table } from "../lib/db/schema";
import { assertDateOrder } from "./date-order";
const ROUTE_PREFIX = "/tasks";

const createTask = t.Object({
  title: t.String({ minLength: 1, maxLength: 100 }),
  body: t.Optional(t.Nullable(t.String({ maxLength: 2000 }))),
  wait: t.Optional(t.Nullable(t.Date())),
  due: t.Optional(t.Nullable(t.Date())),
  schedule: t.Optional(t.Nullable(t.Date())),
  durationMinute: t.Optional(t.Nullable(t.Integer({ minimum: 1 }))),
  completeAt: t.Optional(t.Nullable(t.Date())),
});

const updateTask = t.Partial(createTask, { minProperties: 1 });
const Id = t.Object({ id: t.Integer({ minimum: 0 }) });

export const tasksRoutes = new Elysia({ prefix: ROUTE_PREFIX, tags: ["tasks"] })
  .get("/", () => {
    return db.select().from(table.task);
  })
  .post("/", { body: createTask }, async ({ body }) => {
    assertDateOrder(body);
    const [task] = await db.insert(table.task).values(body).returning();
    return task;
  })
  .patch("/:id", { params: Id, body: updateTask }, async ({ params, body }) => {
    const [existing] = await db
      .select()
      .from(table.task)
      .where(eq(table.task.id, params.id));

    if (existing) {
      const merged = { ...existing };
      for (const key of Object.keys(body) as (keyof typeof body)[]) {
        // biome-ignore lint/suspicious/noExplicitAny: drizzle set keys
        (merged as any)[key] = (body as any)[key];
      }
      assertDateOrder(merged);
    }
    const [task] = await db
      .update(table.task)
      .set(body)
      .where(eq(table.task.id, params.id))
      .returning();
    return task;
  })
  .delete("/:id", { params: Id }, async ({ params }) => {
    const [task] = await db.delete(table.task).where(eq(table.task.id, params.id)).returning();
    return task;
  });
