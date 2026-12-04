Karen's FreshPalengke v45.97
Based on v45.96.

Focused corrections:
1. Restored the original-source slim promotional strip layout (40px desktop / 36px mobile), positioned before the navigation and hero.
2. Kept the promotional strip visible while scrolling; the sticky navigation sits directly below it. When no active promo exists, navigation sticks at the top with no reserved gap.
3. Moved the v45.96 promotional CSS into the document's actual style block. This prevents raw CSS text from appearing in the page/footer.
4. Fixed Review Approve / Reject / Unpublish button markup. Review IDs are now passed as properly quoted string arguments rather than breaking the HTML onclick attribute.
5. Updated application, backend health, server log, and service-worker cache version labels to v45.97.

Validation performed:
- Backend JavaScript syntax: passed (node --check).
- Extracted inline application JavaScript syntax: passed (node --check).
- HTML style tag count balanced; no loose promotional CSS after the style block.
- ZIP integrity: to be checked after packaging.

Not completed:
- Runtime API/browser test was not possible in this environment because backend dependencies were not available offline. Please test the banner scroll behavior and Review Approve/Reject on the running local server before treating those flows as fully verified.
