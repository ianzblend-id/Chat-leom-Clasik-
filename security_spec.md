# Security Specification — TelePesan Firestore Rules

## 1. Data Invariants
1. **Identity Integrity**: Every `/users/{userId}` document `uid` field must match `request.auth.uid` on creation and remain immutable. Every message `senderId` must match `request.auth.uid` on creation and remain immutable.
2. **PII Isolation**: Sensitive fields (`email`, `phone`) live exclusively in `/users/{userId}/private/info` and are readable/writable solely by `userId` (`isOwner(userId)`). Public profiles in `/users/{userId}` contain zero PII.
3. **Participant Containment**: A `/chats/{chatId}` document may contain at most 2 participant UIDs (`participantIds.size() <= 2`). Only users in `participantIds` may read, list, or update the chat, and only participants verified via `get(/databases/$(database)/documents/chats/$(chatId))` may access `/chats/{chatId}/messages/{messageId}`.
4. **Atomic Message Delivery**: Creating a message in `/chats/{chatId}/messages/{messageId}` requires an atomic batch update on the parent `/chats/{chatId}` (`getAfter(...).data.updatedAt == request.time`).
5. **Read Receipt State Machine**: A message starts with `status == 'sent'` (or `'read'` only in a `saved` chat) and may only be transitioned to `'read'` by the non-sender recipient via `affectedKeys().hasOnly(['status'])`. Once `'read'`, it cannot revert.
6. **Temporal Integrity & Bounded Sizes**: All `createdAt`, `updatedAt`, and `lastMessageAt` timestamps must equal `request.time`. All IDs match `^[a-zA-Z0-9_\-]+$` and every string and array has explicit `.size()` bounds.

## 2. The "Dirty Dozen" Adversarial Payloads
1. Unauthenticated read/write to `/users/uid1`. -> Expected: `PERMISSION_DENIED`
2. Unverified email user writing a message to `/chats/c1/messages/m1`. -> Expected: `PERMISSION_DENIED`
3. User A attempting `get` on `/users/userB/private/info` (PII leak). -> Expected: `PERMISSION_DENIED`
4. User A creating `/users/userB` with `uid: "userB"` (Identity spoofing). -> Expected: `PERMISSION_DENIED`
5. Shadow field injection: updating `/users/userA` with `{ displayName: "Budi", isAdmin: true }`. -> Expected: `PERMISSION_DENIED`
6. User C (non-participant) reading or listing `/chats/userA_userB/messages`. -> Expected: `PERMISSION_DENIED`
7. Client-forged timestamp: creating a message with `createdAt: Timestamp(2020-01-01)`. -> Expected: `PERMISSION_DENIED`
8. Spoofing `senderId`: User A creating a message with `senderId: "userB"`. -> Expected: `PERMISSION_DENIED`
9. Sender marking their own message as `'read'` directly in a direct chat (`senderId == request.auth.uid`). -> Expected: `PERMISSION_DENIED`
10. Reverting a `'read'` message back to `'sent'`. -> Expected: `PERMISSION_DENIED`
11. Resource poisoning: creating a message with a 10,000-character `text` or 500-character document ID. -> Expected: `PERMISSION_DENIED`
12. Unbounded `participantIds` list with 5 UIDs on `/chats/c1`. -> Expected: `PERMISSION_DENIED`
