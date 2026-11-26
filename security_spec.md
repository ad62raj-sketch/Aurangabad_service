# Firestore Security Specification — Aurangabad Service

## 1. Data Invariants
1. **Public Catalog, Admin-Only Mutations**: Services (`/services/{serviceId}`), floating posters (`/posters/{posterId}`), and store settings (`/settings/store`) contain no customer PII and are publicly readable by storefront visitors. Only a verified admin (`ad62raj@gmail.com` with `email_verified == true` or listed in `/admins/{uid}`) may create, update, or delete catalog documents.
2. **Strict Schema & Size Bounds**: Every string field enforces `.size()` limits (`image` capped at 300,000 chars, titles at 120–140 chars). Prices (`originalPrice`, `discountPrice`, `visitingCharge`) must be non-negative numbers. `priceList` arrays are bounded to `<= 30` elements.
3. **Immutable Creation Timestamps**: `createdAt` and `id` cannot be altered after document creation; `createdAt` and `updatedAt` must equal `request.time`.
4. **No Shadow Fields**: `keys().hasAll(...) && keys().hasOnly(...)` on `create` and `affectedKeys().hasOnly(...)` on `update` block arbitrary ghost fields.
5. **Admin Lookup Isolation**: `/admins/{userId}` cannot be written or listed from client SDKs; only the matching signed-in user can read their own doc.

## 2. Dirty Dozen Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated `create` on `/services/svc-evil` -> Denied (`isAdmin()` false).
2. Signed-in non-admin user (`other@gmail.com`) `create` on `/services/svc-evil` -> Denied (`isAdmin()` false).
3. Unverified email admin (`ad62raj@gmail.com`, `email_verified: false`) `create` on `/services/svc-1` -> Denied (`isEmailVerified()` false).
4. Admin `create` on `/services/svc-1` with shadow field `isFeatured: true` -> Denied (`keys().hasOnly(...)` fails).
5. Admin `create` on `/services/svc-1` with invalid ID `../hack` -> Denied (`isValidId` fails).
6. Admin `create` on `/services/svc-1` with negative `discountPrice: -50` -> Denied (`>= 0` fails).
7. Admin `create` on `/services/svc-1` with oversized `name` (> 140 chars) -> Denied (`.size() <= 140` fails).
8. Admin `create` on `/services/svc-1` with > 30 items in `priceList` -> Denied (`.size() <= 30` fails).
9. Admin `update` on `/services/svc-1` attempting to mutate `createdAt` -> Denied (`incoming().createdAt == existing().createdAt` fails).
10. Admin `update` on `/posters/p-1` with spoofed future `updatedAt` timestamp -> Denied (`incoming().updatedAt == request.time` fails).
11. Signed-in non-admin user trying to write `/admins/{uid}` to escalate privilege -> Denied (`allow write: if false`).
12. Any user trying to write `/settings/other-doc` (non-`store` settingId) -> Denied (`settingId == 'store'` fails).
