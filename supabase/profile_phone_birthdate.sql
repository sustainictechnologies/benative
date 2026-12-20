-- Mobile number and birthdate on the profile page (My Profile)
--
-- phone:      the number with its country code, digits only after "+", e.g. +919876543210
-- birth_date: the birthdate, e.g. 1992-08-14
-- Both are optional. As with the name and photo, only the person themselves and admins can read them
-- (the profiles rules already say so); visitors can't.
--
-- Run once in Supabase → SQL Editor BEFORE the code that shows these fields goes live: until these
-- columns exist, the profile page could not load or save the name either.

begin;

alter table public.profiles
  add column if not exists phone      text,
  add column if not exists birth_date date;

-- People may change these two on their own profile, as they may their name and photo
grant update (phone, birth_date) on public.profiles to authenticated;

commit;

-- Check: two rows, birth_date / phone
select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'profiles' and column_name in ('phone', 'birth_date')
order by column_name;


-- ── UNDO (only after the code that shows these fields is taken off the site) ──────────────
-- begin;
-- revoke update (phone, birth_date) on public.profiles from authenticated;
-- alter table public.profiles
--   drop column if exists phone,
--   drop column if exists birth_date;
-- commit;
