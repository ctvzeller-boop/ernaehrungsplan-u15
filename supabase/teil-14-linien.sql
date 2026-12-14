-- Teil 14: Linien (App «Planung» → Linien).
-- team_player_info bekommt mögliche Positionen, bevorzugte Position und Stockauslage (nur Coaches des Teams sehen das).
--   Positionen: V Verteidigung · C Center · F Flügel · ST Stürmer · G Goalie. Stock: L links · R rechts.
-- teams.lines: Aufstellung {system:'2-1-2'|'M'|'2-2-1'|'1-2-2', n, lines:[{Slot: spielerId}], gk:[spielerId], upd}.
--   Spieler des Teams dürfen das Team lesen und sehen damit auch die Linien.
-- Setzt Teil 13 voraus. Das Skript kann mehrmals ausgeführt werden.

alter table public.team_player_info add column if not exists positions text[] not null default '{}';
alter table public.team_player_info add column if not exists pref text check (pref in ('V','C','F','ST','G'));
alter table public.team_player_info add column if not exists stick text check (stick in ('L','R'));
alter table public.teams add column if not exists lines jsonb not null default '{}';

create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 14 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
