import { createMemo, refresh } from "solid-js";

import { api, type Task } from "./api";

async function fetchTasks(): Promise<Task[]> {
  const { data, error } = await api.tasks.get();
  // <Errored> catches; single read path (issue #10 resolution)
  if (error) throw error;
  return data;
}

/** The Task list, read by TodoList and refreshed by Command Palette. */
export const tasks = createMemo(() => fetchTasks());

/** Quiet refresh after a mutation: no loading flicker (issue #10 resolution). */
export function refreshTasks(): void {
  refresh(tasks);
}
