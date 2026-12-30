import { eq } from "drizzle-orm";
import Elysia, { t } from "elysia";

import { db } from "../lib/db";
import { table, schema, omitField } from "../lib/db/schema";

const ROUTE_PREFIX = "/tasks";

const createTask = t.Omit(schema.task.insert, omitField);
const updateTask = t.Partial(createTask, { minProperties: 1 });
const Id = t.Object({ id: t.Integer({ minimum: 0 }) });

export const tasksRoutes = new Elysia({ prefix: ROUTE_PREFIX, tags: ["tasks"] })
  .get("/", () => {
    return db.select().from(table.task);
  })
  .post("/", { body: createTask }, async ({ body }) => {
    const [task] = await db.insert(table.task).values(body).returning();
    return task;
  })
  .patch("/:id", { params: Id, body: updateTask }, async ({ params, body }) => {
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
