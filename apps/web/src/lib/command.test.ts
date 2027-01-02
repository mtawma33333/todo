import { describe, expect, test } from "vitest";

import { parseCommand } from "./command";

describe("parseCommand", () => {
  test("add with a title only", () => {
    expect(parseCommand("add Buy milk")).toEqual({
      kind: "add",
      title: "Buy milk",
      fields: {},
    });
  });

  test("add parses date fields with spaces and duration", () => {
    expect(
      parseCommand("add Buy milk due:2024-01-15 09:00 duration:1h30m body:hello world"),
    ).toEqual({
      kind: "add",
      title: "Buy milk",
      fields: {
        due: new Date(2024, 0, 15, 9, 0),
        durationMinute: 90,
        body: "hello world",
      },
    });
  });

  test("append takes id and verbatim text", () => {
    expect(parseCommand("append 5 more text here")).toEqual({
      kind: "append",
      id: 5,
      text: "more text here",
    });
  });

  test("append text keeps internal spaces verbatim", () => {
    expect(parseCommand("append 5 a  b")).toEqual({
      kind: "append",
      id: 5,
      text: "a  b",
    });
  });

  test("add title keeps internal spaces verbatim", () => {
    const parsed = parseCommand("add Buy   milk");
    if (parsed.kind !== "add") throw new Error("expected add");
    expect(parsed.title).toBe("Buy   milk");
  });

  test("append with no text errors", () => {
    expect(() => parseCommand("append 5")).toThrow("Nothing to append");
  });

  test("modify takes id and fields, title is a field", () => {
    expect(parseCommand("modify 5 title:New name due:2024-02-01 10:30")).toEqual({
      kind: "modify",
      id: 5,
      fields: { title: "New name", due: new Date(2024, 1, 1, 10, 30) },
    });
  });

  test("modify with no fields errors", () => {
    expect(() => parseCommand("modify 5")).toThrow("Nothing to modify");
  });

  test.each([
    ["delete", { kind: "delete", id: 7 }],
    ["check", { kind: "check", id: 7 }],
    ["uncheck", { kind: "uncheck", id: 7 }],
  ])("%s takes only an id", (input, expected) => {
    expect(parseCommand(`${input} 7`)).toEqual(expected);
  });

  test("delete rejects extra tokens", () => {
    // The grammar is strict per command: delete takes id only.
    expect(() => parseCommand("delete 7 please")).toThrow();
  });

  test("empty input errors", () => {
    expect(() => parseCommand("   ")).toThrow("Empty command");
  });

  test("unknown command errors with its name", () => {
    expect(() => parseCommand("frobnicate 5")).toThrow("Unknown command: frobnicate");
  });

  test("add with no title errors", () => {
    expect(() => parseCommand("add")).toThrow("Missing title");
  });

  test("unknown field errors with its name", () => {
    expect(() => parseCommand("add Buy milk priority:high")).toThrow("Unknown field: priority");
  });

  test("duplicate field errors", () => {
    expect(() => parseCommand("add Buy milk due:2024-01-01 08:00 due:2024-02-01 09:00")).toThrow(
      "Duplicate field: due",
    );
  });

  test("title field rejected for add but allowed for modify", () => {
    expect(() => parseCommand("add Buy milk title:X")).toThrow("Unknown field: title");
  });

  test.each([
    // loose padding, no time, not a date, invalid month
    "2024-1-15 9:00",
    "2024-01-15",
    "not a date",
    "2024-13-01 09:00",
  ])("loose or invalid date %s is rejected", (value) => {
    expect(() => parseCommand(`add Buy milk due:${value}`)).toThrow("Invalid date");
  });

  test.each([
    ["90", 90],
    ["30m", 30],
    ["1h", 60],
    ["1h3m", 63],
    ["1h30m", 90],
  ])("duration %s converts to %i minutes", (value, expected) => {
    const parsed = parseCommand(`add Buy milk duration:${value}`);
    if (parsed.kind !== "add") throw new Error("expected add");
    expect(parsed.fields).toMatchObject({ durationMinute: expected });
  });

  test.each(["90s", "1.5h", "h", ""])("duration %s is rejected", (value) => {
    expect(() => parseCommand(`add Buy milk duration:${value}`)).toThrow("Invalid duration");
  });
});
