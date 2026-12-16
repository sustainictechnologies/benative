-- Security fix: Supabase's "Table publicly accessible" warning (rls_disabled_in_public) for
-- public.spatial_ref_sys. That table belongs to the PostGIS map add-on: standard map-coordinate
-- definitions, no private data. It can't be locked (Supabase owns it), so the add-on is removed.
--
-- Neither site (main or review/dev) uses PostGIS. All it fed was the homestays "geom" column,
-- filled automatically from latitude and longitude, which no page reads: the maps use latitude
-- and longitude directly. Those stay as they are.
--
-- Run once in Supabase Dashboard → SQL Editor, then Advisors → Security Advisor → Rerun linter.
-- Everything runs in one transaction: if anything else still used PostGIS, nothing is changed.
-- The last query shows the result. An undo block is at the bottom (commented out).

begin;

-- 1. The trigger that filled "geom" on every save, and its function
drop trigger if exists trigger_update_homestay_geom on public.homestays;
drop function if exists public.update_homestay_geom();

-- 2. The unused location column and its index
drop index if exists public.homestays_geo_idx;
alter table public.homestays drop column if exists geom;

-- 3. The add-on itself, with its spatial_ref_sys table. No "cascade": stops here if anything else uses it.
drop extension if exists postgis;

commit;

-- 4. Check: each line should say "none" or "false"
select 'public tables without RLS' as "check",
       coalesce(string_agg(c.relname, ', '), 'none') as result
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relkind in ('r', 'p') and not c.relrowsecurity
union all
select 'PostGIS still installed', (count(*) > 0)::text from pg_extension where extname = 'postgis'
union all
select 'homestays.geom still there', (count(*) > 0)::text
from information_schema.columns where table_schema = 'public' and table_name = 'homestays' and column_name = 'geom';


-- ── UNDO ────────────────────────────────────────────────────────────────────────────
-- Puts PostGIS back in the "extensions" area (not public, so the warning stays away)
-- and refills the column from latitude and longitude.
-- begin;
-- create extension if not exists postgis with schema extensions;
-- alter table public.homestays add column if not exists geom extensions.geometry(Point, 4326);
-- update public.homestays set geom = extensions.st_setsrid(extensions.st_makepoint(longitude, latitude), 4326);
-- create index if not exists homestays_geo_idx on public.homestays using gist (geom);
-- create or replace function public.update_homestay_geom() returns trigger
--   language plpgsql set search_path = public, extensions as $$
-- begin
--   new.geom := st_setsrid(st_makepoint(new.longitude, new.latitude), 4326);
--   return new;
-- end;
-- $$;
-- create trigger trigger_update_homestay_geom before insert or update on public.homestays
--   for each row execute function public.update_homestay_geom();
-- grant select (geom) on public.homestays to anon, authenticated;
-- commit;
