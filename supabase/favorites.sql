-- Favourites: the homestays a signed-in visitor saves with the heart (homestay cards and homestay pages),
-- listed on their Favourites page.
--
-- One row per person and homestay. Each person can see, add and remove only their own; visitors who
-- are not signed in can do nothing with this table. A row goes away by itself when the account or
-- the homestay is deleted.
--
-- Run once in Supabase → SQL Editor. Until it has run, the hearts show but saving does not work, and
-- the Favourites page shows "No favourites yet".

begin;

create table if not exists public.favorites (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  homestay_id uuid        not null references public.homestays (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, homestay_id)
);

alter table public.favorites enable row level security;

drop policy if exists favorites_own_read   on public.favorites;
drop policy if exists favorites_own_insert on public.favorites;
drop policy if exists favorites_own_delete on public.favorites;
create policy favorites_own_read   on public.favorites for select to authenticated using      ((select auth.uid()) = user_id);
create policy favorites_own_insert on public.favorites for insert to authenticated with check ((select auth.uid()) = user_id);
create policy favorites_own_delete on public.favorites for delete to authenticated using      ((select auth.uid()) = user_id);

revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;

commit;

-- Check: one row, favorites | true (rules switched on)
select relname, relrowsecurity from pg_class where oid = 'public.favorites'::regclass;


-- ── UNDO (only after the hearts and the Favourites page are taken off the site) ──────────────
-- drop table if exists public.favorites;
