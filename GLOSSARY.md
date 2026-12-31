# TODO

A todos web app. Single bounded context: managing Tasks. "TODO" is the product name; the domain term is Task.

Status of this document: the **Task** model is implemented (`apps/api/src/lib/db/schema.ts`). The Preset Contexts below are **designed but not yet implemented** — the API currently serves only an unfiltered `GET /tasks`. Tracked in #2.

## Language

**Task**:
The central unit of work: something the user intends to do.

Task Properties

- id: PK, autoIncrement integer
- title: Required, **Task**'s name
- body: **Task**'s annotation
- wait: **Task**'s hide-until date. Before this date, most **Context** queries exclude the **Task** entirely.
- schedule: A date marking when a **Task** is planned.
- due: **Task**'s deadline.
- durationMinute: **Task**'s estimated effort in minutes.
- completeAt: mark when **Task** done, most **Context** queries exclude the completed **Task**.

**Context**:
A named query over **Tasks**.
_Avoid_: view, list, filter

### Preset Contexts

_Designed, not yet implemented; see #2._

Date comparisons use the user's timezone day, not timestamps.

**Today**:
Open, non-waiting Tasks whose **Schedule** or **Due** has arrived: `completeAt IS NULL AND (wait IS NULL OR wait <= today) AND (schedule <= today OR due IS NOT NULL AND due <= today)`

**All**:
Every open **Task**, including waiting ones: `completeAt IS NULL`. The entry point for peeking at deferred Tasks.

**Completed**:
Every completed **Task**, newest completion first: `completeAt IS NOT NULL`.

## Relationships

- For all **Task**, wait < schedule < due. _Designed and decided (ADR-0001), but not yet enforced in code; tracked in #3._

## Flagged ambiguities

- Recurring **Tasks** are not yet designed.
