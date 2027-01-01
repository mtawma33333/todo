# API subsystem (`apps/api`)

HTTP API for the Task bounded context. Elysia web framework, Drizzle ORM over `bun:sqlite`.

## Responsibilities and boundaries

- Defines the Task table and its validation schemas.
- Exposes Task CRUD over HTTP with an OpenAPI-typed contract consumed by the
  web app (see [web reference](web.md)).
- Does **not** implement the preset Context queries from `GLOSSARY.md`
  (`GET /tasks` returns every row unfiltered; Contexts are designed only,
  tracked in [#2](https://github.com/mtawma33333/todo/issues/2)).
- Does **not** enforce the `wait < schedule < due` invariant from
  [ADR-0001](../adr/0001-wait-precedes-schedule-and-due.md) (tracked in
  [#3](https://github.com/mtawma33333/todo/issues/3)).

## Source of truth

| Concern                                          | File                    |
| ------------------------------------------------ | ----------------------- |
| Table columns, insert/select schemas             | `src/lib/db/schema.ts`  |
| Routes and request validation                    | `src/todolist/tasks.ts` |
| Elysia app assembly (plugins, routes)            | `src/app.ts`            |
| Process entry, port, shutdown                    | `src/index.ts`          |
| Environment (`DATABASE_URL`, default `local.db`) | `src/env.ts`            |
| Drizzle Kit config                               | `drizzle.config.ts`     |

## Runtime paths

- **Boot**: `src/index.ts` imports `app` from `src/app.ts`, listens on
  port **3001**, stops on SIGTERM/SIGINT. `dev` script runs it with
  `bun run --watch`.
- **Request**: Elysia composes `openapi()` + `cors()` + `tasksRoutes`
  (prefix `/tasks`). Request bodies are validated against Drizzle-generated
  TypeBox schemas (`createInsertSchema` / `createSelectSchema` in
  `schema.ts`); invalid bodies are rejected by Elysia before the handler runs.
- **OpenAPI type export**: `app.ts` exports `type App = typeof app`. The web
  app imports this type and builds an Eden treaty client from it, so client
  calls are end-to-end typed with no codegen step.

## State

- SQLite database at `DATABASE_URL` (default `local.db`, resolved in
  `src/env.ts`). Single connection via `bun:sqlite`, wrapped by Drizzle in
  `src/lib/db/index.ts`.
- **Task columns**: `id`, `title` (required), `body`, `wait`, `schedule`,
  `due`, `durationMinute`, `completeAt` — the four date fields are epoch
  milliseconds (`mode: "timestamp_ms"`); semantics in `GLOSSARY.md`. Plus
  `createAt` / `updateAt`, set by SQLite defaults (`unixepoch('subsecond') * 1000`),
  `updateAt` refreshed via `$onUpdateFn`.
- Table is `snakeCase`-named in SQL; TypeScript fields stay camelCase.
- `id`, `createAt`, `updateAt` are omitted from the insert schema
  (`omitField` in `schema.ts`); clients cannot set them.
- Patch semantics: `t.Partial(createTask, { minProperties: 1 })` — an update
  must carry at least one writable field.

## Constraints and known gaps

- `wait < schedule < due` (present fields strictly ordered) is decided but
  **not enforced**; validation belongs in the application layer because
  SQLite CHECK constraints cannot compare columns across rows. See ADR-0001, #3.
- Preset Contexts (Today / All / Completed) are defined in `GLOSSARY.md` but
  not queried anywhere yet. See #2.
- No authentication, no pagination, no error envelope beyond Elysia defaults.

## Database workflow

Drizzle Kit commands run from `apps/api`:

| Command               | Use                                                                                                                                            |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `bun run db:push`     | Push schema changes straight to the SQLite file. **Current workflow for local development** — there is no `drizzle/` migrations directory yet. |
| `bun run db:generate` | Generate a SQL migration into `drizzle/`. Not yet in use.                                                                                      |
| `bun run db:migrate`  | Apply generated migrations. Not yet in use.                                                                                                    |
| `bun run db:studio`   | Open Drizzle Studio against the database.                                                                                                      |

The schema file is the source of truth; `local.db` is disposable local state
(it is currently committed, which is questionable — regenerate instead).

## Verification

- `bun run typecheck` (repo root) type-checks the whole app contract,
  including the web client.
- `bun run lint` / `bun run fmt:check` (repo root).
- No tests exist for this package yet. The acceptance criteria in
  [code-standards](../code-standards.md) require a test that fails without
  the change; the first behavior added here (validation, Context queries)
  should introduce the package's test setup.
