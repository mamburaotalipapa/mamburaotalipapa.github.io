FreshPalengke v46.31

Focused stability fix based on v46.30.
- Prevents product-card image taps from triggering default/bubbling navigation behavior; explicitly opens the product selection modal.
- Product lookup now compares numeric IDs consistently.
- Updates the service-worker script/cache version to v46.31.
- Removes the forced page reload on service-worker controllerchange so an update cannot unexpectedly restart the customer app during shopping. Updated app shell is used on the next normal visit.
- Preserves the v46.29 Add to Cart behavior and v46.30 catalog image tap behavior.

No changes to product prices, stock rules, cart calculations, checkout, or payment integration.
Base: v46.30.
