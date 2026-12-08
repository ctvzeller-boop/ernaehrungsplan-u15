-- Teil 11: Morgen-Check, Beschwerden und Trainingsbewertung (Stats) für den Coach.
-- Jeder Spieler speichert seine Daten in wellness_state (ein Eintrag pro Spieler, wie app_state).
-- Der Coach sieht sie nur bei Spielern, die «Resultate mit Coach teilen» eingeschaltet haben.
-- Körpergewicht ist NICHT dabei (bleibt privat). Setzt Teil 8 + 9 voraus. Das Skript kann mehrmals ausgeführt werden.
create table if not exists public.wellness_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.wellness_state enable row level security;
grant select, insert, update, delete on public.wellness_state to authenticated;

-- teilt der Spieler mit dem Coach? (ohne Profil-Eintrag: ja, wie in der App)
create or replace function public.player_shares(pid uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select not coalesce((select p.share_opt_out from public.profiles p where p.id = pid), false)
$fn$;
revoke all on function public.player_shares(uuid) from public, anon;
grant execute on function public.player_shares(uuid) to authenticated;

drop policy if exists "wellness_own_all" on public.wellness_state;
drop policy if exists "wellness_coach_read" on public.wellness_state;
create policy "wellness_own_all" on public.wellness_state for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "wellness_coach_read" on public.wellness_state for select
  using (public.is_coach() and public.is_registered_player(user_id) and public.player_shares(user_id));

-- Erkennungszeichen für die Start-Seite
create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 11 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
