-- Not a migration — run this manually, once, after the first real user has
-- signed up through the app. There is no self-service or UI path to the
-- admin role by design (see design.md - "Instructor role assignment").
--
-- 1. Sign up normally through /auth/signup with the account that should be admin.
-- 2. Find that user's id (Supabase Studio > Authentication > Users, or:
--      select id, email from auth.users where email = 'you@example.com';
--    ).
-- 3. Promote it:

update public.profiles set role = 'admin' where id = '<user-id-from-step-2>';
