import { Errored, For, Loading, Show } from "solid-js";

import { tasks } from "../lib/tasks";
import { TaskItem } from "./TaskItem";

/**
 * The Task list: three-layer async structure (issue #10 resolution).
 *
 * Errored → in-page error + Retry (no toast: a load failure is persistent).
 * Loading → simple spinner. Empty → hint. Else → TaskItems.
 */
export function TodoList() {
  return (
    <Errored
      fallback={(err, reset) => (
        <div role="alert" class="p-4 text-center">
          <p class="text-red-600">Couldn't load tasks.</p>
          <button
            type="button"
            class="mt-2 rounded border border-gray-300 px-3 py-1 text-sm hover:bg-gray-50"
            onClick={reset}
          >
            Retry
          </button>
        </div>
      )}
    >
      <Loading
        fallback={
          <div class="flex justify-center p-8" aria-label="Loading tasks">
            <div class="h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-gray-600" />
          </div>
        }
      >
        <Show
          when={tasks().length === 0}
          fallback={<For each={tasks()}>{(task) => <TaskItem task={task} />}</For>}
        >
          <p class="p-8 text-center text-gray-500">No tasks yet. Use Ctrl+K to add one.</p>
        </Show>
      </Loading>
    </Errored>
  );
}
