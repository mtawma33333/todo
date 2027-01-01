# Wait strictly precedes Schedule and Due

We decided to enforce the invariant `wait < schedule < due` (any subset present; present fields strictly ordered) as a validation rule in the application layer.

The alternative — allowing `wait` to fall after `schedule` or `due` — would let users express "hidden but urgent" tasks, but the **Today** Context would then have to handle overdue tasks suppressed by a future wait date: either they silently vanish past their due, or the query grows a special case. By forbidding the combination, a waiting task can never have an arrived due or schedule, and the preset Context queries stay branch-free.

SQLite cannot express cross-column comparisons in a CHECK constraint, so this invariant is enforced in application code (and must be, for any future writer that bypasses the API).

> **Implementation status:** enforced in the application layer (`apps/api/src/todolist/date-order.ts`) on `POST /tasks` and `PATCH /tasks/:id`; the API rejects a violating request with a 422 validation problem document. Updates are validated against the Task merged from the stored row and the partial update. Tracked in #5.

## Consequences

- Wait-suppressed tasks are unreachable from date-driven Contexts until their wait date arrives; **All** shows every open task, including waiting ones, as the peek entry point.
- Preset Context queries use `<= today` for schedule and due, so past-dated tasks keep showing until completed or rescheduled; nothing vanishes by being missed. See `GLOSSARY.md`.
