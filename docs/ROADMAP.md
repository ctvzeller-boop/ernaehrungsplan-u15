# Roadmap

Ziel: **eine App für alles** – Coach plant die Woche und steuert die Belastung aller Spieler; Spieler sehen an einem Ort
Schule, Teamtrainings, individuelle Trainings und Ernährung. Alles nutzt dieselben Konten, Gruppen und Daten (Supabase).

## Phase 1 (ohne Smartwatch)

1. **Fundament** ✅ – Code in CSS/JS-Dateien aufgeteilt, Übersetzungs-Werkzeuge und Tests im Repo, Anleitung (`CLAUDE.md`), Datenbank-Doku.
2. **Floorball-Übungsbibliothek** – Coach erfasst Übungen mit Beschreibung, Skizze/Video, Dauer und Kategorien:
   Anzahl Spieler, Abschluss, Pass, Spielform, nur 1 Goalie, Warm-up, Aktivierung … Filter wie bei den Gym-Übungen.
3. **Belastung und Recovery erfassen**
   - nach jedem Training/Spiel: RPE 1–10 → Belastung = RPE × Minuten (Session-RPE)
   - Morgen-Check (≈ 20 s): Schlafdauer, Schlafqualität, Muskelkater, Müdigkeit, Stimmung (je 1–5)
4. **Coach-Wochenplanung** – Teamtrainings aus Bibliotheks-Übungen zusammenstellen, Spiele und Zusatztrainings;
   Übersicht Belastung pro Spieler und Woche, Warnung bei starken Sprüngen (z. B. diese Woche vs. Schnitt der letzten 4 Wochen).
5. **Spieleransicht** – Plan, Workout und Ernährung an einem Ort, inkl. Teamtrainings und Morgen-Check.
6. **Optimierung** – Vorschläge zur Belastungssteuerung (wer mehr, wer weniger).

## Phase 2

- Smartwatch/Recovery-Daten (Garmin, Polar, Oura, Whoop … über Hersteller-Schnittstellen oder einen Sammeldienst;
  Apple Health nur mit eigener iPhone-App). Braucht Server-Funktionen (Supabase Edge Functions) und Datenschutz-Klärung.

## Datenmodell-Vorschlag für Phase 1 (noch nicht angelegt)

Eigene Tabellen statt alles in `data`-JSON, damit der Coach über alle Spieler auswerten kann:

| Tabelle | Wichtige Spalten |
|---|---|
| `drills` | `id`, `coach_id`, `title`, `description`, `media` (jsonb), `duration_min`, `players_min/max`, `goalies`, `tags` (text[]), `intensity` |
| `team_sessions` | `id`, `coach_id`, `group_id`, `starts_at`, `duration_min`, `kind` (training/spiel), `drills` (jsonb: Reihenfolge + Dauer), `planned_rpe` |
| `load_entries` | `id`, `player_id`, `date`, `source` (team/gym/spiel/eigen), `ref_id`, `duration_min`, `rpe`, `load` (= rpe × min) |
| `wellness` | `player_id`, `date`, `sleep_h`, `sleep_q`, `soreness`, `fatigue`, `mood`, `note` |

RLS: Spieler sieht/schreibt nur eigene `load_entries`/`wellness`; Coach liest diese nur für Spieler seiner Gruppen,
die zugestimmt haben. Für Minderjährige vorher Einwilligung der Eltern einholen.
