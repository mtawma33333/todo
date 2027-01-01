# Web subsystem (`apps/web`)

Browser client. Solid 2.0, Vite 8, Tailwind 4, Vitest.
Still the scaffolded starter: no Task UI exists yet.

## Responsibilities and boundaries

- Renders the app shell and routes; consumes the API through a fully typed
  Eden treaty client (`src/lib/api.ts`).
- Does **not** contain any Task screens. `src/routes/index.tsx` is the
  starter "Hello Solid!" page; `src/lib/api.ts` is imported by nothing yet.

## Source of truth

| Concern                                    | File                           |
| ------------------------------------------ | ------------------------------ |
| Build, dev server (port 3000), test config | `vite.config.ts`               |
| Routes (file-based)                        | `src/routes/**`                |
| Router construction                        | `src/router.ts`                |
| App shell                                  | `src/App.tsx`                  |
| Document shell (replaces index.html)       | `src/Document.tsx`             |
| API client                                 | `src/lib/api.ts`               |
| Solid 2 usage rules for agents             | `AGENTS.md` (generated primer) |

## File-based routing

`filesystem-routing` scans `src/routes/` at build time and emits a virtual
module `virtual:file-routes` (types regenerated into `file-routes.d.ts`,
which is generated — do not edit by hand).

- Each file under `src/routes/` becomes a route; `index.tsx` maps to `/`,
  `[...404].tsx` is the catch-all.
- `src/router.ts` wraps the manifest in `@solidjs/router`'s `createRouter`
  with `intentPreload()` (links preload on hover/focus).
- A route file may export a named `route` object (e.g. the 404 page exports
  a `preload` that sets the HTTP status via `httpStatus(404)`; a no-op in
  the browser, effective under SSR).

## Document convention

`@solidjs/vite-plugin` runs in "turnkey client mode": there is **no
index.html and no mount file**. The plugin generates entries around
`src/App.tsx` and uses `src/Document.tsx` as the document shell (full
`<html>`, ships no client JS; prerendered into a static `dist/client` by
`vite build`). `<HydrationScript />` in the shell is stripped in client mode
and activates under `ssr: true`. Deleting `Document.tsx` falls back to the
plugin's built-in shell.

## API contract

`src/lib/api.ts` builds an Eden treaty client from the API's exported
`App` type (`import type { App } from "@todo/api"` — a workspace dependency
on `apps/api`). Type errors in a route's API call surface at compile time;
the base URL is hardcoded to `http://localhost:3001` (no env indirection
yet). The API must be running (`bun run dev:api` at repo root) for the
client to work.

## Verification

- `bun run typecheck` (repo root) — includes the treaty client types.
- Vitest is configured (`vite.config.ts` test block, jsdom environment,
  `vitest-setup.ts` registers jest-dom matchers) and `@todo/web` has a
  `test` script, but **no test files exist yet**.
- Solid 2 reactivity rules (props are read not destructured, two-argument
  `createEffect`, draft-based stores) are in `AGENTS.md`; dev builds print
  diagnostics codes for violations.

## Caveats

- Solid 2.0 differs sharply from Solid 1.x and React; the corrections table
  in `AGENTS.md` is the fastest way to avoid pattern-matching bugs.
