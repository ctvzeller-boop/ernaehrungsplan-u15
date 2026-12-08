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

## Funktionen (RPC)

`is_coach()`, `coach_players()`, `my_players()`, `is_registered_player(uuid)`, `my_groups()`, `group_feed(...)`,
`player_shares(uuid)`, `cz_sql_version()` (aktuell **11**; die Start-Seite zeigt eine SQL-Karte, wenn die Version zu alt ist).

## SQL-Dateien

- `supabase/teil-08-09-coach-sieht-alle-spieler.sql`
- `supabase/teil-10-gruppen.sql`
- `supabase/teil-11-wellness.sql` (die Start-Seite lädt diese Datei für die SQL-Karte)

Neue Änderungen als `supabase/teil-11-….sql` usw. ablegen, **wiederholbar schreiben** (`create … if not exists`,
`drop policy if exists` vor `create policy`) und am Ende `cz_sql_version()` auf die neue Nummer setzen.
Dann im Code (Start-Seite) die erwartete Version anheben, damit Coaches einen Hinweis bekommen.

## Hinweise

- `data` in `app_state`/`planner_state`/`nutrition_state` ist jeweils der ganze App-Zustand als JSON. Für Auswertungen
  über viele Spieler (Belastung, Wellness) sind eigene Tabellen mit einer Zeile pro Eintrag besser – siehe `docs/ROADMAP.md`.
- Gesundheitsdaten (Schlaf, Wellness, Gewicht) nur in Tabellen mit RLS «nur eigener Eintrag + berechtigter Coach».
