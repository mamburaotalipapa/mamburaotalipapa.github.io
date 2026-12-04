FreshPalengke v46.29

Focused fix: product photo in the product-selection modal is constrained to its preview frame and cannot intercept touch input. The “Idagdag lahat sa cart” button is explicitly a non-submit button and stops event bubbling before running the existing add-to-cart handler. Existing stock checks, cart logic, and other features are unchanged.

Base: v46.28.
