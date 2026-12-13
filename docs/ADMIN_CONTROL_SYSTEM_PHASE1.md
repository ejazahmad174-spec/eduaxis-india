# Admin Control System — Phase 1 Foundation

Status: prepared on `feature/admin-control-system-foundation`; not applied to Supabase.

## Owner confirmation and bootstrap
The user confirmed that the existing EduAxis Admin login is the permanent Super Admin / Owner account. At preparation time the production profile query returned exactly one `profiles.role = 'admin'` row. The migration pins that confirmed account UUID and fails closed if the profile is no longer an admin or a conflicting owner exists.

## What this migration establishes
- A non-API-exposed `private` schema.
- A single-row immutable platform owner record.
- Protection against changing the owner's legacy `profiles.role`.
- Custom role, permission, role-permission, and user-role tables.
- A permission predicate that grants the owner all permissions.
- A narrow authenticated RPC wrapper for server-side permission checks.
- A small starter permission vocabulary for administration, staff, roles, tasks, approvals, publishing, and audit access.

## Important compatibility boundary
The legacy `profiles.role = 'admin'` checks remain in place for now so existing admin pages and APIs are not accidentally locked out. This is a foundation, not the completed RBAC cutover. Each route, page, and RLS policy must be migrated and tested in later steps before legacy admin checks are retired.

## Security and rollout constraints
- This file is not applied to Production or any Supabase branch.
- No client grants are issued on private RBAC tables.
- The service-role key must remain server-side.
- The permission wrapper is a database predicate, not a substitute for route-level authorization and resource scoping.
- Before applying, test on an isolated development database, inspect grants and function behavior, and prepare rollback/recovery steps.
- Next migrations should add controlled role-management functions, task assignment, approval requests/actions, audit events, and then incrementally convert admin routes to permission checks.
