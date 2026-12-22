# Mamburao Talipapa v103 — MAIN Frontend Candidate

## Scope
Bayong readability improvement only, based on v102. The existing “Simpleng Checkout” layout and styles are intentionally preserved.

## Changes
- Increased Bayong product names, option/quantity details, item prices, subtotal, helper text, and action-button readability.
- Enlarged quantity controls and remove-item action for easier tapping.
- Improved spacing and line-height in the Bayong drawer, including narrow mobile screens.
- Applied styles only while the normal Bayong view is rendered. The Bayong-specific class is removed when entering “Simpleng Checkout”, so checkout typography and payment UI remain unchanged.
- No API or database changes.

## Preserved
- Cart calculations, quantity updates, stock checks, remove-item behavior, recommendations, checkout transition, and checkout form/payment processing.
