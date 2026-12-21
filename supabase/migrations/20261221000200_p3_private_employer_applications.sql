-- P3: prevent employer clients from selecting raw application rows.
-- Employers must use public.employer_applications(), which delegates to the
-- SECURITY DEFINER function app_private.employer_applications() and scopes by auth.uid().
drop policy if exists "candidate employer admin view applications" on public.applications;
drop policy if exists "candidate or admin view applications" on public.applications;
create policy "candidate or admin view applications"
on public.applications for select to authenticated
using (candidate_id=auth.uid() or app_private.is_admin());

revoke select on public.applications from anon, authenticated;
grant select on public.applications to authenticated;
-- RLS restricts direct rows to the applicant or administrator; employer RPC is
-- the only employer listing path and intentionally returns a reduced column set.
