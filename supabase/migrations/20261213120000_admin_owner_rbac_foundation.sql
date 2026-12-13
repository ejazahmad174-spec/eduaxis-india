-- EduAxis India: protected platform owner and dynamic RBAC foundation.
-- Prepared on feature/admin-control-system-foundation.
-- This migration is NOT applied to any Supabase database by this commit.

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS private.platform_owner (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Bootstrap only the currently confirmed EduAxis Admin login.
-- The migration fails closed unless this exact account still exists and is still admin.
DO $bootstrap$
DECLARE
  v_owner_id uuid := '19cabef1-6da4-4284-b021-c3be7565b28a';
  v_role text;
BEGIN
  SELECT role INTO v_role FROM public.profiles WHERE id = v_owner_id;
  IF v_role IS DISTINCT FROM 'admin' THEN
    RAISE EXCEPTION 'Owner bootstrap stopped: confirmed owner account is not an admin profile.';
  END IF;

  IF EXISTS (SELECT 1 FROM private.platform_owner WHERE user_id <> v_owner_id) THEN
    RAISE EXCEPTION 'Owner bootstrap stopped: a different platform owner is already configured.';
  END IF;

  INSERT INTO private.platform_owner (singleton, user_id)
  VALUES (true, v_owner_id)
  ON CONFLICT (singleton) DO NOTHING;

  IF NOT EXISTS (
    SELECT 1 FROM private.platform_owner
    WHERE singleton = true AND user_id = v_owner_id
  ) THEN
    RAISE EXCEPTION 'Owner bootstrap stopped: owner identity conflict.';
  END IF;
END;
$bootstrap$;

CREATE TABLE IF NOT EXISTS private.admin_permissions (
  permission_key text PRIMARY KEY,
  module_key text NOT NULL,
  action_key text NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (module_key, action_key)
);

CREATE TABLE IF NOT EXISTS private.admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  role_key text NOT NULL UNIQUE,
  display_name text NOT NULL,
  description text,
  is_system boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS private.admin_role_permissions (
  role_id uuid NOT NULL REFERENCES private.admin_roles(id) ON DELETE CASCADE,
  permission_key text NOT NULL REFERENCES private.admin_permissions(permission_key) ON DELETE CASCADE,
  granted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_key)
);

CREATE TABLE IF NOT EXISTS private.admin_user_roles (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role_id uuid NOT NULL REFERENCES private.admin_roles(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE INDEX IF NOT EXISTS admin_user_roles_user_id_idx
  ON private.admin_user_roles(user_id);
CREATE INDEX IF NOT EXISTS admin_role_permissions_permission_idx
  ON private.admin_role_permissions(permission_key);

-- Owner identity is immutable through ordinary SQL paths and client roles.
CREATE OR REPLACE FUNCTION private.guard_platform_owner()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
BEGIN
  RAISE EXCEPTION 'The EduAxis platform owner identity is immutable.';
END;
$function$;

REVOKE ALL ON FUNCTION private.guard_platform_owner() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS platform_owner_immutable ON private.platform_owner;
CREATE TRIGGER platform_owner_immutable
  BEFORE UPDATE OR DELETE ON private.platform_owner
  FOR EACH ROW EXECUTE FUNCTION private.guard_platform_owner();

-- Protect the owner profile from legacy role changes, identity changes, and deletion.
CREATE OR REPLACE FUNCTION private.guard_owner_profile_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
BEGIN
  IF EXISTS (
    SELECT 1 FROM private.platform_owner po
    WHERE po.user_id = OLD.id
  ) THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'The Super Admin owner profile cannot be deleted.';
    END IF;

    IF NEW.id IS DISTINCT FROM OLD.id OR NEW.role IS DISTINCT FROM OLD.role THEN
      RAISE EXCEPTION 'The Super Admin owner identity and role cannot be changed.';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION private.guard_owner_profile_role() FROM PUBLIC, anon, authenticated;
DROP TRIGGER IF EXISTS protect_platform_owner_profile_role ON public.profiles;
CREATE TRIGGER protect_platform_owner_profile_role
  BEFORE UPDATE OF id, role OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.guard_owner_profile_role();

-- Server-side permission predicate. The owner always has every permission.
CREATE OR REPLACE FUNCTION private.has_admin_permission(
  p_user_id uuid,
  p_permission_key text
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, private
AS $function$
  SELECT
    EXISTS (
      SELECT 1 FROM private.platform_owner po
      WHERE po.singleton = true AND po.user_id = p_user_id
    )
    OR EXISTS (
      SELECT 1
      FROM private.admin_user_roles ur
      JOIN private.admin_role_permissions rp ON rp.role_id = ur.role_id
      WHERE ur.user_id = p_user_id
        AND rp.permission_key = p_permission_key
    );
$function$;

REVOKE ALL ON FUNCTION private.has_admin_permission(uuid, text) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.has_admin_permission(p_permission_key text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, private, auth
AS $function$
  SELECT auth.uid() IS NOT NULL
     AND private.has_admin_permission(auth.uid(), p_permission_key);
$function$;

REVOKE ALL ON FUNCTION public.has_admin_permission(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_admin_permission(text) TO authenticated;

-- Seed a deliberately small, generic permission vocabulary. Module-specific
-- permissions can be added as the corresponding admin workflows are migrated.
INSERT INTO private.admin_permissions (permission_key, module_key, action_key, description)
VALUES
  ('admin.access', 'admin', 'access', 'Access the administration workspace'),
  ('staff.view', 'staff', 'view', 'View staff accounts and roles'),
  ('staff.manage', 'staff', 'manage', 'Create and manage staff roles and assignments'),
  ('roles.manage', 'roles', 'manage', 'Create custom roles and configure permissions'),
  ('tasks.view', 'tasks', 'view', 'View assigned and permitted tasks'),
  ('tasks.assign', 'tasks', 'assign', 'Assign work across EduAxis modules'),
  ('approvals.view', 'approvals', 'view', 'View content approval requests'),
  ('approvals.decide', 'approvals', 'decide', 'Approve or reject submitted content'),
  ('content.publish', 'content', 'publish', 'Publish approved content'),
  ('audit.view', 'audit', 'view', 'View administrative activity history')
ON CONFLICT (permission_key) DO NOTHING;

-- No client table grants are issued. These tables remain in the non-exposed
-- private schema and are accessed only through reviewed server-side functions.
