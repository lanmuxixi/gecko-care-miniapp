# Task 3 Report: Snippet Recommendations on Dashboard

## Status

Implemented and committed Task 3.

## Changes

- `services/dashboard.js` now returns `recommendedKnowledgeSnippets` from `recommendKnowledgeSnippets`, accepts structured topics and snippets, and preserves `recommendedKnowledgeCards`.
- `pages/home/index.js` supplies structured knowledge data, stores snippet recommendations, clears them after storage failures, and routes snippet detail links by `snippetId`.
- `pages/home/index.wxml` renders snippet recommendations before the compatible knowledge-card fallback.
- `tests/services/dashboard.test.js` covers risk-hint snippet priority over task snippets.

## TDD Evidence

- Added the requested dashboard test before the implementation.
- Confirmed it failed because `recommendedKnowledgeSnippets` was missing.
- After integration, the test revealed dashboard risk-hint ordering put a feeding snippet before the temperature-risk snippet; ordering temperature-risk hints before feeding-gap hints made the specified behavior pass.

## Verification

- `npm test -- tests/services/dashboard.test.js tests/services/knowledgeSearch.test.js`: passed, 23 tests.
- `git diff --check`: passed.
- `npm run typecheck`: failed on pre-existing implicit-`any` and untyped-input errors in `services/knowledgeSearch.js`. That file is outside the allowed Task 3 files and was not modified.

## Commit

- `4835129 feat: recommend knowledge snippets on dashboard`

## Fix Addendum: Knowledge Search Typecheck

- Added JSDoc typedef imports and parameter/return annotations to `services/knowledgeSearch.js`; runtime behavior is unchanged.

## Fix Verification

- `npm test -- tests/services/knowledgeSearch.test.js`: passed, 10 tests.
- `npm run typecheck`: passed.
- `git diff --check`: passed.

## Fix Commit

- `fix: type knowledge search service`

## Reviewer Fix Addendum: Loosen Knowledge Search Input Types

- Updated `services/knowledgeSearch.js` JSDoc inputs to use minimal structural types with optional task, risk-hint, profile, and record fields; runtime behavior is unchanged.

## Reviewer Fix Verification

- `npm test -- tests/services/knowledgeSearch.test.js`: passed, 10 tests.
  - Output: `10 passed, 0 failed`
- `npm run typecheck`: passed, exit code 0.
- `git diff --check`: passed, exit code 0.

## Reviewer Fix Addendum: Loosen Knowledge Record Type

- Updated `services/knowledgeSearch.js` `KnowledgeRecord` JSDoc so `type?: string`, matching the documented partial record input and string-based service filtering; runtime behavior is unchanged.

## Reviewer Fix Verification

- `npm test -- tests/services/knowledgeSearch.test.js`: passed, 10 tests (`10 passed, 0 failed`).
- `npm run typecheck`: passed, exit code 0.
- `git diff --check`: passed, exit code 0.

## Reviewer Fix Commit

- `fix: loosen knowledge search record type`

## Reviewer Fix Addendum: Preserve Dashboard Risk Hint Order

- Restored the established dashboard risk hint order: `feedingGap`, then `temperatureHumidityWatch`, then `weightDropWatch`.
- Moved temperature/humidity snippet priority into `recommendKnowledgeSnippets`; it sorts a copy of risk hints so caller-visible ordering remains unchanged.
- Added regression coverage for both the dashboard contract and pure recommendation priority.

## Reviewer Fix Verification

- `npm test -- tests/services/dashboard.test.js tests/services/knowledgeSearch.test.js`: passed, `23 passed, 0 failed`.
- `npm run typecheck`: passed, exit code 0.
- `git diff --check`: passed, exit code 0.

## Reviewer Fix Addendum: Knowledge Detail Snippet Routing

- Updated `pages/knowledge/detail.js` to resolve `query.snippetId` from structured knowledge data, adapt the snippet into the existing card render shape, and resolve references from `sourceIds`.
- Preserved the legacy `query.id` knowledge-card route unchanged.
- Added focused routing coverage in `tests/pages/knowledge-detail-routing.test.js`.

## Reviewer Fix Verification

- `npm test -- tests/pages/knowledge-detail-routing.test.js`: passed, output: `1 passed, 0 failed`.
- `npm test -- tests/services/dashboard.test.js tests/services/knowledgeSearch.test.js`: passed, output: `23 passed, 0 failed`.
- `npm run typecheck`: passed, exit code 0.
- `git diff --check`: passed, exit code 0.
