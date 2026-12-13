# EduAxis Admin Control System — Phase 0 Audit

Audit date: 2026-12-13  
Repository: ejazahmad174-spec/eduaxis-india  
Audit branch: feature/admin-control-system-foundation  
Supabase project: eduaxis-india (ACTIVE_HEALTHY, PostgreSQL 17.11)

## Confirmed product requirements

- One owner-controlled Super Admin account.
- Custom roles and granular permissions.
- One staff member may hold multiple roles.
- Work assignment across all EduAxis modules.
- Review/approval required before publishing.
- Approval and publish are separate permissions.
- Production remains unchanged; all application work is preview-first.

## Existing application findings

1. The current admin identity model is based on `public.profiles.role`, constrained to `student` or `admin`.
2. Current profile counts are 42 students and 1 admin. No personal profile identifiers are recorded in this audit.
3. The admin dashboard, admin login, Mock Tests admin page, and the inspected Sales/Refund API routes authorize access by checking `profiles.role = 'admin'`.
4. The current `public.is_admin()` function is SECURITY DEFINER and returns true when the authenticated user's profile role is `admin`.
5. The admin sidebar currently links to existing modules: Sales, Refunds, Notifications, Study Materials, Government Jobs & Updates, Courses, Current Affairs, Mock Tests, Author Management, and Blogs.
6. The Mock Tests admin page uses a hardcoded `MOCK_TEST_SERIES_ADMIN_OPTIONS` import and writes test records to the existing `mock_tests` table. Questions are stored in `mock_test_questions`.
7. Existing content modules already have separate tables and draft/published or review-oriented status fields. They should be integrated incrementally rather than replaced.
8. The public schema currently has 43 tables and 83 RLS policies. All listed public tables have RLS enabled.

## Security findings requiring careful remediation

1. The profile role constraint only permits `student` and `admin`. Custom staff roles should therefore live in separate RBAC tables, not be encoded directly into `profiles.role`.
2. The existing `guard_profile_role_update()` trigger allows any caller whose profile role is `admin` to change profile roles. This is not sufficient for the requested owner-only Super Admin protection.
3. Several admin UI/API entry points and RLS policies use the broad legacy `is_admin()` check. These must be migrated to permission-aware checks in a staged, compatibility-preserving way.
4. Supabase Security Advisors reported six RLS-enabled tables with no policies. These may be intentionally service-role-only; inspect their access paths before changing anything.
5. Supabase Security Advisors reported exposed SECURITY DEFINER functions callable by anon/authenticated roles, including `is_admin()` and existing application RPCs. Review grants and intended invocation paths individually; do not blanket-revoke functions that application workflows depend on.

## Existing academic data to preserve

- `mock_tests`: 29 rows observed.
- `mock_test_questions`: 1,280 rows observed.
- `mock_test_attempts`: 75 rows observed.
- `mock_test_answers`: 4,169 rows observed.
- Existing purchase/payment/refund tables are linked to mock tests and must remain intact.

Counts are audit-time observations and may change.

## Recommended target architecture

### Identity and owner protection
- Keep `profiles.role` as the existing student/legacy-admin compatibility field during migration.
- Add a separate admin membership model for staff accounts.
- Establish a single immutable owner identity in a protected, non-public schema/table.
- Bootstrap the existing sole admin account as the initial owner only after validating the account identity with the owner.
- Prevent ordinary staff/admin accounts from changing owner membership, roles, or permissions.

### Dynamic RBAC
- `admin_roles`
- `admin_permissions`
- `admin_role_permissions`
- `admin_user_roles`
- Optional resource/module scopes for limiting access to assigned areas or records.

### Work assignment and approvals
- `admin_tasks`
- `admin_task_assignments`
- `admin_task_comments`
- `admin_task_attachments`
- `admin_approval_requests`
- `admin_approval_actions`
- `admin_activity_logs`
- Version/revision records for content that can already be published.

### Authorization model
- Central server-side permission checks.
- RLS policies for data access.
- No authorization decisions based on user-editable metadata.
- No service-role key in browser code.
- Approval and publication are distinct actions.
- Task assignment does not grant unrestricted access to an entire module.
- Preserve existing student access, attempts, purchases, payments, refunds, and published content.

## Phase 0 conclusion

The current platform has a legacy binary admin model, not a dynamic RBAC system. A compatibility layer is required before broad admin-page and RLS migration. The first implementation milestone should be the protected owner identity plus the RBAC schema and server-side authorization foundation. Do not apply schema changes to the live Supabase project until the migration has been tested in an isolated development database/branch and a rollback plan is reviewed.

## Change control

This audit document is committed on the feature branch only. No Production deployment, live database schema change, role change, or data mutation was performed as part of Phase 0.
