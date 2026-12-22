# v114 MAIN Frontend Candidate

## Change
- Fixed mobile receipt horizontal overflow: all four item columns (Item, Qty, Presyo, Amount) fit within the receipt width.
- Removed the forced 390px minimum table width and horizontal-scroll behavior through a final, scoped CSS override.
- Preserved the receipt structure and data fields; the price and amount columns remain right-aligned and tabular.

## Scope
- Frontend CSS only. No JavaScript, checkout/order processing, payment, inventory, API, database, or calculation changes.
- Based on the supplied v113 candidate archive.
