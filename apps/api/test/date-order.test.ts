import { describe, expect, it } from "bun:test";
import { treaty } from "@elysia/eden";

import { app } from "../src/app";

const api = treaty(app);

const day = (d: string) => new Date(`${d}T00:00:00Z`);

async function post(body: Record<string, unknown>) {
  return api.tasks.post(body as never);
}

async function create(title: string, dates: Record<string, Date | null> = {}) {
  const { data, error } = await post({ title, ...dates });
  if (error) throw new Error(`setup POST failed: ${JSON.stringify(error.value)}`);
  if (typeof data === "string") throw new Error("setup POST returned an empty body");
  return data;
}

function expectViolation(
  error: { status: number; value: unknown } | null | undefined,
  messages: string[],
) {
  if (!error) throw new Error("expected a validation error, got a success");
  console.log(JSON.stringify(error.value));
  expect(error.status).toBe(422);
  const value = error.value as { type: string; on: string; errors: { message: string }[] };
  expect(value.type).toBe("validation");
  expect(value.on).toBe("body");
  expect(value.errors.map((e) => e.message)).toEqual(messages);
}

describe("task date order", () => {
  describe("POST /tasks", () => {
    it("rejects a Task whose wait is not strictly before its schedule", async () => {
      const { error } = await post({
        title: "bad order",
        wait: day("2026-01-02"),
        schedule: day("2026-01-02"),
      });
      expectViolation(error, ["wait must be before schedule"]);
    });

    it("rejects a Task whose schedule is not strictly before its due", async () => {
      const { error } = await post({
        title: "bad order",
        schedule: day("2026-01-03"),
        due: day("2026-01-02"),
      });
      expectViolation(error, ["schedule must be before due"]);
    });

    it("rejects a Task whose wait is not strictly before its due", async () => {
      const { error } = await post({
        title: "bad order",
        wait: day("2026-01-03"),
        due: day("2026-01-02"),
      });
      expectViolation(error, ["wait must be before due"]);
    });

    it("rejects equal wait and schedule", async () => {
      const { error } = await post({
        title: "equal dates",
        wait: day("2026-01-01"),
        schedule: day("2026-01-01"),
      });
      expectViolation(error, ["wait must be before schedule"]);
    });

    it("rejects equal schedule and due", async () => {
      const { error } = await post({
        title: "equal dates",
        schedule: day("2026-01-01"),
        due: day("2026-01-01"),
      });
      expectViolation(error, ["schedule must be before due"]);
    });

    it("rejects equal wait and due", async () => {
      const { error } = await post({
        title: "equal dates",
        wait: day("2026-01-01"),
        due: day("2026-01-01"),
      });
      expectViolation(error, ["wait must be before due"]);
    });

    it("reports every violated pair at once", async () => {
      const { error } = await post({
        title: "all wrong",
        wait: day("2026-01-03"),
        schedule: day("2026-01-03"),
        due: day("2026-01-03"),
      });
      expectViolation(error, [
        "wait must be before schedule",
        "schedule must be before due",
        "wait must be before due",
      ]);
    });

    it("checks wait against due when schedule is absent", async () => {
      const { error } = await post({
        title: "no schedule",
        wait: day("2026-01-03"),
        due: day("2026-01-02"),
      });
      expectViolation(error, ["wait must be before due"]);
    });

    it("accepts a request with fewer than two dates", async () => {
      const { data, error } = await post({ title: "only wait", wait: day("2026-01-01") });
      if (error) throw new Error(`expected success: ${JSON.stringify(error.value)}`);
      expect(typeof data).not.toBe("string");
    });

    it("accepts all fields present and strictly ordered", async () => {
      const { data, error } = await post({
        title: "well ordered",
        wait: day("2026-01-01"),
        schedule: day("2026-01-02"),
        due: day("2026-01-03"),
      });
      if (error) throw new Error(`expected success: ${JSON.stringify(error.value)}`);
      expect(typeof data).not.toBe("string");
    });

    it("accepts any subset present and ordered", async () => {
      const subsets: Record<string, Date>[] = [
        { wait: day("2026-01-01") },
        { schedule: day("2026-01-01") },
        { due: day("2026-01-01") },
        { wait: day("2026-01-01"), schedule: day("2026-01-02") },
        { schedule: day("2026-01-01"), due: day("2026-01-02") },
        { wait: day("2026-01-01"), due: day("2026-01-02") },
      ];
      for (const dates of subsets) {
        const { error } = await post({ title: "subset", ...dates });
        if (error) {
          throw new Error(
            `expected success for ${JSON.stringify(dates)}: ${JSON.stringify(error.value)}`,
          );
        }
      }
    });
  });

  describe("PATCH /tasks/:id", () => {
    it("rejects a partial update that would violate the invariant after merging", async () => {
      const task = await create("waiting", {
        wait: day("2026-01-05"),
        schedule: day("2026-01-06"),
      });

      const { error } = await api.tasks({ id: task.id }).patch({
        due: day("2026-01-05"),
      });
      // due == stored wait: both schedule<due and wait<due are violated.
      expectViolation(error, ["schedule must be before due", "wait must be before due"]);
    });

    it("rejects an update that breaks an untouched pair only via the stored dates", async () => {
      const task = await create("late schedule", {
        wait: day("2026-01-01"),
        schedule: day("2026-01-04"),
      });

      const { error } = await api.tasks({ id: task.id }).patch({
        due: day("2026-01-03"),
      });
      // schedule is untouched but present after merging: schedule > due.
      expectViolation(error, ["schedule must be before due"]);
    });

    it("accepts a valid partial update on a waiting Task", async () => {
      const task = await create("waiting", {
        wait: day("2026-01-05"),
        schedule: day("2026-01-06"),
      });

      const { data, error } = await api.tasks({ id: task.id }).patch({
        due: day("2026-01-07"),
      });
      if (error) throw new Error(`expected success: ${JSON.stringify(error.value)}`);
      expect((data as { due: Date | null }).due?.toISOString()).toBe(
        "2026-01-07T00:00:00.000Z",
      );
    });

    it("accepts an update that clears a date, keeping the rest ordered", async () => {
      const task = await create("dated", {
        wait: day("2026-01-01"),
        schedule: day("2026-01-02"),
        due: day("2026-01-03"),
      });

      const { data, error } = await api.tasks({ id: task.id }).patch({
        due: null,
      });
      if (error) throw new Error(`expected success: ${JSON.stringify(error.value)}`);
      expect((data as { due: null }).due).toBeNull();
    });
  });
});