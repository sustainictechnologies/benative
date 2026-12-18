-- Shared-link tags on visit records (Admin → Analytics → Visits from shared links)
--
-- A link shared on Instagram, WhatsApp and so on can carry tags after "?", such as
--   https://www.benative.in/homestays/aranyavaat-ecostay?utm_source=instagram&utm_medium=bio
-- (Admin → Homestays → Share link makes these). The visit counter saves the tags with the visit
-- the link opened, so Analytics can count arrivals per page, place and kind of post.
--
-- Run once in Supabase → SQL Editor BEFORE the code that saves the tags goes live: until these
-- columns exist, a visit from a tagged link could not be saved. Old visits are left as they are.
-- The visit rules (anyone may record a visit, only admins read them) cover the new columns too.

begin;

alter table public.page_views
  add column if not exists utm_source   text check (char_length(utm_source)   <= 60),
  add column if not exists utm_medium   text check (char_length(utm_medium)   <= 60),
  add column if not exists utm_campaign text check (char_length(utm_campaign) <= 60);

commit;

-- Check: three rows, utm_campaign / utm_medium / utm_source
select column_name
from information_schema.columns
where table_schema = 'public' and table_name = 'page_views' and column_name like 'utm\_%'
order by column_name;


-- ── UNDO (only after the code that saves the tags is taken off the site) ──────────────
-- begin;
-- alter table public.page_views
--   drop column if exists utm_source,
--   drop column if exists utm_medium,
--   drop column if exists utm_campaign;
-- commit;
