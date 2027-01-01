# Notes for coding agents

## Code standards

Write and review changes against the [code standards](docs/code-standards.md).

Before committing, run the repo checks: `bun run check` (lint, format, typecheck, tests). CI runs the same command on every push and PR.

## Lessons

Before changing code, read [LESSONS](LESSONS.md): what recent merged work got wrong and the rule that would have caught it.

## Issue tracker

Issues live in GitHub Issues for mtawma33333/todo, managed with the `gh` CLI. See [issue-tracker](docs/issue-tracker.md).

### Domain docs

Before exploring, read [GLOSSARY](GLOSSARY.md).
Before exploring, read [adr](docs/adr/).

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in GLOSSARY.
If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0007 (event-sourced orders), but worth reopening because…_
