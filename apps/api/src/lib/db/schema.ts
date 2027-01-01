import { sql, defineRelations } from "drizzle-orm";
import { text, integer, snakeCase } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-orm/typebox";

const timestamp = {
  createAt: integer({ mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch('subsecond') * 1000)`),
  updateAt: integer({ mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch('subsecond') * 1000)`)
    .$onUpdateFn(() => sql`(unixepoch('subsecond') * 1000)`),
};

export const task = snakeCase.table("task", {
  id: integer().primaryKey({ autoIncrement: true }),
  title: text().notNull(),
  body: text(),
  wait: integer({ mode: "timestamp_ms" }),
  due: integer({ mode: "timestamp_ms" }),
  schedule: integer({ mode: "timestamp_ms" }),
  durationMinute: integer(),
  completeAt: integer({ mode: "timestamp_ms" }),
  ...timestamp,
});

export const table = {
  task,
} as const;

export const relations = defineRelations(table, (r) => ({}));

export const omitField = ["id", "createAt", "updateAt"] as const;

export const schema = {
  task: {
    insert: createInsertSchema(table.task),
    select: createSelectSchema(table.task),
  },
} as const;
