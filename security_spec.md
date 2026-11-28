# DFC Gym Firestore Security Specification

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` contains private member PII (`email`, `phone`, `emergencyContact`) and billing details. Only the authenticated owner (`request.auth.uid == userId`) or a verified admin may `get` a profile. Blanket `list` queries on `/users` are strictly denied to non-admins.
2. **Master Gate on Subcollections**: Every document in `/users/{userId}/invoices`, `/users/{userId}/workouts`, and `/users/{userId}/bookings` requires the parent `/users/{userId}` profile to exist during `create` and `update`, and `incoming().userId == userId == request.auth.uid`.
3. **PCI Minimization**: No raw card numbers (PAN) or CVV fields are ever permitted in Firestore documents (`keys().hasOnly(...)` rejects shadow fields such as `cardNumber` or `cvv`).
4. **Immutable Invoices & Terminal Booking States**: Paid or refunded invoices in `/users/{userId}/invoices` cannot be modified or deleted by members. Cancelled class bookings (`status == 'cancelled'`) are terminally locked against non-admin edits.
5. **Temporal Integrity**: `createdAt` on create and `updatedAt` on update must strictly equal `request.time`. `createdAt` and `userId` are immutable on update.
6. **Verified Identity**: All client writes require `request.auth.token.email_verified == true`.
7. **Secure List Queries**: Every `allow list` rule enforces `resource.data.userId == request.auth.uid` without any `get()` or `exists()` calls.

## 2. The Dirty Dozen Adversarial Payloads
1. **Unauthenticated Profile Read**: Anonymous client attempts `GET /users/user_1`. Must fail (`PERMISSION_DENIED`).
2. **Cross-Member PII Scrape**: Signed-in `user_2` attempts `GET /users/user_1`. Must fail.
3. **Unverified Email Write**: Signed-in `user_1` with `email_verified: false` attempts `CREATE /users/user_1`. Must fail.
4. **Shadow Field / Raw PAN Injection**: `user_1` attempts `CREATE /users/user_1` including `"cardNumber": "4242424242424242"` or `"isAdmin": true`. Must fail via `keys().hasOnly(...)`.
5. **Identity Spoofing on Workout Create**: `user_1` attempts `CREATE /users/user_1/workouts/w1` with `userId: "user_2"`. Must fail.
6. **Orphaned Subcollection Write**: `user_99` (no parent `/users/user_99` doc) attempts `CREATE /users/user_99/workouts/w1`. Must fail via parent `exists()` Master Gate.
7. **ID Poisoning Attack**: `user_1` attempts `CREATE /users/user_1/workouts/<200-char-invalid-id!@#>` with oversized or illegal characters. Must fail via `isValidId()`.
8. **Backdated Timestamp Spoofing**: `user_1` attempts `CREATE /users/user_1/invoices/inv1` with client-supplied `createdAt != request.time`. Must fail.
9. **Invoice Tampering (Terminal Lock)**: `user_1` attempts `UPDATE /users/user_1/invoices/inv1` to change `amountCents` from `11800` to `0`. Must fail.
10. **Cancelled Booking Re-Opening**: `user_1` attempts `UPDATE /users/user_1/bookings/b1` where `existing().status == 'cancelled'` back to `'confirmed'`. Must fail.
11. **Value Poisoning on Update**: `user_1` updates allowed key `notes` on a workout with a 500-character string (exceeding `maxLength: 300`) or boolean type. Must fail because `isValidWorkoutLog(incoming())` wraps the entire update block.
12. **Self-Assigned Admin Escalation**: `user_1` attempts `CREATE /admins/user_1` to grant themselves admin privileges. Must fail (`allow write: if false`).
