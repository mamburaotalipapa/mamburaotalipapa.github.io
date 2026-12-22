# v150 MAIN Frontend Candidate — Test Report

## Static/source verification — PASS
- Root `index.html` and `frontend/index.html` both contain the server-scheduled theme synchronization.
- The schedule uses API `themeNextChangeAt` and `themeServerTime`, with a 15-second maximum recheck window and a 2-second fallback. Short rotation intervals are scheduled at their actual next-change boundary rather than polled every 15 seconds.
- The three supported theme IDs remain present: `fresh-market`, `modern-grocery`, and `palengke-classic`.
- Last server-confirmed theme is stored locally, but the body is now held behind a first-paint guard until the current public API theme has been fetched and applied. This prevents a stale cached/old green page from appearing before the actual current storefront.
- If the public settings API is unavailable, the guard releases after a maximum 1.6-second fallback and the last-known theme remains available.
- Admin theme preview does not overwrite the saved active-theme cache.
- No “Sinusuri ang bersyon” message or version-check overlay is restored.
- All 8 inline JavaScript blocks in each HTML entry point pass `node --check` after excluding JSON-LD data blocks.
- Service worker cache version advanced from v52 to v53; app-shell check token advanced from v25 to v26.

## API-linked regression verification — PASS
- Theme resolver tests verify Fresh Market → Modern Grocery → Palengke Classic → Fresh Market and selected-subset rotation.
- Frontend/API theme persistence test verifies the new server-scheduled synchronization contract.
- 24 focused theme, inventory-safety, and source-regression tests passed.

## Limitations
- The first-paint guard was verified by source inspection and syntax checks only; it was not exercised in a live browser/device or against Hostinger.
- No concurrent-customer performance test was run in this environment.
- No measured latency or zero-lag claim is made.
- No live MAIN deployment or database operation was performed.
