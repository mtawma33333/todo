import { describe, expect, it } from "bun:test";
import { treaty } from "@elysia/eden";

import { app } from "../src/app";

const api = treaty(app);

const at = (iso: string) => new Date(iso);

describe("task date order", () => {
  it("rejects a Task whose wait is not strictly before its schedule", async () => {
    const { error } = await api.tasks.post({
      title: "bad order",
      wait: new Date("2026-01-02T00:00:00Z"),
      schedule: new Date("2026-01-02T00:00:00Z"),
    });
    if (!error) throw new Error("expected a validation error, got a success");
    
    console.log(JSON.stringify(error.value))
    expect(error.status).toBe(422);
    expect(error.value.type).toBe("validation");
    expect(error.value.on).toBe("body");
    expect(error.value.detail).toBe("wait must be before schedule");
  });
});