# Security Specification — Vaibhav Chourasiya Portfolio

## 1. Data Invariants
1. **Default Deny**: Any path not explicitly matched is denied for all reads and writes.
2. **PII Isolation (`contact_messages`)**: Public visitors can only `create` a contact inquiry with initial `status == "New"` and strict server timestamp `request.time`. Only a verified Admin (`email_verified == true` and matching bootstrapped admin email or `/admins/{uid}`) may `get`, `list`, `update`, or `delete` inquiries.
3. **Immutable Audit Fields**: `contact_messages.createdAt`, `senderName`, `senderEmail`, `inquiryType`, and `message` cannot be altered on update; admins may only update `status` and `updatedAt`. `projects.createdAt` is immutable on update.
4. **Atomic Download Counter (`site_settings/general`)**: Unauthenticated visitors may increment `resumeDownloadsCount` strictly by `+1` and cannot modify any other field (`affectedKeys().hasOnly(['resumeDownloadsCount'])`).
5. **Admin-Only CMS Writes**: Creating, editing, or deleting `projects` and modifying `site_settings` configuration fields require verified Admin identity.
6. **Path & Volume Guarding**: All single-document operations enforce `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars), every string enforces `.size()` upper/lower bounds, and every array enforces `.size() <= MAX`.

## 2. The "Dirty Dozen" Malicious Payloads (Must Return PERMISSION_DENIED)
1. **Unverified Admin Email Spoof**: Auth token has `email: "vaibhavchourasiya1999@gmail.com"` with `email_verified: false` attempting `PUT /projects/buildcore-cms`.
2. **PII Blanket Read**: Non-admin authenticated user attempting `GET /contact_messages/msg-1` or `LIST /contact_messages`.
3. **Contact Shadow Field Injection**: Anonymous visitor creating `/contact_messages/msg-1` with extra ghost field `isVerified: true` or `adminNotes: "hacked"`.
4. **Contact Initial Status Tampering**: Visitor creating `/contact_messages/msg-1` with `status: "Closed"` instead of `"New"`.
5. **Client Timestamp Forgery**: Visitor creating `/contact_messages/msg-1` with backdated client `createdAt` instead of `request.time`.
6. **Resume Counter Inflation**: Visitor updating `/site_settings/general` setting `resumeDownloadsCount` to `existing + 1000` instead of `existing + 1`.
7. **Resume URL Hijacking via Public Update**: Visitor updating `/site_settings/general` attempting to change both `resumeDownloadsCount` and `resumeDownloadUrl`.
8. **Project ID Poisoning**: Admin attempting `create` on `/projects/../../../etc` or a 300-character document ID.
9. **Unbounded Array Resource Exhaustion**: Admin attempting `create` on `/projects/p1` with 25 items in `techStack` (limit 20).
10. **Project Shadow Field Injection**: Admin creating `/projects/p1` with unknown field `arbitraryPayload: "boom"`.
11. **Draft Project Leakage**: Anonymous visitor attempting `GET /projects/draft-1` where `isPublished == false`.
12. **Self-Assigned Admin Escalation**: Authenticated non-admin attempting `CREATE /admins/{uid}` with `{ email: "attacker@example.com", role: "admin" }`.
