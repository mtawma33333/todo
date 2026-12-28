import { Elysia } from "elysia";
import { openapi } from "@elysia/openapi";
import { cors } from "@elysia/cors";

export const app = new Elysia()
  .use(openapi())
  .use(cors())
  .get("/teapot", ({ status }) => status(418, "I am a teapot"));

export type App = typeof app;
