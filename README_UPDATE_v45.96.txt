Karen’s FreshPalengke — Update v45.96

Base: v45.95 Complete Project.

Focused changes:
1. Restored the original-source-inspired slim promotional strip at the very top, before navigation and the hero. The strip is 40px on desktop and 36px on small screens. Existing admin promotion settings remain in use; uploaded image is displayed as a small thumbnail.
2. Fixed review moderation buttons by safely passing review UUIDs as quoted JavaScript string values. Approve publishes a review; Reject keeps it unpublished; Unpublish continues to move an approved review out of the published state.
3. Updated release identity and service-worker cache to v45.96.

No checkout, account, product, inventory, order, or payment logic was intentionally changed.

Validation: JavaScript syntax checks, backend syntax check, and ZIP integrity check performed. Browser interaction testing is still required.
