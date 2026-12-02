# Public Free Content and Secure Paid Access

## Supabase Auth setup required for guest mock-test attempts

The application uses Supabase Anonymous Sign-Ins only when a visitor starts a free mock test. Published test instructions and the test catalogue remain public.

Before enabling this in production:

1. In Supabase Dashboard, open **Authentication → Settings** and enable **Allow anonymous sign-ins**.
2. Configure Auth CAPTCHA protection with Cloudflare Turnstile. Use the matching Turnstile secret in Supabase Auth.
3. Add the Turnstile **site key** to Vercel as `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. It is a public site key, not a secret. Start with the Preview environment and verify the preview widget before adding it to Production.
4. Verify a free test can be started with no existing account and that the CAPTCHA is required. Verify paid checkout returns HTTP 403 for an anonymous session.
5. Keep the Supabase anonymous-sign-in rate limit enabled and review Auth users for anonymous account abuse.

At the time of this review, `NEXT_PUBLIC_TURNSTILE_SITE_KEY` was not present in the Vercel project environment. Add the site key before testing guest test starts. If the site key or Auth configuration is missing, the free-test start flow fails closed rather than creating an unprotected guest identity.

## Existing email/password Auth form compatibility

The shared `components/auth/AuthTurnstile.tsx` widget is used by student, author, and administrator sign-in; student and author registration; and student password recovery. When `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is configured, these forms require a completed Turnstile token and pass it to the matching Supabase Auth operation. The widget is not rendered when the public site key is absent.

**Important rollout constraint:** the Vercel Preview and Production environments currently share `NEXT_PUBLIC_SUPABASE_URL`, so they use the same Supabase Auth project. Supabase Auth CAPTCHA configuration is project-wide, not Preview-only. Do not enable CAPTCHA in Supabase until the updated auth forms are deployed to Production and `NEXT_PUBLIC_TURNSTILE_SITE_KEY` is configured for the Production deployment. Otherwise existing live login, registration, or password-recovery requests may be rejected for missing CAPTCHA tokens.

Safe rollout sequence:

1. Add the site key to Vercel **Preview** only and test the widget plus the existing login/registration flows on Preview.
2. Review and merge the code change; allow Vercel to deploy the updated auth forms to Production.
3. Add the site key to Vercel **Production** and redeploy Production so the live forms render Turnstile.
4. Confirm the Turnstile widget's allowed hostnames include `eduaxisindia.com`, `www.eduaxisindia.com`, and the exact hostname of the Preview deployment being tested.
5. Only then configure the Turnstile secret and enable Supabase Auth CAPTCHA. Immediately test student login, student signup, author login/signup, admin login, password recovery, and guest free-test start.

Do not use the Turnstile secret in Vercel client-side variables. Only the public site key belongs in `NEXT_PUBLIC_TURNSTILE_SITE_KEY`; the secret belongs in Supabase Auth CAPTCHA settings.

## Guest session limitations

A guest account is temporary and tied to the current browser session. If the visitor signs out, clears browser data, or switches devices, the guest account and its test history cannot be recovered. This change does not merge guest attempts into an existing permanent student account.

## Free course database policy

Migration `20261202145000_public_free_course_content.sql` adds public SELECT access for published lessons and resources when the parent course is explicitly marked free or has a zero price. Existing paid-course preview and enrollment policies remain in place.

Apply this migration to the Supabase database as part of the reviewed deployment. It is intentionally not applied directly to production by this code change.

## Paid access enforcement

The mock-test, study-material, and course order/verification APIs reject anonymous users. Paid course resource downloads require a permanent account and active enrollment unless the parent course is free. Premium study-material files remain in the private storage bucket and are served through purchase-verified, short-lived signed URLs.

## Existing Supabase security-advisor findings reviewed

- **Leaked password protection is disabled.** Enable it under Supabase Auth password security settings before production rollout.
- The advisor reports exposed `SECURITY DEFINER` functions. The inspected admin test-create/delete functions check the caller's `profiles.role = 'admin'`; answer-save/start/submit functions check `auth.uid()` and attempt ownership. These checks should remain in place.
- `public.handle_new_user()` is a trigger-only profile creation function. The included migration revokes direct `EXECUTE` from client roles while the existing auth.users trigger remains.
- `public.is_admin()` is callable by client roles because RLS policies use it; it returns only whether the current caller is an admin. Do not use client-editable user metadata for role authorization.
- Six refund/admin ledger tables have RLS enabled without client policies. They are intentionally service-role-only; keep service-role keys server-side.

Re-run Supabase Security Advisors after the migration is applied and review any new findings.
