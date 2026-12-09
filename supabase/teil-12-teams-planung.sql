-- Teil 12: Teams, Trainings und Trainingsplanung (App «Planung»).
-- Ein Team (z. B. «RLZ Davos», «U16 HCD») hat mehrere Coaches und Spieler.
-- Wiederkehrende Trainings («Montagstraining») haben eine Stammbesetzung; pro Datum wird daraus eine Einheit
-- mit Teilnehmern (ein-/austragen, Gäste), Ablauf (Übungen) und Notizen.
-- Wer sieht was:
--   * Coaches eines Teams: alles vom Team (Spieler, Trainings, Einheiten) – lesen und schreiben.
--   * Spieler: die Trainings und Einheiten ihrer Teams (nur lesen).
--   * Alle Coaches sehen, welche Teams es gibt und wer sie coacht (damit keine Teams doppelt entstehen).
--   * Übungs-Bibliothek (drills): alle angemeldeten lesen, Coaches schreiben.
-- Befinden/Belastung der Spieler liest die Planung aus wellness_state (Teil 11, nur wenn der Spieler teilt).
-- Setzt Teil 8–11 voraus. Das Skript kann mehrmals ausgeführt werden.

create table if not exists public.teams (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null default 'team',          -- 'rlz' | 'auswahl' | 'verein' | 'team' | 'gruppe'
  color text,
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);
create table if not exists public.team_coaches (
  team_id uuid not null references public.teams(id) on delete cascade,
  coach_id uuid not null references auth.users(id) on delete cascade,
  primary key (team_id, coach_id)
);
create table if not exists public.team_players (
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  primary key (team_id, player_id)
);
-- wiederkehrendes Training mit Stammbesetzung
create table if not exists public.slots (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  title text not null,
  weekday smallint not null check (weekday between 0 and 6),   -- 0 = Sonntag … 6 = Samstag (wie JavaScript)
  start_time text not null,                                     -- 'HH:MM'
  end_time text,
  place text,
  players uuid[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
-- eine Einheit an einem Datum (aus einem Slot oder einzeln)
create table if not exists public.team_sessions (
  id uuid primary key default gen_random_uuid(),
  team_id uuid not null references public.teams(id) on delete cascade,
  slot_id uuid references public.slots(id) on delete set null,
  date date not null,
  start_time text,
  end_time text,
  title text,
  place text,
  players uuid[] not null default '{}',        -- wer dabei ist (Stammbesetzung ± Änderungen)
  guests jsonb not null default '[]',           -- [{name}] Spieler ohne Konto
  plan jsonb not null default '[]',             -- Ablauf: [{k:'drill'|'ex'|'frei', id, t, min, note}]
  notes text,
  planned_rpe smallint check (planned_rpe between 0 and 10),
  cancelled boolean not null default false,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
-- Saisonphase pro Team und Art der Einheit (Training oder Spiel) – für die Belastungsempfehlung
alter table public.teams add column if not exists phase text not null default 'saison';          -- 'vorbereitung' | 'saison' | 'off'
alter table public.team_sessions add column if not exists kind text not null default 'training'; -- 'training' | 'spiel'
create unique index if not exists team_sessions_slot_date on public.team_sessions(slot_id, date) where slot_id is not null;
create index if not exists team_sessions_team_date on public.team_sessions(team_id, date);
-- Übungs-Bibliothek Unihockey
create table if not exists public.drills (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  data jsonb not null default '{}',             -- {cat:[], players, goalies, min, desc, video, src}
  created_by uuid references auth.users(id) on delete set null default auth.uid(),
  created_at timestamptz not null default now()
);

alter table public.teams enable row level security;
alter table public.team_coaches enable row level security;
alter table public.team_players enable row level security;
alter table public.slots enable row level security;
alter table public.team_sessions enable row level security;
alter table public.drills enable row level security;
grant select, insert, update, delete on public.teams, public.team_coaches, public.team_players, public.slots, public.team_sessions, public.drills to authenticated;

-- Hilfsfunktionen (security definer, damit die Regeln sich nicht gegenseitig aufrufen)
create or replace function public.is_team_coach(tid uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select exists (select 1 from public.team_coaches c where c.team_id = tid and c.coach_id = auth.uid())
$fn$;
create or replace function public.is_team_player(tid uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select exists (select 1 from public.team_players p where p.team_id = tid and p.player_id = auth.uid())
$fn$;
create or replace function public.user_is_coach(uid uuid)
returns boolean language sql stable security definer set search_path = public as $fn$
  select coalesce((select p.is_coach from public.profiles p where p.id = uid), false)
$fn$;
-- Liste aller Coaches (Name), nur für Coaches
create or replace function public.coach_list()
returns table (coach_id uuid, name text) language sql stable security definer set search_path = public as $fn$
  select p.id, coalesce(nullif(p.name, ''), 'Coach') from public.profiles p where public.is_coach() and coalesce(p.is_coach, false) order by 2
$fn$;
revoke all on function public.is_team_coach(uuid), public.is_team_player(uuid), public.user_is_coach(uuid), public.coach_list() from public, anon;
grant execute on function public.is_team_coach(uuid), public.is_team_player(uuid), public.user_is_coach(uuid), public.coach_list() to authenticated;

-- Wer ein Team anlegt, ist automatisch Coach davon
create or replace function public.team_add_creator() returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  if new.created_by is not null then
    insert into public.team_coaches(team_id, coach_id) values (new.id, new.created_by) on conflict do nothing;
  end if;
  return new;
end $fn$;
drop trigger if exists team_add_creator on public.teams;
create trigger team_add_creator after insert on public.teams for each row execute function public.team_add_creator();

-- teams
drop policy if exists "teams_read" on public.teams;
drop policy if exists "teams_insert" on public.teams;
drop policy if exists "teams_update" on public.teams;
drop policy if exists "teams_delete" on public.teams;
create policy "teams_read" on public.teams for select using (public.is_coach() or public.is_team_player(id));
create policy "teams_insert" on public.teams for insert with check (public.is_coach() and created_by = auth.uid());
create policy "teams_update" on public.teams for update using (public.is_team_coach(id)) with check (public.is_team_coach(id));
create policy "teams_delete" on public.teams for delete using (public.is_team_coach(id));

-- team_coaches: Coaches eines Teams fügen andere Coaches hinzu oder entfernen sie
drop policy if exists "tc_read" on public.team_coaches;
drop policy if exists "tc_insert" on public.team_coaches;
drop policy if exists "tc_delete" on public.team_coaches;
create policy "tc_read" on public.team_coaches for select using (public.is_coach() or public.is_team_player(team_id));
create policy "tc_insert" on public.team_coaches for insert with check (public.is_team_coach(team_id) and public.user_is_coach(coach_id));
create policy "tc_delete" on public.team_coaches for delete using (public.is_team_coach(team_id));

-- team_players
drop policy if exists "tp_read" on public.team_players;
drop policy if exists "tp_insert" on public.team_players;
drop policy if exists "tp_delete" on public.team_players;
create policy "tp_read" on public.team_players for select using (public.is_team_coach(team_id) or player_id = auth.uid());
create policy "tp_insert" on public.team_players for insert with check (public.is_team_coach(team_id) and public.is_registered_player(player_id));
create policy "tp_delete" on public.team_players for delete using (public.is_team_coach(team_id) or player_id = auth.uid());

-- slots und team_sessions: Coaches des Teams schreiben, Spieler des Teams lesen
drop policy if exists "slots_read" on public.slots;
drop policy if exists "slots_write" on public.slots;
create policy "slots_read" on public.slots for select using (public.is_team_coach(team_id) or public.is_team_player(team_id));
create policy "slots_write" on public.slots for all using (public.is_team_coach(team_id)) with check (public.is_team_coach(team_id));
drop policy if exists "ts_read" on public.team_sessions;
drop policy if exists "ts_write" on public.team_sessions;
create policy "ts_read" on public.team_sessions for select using (public.is_team_coach(team_id) or public.is_team_player(team_id));
create policy "ts_write" on public.team_sessions for all using (public.is_team_coach(team_id)) with check (public.is_team_coach(team_id));

-- drills
drop policy if exists "drills_read" on public.drills;
drop policy if exists "drills_insert" on public.drills;
drop policy if exists "drills_update" on public.drills;
drop policy if exists "drills_delete" on public.drills;
create policy "drills_read" on public.drills for select using (auth.uid() is not null);
create policy "drills_insert" on public.drills for insert with check (public.is_coach() and created_by = auth.uid());
create policy "drills_update" on public.drills for update using (public.is_coach()) with check (public.is_coach());
create policy "drills_delete" on public.drills for delete using (created_by = auth.uid());

-- Erkennungszeichen für die Start-Seite
create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 12 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
