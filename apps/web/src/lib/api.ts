import { treaty } from "@elysia/eden";
import type { App } from "@todo/api";

export const api = treaty<App>("http://localhost:3001");
