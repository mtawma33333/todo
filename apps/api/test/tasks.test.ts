import { describe, expect, it } from "bun:test";
import { treaty } from "@elysia/eden";

import { app } from "../src/app";

const api = treaty(app);

describe("tasks", () => {
  it("creates a Task with dates and reads them back", async () => {
    const { data: created, error: createError } = await api.tasks.post({
      title: "dated task",
      wait: new Date("2026-01-01T00:00:00Z"),
      schedule: new Date("2026-01-02T00:00:00Z"),
      due: new Date("2026-01-03T00:00:00Z"),
    });
    if (createError) throw new Error("POST /tasks failed: " + JSON.stringify(createError));
    if (typeof created === "string") throw new Error("POST /tasks returned an empty body");

    expect(created.wait?.toISOString()).toBe("2026-01-01T00:00:00.000Z");
    expect(created.schedule?.toISOString()).toBe("2026-01-02T00:00:00.000Z");
    expect(created.due?.toISOString()).toBe("2026-01-03T00:00:00.000Z");
  });

  it("creates a task and reads it back", async () => {
    const { data: created, error: createError } = await api.tasks.post({ title: "buy milk" });
    if (createError) throw new Error("POST /tasks failed: " + JSON.stringify(createError));
    if (typeof created === "string") throw new Error("POST /tasks returned an empty body");
    expect(created.id).toBeGreaterThan(0);

    const { data: tasks, error: listError } = await api.tasks.get();
    if (listError) throw new Error("GET /tasks failed: " + JSON.stringify(listError));

    const found = tasks.find((task) => task.id === created.id);
    expect(found).not.toBeNull();
    expect(found!.title).toBe("buy milk");
  });
});
