-- Teil 15: Wiederholung der Trainings (App «Planung» → Trainings).
-- slots.repeat: 'w1' jede Woche · 'w2' alle 2 Wochen · 'm' monatlich (gleicher Wochentag wie das erste Datum, z. B. 1. Montag;
--   liegt das erste Datum in der 5. Woche, gilt «letzter Wochentag im Monat»).
-- slots.start_date: erstes Training (Bezug für «alle 2 Wochen» und «monatlich»), slots.end_date: letztes mögliches Datum (optional).
-- «Einmalig» braucht nichts Neues: Das ist eine Einheit in team_sessions ohne Slot.
-- Setzt Teil 13 und 14 voraus. Das Skript kann mehrmals ausgeführt werden.

do $$ begin
  if not exists (select 1 from information_schema.columns where table_schema='public' and table_name='team_player_info' and column_name='positions') then
    raise exception 'Zuerst SQL-Teil 13 und 14 ausführen (Planung → Woche unten und Planung → Linien oben).';
  end if;
end $$;

alter table public.slots add column if not exists repeat text not null default 'w1';
alter table public.slots drop constraint if exists slots_repeat_check;
alter table public.slots add constraint slots_repeat_check check (repeat in ('w1','w2','m'));
alter table public.slots add column if not exists start_date date;
alter table public.slots add column if not exists end_date date;

create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 15 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
