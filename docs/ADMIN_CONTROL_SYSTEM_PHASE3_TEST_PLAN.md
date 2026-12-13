# Admin Control System — Phase 3 Isolated Test Plan

Status: test plan prepared only. No SQL has been executed and no Supabase database has been changed.

## Environment gate

- Target must be a disposable/isolated Supabase development branch or project.
- Do not run this plan against Production.
- Current Supabase project has no development branch. Creating one can incur hourly compute and other usage charges.
- Before creating a branch, obtain its current quoted cost, show it to the Owner, and wait for explicit cost approval.
- Confirm that the test branch has completed all existing migrations and is healthy before applying the RBAC foundation migration.

## Migration review adjustment

The Phase 1 migration was tightened after static review. The owner-profile trigger now blocks:
- Changing the Owner profile role.
- Changing the Owner profile ID.
- Deleting the Owner profile.

This closes a gap in the original role-only trigger. The owner record itself also has an UPDATE/DELETE guard and a restrictive FK from `auth.users`.

## Test groups

### A. Migration and bootstrap
1. Apply the migration once on the isolated database.
2. Confirm the private schema exists and is not exposed through the Supabase Data API.
3. Confirm exactly one owner row exists and points to the confirmed Owner account.
4. Confirm the migration fails closed if the bootstrap account is absent/not an admin or conflicts with a pre-existing different owner. Use a disposable reset database for negative bootstrap tests.
5. Re-run behavior must be reviewed deliberately; do not assume the bootstrap block is safe to rerun after manual owner changes.

### B. Owner invariants
Using an isolated test database and controlled SQL sessions:
1. Attempt UPDATE of the owner row; expect rejection.
2. Attempt DELETE of the owner row; expect rejection.
3. Attempt to change the Owner profile role; expect rejection.
4. Attempt to change the Owner profile ID; expect rejection.
5. Attempt to delete the Owner profile; expect rejection.
6. Confirm ordinary profile updates that do not change ID/role still work.
7. Confirm non-owner profile role changes follow the existing legacy guard behavior until that guard is deliberately migrated.
8. Verify auth-user deletion is blocked by the owner FK.

### C. Permission predicate
1. Owner returns true for a seeded permission and for a not-yet-seeded permission (owner wildcard behavior).
2. A user with no assigned role returns false.
3. A user assigned a role with a permission returns true for that permission only.
4. A user without that permission returns false.
5. A user holding multiple roles receives the union of those role permissions.
6. An unauthenticated caller receives false from the public wrapper.
7. A normal authenticated caller cannot pass another user's ID because the public wrapper accepts only a permission key and obtains identity from `auth.uid()`.

### D. Privilege and function security
1. Inspect schema privileges for `private` and ensure anon/authenticated have no USAGE.
2. Inspect table privileges and ensure anon/authenticated cannot read/write private RBAC tables.
3. Inspect EXECUTE privileges for all private helper/trigger functions and the public wrapper.
4. Verify the SECURITY DEFINER wrapper is owned by a trusted database role, has a fixed safe search_path, and can execute the private helper.
5. Confirm service-role and migration-owner access is intentional; do not expose service credentials to browser code.
6. Re-run Supabase Security Advisors and compare new findings with the baseline.

### E. Compatibility and regression
1. Existing Owner login still enters the current Admin dashboard.
2. Existing legacy admin checks remain functional while no route has been migrated.
3. Student login, profile, dashboard, and navigation remain unchanged.
4. Existing published content remains visible according to current rules.
5. Existing mock tests, questions, attempts, and answers remain unchanged.
6. Purchase, payment webhook, refund review, and refund processing flows remain unchanged.
7. Confirm no migration has altered or deleted existing rows in application tables.

## Suggested read-only verification queries

Run only after migration on the isolated test database:

```sql
SELECT n.nspname, c.relname, c.relkind
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'private'
ORDER BY c.relname;

SELECT singleton, user_id, created_at
FROM private.platform_owner;

SELECT has_schema_privilege('anon', 'private', 'USAGE') AS anon_private_usage,
       has_schema_privilege('authenticated', 'private', 'USAGE') AS authenticated_private_usage;

SELECT routine_schema, routine_name, security_type
FROM information_schema.routines
WHERE routine_schema IN ('private', 'public')
  AND routine_name IN ('has_admin_permission', 'guard_platform_owner', 'guard_owner_profile_role')
ORDER BY routine_schema, routine_name;

SELECT grantee, routine_schema, routine_name, privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema IN ('private', 'public')
  AND routine_name IN ('has_admin_permission', 'guard_platform_owner', 'guard_owner_profile_role')
ORDER BY routine_schema, routine_name, grantee;
```

These queries are diagnostic only. Positive and negative authorization tests require authenticated sessions representing Owner, assigned staff, unassigned staff, and anonymous users; a service-role SQL session alone cannot prove client-role isolation.

## Exit criteria

Do not proceed to Staff Management UI or permission-aware route migration until:
- All migration/bootstrap tests pass.
- All owner invariant tests pass.
- Permission tests pass for Owner, staff with permissions, staff without permissions, and anonymous access.
- Function/schema grants are reviewed.
- Student, mock-test, purchase, payment, and refund regression tests pass.
- The test results and rollback approach are recorded.

## Current status and next action

The migration remains committed on the feature branch and unapplied. The next operational requirement is an isolated database. No branch or project should be created until its cost is disclosed and explicitly approved by the Owner.
