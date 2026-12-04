# Afterhours Security Specification (Phase 0)

## Data Invariants

1. **Identity Binding**: A `UserPublic`, `UserPrivate`, `StandingEntry`, or `TableSeat` record must always bind `uid == request.auth.uid`, and `isVerifiedUser()` requires `request.auth.token.email_verified == true`.
2. **PII Isolation**: Email addresses live strictly under `/users/{userId}/private/{docId}` and are readable only by the owning user.
3. **Table & Seat Integrity**: A `TableSeat` under `/tables/{tableId}/seats/{seatId}` cannot exist unless the parent `/tables/{tableId}` exists, and its `seatId` must equal `request.auth.uid`.
4. **Strict Bounds & Immutability**: Table capacity is bounded to `[2, 8]`, `minStake` is strictly one of `10`, `25`, or `50`, `createdAt` and `createdByUid` are immutable after creation, and timestamps must equal `request.time`.
5. **No Shadow Fields**: Every `create` verifies `keys().hasAll(...)` and `keys().hasOnly(...)`; every `update` validates `isValidEntity()` plus `affectedKeys().hasOnly(...)`.

## Dirty Dozen Adversarial Payloads

1. **ID Poisoning**: Creating `/tables/<1500-char-junk>` -> Rejected by `isValidId(tableId)`.
2. **Shadow Field Injection**: Creating `/tables/t1` with `{ ..., isVerified: true }` -> Rejected by `keys().hasOnly(...)`.
3. **Unverified Email Spoof**: Writing `/standings/u1` with `email_verified: false` -> Rejected by `isVerifiedUser()`.
4. **UID Impersonation**: Creating `/users/otherUid` with `uid: "otherUid"` -> Rejected by `uid == request.auth.uid` and `userId == request.auth.uid`.
5. **PII Blanket Read**: Reading `/users/victimUid/private/info` as another user -> Rejected by owner-only `get`.
6. **Orphaned Seat**: Creating `/tables/missingTable/seats/u1` -> Rejected by `exists(/databases/$(database)/documents/tables/$(tableId))`.
7. **Seat Hijack**: Creating `/tables/t1/seats/victimUid` as `attackerUid` -> Rejected by `seatId == request.auth.uid`.
8. **Invalid Stake Injection**: Creating `/tables/t1` with `minStake: 9999` -> Rejected by `data.minStake in [10, 25, 50]`.
9. **Capacity Overflow**: Creating `/tables/t1` with `capacity: 50` -> Rejected by `data.capacity >= 2 && data.capacity <= 8`.
10. **Client Timestamp Forgery**: Creating `/tables/t1` with `createdAt: "2020-01-01"` -> Rejected by `data.createdAt == request.time`.
11. **Immutable Owner Mutation**: Updating `/tables/t1` to change `createdByUid` -> Rejected by `affectedKeys().hasOnly(['updatedAt'])` and `incoming().createdByUid == existing().createdByUid`.
12. **Blanket List Query**: Listing `/users` -> Rejected by default deny (`match /{document=**}`).
