# CHIEF audit repairs — September 7, 2026

## Deployment hold

This branch is based on repository main 7a380fca5e1594eec2cd4fb757db7d840e05d6e7 (the April static implementation). It is **not the current production source**. On September 7 the live page referenced assets/index-DMPYo5DT.js, a later build. July handoffs describe React files absent from this repository. Only main was available in the connected repository.

Do not deploy or merge this branch as a replacement for the current app. Recover the current source first, then port applicable fixes and their regression tests. The repository also lacks content/chief-content.js and data/chief-data.js referenced by index.html. A full browser acceptance test cannot be performed from this checkout.

## Implemented and locally verified

1. Review returns 503 instead of false success when storage is unconfigured.
2. Review validates input and allowed decision values.
3. Review preserves canonical stored artwork, description, title, score and other fields; it ignores stale browser product payloads.
4. Missing listings are not silently recreated. Duplicate IDs and concurrent updates return conflicts.
5. Browser sends the displayed record timestamp when available; stale reviews are rejected.
6. Browser does not persist or advance a decision before confirmed server persistence; failures retain the item.
7. Duplicate review clicks are suppressed while a save is in progress.
8. Snapshot row status/blank comments/zero scores take precedence over stale payload fields.
9. New proposal runs no longer bulk archive outstanding work, and snapshots retain older unresolved records.
10. Missing-data and outage snapshots no longer display fabricated revenue, orders or agent tasks.
11. Removed a duplicated, unterminated revision function that caused a JavaScript syntax error.
12. AI revision failures now fail explicitly; they do not return a fabricated successful fallback.
13. Text revisions preserve existing images and artifact fields and explicitly state that artwork is unverified.
14. Retired the obsolete service worker without caching private API data or installing nonexistent assets; cleanup is limited to CHIEF cache names.
15. Replaced the invented default 90% score with an honest missing-score label; approval alone no longer sets publisherReady.
16. Added repeatable syntax checks, 18 regression tests and a pull-request check workflow. The workflow has no deployment step.

## Evidence

- npm run check: 23 JavaScript files pass syntax checks.
- npm test: 18/18 pass with mocked storage/network; no live mutations or paid generation.
- Browser action tests execute the actual approval function in a controlled VM with mocked UI/network dependencies. They are not a rendered browser test.
- The initial pipeline syntax error was reproduced before correction.

## Still blocked on current source / live configuration

Actual digital-product generation, artifact-based final review, stable SMS approval identifiers, SMS revision job routing, durable background jobs, scheduling/delivery, current authorization integration, current dashboard routing/layout, and production deployment remain unresolved here. None are claimed fixed by this branch. The review handler still depends on a separately verified owner-authentication boundary; do not expose this old handler as a new production service.

The next assistant must obtain current HANDOFF.md, PROJECT_STATE.md, src/, functions/, netlify/functions/, shared/, tools/, package files and deployment configuration, without credential files. Compare the working current workflows before applying these changes. Preserve existing Atlas/Copilot boundaries, vending stock behavior and approval requirements.
