# PulsePrep FMGE — Firestore Security Specification

## 1. Data Invariants
1. **Strict Ownership**: Every `users/{userId}`, `users/{userId}/attempts/{attemptId}`, and `users/{userId}/tags/{tagId}` document can only be read, created, updated, or deleted by the authenticated, email-verified user whose `request.auth.uid == userId` and `incoming().userId == userId`.
2. **No PII Leakage on Leaderboard**: `leaderboard/{userId}` never stores email, phone, or address fields. Only verified owners can create/update/delete their own `leaderboard/{userId}` entry, while any authenticated user (or leaderboard viewer) can list/get non-PII entries.
3. **Strict Numeric & Volumetric Bounds**:
   - `correct`, `wrong`, `skipped` must be integers >= 0 and <= 500, with `correct + wrong + skipped >= 1`.
   - `customTags` is bounded to `<= 10` items and first element (if non-empty) must be a string `<= 40` chars.
   - `readinessScore` and `avgAccuracy` in `leaderboard` are bounded `[0, 100]`, `bestGtScore` in `[0, 300]`.
4. **Immutable Ownership & Creation Timestamps**: `userId` and `createdAt` cannot be modified on update; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
5. **Path Variable Hardening**: All `{userId}`, `{attemptId}`, `{tagId}` document IDs match `^[a-zA-Z0-9_\\-]+$` and length `<= 128`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Attempt Write**: `create /users/u1/attempts/a1` with `auth: null`.
2. **Unverified Email Write**: `create /users/u1/attempts/a1` with `auth.uid == 'u1'` and `email_verified: false`.
3. **Cross-User Spoofing**: `create /users/u2/attempts/a1` with `auth.uid == 'u1'` (`userId` mismatch).
4. **Ghost / Shadow Field Injection**: `create /users/u1/attempts/a1` adding `"isAdmin": true` or `"extra": "x"`.
5. **Negative / Overflow Score Poisoning**: `create /users/u1/attempts/a1` with `correct: -5` or `correct: 999999`.
6. **Zero-Question Attempt**: `create /users/u1/attempts/a1` with `correct: 0, wrong: 0, skipped: 0`.
7. **Unbounded Tag Array DoS**: `create /users/u1/attempts/a1` with `customTags` containing 15 items (`> 10`).
8. **Non-String Tag Element**: `create /users/u1/attempts/a1` with `customTags: [12345]`.
9. **Path ID Poisoning**: `create /users/u1/attempts/bad$id!with@chars` (fails `isValidId`).
10. **Immutable `createdAt` Tampering**: `update /users/u1/attempts/a1` changing `createdAt` or `userId`.
11. **Leaderboard PII Injection / Score Spoofing**: `create /leaderboard/u1` with `email: "leak@example.com"` or `readinessScore: 150` or `bestGtScore: 500`.
12. **Client Timestamp Forgery**: `create /users/u1/attempts/a1` with client-forged past/future `createdAt` != `request.time`.
