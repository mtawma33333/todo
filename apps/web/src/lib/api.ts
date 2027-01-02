import { treaty, type Treaty } from "@elysia/eden";
import type { App } from "@todo/api";

export const api = treaty<App>("http://localhost:3001");

export type TaskList = Treaty.Data<typeof api.tasks.get>;

/** A Task row: the element type of the list endpoint's data (issue #12 Q4). */
export type Task = TaskList[number];
