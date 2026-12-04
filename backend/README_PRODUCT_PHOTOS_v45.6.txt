FRESHPALENGKE PRODUCT PHOTOS — v45.6

HOW TO UPLOAD
1. Start FreshPalengke and log in to Admin.
2. Open Products.
3. Select Edit beside a product.
4. Under Product photo, choose a JPEG, PNG, or WEBP image.
5. Check the preview, then select Upload / replace photo.
6. The uploaded photo will be shown on the storefront for customers using the same hosted backend.

LIMITS AND STORAGE
- Original photo selection: maximum 15 MB. The browser resizes/compresses to WebP (up to 1600px) where supported; the server accepts a maximum optimized upload size of 5 MB.
- Supported formats: JPEG, PNG, WEBP. SVG and other file types are rejected.
- Images are saved in the project folder uploads/product-images.
- Keep this folder when deploying a new version. Include it in backups.
- The server/hosting must use persistent disk storage; ephemeral hosting may erase uploads after restart or redeployment.

ADMIN SECURITY
- Upload and delete endpoints require the existing owner-admin session.
- The public image-list endpoint only returns product IDs and image URLs; it does not expose admin credentials or other private data.

CURRENT SCOPE
Only product image files are centralized in v45.6. Product text, category, price options, and stock are still stored in each browser's localStorage until the shared catalog/database milestone.
