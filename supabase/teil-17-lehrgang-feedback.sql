-- Teil 17: Lehrgänge mit Feedback (App «Planung» → Training/Lehrgang, Spieler im Plan → Heute und in Stats → Feedbacks).
-- team_sessions.kind kann jetzt auch 'lehrgang' sein (ganzer Tag, Tagesprogramm in extra.prog).
-- session_feedback: pro Lehrgang und Spieler
--   kind 'pre'   = Vorher-Check des Spielers (Befinden, Energie, Schlaf, Motivation, Beschwerden, Ziele) – nur Spieler und Coaches des Teams
--   kind 'post'  = Feedback des Spielers danach (Selbsteinschätzung, Stärken, Schwächen, Bewertung des Lehrgangs)
--   kind 'coach' = Feedback des Coaches an den Spieler; der Spieler sieht es erst, wenn data.pub = true
-- Setzt Teil 12 voraus (is_team_coach, is_team_player). Das Skript kann mehrmals ausgeführt werden.

create table if not exists public.session_feedback (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.team_sessions(id) on delete cascade,
  team_id uuid not null references public.teams(id) on delete cascade,
  player_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('pre','post','coach')),
  data jsonb not null default '{}',
  author_id uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  unique (session_id, player_id, kind)
);
alter table public.session_feedback enable row level security;
grant select, insert, update, delete on public.session_feedback to authenticated;

drop policy if exists "fb_player_own" on public.session_feedback;
create policy "fb_player_own" on public.session_feedback for all
  using (player_id = auth.uid() and kind in ('pre','post'))
  with check (player_id = auth.uid() and kind in ('pre','post') and public.is_team_player(team_id));
drop policy if exists "fb_player_read_coach" on public.session_feedback;
create policy "fb_player_read_coach" on public.session_feedback for select
  using (player_id = auth.uid() and kind = 'coach' and coalesce((data->>'pub')::boolean, false));
drop policy if exists "fb_coach_read" on public.session_feedback;
create policy "fb_coach_read" on public.session_feedback for select using (public.is_team_coach(team_id));
drop policy if exists "fb_coach_ins" on public.session_feedback;
create policy "fb_coach_ins" on public.session_feedback for insert with check (kind = 'coach' and public.is_team_coach(team_id));
drop policy if exists "fb_coach_upd" on public.session_feedback;
create policy "fb_coach_upd" on public.session_feedback for update using (kind = 'coach' and public.is_team_coach(team_id)) with check (kind = 'coach' and public.is_team_coach(team_id));
drop policy if exists "fb_coach_del" on public.session_feedback;
create policy "fb_coach_del" on public.session_feedback for delete using (kind = 'coach' and public.is_team_coach(team_id));

create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 17 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
