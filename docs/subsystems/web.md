# Web subsystem (`apps/web`)

Browser client. Solid 2.0, Vite 8, Tailwind 4, ui-sdk/solid, Vitest.
Renders the Task UI: a header with a command-palette trigger and a list of Task rows.

## Responsibilities and boundaries

- Renders the app shell and routes; consumes the API through a fully typed Eden treaty client (`src/lib/api.ts`).
- `src/routes/index.tsx` composes the page: header (title + `CommandPalette` trigger) and body (`TodoList`).
- Task state lives in `src/lib/tasks.ts` as a module-level `createMemo` singleton, shared by `TodoList` (render) and `CommandPalette` (refresh after mutations).
- Command text → structured operation parsing lives in `src/lib/command.ts` (`parseCommand`); it is pure and unit-tested.
- Does **not** implement preset Context queries (Today/All/Completed): `GET /tasks` is unfiltered (see the API reference and issue #2).

## Source of truth

| Concern                                    | File                                                          |
| ------------------------------------------ | ------------------------------------------------------------- |
| Build, dev server (port 3000), test config | `vite.config.ts`                                              |
| Routes (file-based)                        | `src/routes/**`                                               |
| Router construction                        | `src/router.ts`                                               |
| App shell                                  | `src/App.tsx`                                                 |
| Document shell (replaces index.html)       | `src/Document.tsx`                                            |
| API client + `Task`/`TaskList` types       | `src/lib/api.ts`                                              |
| Task list state (memo singleton)           | `src/lib/tasks.ts`                                            |
| Command parsing                            | `src/lib/command.ts`                                          |
| Date/duration display formatting           | `src/lib/format.ts`                                           |
| Task row / list / palette components       | `src/components/{TaskItem,TodoList,CommandPalette,icons}.tsx` |
| Solid 2 usage rules for agents             | `AGENTS.md` (generated primer)                                |

## File-based routing

`filesystem-routing` scans `src/routes/` at build time and emits a virtual module `virtual:file-routes` (types regenerated into `file-routes.d.ts`, which is generated — do not edit by hand).

- Each file under `src/routes/` becomes a route; `index.tsx` maps to `/`, `[...404].tsx` is the catch-all.
- `src/router.ts` wraps the manifest in `@solidjs/router`'s `createRouter` with `intentPreload()` (links preload on hover/focus).
- A route file may export a named `route` object (e.g. the 404 page exports a `preload` that sets the HTTP status via `httpStatus(404)`; a no-op in the browser, effective under SSR).

## Document convention

`@solidjs/vite-plugin` runs in "turnkey client mode": there is **no index.html and no mount file**. The plugin generates entries around `src/App.tsx` and uses `src/Document.tsx` as the document shell (full `<html>`, ships no client JS; prerendered into a static `dist/client` by `vite build`). `<HydrationScript />` in the shell is stripped in client mode and activates under `ssr: true`. Deleting `Document.tsx` falls back to the plugin's built-in shell.

## API contract

`src/lib/api.ts` builds an Eden treaty client from the API's exported `App` type (`import type { App } from "@todo/api"` — a workspace dependency on `apps/api`). `Task` and `TaskList` are derived from the client's response types (`Treaty.Data`), so client and server cannot drift. Type errors in an API call surface at compile time;
the base URL is hardcoded to `http://localhost:3001` (no env indirection yet). The API must be running (`bun run dev:api` at repo root) for the client to work.

**Dates at runtime are strings, not `Date` objects.** The treaty client's JSON path does not revive ISO strings; the types say `Date` but runtime values are ISO strings. `formatDate` in `src/lib/format.ts` accepts both and normalizes.

## Icons

Components use inline SVG icons (`src/components/icons.tsx`, path data from lucide, ISC). `lucide-solid` is a Solid 1.x package — it imports `splitProps` and `solid-js/web`, neither of which exists in Solid 2.0 — so it was removed rather than depended on.

## Verification

- `bun run typecheck` (repo root) — includes the treaty client types.
- Vitest (jsdom, `vitest-setup.ts` registers jest-dom matchers). Tests: `src/lib/command.test.ts` (parser, behavior-level) and `src/routes/index.test.tsx` (page seam: header, trigger, Task rows, empty state; mocks the treaty client at the network boundary). The root `test` script runs both `apps/api` and `apps/web`; `bun run check` runs lint, format, typecheck, and tests.
- Solid 2 reactivity rules (props are read not destructured, two-argument `createEffect`, draft-based stores) are in `AGENTS.md`; dev builds print diagnostics codes for violations.

## Caveats

- Solid 2.0 differs sharply from Solid 1.x and React; the corrections table in `AGENTS.md` is the fastest way to avoid pattern-matching bugs.
- Reading an async `createMemo` (like `tasks`) outside its `<Loading>` boundary throws while a fetch is in flight; `CommandPalette` guards the one read it makes (`append`) and reports a friendly error.
