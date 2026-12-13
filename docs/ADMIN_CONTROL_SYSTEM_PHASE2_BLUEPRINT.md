# Admin Control System — Phase 2 Permission and Workflow Blueprint

Status: design artifact only; committed to `feature/admin-control-system-foundation`. No database or application behavior changed.

## Purpose

Translate the confirmed product rules into a permission model and a safe migration order before implementing staff management, task assignment, approvals, or replacing legacy admin checks.

## Non-negotiable rules

1. The existing EduAxis Admin login remains the single permanent Owner/Super Admin.
2. The Owner is not represented as an editable staff role and cannot be removed, demoted, disabled, or have permissions reduced through ordinary application paths.
3. Custom roles are unlimited. A staff account may hold multiple roles.
4. Staff tasks can cover all modules, but task assignment grants access only to the assigned task/resource; it does not grant blanket module access.
5. Every content publication requires approval. Approval and publication are separate actions and should be performed by separately authorized capabilities.
6. Existing student accounts, published content, test attempts, purchases, payment/refund records, and current workflows must remain intact.

## Proposed permission catalogue

Use stable machine keys. UI labels may change without changing permission keys.

| Area | Permission keys | Intended scope |
|---|---|---|
| Admin workspace | `admin.access` | Enter admin workspace; does not imply every module action |
| Staff | `staff.view`, `staff.manage` | View staff; invite/activate/deactivate staff and assign roles, excluding Owner |
| Roles | `roles.view`, `roles.manage` | View roles; create/edit custom roles and grant permissions, excluding Owner protection |
| Tasks | `tasks.view`, `tasks.create`, `tasks.assign`, `tasks.update_assigned`, `tasks.close` | Task visibility and lifecycle; enforce assignee/creator/resource scope |
| Approvals | `approvals.view`, `approvals.decide` | Review submitted revisions and approve/reject with reason |
| Publishing | `content.publish` | Publish only an approved revision; never bypass approval |
| Audit | `audit.view` | Read administrative audit history |
| Government Jobs | `jobs.view`, `jobs.create`, `jobs.edit`, `jobs.submit`, `jobs.publish` | Job notices and recruitment updates |
| Current Affairs | `current_affairs.view`, `current_affairs.create`, `current_affairs.edit`, `current_affairs.submit`, `current_affairs.publish` | Daily/monthly current affairs content |
| Blogs | `blogs.view`, `blogs.create`, `blogs.edit`, `blogs.submit`, `blogs.publish` | Blog content and revisions |
| Study Materials | `materials.view`, `materials.create`, `materials.edit`, `materials.submit`, `materials.publish` | Study materials and downloads |
| Courses | `courses.view`, `courses.create`, `courses.edit`, `courses.submit`, `courses.publish` | Course content and resources |
| Mock Tests | `mock_tests.view`, `mock_tests.create`, `mock_tests.edit`, `mock_tests.submit`, `mock_tests.publish` | Test series, tests, questions, and publishing |
| Sales | `sales.view`, `sales.export` | Read sales and authorized export |
| Refunds | `refunds.view`, `refunds.review`, `refunds.process` | Refund review and payment-provider action; retain existing safeguards |
| Notifications | `notifications.view`, `notifications.create`, `notifications.send` | Draft and send notices/notifications |

This is a proposed vocabulary, not yet a database seed. Before implementation, map every existing admin page, API route, RPC, and RLS policy to its required permission and resource scope. Do not treat the list as exhaustive until that inventory is complete.

## Required content lifecycle

`draft → submitted → approved → published`

- Submitter cannot approve their own revision.
- Rejection requires a reason and returns the revision to draft/changes-requested.
- Publishing requires an approved revision and `content.publish` (plus the relevant module publish permission where applicable).
- Editing a published item creates a new revision; the currently published version remains live until the new revision is approved and published.
- Approval records identify the reviewer, revision, decision, timestamp, and reason.
- Approval must not automatically publish unless a separately reviewed policy explicitly authorizes that behavior. Current requirement is approval required before publishing.

## Task model and scope

A task should include module, action, target resource, creator, assignee(s), due date, priority, status, and timestamps. Access checks must validate both the relevant permission and the user's relationship to the task/resource. A staff member assigned a particular mock-test question task must not gain access to all mock tests or student attempts.

## Implementation sequence

1. Complete static review of the Phase 1 migration and define executable database tests.
2. Obtain an isolated development database for migration testing. No dev branch currently exists; do not create a paid Supabase branch without showing its cost and receiving explicit approval.
3. Refine and test owner protection, function grants/search paths, role CRUD, and permission checks in isolation.
4. Implement server-only staff/role management endpoints and a minimal Owner-only control panel.
5. Implement task assignment and audit events with resource-level checks.
6. Implement revision-based approval workflow for one low-risk content module first; test end-to-end before expanding.
7. Migrate each module's API routes, server actions, RLS policies, and UI checks to granular permissions. Keep legacy `profiles.role = 'admin'` compatibility until every dependent path has been migrated and verified.
8. Add automated regression tests for student flows, tests/attempts, purchases, payments, refunds, content visibility, and unauthorized staff access.
9. Preview verification and explicit Owner approval before Production rollout.

## Security review notes before migration testing

- Verify the effective owner of every SECURITY DEFINER function and ensure the owner can safely access the private schema.
- Verify schema USAGE and function EXECUTE grants explicitly; keep private RBAC tables inaccessible to anon/authenticated roles.
- Verify the public permission wrapper can only check `auth.uid()` and cannot accept another user's ID from the client.
- Test owner invariants against UPDATE/DELETE attempts on the owner row, owner profile role changes, profile deletion, and attempted role assignment/removal.
- Verify no staff role can grant itself `roles.manage`, `staff.manage`, `approvals.decide`, or `content.publish` unless the Owner explicitly assigns those permissions.
- Do not blanket-revoke existing SECURITY DEFINER functions or alter existing RLS policies without tracing their application call paths.

## Current boundary

This blueprint does not add tables, change permissions, modify code, run SQL, deploy Preview, or affect Production. The Phase 1 SQL remains unapplied pending isolated testing.
