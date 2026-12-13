-- Visitors who are not signed in have no reason to call this helper.
revoke all on function public.my_couple_id() from public, anon;
grant execute on function public.my_couple_id() to authenticated;
