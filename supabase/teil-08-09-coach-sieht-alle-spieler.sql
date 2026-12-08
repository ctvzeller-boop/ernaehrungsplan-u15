-- Teil 8 + 9: Coach sieht alle registrierten Spieler und kann allen Pläne schicken.
-- Resultate (absolvierte Trainings) bleiben wie bisher nur für Spieler sichtbar, die teilen.
-- Das Skript kann mehrmals ausgeführt werden.

-- Alle registrierten Konten ausser Coaches, mit «teilt Resultate» und «E-Mail bestätigt»
create or replace function public.coach_players()
returns table(player_id uuid, name text, email text, shares boolean, confirmed boolean)
language sql stable security definer set search_path = public, auth as $fn$
  select u.id,
         coalesce(nullif(p.name::text, ''), u.raw_user_meta_data->>'name', split_part(u.email::text, '@', 1)),
         u.email::text,
         not coalesce(p.share_opt_out, false),
         u.email_confirmed_at is not null
  from auth.users u left join public.profiles p on p.id = u.id
  where public.is_coach() and u.id <> auth.uid() and not coalesce(p.is_coach, false)
$fn$;
revoke all on function public.coach_players() from public, anon;
grant execute on function public.coach_players() to authenticated;

create or replace function public.is_registered_player(pid uuid)
returns boolean language sql stable security definer set search_path = public, auth as $fn$
  select exists (select 1 from auth.users u left join public.profiles p on p.id = u.id
                 where u.id = pid and not coalesce(p.is_coach, false))
$fn$;
revoke all on function public.is_registered_player(uuid) from public, anon;
grant execute on function public.is_registered_player(uuid) to authenticated;

-- Ernährungsplan vom Coach
create table if not exists public.nutrition_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  coach_id uuid references auth.users(id) on delete set null,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.nutrition_state enable row level security;
grant select, insert, update, delete on public.nutrition_state to authenticated;
drop policy if exists "nutrition_own_read" on public.nutrition_state;
drop policy if exists "nutrition_coach_read" on public.nutrition_state;
drop policy if exists "nutrition_coach_insert" on public.nutrition_state;
drop policy if exists "nutrition_coach_update" on public.nutrition_state;
drop policy if exists "nutrition_coach_delete" on public.nutrition_state;
create policy "nutrition_own_read" on public.nutrition_state for select using (auth.uid() = user_id);
create policy "nutrition_coach_read" on public.nutrition_state for select using (public.is_coach() and public.is_registered_player(user_id));
create policy "nutrition_coach_insert" on public.nutrition_state for insert with check (public.is_coach() and public.is_registered_player(user_id));
create policy "nutrition_coach_update" on public.nutrition_state for update using (public.is_coach() and public.is_registered_player(user_id)) with check (public.is_coach() and public.is_registered_player(user_id));
create policy "nutrition_coach_delete" on public.nutrition_state for delete using (public.is_coach() and public.is_registered_player(user_id));

-- Trainings zuweisen: an alle registrierten Spieler
drop policy if exists "assign_coach_all_read" on public.assignments;
drop policy if exists "assign_coach_all_insert" on public.assignments;
drop policy if exists "assign_coach_all_update" on public.assignments;
drop policy if exists "assign_coach_all_delete" on public.assignments;
create policy "assign_coach_all_read" on public.assignments for select using (coach_id = auth.uid() and public.is_coach());
create policy "assign_coach_all_insert" on public.assignments for insert with check (coach_id = auth.uid() and public.is_coach() and public.is_registered_player(player_id));
create policy "assign_coach_all_update" on public.assignments for update using (coach_id = auth.uid() and public.is_coach()) with check (coach_id = auth.uid() and public.is_coach() and public.is_registered_player(player_id));
create policy "assign_coach_all_delete" on public.assignments for delete using (coach_id = auth.uid() and public.is_coach());

-- Wochenplan (Planner) für alle registrierten Spieler erstellen und bearbeiten
drop policy if exists "planner_coach_all_read" on public.planner_state;
drop policy if exists "planner_coach_all_insert" on public.planner_state;
drop policy if exists "planner_coach_all_update" on public.planner_state;
create policy "planner_coach_all_read" on public.planner_state for select using (public.is_coach() and public.is_registered_player(user_id));
create policy "planner_coach_all_insert" on public.planner_state for insert with check (public.is_coach() and public.is_registered_player(user_id));
create policy "planner_coach_all_update" on public.planner_state for update using (public.is_coach() and public.is_registered_player(user_id)) with check (public.is_coach() and public.is_registered_player(user_id));

drop policy if exists "gm_coach_all_read" on public.group_members;
drop policy if exists "gm_coach_all_insert" on public.group_members;
drop policy if exists "gm_coach_all_update" on public.group_members;
drop policy if exists "gm_coach_all_delete" on public.group_members;
create policy "gm_coach_all_read" on public.group_members for select using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()));
create policy "gm_coach_all_insert" on public.group_members for insert with check (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()) and public.is_registered_player(player_id));
create policy "gm_coach_all_update" on public.group_members for update using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid())) with check (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()) and public.is_registered_player(player_id));
create policy "gm_coach_all_delete" on public.group_members for delete using (exists (select 1 from public.groups g where g.id = group_members.group_id and g.coach_id = auth.uid()));
grant select, insert, update, delete on public.group_members to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
-- Erkennungszeichen für die Start-Seite
create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 10 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
