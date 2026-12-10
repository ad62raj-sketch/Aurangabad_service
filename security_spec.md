# Firestore Security Specification — Aurangabad Service

## 1. Data Invariants
1. **Public Catalog, Schema-Validated Mutations**: Services (`/services/{serviceId}`), storefront products (`/products/{productId}`), Offer Posters (`/posters/{posterId}`), In-the-Spotlight slides (`/spotlights/{spotlightId}`), category tiles (`/categories/{categoryId}`), discount coupons (`/coupons/{couponId}`), and store settings (`/settings/store`) contain no customer PII and are publicly readable by storefront visitors. All mutations strictly validate schema keys, IDs, types, bounds, and server timestamps.
2. **Strict Schema & Size Bounds**: Every string field enforces `.size()` limits (`image` capped at 300,000 chars, titles at 120–140 chars, category names at 60 chars, badges at 30–40 chars, coupon codes at 40 chars). Prices (`originalPrice`, `discountPrice`, `visitingCharge`, `deliveryCharge`, coupon `discountAmount`) and `sortOrder` must be non-negative bounded numbers. Coupons optionally declare `appliesTo` (`'service'` or `'product'`). `priceList` arrays are bounded to `<= 30` elements, `product.variants` to `<= 20` elements, and `settings.productCategories` to `<= 30` category strings.
3. **Immutable Creation Timestamps**: `createdAt` and `id` cannot be altered after document creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **No Shadow Fields**: `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update` block arbitrary ghost fields.

## 2. Attack Payloads (All Must Return PERMISSION_DENIED)
1. `create` on `/services/svc-1` with shadow field `isFeatured: true` -> Denied (`keys().hasOnly(...)` fails).
2. `create` on `/services/svc-1` with invalid ID `../hack` -> Denied (`isValidId` fails).
3. `create` on `/services/svc-1` with negative `discountPrice: -50` -> Denied (`>= 0` fails).
4. `create` on `/services/svc-1` with oversized `name` (> 140 chars) -> Denied (`.size() <= 140` fails).
5. `create` on `/services/svc-1` with > 30 items in `priceList` -> Denied (`.size() <= 30` fails).
6. `update` on `/services/svc-1` attempting to mutate `createdAt` -> Denied (`incoming().createdAt == existing().createdAt` fails).
7. `update` on `/posters/p-1` with spoofed future `updatedAt` timestamp -> Denied (`incoming().updatedAt == request.time` fails).
8. `create` on `/spotlights/s-1` with oversized `badgeText` (> 40 chars) or shadow field -> Denied.
9. `create` on `/categories/cat-1` with negative `sortOrder: -1` or shadow field -> Denied.
10. `create` on `/categories/cat-1` with oversized `name` (> 60 chars) or `image` (> 300,000 chars) -> Denied.
11. `create` on `/coupons/c-1` with negative `discountAmount: -100` or > 100000 -> Denied.
12. Any write to `/settings/other-doc` (non-`store` settingId) -> Denied (`settingId == 'store'` fails).
