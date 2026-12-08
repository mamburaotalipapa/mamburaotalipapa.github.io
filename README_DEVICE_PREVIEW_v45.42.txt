KAREN'S FRESHPALENGKE — DEVICE PREVIEW

Open DEV_PREVIEW.html in a browser while the project is being developed.
It is a separate development-only page and is not linked from the customer storefront.

Preview modes:
- Desktop: 1440 px wide
- Tablet: 768 px wide
- Mobile: 390 px wide
- Portrait / landscape toggle
- Custom preview width
- Refresh and open the storefront in a separate tab

The preview uses an iframe with a fixed viewport size so the storefront's responsive CSS
can react to the selected width. The frame may be visually scaled to fit the available
computer screen; the viewport dimensions shown in the toolbar are the simulated dimensions.

IMPORTANT:
1. For backend-dependent features, run the project using its normal local server first.
2. Open DEV_PREVIEW.html through the same local server (recommended), for example:
   http://localhost:PORT/DEV_PREVIEW.html
3. Opening the file directly may show static frontend content, but API/backend features
   may not work. This tool does not replace testing on actual phones and tablets.
4. DEV_PREVIEW.html is a development utility only; do not link it in customer navigation.
