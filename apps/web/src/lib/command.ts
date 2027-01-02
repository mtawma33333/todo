import { parse as dateFnsParse } from "date-fns";

import { api } from "./api";

/**
 * Field names and value types are derived from the API contract, never
 * redefined here: the PATCH body schema is the writable-field source.
 */
type WritableTaskFields = NonNullable<Parameters<ReturnType<typeof api.tasks>["patch"]>[0]>;

/** Fields a command can set. `add` takes title positionally and does not
 *  accept a `title:` field; `modify` does (completion travels via
 *  `check`/`uncheck`). */
export type TaskFields = Omit<WritableTaskFields, "completeAt">;

export type ParsedCommand =
  | { kind: "add"; title: string; fields: TaskFields }
  | { kind: "append"; id: number; text: string }
  | { kind: "modify"; id: number; fields: TaskFields }
  | { kind: "delete"; id: number }
  | { kind: "check"; id: number }
  | { kind: "uncheck"; id: number };

/** A `name:value` pair produced by the tokenizer, before conversion. */
type FieldToken = { name: string; value: string };

export class CommandError extends Error {}

/** The commands the palette accepts; the help text renders from this list. */
export const COMMAND_NAMES = ["add", "append", "modify", "delete", "check", "uncheck"] as const;

function isFieldToken(token: string): boolean {
  // Any `name:value` shape is field-like; unknown names error in
  // toTaskFields (issue #11 decision 3), so the tokenizer must not treat
  // them as free text.
  return /^[a-zA-Z]+:/.test(token);
}

/**
 * Smart tokenizer: a `field:` token's value runs to the next field-shaped
 * token or the end of input, spaces included (issue #9 decision 1).
 */
function tokenize(tokens: string[]): {
  free: string[];
  fields: FieldToken[];
} {
  const free: string[] = [];
  const fields: FieldToken[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    if (isFieldToken(token)) {
      const colon = token.indexOf(":");
      let value = token.slice(colon + 1);
      const rest: string[] = [];
      while (i + 1 < tokens.length && !isFieldToken(tokens[i + 1])) {
        rest.push(tokens[++i]);
      }
      if (rest.length > 0) value = [value, ...rest].join(" ");
      fields.push({ name: token.slice(0, colon), value });
    } else {
      free.push(token);
    }
  }
  return { free, fields };
}

function parseDate(value: string): Date {
  // Strict shape first: date-fns alone accepts loose padding (2024-1-15).
  if (!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value)) {
    throw new CommandError("Invalid date: expected YYYY-MM-DD HH:mm");
  }
  const date = dateFnsParse(value, "yyyy-MM-dd HH:mm", new Date());
  if (isNaN(date.getTime())) {
    throw new CommandError("Invalid date: expected YYYY-MM-DD HH:mm");
  }
  return date;
}

function parseDuration(value: string): number {
  const hms = /^(?:(\d+)h)?(?:(\d+)m)?$/;
  const match = hms.exec(value);
  if (!match || (!match[1] && !match[2])) {
    throw new CommandError("Invalid duration: expected like 1h3m or 90");
  }
  const hours = match[1] ? parseInt(match[1], 10) : 0;
  const minutes = match[2] ? parseInt(match[2], 10) : 0;
  return hours * 60 + minutes;
}

function toTaskFields(fields: FieldToken[], allowTitle: boolean): TaskFields {
  const result: TaskFields = {};
  const seen = new Set<string>();
  for (const { name, value } of fields) {
    if (seen.has(name)) {
      throw new CommandError(`Duplicate field: ${name}`);
    }
    seen.add(name);
    switch (name) {
      case "title":
        if (!allowTitle) {
          throw new CommandError("Unknown field: title");
        }
        result.title = value;
        break;
      case "body":
        result.body = value;
        break;
      case "wait":
        result.wait = parseDate(value);
        break;
      case "schedule":
        result.schedule = parseDate(value);
        break;
      case "due":
        result.due = parseDate(value);
        break;
      case "duration":
        // bare number = minutes; Nh/Nm combos; seconds/decimals rejected
        result.durationMinute = /^\d+$/.test(value) ? parseInt(value, 10) : parseDuration(value);
        break;
      default:
        throw new CommandError(`Unknown field: ${name}`);
    }
  }
  return result;
}

function parseId(token: string | undefined): number {
  if (token === undefined || !/^\d+$/.test(token)) {
    throw new CommandError("Expected a numeric task id");
  }
  return parseInt(token, 10);
}

export function parseCommand(input: string): ParsedCommand {
  const trimmed = input.trim();
  // Tokens with positions, so free text can be sliced verbatim from the
  // raw input (issue #11: append text is verbatim, spaces preserved).
  const tokens = [...trimmed.matchAll(/\S+/g)] as RegExpExecArray[];
  if (tokens.length === 0) throw new CommandError("Empty command");
  const command = tokens[0][0];
  const commandEnd = tokens[0].index + tokens[0][0].length;

  if (command === "add") {
    const rest = tokens.slice(1);
    const firstField = rest.find((t) => isFieldToken(t[0]));
    const title = trimmed.slice(commandEnd, firstField ? firstField.index : trimmed.length).trim();
    if (title === "") throw new CommandError("Missing title");
    const { fields } = tokenize(rest.map((t) => t[0]));
    return { kind: "add", title, fields: toTaskFields(fields, false) };
  }
  if (command === "append") {
    const id = parseId(tokens[1]?.[0]);
    const idToken = tokens[1];
    const text = trimmed.slice(idToken.index + idToken[0].length).trim();
    if (text === "") throw new CommandError("Nothing to append");
    return { kind: "append", id, text };
  }
  if (command === "modify") {
    const id = parseId(tokens[1]?.[0]);
    const { fields } = tokenize(tokens.slice(2).map((t) => t[0]));
    if (fields.length === 0) throw new CommandError("Nothing to modify");
    return { kind: "modify", id, fields: toTaskFields(fields, true) };
  }
  if (command === "delete" || command === "check" || command === "uncheck") {
    const id = parseId(tokens[1]?.[0]);
    if (tokens.length > 2) {
      throw new CommandError(`${command} takes only a task id`);
    }
    return { kind: command, id };
  }
  throw new CommandError(`Unknown command: ${command}`);
}
