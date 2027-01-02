import { AlarmClock, Calendar, Hourglass } from "./icons";
import { For, Show } from "solid-js";

import type { Task } from "../lib/api";
import { formatDate, formatDuration } from "../lib/format";

/**
 * One Task row. Pure display: no buttons, no handlers (issue #8 resolution).
 * Completed Tasks (completeAt != null) render greyed with line-through.
 */
export function TaskItem(props: { task: Task }) {
  const task = () => props.task;
  const done = () => task().completeAt !== null;

  // Fixed order wait → schedule → due, only present fields, icons not labels.
  const dates = () =>
    [
      { icon: Hourglass, value: task().wait },
      { icon: Calendar, value: task().schedule },
      { icon: AlarmClock, value: task().due },
    ].filter((d) => d.value !== null);

  return (
    <div class={["flex gap-4 border-b border-gray-200 p-4", { "opacity-50": done() }]}>
      <div class="w-12 shrink-0 text-right font-mono text-gray-500">#{task().id}</div>
      <div class="min-w-0 flex-1">
        {/* Row 1: title (left) + duration (right) */}
        <div class="flex items-baseline justify-between gap-4">
          <span class={["truncate font-medium", { "line-through": done() }]} title={task().title}>
            {task().title}
          </span>
          <Show when={task().durationMinute !== null}>
            <span class="shrink-0 text-sm text-gray-500">
              {formatDuration(task().durationMinute!)}
            </span>
          </Show>
        </div>

        {/* Row 2: dates with icons, only non-null fields */}
        <Show when={dates().length > 0}>
          <div class="flex flex-wrap items-center gap-x-1 text-sm text-gray-500">
            <For each={dates()}>
              {(d, i) => (
                <>
                  <Show when={i() > 0}>
                    <span aria-hidden="true">·</span>
                  </Show>
                  <d.icon class="h-4 w-4" aria-hidden="true" />
                  <span>{formatDate(d.value!)}</span>
                </>
              )}
            </For>
          </div>
        </Show>

        {/* Row 3: body, single-line ellipsis, omitted when empty */}
        <Show when={task().body}>
          {(body) => (
            <p class="truncate text-sm text-gray-600" title={body()}>
              {body()}
            </p>
          )}
        </Show>
      </div>
    </div>
  );
}
