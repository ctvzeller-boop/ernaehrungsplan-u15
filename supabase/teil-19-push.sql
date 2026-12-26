-- CZ Apps – Teil 19: Push-Benachrichtigungen (Erinnerungen wie bei Lymio)
-- push_subs:   ein Eintrag pro Gerät/App (Web-Push-Abo). Nur der Spieler selbst. Anmelden/Abmelden über cz_push_subscribe / cz_push_unsubscribe,
--              damit ein Gerät, das den Benutzer wechselt, sauber umgehängt wird.
-- push_prefs:  Einstellungen pro Spieler (prefs), Zeitzone und was heute schon geschickt wurde (sent, schreibt nur die Edge Function).
--   prefs = { start:{on}, morning:{on,time:"07:30"}, act:{on}, week:{on,day:0–6 (0 = Sonntag),time:"18:00"} }
-- push_config: VAPID-Schlüssel und Token für den Zeitplan. Kein Zugriff für Apps; nur die Edge Function «cz-push» (Service Role).
--              Die Schlüssel erzeugt die Edge Function beim ersten Aufruf selbst – sie stehen nirgends im Code.
-- Zeitplan:    pg_cron ruft alle 5 Minuten die Edge Function auf (pg_net). Das Skript kann mehrmals ausgeführt werden.

create extension if not exists pg_net;
create extension if not exists pg_cron;

create table if not exists public.push_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade default auth.uid(),
  prefs jsonb not null default '{"start":{"on":true},"morning":{"on":true,"time":"07:30"},"act":{"on":true},"week":{"on":true,"day":0,"time":"18:00"}}',
  tz text not null default 'Europe/Zurich',
  sent jsonb not null default '{}',
  updated_at timestamptz not null default now()
);
alter table public.push_prefs enable row level security;
grant select, insert, update, delete on public.push_prefs to authenticated;
drop policy if exists "pp_own" on public.push_prefs;
create policy "pp_own" on public.push_prefs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  p256dh text not null,
  auth text not null,
  app text,
  ua text,
  created_at timestamptz not null default now(),
  last_ok timestamptz
);
alter table public.push_subs enable row level security;
grant select, delete on public.push_subs to authenticated;
drop policy if exists "ps_own" on public.push_subs;
create policy "ps_own" on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.cz_push_subscribe(ep text, k text, a text, ap text, agent text)
returns void language plpgsql security definer set search_path = public as $fn$
begin
  if auth.uid() is null then raise exception 'nicht angemeldet'; end if;
  delete from public.push_subs where endpoint = ep and user_id <> auth.uid();
  insert into public.push_subs(endpoint,user_id,p256dh,auth,app,ua) values (ep,auth.uid(),k,a,ap,left(agent,200))
    on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, app = excluded.app, ua = excluded.ua;
  insert into public.push_prefs(user_id) values (auth.uid()) on conflict do nothing;
end $fn$;
create or replace function public.cz_push_unsubscribe(ep text)
returns void language sql security definer set search_path = public as $fn$
  delete from public.push_subs where endpoint = ep and user_id = auth.uid()
$fn$;
revoke all on function public.cz_push_subscribe(text,text,text,text,text), public.cz_push_unsubscribe(text) from public, anon;
grant execute on function public.cz_push_subscribe(text,text,text,text,text), public.cz_push_unsubscribe(text) to authenticated;

create table if not exists public.push_config (
  id int primary key check (id = 1),
  vapid_public text,
  vapid_private text,
  subject text not null default 'https://ctvzeller-boop.github.io/ernaehrungsplan-u15/',
  cron_token text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
insert into public.push_config(id) values (1) on conflict do nothing;

-- alle 5 Minuten die fälligen Erinnerungen verschicken
do $do$ begin
  if exists (select 1 from cron.job where jobname = 'cz-push') then perform cron.unschedule('cz-push'); end if;
  perform cron.schedule('cz-push', '*/5 * * * *', $job$
    select net.http_post(
      url := 'https://momvxwtwrciwrkepkeig.supabase.co/functions/v1/cz-push',
      headers := jsonb_build_object('Content-Type','application/json','x-cz-cron',(select cron_token from public.push_config where id = 1)),
      body := '{"action":"cron"}'::jsonb,
      timeout_milliseconds := 20000)
  $job$);
end $do$;

create or replace function public.cz_sql_version() returns int language sql stable as $fn$ select 19 $fn$;
grant execute on function public.cz_sql_version() to authenticated;
