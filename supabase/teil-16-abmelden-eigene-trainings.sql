-- Teil 16: Abmelden vom Training und eigene Trainings der Spieler.
-- absences: Ein Spieler meldet sich mit Grund von einem Teamtraining oder Spiel ab. Sehen dürfen das nur der Spieler und die Coaches des Teams.
--   session_key wie in der App: 't:<team_session_id>' oder 't:<slot_id>:<YYYY-MM-DD>'.
--   reason: 'krank' | 'verletzt' | 'schule' | 'familie' | 'ferien' | 'anderes'; note = freier Text (optional).
-- player_trainings: eigene wiederkehrende Trainings eines Spielers (z. B. wenn sein Verein die App nicht nutzt). Nur der Spieler selbst.
-- Setzt Teil 12 voraus (is_team_coach). Das Skript kann mehrmals ausgeführt werden.

create table if not exists public.absences (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  session_key text not null,
  date date not null,
  reason text not null default 'anderes' check (reason in ('krank','verletzt','schule','familie','ferien','anderes')),
  note text,
  created_at timestamptz not null default now(),
  unique (player_id, session_key)
);
alter table public.absences enable row level security;
grant select, insert, update, delete on public.absences to authenticated;
drop policy if exists "abs_own" on public.absences;
create policy "abs_own" on public.absences for all using (player_id = auth.uid()) with check (player_id = auth.uid() and public.is_team_player(team_id));
drop policy if exists "abs_coach_read" on public.absences;
create policy "abs_coach_read" on public.absences for select using (public.is_team_coach(team_id));

create table if not exists public.player_trainings (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null default 'Training',
  team_name text,
  weekday smallint not null check (weekday between 0 and 6),
  start_time text,
  end_time text,
  place text,
  repeat text not null default 'w1' check (repeat in ('once','w1','w2','m')),
  start_date date,
  end_date date,
  kind text not null default 'training' check (kind in ('training','spiel')),
  created_at timestamptz not null default now()
);
alter table public.player_trainings enable row level security;
grant select, insert, update, delete on public.player_trainings to authenticated;
drop policy if exists "pt_own" on public.player_trainings;
create policy "pt_own" on public.player_trainings for all using (player_id = auth.uid()) with check (player_id = auth.uid());

create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 16 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
