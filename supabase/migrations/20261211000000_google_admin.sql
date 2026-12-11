-- Admin sign-in is now Google only, for two accounts. Keep this list in sync
-- with ADMIN_EMAILS in src/lib/admin.ts.
create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(
    lower(auth.jwt() ->> 'email') = any (array['revital.halevi@gmail.com', 'rowan.kendal@gmail.com'])
    and (auth.jwt() -> 'app_metadata' ->> 'provider') = 'google'
    and coalesce((auth.jwt() -> 'user_metadata' ->> 'email_verified')::boolean, false),
    false
  );
$$;
