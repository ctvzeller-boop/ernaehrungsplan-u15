-- CZ Apps – Teil 18: Aufgebot für Spiele
-- Gründe für «kein Aufgebot» (z. B. verletzt, krank) sind Gesundheits- bzw. persönliche Daten:
-- sie liegen nicht in team_sessions.extra (das lesen alle Spieler des Teams), sondern hier, nur für die Coaches des Teams.
-- Im Spiel selbst (team_sessions.extra.call) steht nur, wer aufgeboten, auf Pikett oder nicht aufgeboten ist.
create table if not exists public.session_private (
  session_id uuid primary key references public.team_sessions(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.session_private enable row level security;
grant select, insert, update, delete on public.session_private to authenticated;
drop policy if exists "sp_coach" on public.session_private;
create policy "sp_coach" on public.session_private for all using (public.is_team_coach(team_id)) with check (public.is_team_coach(team_id));

create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 18 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
