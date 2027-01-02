import { Search } from "./icons";
import { createSignal, Show } from "solid-js";
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogShortcut,
  DialogTitle,
  DialogTrigger,
} from "@ui-sdk/solid/dialog";

import { api, type Task } from "../lib/api";
import { COMMAND_NAMES, CommandError, parseCommand } from "../lib/command";
import { refreshTasks, tasks } from "../lib/tasks";

function toMessage(error: unknown): string {
  if (error instanceof CommandError) return error.message;
  // Elysia rejects invalid bodies with a problem+json document.
  const problem = (error as { value?: { detail?: string; title?: string } })?.value;
  if (problem?.detail) return problem.detail;
  if (problem?.title) return problem.title;
  // Plain Errors (e.g. our own "Task not found") pass through.
  if (error instanceof Error && error.message) return error.message;
  return "Request failed";
}

/**
 * The Command Palette: header search box / Ctrl+K opens a centered dialog
 * with a free-text command line (issue #9 resolution).
 *
 * Flow: Enter → parse → API call → close on success; failure keeps the
 * dialog open with an inline error. Input disabled while a request runs.
 */
export function CommandPalette() {
  const [open, setOpen] = createSignal(false);
  const [input, setInput] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);
  const [submitting, setSubmitting] = createSignal(false);
  let inputEl: HTMLInputElement | undefined;

  async function run() {
    const text = input().trim();
    // empty input is silently ignored (issue #9 resolution)
    if (text === "" || submitting()) return;
    setError(null);

    let parsed;
    try {
      parsed = parseCommand(text);
    } catch (e) {
      setError(toMessage(e));
      return;
    }

    setSubmitting(true);
    try {
      const { error: apiError } = await execute(parsed);
      if (apiError) throw apiError;
      // Refresh first, then close (issue #10 decision 6: quiet refresh).
      refreshTasks();
      setOpen(false);
      setInput("");
    } catch (e) {
      setError(toMessage(e));
    } finally {
      setSubmitting(false);
    }
  }

  async function execute(parsed: ReturnType<typeof parseCommand>) {
    switch (parsed.kind) {
      case "add":
        return api.tasks.post({ title: parsed.title, ...parsed.fields });
      case "modify":
        return api.tasks({ id: parsed.id }).patch(parsed.fields);
      case "append": {
        // The tasks memo throws when read outside the <Loading> boundary
        // while a fetch is in flight (first load or a refresh); report that
        // instead of failing with an opaque error.
        let list: Task[];
        try {
          const value = tasks();
          if (!Array.isArray(value)) throw new Error("not an array");
          list = value;
        } catch {
          throw new Error("Task list is still loading");
        }
        const task = list.find((t): t is Task => t.id === parsed.id);
        if (!task) throw new Error(`Task ${parsed.id} not found`);
        // issue #9 decision 3: join with a space; null body set verbatim
        const body = task.body ? `${task.body} ${parsed.text}` : parsed.text;
        return api.tasks({ id: parsed.id }).patch({ body });
      }
      case "delete":
        return api.tasks({ id: parsed.id }).delete();
      case "check":
        return api.tasks({ id: parsed.id }).patch({ completeAt: new Date() });
      case "uncheck":
        return api.tasks({ id: parsed.id }).patch({ completeAt: null });
    }
  }

  return (
    <Dialog
      open={open()}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setError(null);
          setInput("");
        }
      }}
    >
      {/* The search box IS the trigger: click and Ctrl+K share it (Q6). */}
      <DialogTrigger
        shortcut="mod+k"
        class="flex w-64 items-center gap-2 rounded-lg border border-gray-300 px-3 py-1.5 text-sm text-gray-500 hover:bg-gray-50"
      >
        <Search class="h-4 w-4" aria-hidden="true" />
        <span class="flex-1 text-left">Search or type a command…</span>
        <DialogShortcut />
      </DialogTrigger>
      <DialogBackdrop />
      <DialogContent initialFocus={() => inputEl}>
        <DialogTitle>Command</DialogTitle>
        <DialogDescription>{COMMAND_NAMES.join(", ")}</DialogDescription>
        <input
          ref={(el) => (inputEl = el)}
          value={input()}
          disabled={submitting()}
          placeholder="add Buy milk due:2024-01-15 09:00"
          aria-label="Command"
          onInput={(e) => setInput(e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              run();
            }
          }}
          class="mt-2 w-full rounded border border-gray-300 px-2 py-1 font-mono text-sm disabled:opacity-50"
        />
        <Show when={error()}>
          <p role="alert" class="mt-2 text-sm text-red-600">
            {error()}
          </p>
        </Show>
        <Show when={submitting()}>
          <p class="mt-2 text-sm text-gray-500">Running…</p>
        </Show>
      </DialogContent>
    </Dialog>
  );
}
