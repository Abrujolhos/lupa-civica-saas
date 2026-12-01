# Contributing

Thanks for helping. Code and UI text are in European Portuguese; issues and PRs can be in English or Portuguese.

## Setup

```bash
npm install
npm run dev
npm test
```

## Workflow

1. Open an issue (or comment on one from [TODO.md](TODO.md)) before large changes.
2. Branch from `main`: `feature/short-name` or `fix/short-name`.
3. Write tests first for new rules, adapters and bugs (`test/*.test.js`, `node:test`).
4. Update the docs your change affects, plus [CHANGELOG.md](CHANGELOG.md) and [STATUS.md](../STATUS.md) if the project state changes.
5. Open a PR. CI must pass (tests on Node 20 and 22, build).

## Adding a red-flag rule

- Put thresholds and weight in `DEFAULT_RULES_CONFIG`.
- The flag description must show the observed value and the threshold.
- Never word a flag as an accusation ([ADR-0001](decisions/ADR-0001-indicadores-nao-acusacoes.md)).
- Add positive and negative tests, a row in the README table and in [FEATURES.md](FEATURES.md), and known false positives.

## Adding a data source

Create an adapter in `server/adapters/` that returns contracts in the normalised model ([ARCHITECTURE.md](ARCHITECTURE.md)), with a small anonymised fixture in `test/fixtures/`.

## Commits

Short imperative messages, with a type prefix: `feat:`, `fix:`, `docs:`, `test:`, `chore:`.
