import { ValidationError } from "elysia";

import { table } from "../lib/db/schema";

type TaskDates = {
  [K in "wait" | "schedule" | "due"]?: (typeof table.task)["$inferSelect"][K] | undefined;
};

const toMs = (value: Date | number | null | undefined) =>
  value instanceof Date ? value.getTime() : (value ?? undefined);

// One shared rule for every writer (ADR-0001): present dates are strictly
// ordered wait < schedule < due; equal dates are violations. Reports all
// violated pairs in one error.
export function assertDateOrder(candidate: TaskDates) {
  const wait = toMs(candidate.wait);
  const schedule = toMs(candidate.schedule);
  const due = toMs(candidate.due);

  const errors: { instancePath: string; message: string }[] = [];
  const check = (
    first: [name: string, ms: number | undefined],
    second: [name: string, ms: number | undefined],
  ) => {
    if (first[1] === undefined || second[1] === undefined) return;
    if (first[1] >= second[1]) {
      errors.push({
        instancePath: `/${first[0]}`,
        message: `${first[0]} must be before ${second[0]}`,
      });
    }
  };

  check(["wait", wait], ["schedule", schedule]);
  check(["schedule", schedule], ["due", due]);
  check(["wait", wait], ["due", due]);

  if (errors.length > 0) {
    throw new ValidationError("body", candidate, errors);
  }
}
