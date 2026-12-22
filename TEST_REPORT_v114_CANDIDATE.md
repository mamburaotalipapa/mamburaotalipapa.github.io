# v114 Test Report

- ZIP extraction: passed.
- Confirmed the source had a forced 390px minimum receipt table width and horizontal scrolling on mobile.
- Added scoped CSS overrides in root index.html and frontend/index.html to constrain the receipt table to its container and keep all four columns visible without horizontal scrolling.
- Static checks: passed (both HTML files contain the v114 style block; no JavaScript files changed).
- Not yet verified in a live mobile/desktop browser or print preview. Treat as candidate, not production-verified.
