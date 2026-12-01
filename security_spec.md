# Player One — Firestore Security Specification (Phase 0 Security TDD)

## 1. Data Invariants
1. **Default Deny**: All unmatched paths deny read and write (`match /{document=**} { allow read, write: if false; }`).
2. **Zero PII & Verified Identity**: `/users/{userId}` stores only public character customization and handle metadata (zero email, phone, address). All writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Path Variable Hardening**: Every single-doc `get`, `create`, `update`, `delete` enforces `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `1..128` chars).
4. **Master Gate Relational Sync**: `/social_rooms/{roomId}/occupants/{userId}` and `/social_rooms/{roomId}/messages/{messageId}` require the parent `/social_rooms/{roomId}` document to exist via `exists()` on create, and `roomId` in the document must match the path variable.
5. **Atomic Counters**: `/published_games/{gameId}/likes/{likeUserId}` and `/comments/{commentId}` enforce atomic parent counter sync via `existsAfter()` / `getAfter()`.
6. **Terminal State Locking on Invites**: `/invites/{inviteId}` starts with `status == 'pending'`. Only the recipient (`existing().toUid == request.auth.uid`) can transition `pending -> accepted` or `pending -> declined`. Once `accepted` or `declined`, no further updates are allowed.
7. **Secure List Queries**: Every `allow list` validates `resource.data` directly (zero `get()` or `exists()` calls inside `allow list`). Invites can only be listed where `resource.data.toUid == request.auth.uid || resource.data.fromUid == request.auth.uid`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Be Rejected)
1. **Shadow Field Injection on UserProfile**: `{ uid, displayName, handle, ..., isAdmin: true }` -> Blocked by `data.keys().hasOnly(...)`.
2. **Unverified Email Write**: Authenticated user with `email_verified: false` creating a room -> Blocked by `isVerifiedUser()`.
3. **Identity Spoofing on RoomOccupant**: User A writing `/social_rooms/plaza/occupants/userB` -> Blocked by `userId == request.auth.uid && data.uid == request.auth.uid`.
4. **Coordinate Poisoning on RoomOccupant**: Sending `x: 999999` or `x: "hack"` -> Blocked by `data.x is number && data.x >= -24 && data.x <= 24`.
5. **Orphan RoomMessage**: Creating a message in `/social_rooms/nonexistent/messages/m1` -> Blocked by Master Gate `exists(/databases/.../social_rooms/$(roomId))`.
6. **Client Timestamp Forgery**: Creating a `RoomMessage` with `createdAt` != `request.time` -> Blocked by `incoming().createdAt == request.time`.
7. **Invite Terminal State Re-opening**: Updating an `accepted` invite back to `pending` -> Blocked by `existing().status == 'pending'`.
8. **Sender Self-Accepting Invite**: `fromUid` updating `status` to `accepted` -> Blocked by `existing().toUid == request.auth.uid`.
9. **Invite Scraping List Query**: Unfiltered `list` on `/invites` by third party -> Blocked by `allow list: if isSignedIn() && (resource.data.toUid == request.auth.uid || resource.data.fromUid == request.auth.uid)`.
10. **ID Poisoning**: Document ID containing `../` or 500 chars -> Blocked by `isValidId()`.
11. **Value Poisoning on Avatar Enum**: Setting `avatarBody: "admin_mesh"` -> Blocked by `isValidAvatarBody(data.avatarBody)`.
12. **Unsynced Like Increment**: Creating `/published_games/{id}/likes/{uid}` without incrementing `likesCount` in the same batch -> Blocked by `getAfter(...)`.
