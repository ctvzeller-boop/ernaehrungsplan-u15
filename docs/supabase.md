# Supabase – Datenbank der CZ Apps

Projekt: `https://momvxwtwrciwrkepkeig.supabase.co` (Zugang im Supabase-Dashboard über Calvin).
Die Apps benutzen nur den **publishable** Key; was jemand lesen/schreiben darf, regelt Row Level Security (RLS).

> Das vollständige Schema ist nur teilweise im Repo: Die früheren SQL-Teile (1–7) wurden direkt im Dashboard ausgeführt.
> Empfehlung: einmal das aktuelle Schema exportieren (Dashboard → Database → Schema-Visualizer/Backups oder
> `supabase db dump --schema public`) und als `supabase/schema.sql` ablegen.

## Tabellen (so wie der Code sie benutzt)

| Tabelle | Inhalt | Schlüssel | Wer liest/schreibt |
|---|---|---|---|
| `profiles` | `id`, `name`, `is_coach`, `share_opt_out` | `id` = auth user | eigenes Profil; Coach via `coach_players()` |
| `app_state` | Workout-Daten eines Kontos (`data` jsonb, `updated_at`) | `user_id` | Spieler selbst; Coach nur lesen, wenn der Spieler teilt |
| `private_state` | private Workout-Daten (z. B. Körpergewicht) | `user_id` | nur der Spieler selbst |
| `planner_state` | Wochenplan (alter Planner/Plan) | `user_id` | Spieler; Coach schreibt beim Schicken |
| `nutrition_state` | Plan vom Coach (Woche + Ernährung), `coach_id` | `user_id` | Spieler lesen; Coach schreiben (Teil 8+9) |
| `assignments` | vom Coach geschickte Einheiten: `coach_id`, `player_id`, `sid`, `title`, `session` (jsonb) | `coach_id,player_id,sid` | Coach schreibt, Spieler liest |
| `groups` | Gruppen eines Coaches: `name`, `social`, `sids` (Einheiten für alle Mitglieder) | `id` | Coach |
| `group_members` | `group_id`, `player_id` | beide | Coach (Teil 10) |
| `shared_exercises` | vom Coach freigegebene eigene Übungen | `id` | alle lesen, Coach schreibt |
| `exercise_suggestions` | Übungsvorschläge von Spielern | `id` | Spieler schreibt, Coach liest |
| `wellness_state` | Morgen-Check, Beschwerden, RPE (`data` jsonb, Format in `shared/wellness.js`) | `user_id` | Spieler selbst; Coach nur lesen, wenn der Spieler teilt (Teil 11) |
| `teams` | `name`, `kind` (rlz/auswahl/verein/team/gruppe), `color`, `phase` (vorbereitung/saison/off), `created_by` | `id` | alle Coaches lesen; Coaches des Teams schreiben; Spieler des Teams lesen (Teil 12) |
| `team_coaches` | `team_id`, `coach_id` (wer ein Team anlegt, wird per Trigger Coach) | beide | Coaches des Teams |
| `team_players` | `team_id`, `player_id` | beide | Coaches des Teams; Spieler sieht eigene Zeilen |
| `slots` | wiederkehrendes Training: `weekday` (0 = So), `start_time`, `end_time`, `place`, `players` uuid[] (Stammbesetzung), `active`, `repeat` (w1/w2/m), `start_date`, `end_date` (Teil 15; Logik in `CZW.slotOn`) | `id` | Coaches des Teams schreiben, Spieler lesen |
| `team_sessions` | Einheit an einem Datum: `slot_id`?, `date`, `kind` (training/spiel), `players` uuid[], `guests` jsonb, `plan` jsonb (Blöcke `{k:'drill'|'ex'|'frei',id,t,min,cat,note}`), `notes`, `planned_rpe`, `cancelled` | `id`, eindeutig `(slot_id,date)` | wie `slots` |
| `team_player_info` | Position `pos` (S/V/G), Stärke `lvl` (1–3), `positions` (V/C/F/ST/G), `pref`, `stick` (L/R, Teil 14) pro Spieler und Team | `team_id`, `player_id` | nur Coaches des Teams (Teil 13) |
| `drills` | Unihockey-Übungen: `title`, `data` jsonb `{cat[],pmin,pmax,gk,min,desc,video,src}` | `id` | alle lesen, Coaches schreiben |

## Funktionen (RPC)

`is_coach()`, `coach_players()`, `my_players()`, `is_registered_player(uuid)`, `my_groups()`, `group_feed(...)`,
`player_shares(uuid)`, `is_team_coach(uuid)`, `is_team_player(uuid)`, `user_is_coach(uuid)`, `coach_list()`, `cz_sql_version()` (aktuell **18**; die Start-Seite zeigt eine SQL-Karte, wenn die Version zu alt ist).

## SQL-Dateien

- `supabase/teil-08-09-coach-sieht-alle-spieler.sql`
- `supabase/teil-10-gruppen.sql`
- `supabase/teil-11-wellness.sql` (die Start-Seite lädt diese Datei für die SQL-Karte)
- `supabase/teil-16-abmelden-eigene-trainings.sql` (⚙ Einstellungen in der Planung; Tabellen `absences` – Abmeldung mit Grund, Spieler + Coaches des Teams – und `player_trainings` – eigene Trainings, nur der Spieler)
- `supabase/teil-17-lehrgang-feedback.sql` (⚙ Einstellungen in der Planung; Tabelle `session_feedback` – pro Lehrgang und Spieler: `pre` = Vorher-Check und `post` = Feedback danach (Spieler schreibt, Coaches des Teams lesen), `coach` = Feedback des Coaches (nur Coaches schreiben; der Spieler liest es erst mit `data.pub = true`). `team_sessions.kind` kann `lehrgang` sein, Tagesprogramm in `extra.prog`)
- `supabase/teil-18-aufgebot.sql` (Tabelle `session_private`: pro Spiel Daten nur für die Coaches des Teams, z. B. die Gründe für «kein Aufgebot» in `data.why`; im Spiel selbst steht unter `extra.call.st` nur der Status aufgeboten/Pikett/nein)
- `supabase/teil-15-wiederholung.sql` (Planung → Trainings zeigt die Karte zum Kopieren, solange die Version < 15 ist; `slots.repeat`, `start_date`, `end_date`; setzt 13 und 14 voraus)
- `supabase/teil-14-linien.sql` (Planung → Linien zeigt die Karte zum Kopieren, solange die Version < 14 ist; `teams.lines`)
- `supabase/teil-13-teams-einteilen.sql` (Planung → Woche zeigt die Karte zum Kopieren, solange die Version 12 ist; `team_sessions.extra`)
- `supabase/teil-12-teams-planung.sql` (die Planung zeigt diese Datei an, wenn die Version < 12 ist). Lokal geprüft mit Postgres 16 und Test-Rollen.

Neue Änderungen als `supabase/teil-13-….sql` usw. ablegen, **wiederholbar schreiben** (`create … if not exists`,
`drop policy if exists` vor `create policy`) und am Ende `cz_sql_version()` auf die neue Nummer setzen.
Dann im Code (Start-Seite) die erwartete Version anheben, damit Coaches einen Hinweis bekommen.

## Hinweise

- `data` in `app_state`/`planner_state`/`nutrition_state` ist jeweils der ganze App-Zustand als JSON. Für Auswertungen
  über viele Spieler (Belastung, Wellness) sind eigene Tabellen mit einer Zeile pro Eintrag besser – siehe `docs/ROADMAP.md`.
- Gesundheitsdaten (Schlaf, Wellness, Gewicht) nur in Tabellen mit RLS «nur eigener Eintrag + berechtigter Coach».

## Edge Function «swissunihockey» (Spiele für den Plan)

Die alte API `api-v2.swissunihockey.ch` verlangt inzwischen eine Anmeldung («Authorization required»). Die App nutzt die
freie API `wc.swissunihockey.ch` (Positivliste, nur lesen, gleiche Pfade und Antworten: `clubs`, `teams?mode=by_club`,
`games?mode=team`, 10 Spiele pro Seite, weitere Seiten über `data.slider.prev/next.set_in_context`).
Falls der Browser sie nicht direkt abfragen darf (CORS), holt eine kleine Supabase-Funktion die Daten und gibt sie weiter: `supabase/functions/swissunihockey/index.ts` (nur lesen, nur `clubs`, `teams`, `games`).
Die App (`suGet` in `shared/wellness.js`) versucht zuerst direkt, dann `…/functions/v1/swissunihockey?p=<pfad>`.

Einrichten (einmal, im Dashboard):
1. Supabase → Projekt → **Edge Functions** → **Deploy a new function** → **Via Editor**.
2. Name: `swissunihockey` (genau so). Den Inhalt von `supabase/functions/swissunihockey/index.ts` einfügen → **Deploy function**.
3. In der Funktion unter **Details/Settings** die JWT-Prüfung (**Enforce JWT verification**) ausschalten → speichern.
   Die Daten sind öffentlich; die Funktion lässt nur die drei Pfade zu.
