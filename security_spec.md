# Touzani Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and `/users/{userId}/tasks/{taskId}` belongs strictly to the verified authenticated user matching `userId == request.auth.uid`.
2. Unauthenticated users and other authenticated users cannot read, list, create, update, or delete another user's workspace or tasks.
3. No shadow/ghost fields may be written on create or update (`hasOnly`).
4. `ownerId` and `createdAt` are immutable after creation; `createdAt` and `updatedAt` must equal `request.time`.
5. `done` must always stay consistent with `status` (`(status == 'done') == done`).
6. Document IDs must match `^[a-zA-Z0-9_\-]+$` with length <= 128.
7. Every string and list enforces strict upper size bounds to prevent denial-of-wallet resource poisoning.
8. Zero PII fields (`email`, `phone`, `address`) are stored in Firestore documents.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read** of `/users/u1/tasks/t1`.
2. **Cross-user read** of `/users/u2/tasks/t1` while authenticated as `u1`.
3. **Cross-user list** of `/users/u2/tasks` while authenticated as `u1`.
4. **Identity spoofing create**: `u1` creates `/users/u1/tasks/t1` with `ownerId: "u2"`.
5. **Shadow field create**: `u1` creates task with extra field `isAdmin: true`.
6. **Unverified email write**: `u1` with `email_verified: false` attempts to create a task.
7. **Status/done desync**: `u1` creates task with `status: "done", done: false`.
8. **ID poisoning**: `u1` creates task with 200-char ID or invalid characters `bad$id`.
9. **Oversized string poisoning**: `u1` creates task with `text` length > 500 or `notes` length > 4000.
10. **Unbounded array poisoning**: `u1` creates task with 35 items in `subtasks`.
11. **Immutable field tampering**: `u1` updates `ownerId` or `createdAt` on an existing task.
12. **Client timestamp spoofing**: `u1` creates or updates a task with a hardcoded past timestamp instead of `request.time`.
