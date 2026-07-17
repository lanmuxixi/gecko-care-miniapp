# Final Date Fix Report

## Summary

- Dashboard feeding-gap baseline now selects the first parseable value from latest feeding date, arrival date, and profile creation date.
- Onboarding now uses a native date picker and drops invalid non-empty arrival-date values instead of persisting them.
- Note-only health observations now use `已记录观察` as their description, leaving the note to render once in the note row.
- No CloudBase sync, subscription messages, photos, multi-pet behavior, or record-detail page was added.

## RED/GREEN Evidence

### RED

Added focused regression tests before the production fix and ran:

```text
npm test -- tests/services/dashboard.test.js tests/pages/records-list.test.js
```

Result before the fix: 13 passed, 2 failed.

- Malformed arrival date did not fall back to the old valid `createdAt` baseline.
- Note-only health observation description duplicated the note.

The recent `createdAt` case passed before the fix because it already covered the non-premature behavior when arrival date is empty.

### GREEN

After the implementation change, the same focused command reported:

```text
15 passed, 0 failed
```

## Exact Verification

- `npm test -- tests/services/dashboard.test.js tests/pages/records-list.test.js`: 15 passed, 0 failed.
- `npm test`: 61 passed, 0 failed.
- `npm run typecheck`: passed with no diagnostics.
- `git diff --check`: passed with no output.
- Wording search command:
  `rg -n "确诊|治疗方案|疾病判断|跨设备同步|已支持云同步|已支持订阅消息" app.js app.json app.wxss pages services data README.md`
  found only existing boundary copy in `README.md` and `pages/profile/index.wxml`; no diagnostic or unsupported-sync copy was added.
- `git status --short`: only the six implementation/test files and this report are expected before commit.

## Files Changed

- `services/dashboard.js`
- `pages/onboarding/index.js`
- `pages/onboarding/index.wxml`
- `pages/records/index.js`
- `tests/services/dashboard.test.js`
- `tests/pages/records-list.test.js`
- `.superpowers/sdd/final-date-fix-report.md`

## Concerns

- The wording search still reports existing first-version boundary copy mentioning local-only storage, no diagnosis/treatment advice, and future consideration of sync/message capabilities. This is intentional and consistent with the local-only, non-diagnostic scope.
- The date picker prevents normal UI entry of malformed dates; the submit guard also protects programmatic or legacy form submissions. Existing legacy profiles remain readable and are handled by the dashboard fallback.
