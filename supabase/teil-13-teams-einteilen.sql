-- Teil 13: Teams einteilen und Goalie-Rotation (App «Planung»).
-- team_player_info: Position und Stärke pro Spieler und Team – nur für die Coaches des Teams (Spieler sehen das nicht).
-- team_sessions.extra: Einteilung einer Einheit {teams:{n, groups:[[spieler]], gk:[spieler]}}.
-- Aus «extra.teams.gk» zählt die App, wer wie oft im Tor stand (Goalie-Rotation über die Saison).
-- Setzt Teil 12 voraus. Das Skript kann mehrmals ausgeführt werden.

create table if not exists public.team_player_info (
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  pos text check (pos in ('S','V','G')),          -- Sturm, Verteidigung, Goalie
  lvl smallint check (lvl between 1 and 3),       -- Stärke 1–3 (nur für ausgeglichene Teams)
  primary key (team_id, player_id)
);
alter table public.team_player_info enable row level security;
grant select, insert, update, delete on public.team_player_info to authenticated;
drop policy if exists "tpi_coach" on public.team_player_info;
create policy "tpi_coach" on public.team_player_info for all using (public.is_team_coach(team_id)) with check (public.is_team_coach(team_id));

alter table public.team_sessions add column if not exists extra jsonb not null default '{}';

-- Erkennungszeichen
create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 13 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
