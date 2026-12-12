# githubBob Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity**: Every user-authored record (`Repository.ownerId`, `RepoComment.authorId`, `RepoIssue.authorId`, `RepoPullRequest.authorId`, `RepoCommit.authorId`, `Follow.followerId`, `RepoInteraction.userId`, `Notification.actorId`, `ActivityEvent.actorId`) must strictly equal `request.auth.uid` on creation and remain immutable on updates.
2. **PII Isolation**: User emails and private editor preferences reside strictly in `/users/{userId}/private/{docId}`, readable and writable only by `request.auth.uid == userId` or verified admin. Public profiles at `/users/{userId}` contain zero PII.
3. **Privilege Escalation Prevention**: Users cannot assign themselves `role: "admin"` on creation or mutate `role` on update. Repository collaborators (`/repos/{repoId}/members/{memberId}`) can only be managed by the repository owner or admin.
4. **Master Gate & Visibility Enforcement**: Private repositories and all of their subcollections (`files`, `commits`, `issues`, `pullRequests`, `comments`, `interactions`, `members`) are inaccessible (`PERMISSION_DENIED`) to non-owners/non-members.
5. **Terminal State Locking**: Once a Pull Request transitions to `merged` or `closed`, non-admins cannot reopen or alter its outcome fields.
6. **Temporal Integrity & Bounded Payloads**: All `createdAt` fields must equal `request.time` and remain immutable; all `updatedAt` fields must equal `request.time`; all string and list fields have strict `.size()` bounds.

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: `POST /users/{uid}` with `{ role: "admin", ... }` -> DENIED.
2. **Shadow Ghost Field Injection**: `POST /repos/{repoId}` with `{ isVerified: true, ... }` -> DENIED (`hasOnly` check).
3. **Spoofed Repo Owner**: `POST /repos/{repoId}` with `{ ownerId: "victim_uid", ... }` -> DENIED.
4. **Private Repo Enumeration (`list`)**: `LIST /repos` without filtering to public or owned docs -> DENIED.
5. **Private Subcollection Read**: `GET /repos/{privateRepoId}/files/{fileId}` by non-member -> DENIED.
6. **PII Leak Attempt**: `GET /users/{otherUid}/private/info` by authenticated attacker -> DENIED.
7. **ID Poisoning**: `PUT /repos/${'a'.repeat(500)}` -> DENIED (`isValidId` max 128 chars).
8. **Counter Manipulation Without Interaction**: `PATCH /repos/{repoId}` incrementing `starsCount` by 999 -> DENIED (`+1` / `-1` + `existsAfter`).
9. **Immutable `createdAt` Tampering**: `PATCH /repos/{repoId}` altering `createdAt` -> DENIED.
10. **Client-Spoofed Timestamp**: `POST /repos/{repoId}/issues/{id}` with `createdAt: "2020-01-01"` -> DENIED (`request.time`).
11. **Merged PR Tampering**: `PATCH /repos/{repoId}/pullRequests/{mergedPrId}` changing `status` back to `open` -> DENIED.
12. **Cross-User Notification Read**: `GET /notifications/{notifId}` where `recipientId != request.auth.uid` -> DENIED.
