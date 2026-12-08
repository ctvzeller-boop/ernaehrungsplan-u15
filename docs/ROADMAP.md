# Roadmap

Ziel: **eine App für alles** – Coach plant die Woche und steuert die Belastung aller Spieler; Spieler sehen an einem Ort
Schule, Teamtrainings, individuelle Trainings, Ernährung und ihre Stats. Alles nutzt dieselben Konten, Gruppen und Daten (Supabase).

## Struktur (Navigation nach Rolle, max. 4 Punkte)

**Spieler:** Woche (heute «Plan») · Workout · Stats · Ich (heute «Start»)
**Coach:** Team (heute «Start») · Planung (neu) · Übungen (neu) · Woche/Workout

| Bereich | Inhalt |
|---|---|
| Woche (`/`) | Heute/Woche: Schule, Teamtrainings, Spiele, Gym, Schlaf, Essen ein-/ausblendbar; **Morgen-Check-Karte** unter «Heute» |
| Workout (`/training/`) | individuelle Trainings loggen; nach dem Training Heatmap + **Bewertung (RPE)** |
| Stats (`/stats/`) | Belastung · Recovery · Mental · Beschwerden · Körpergewicht · Gym · Muskeln (Woche) · Verlauf |
| Team (`/start/`) | Spieler und Gruppen, Ampel pro Spieler (Belastung, Recovery, Beschwerden), Stats jedes Spielers, der teilt |
| Planung (`/planung/`, neu) | Wochenkalender pro Gruppe; Training = Übungsblöcke (z. B. Warm-up 15′, Pass 20′, Spielform 25′) → Dauer + geplante Belastung |
| Übungen (`/uebungen/`, neu) | Register **Unihockey** (Spieleranzahl, Abschluss, Pass, Spielform, 1 Goalie, Warm-up, Aktivierung …) und **Kraft/Gym**, gleiche Filter |

Bestehende Adressen bleiben (Homescreen-Apps, alte Links). Neues in eigene Ordner, damit zwei Leute parallel arbeiten können.

## Status Phase 1 (ohne Smartwatch)

1. ✅ **Fundament** – Code in CSS/JS-Dateien, Übersetzungs-Werkzeuge, Tests, Anleitung, Datenbank-Doku.
2. ✅ **Morgen-Check, Beschwerden, RPE, Stats** – vorerst nur auf dem Gerät des Spielers gespeichert.
3. ✅ **Sync + Coach-Ansicht** – SQL-Teil 11 (`wellness_state`), Ampel pro Spieler und «Befinden & Belastung» in Start, Stats jedes Spielers (`stats/?p=…`).
4. ⬜ **Übungsregister Unihockey** – Übungen mit Video/Skizze und Kategorien (Quelle: Instagram-Videos von Calvins Kollege).
5. ⬜ **Coach-Planung** – Teamtrainings aus dem Register, erscheinen automatisch in der Woche der Spieler.
6. ⬜ **Optimierung** – Vorschläge zur Belastungssteuerung.

Phase 2: Smartwatch/Recovery-Daten (Garmin, Polar, Oura, Whoop …; Apple Health nur mit eigener iPhone-App).

## Morgen-Check (für alle Spieler, ≈ 30 s; 5 = gut, 1 = schlecht)

1. Schlaf: ins Bett / aufgestanden (aus dem Plan vorausgefüllt) → Schlafdauer
2. Schlafqualität 1–5 · 3. Energie 1–5 · 4. Muskelkater 1–5 (≤ 3 → optional «Wo?») · 5. Stimmung/Stress 1–5
   (angelehnt an den Hooper-Index)
   **Mental, 1× pro Woche** (erscheint, wenn in den letzten 6 Tagen nicht beantwortet; 1 = stimmt gar nicht … 5 = stimmt völlig):
   Ich fühle mich selbstbewusst. · Es läuft mir gut im Unihockey. · Es läuft mir gut in der Schule / Lehre. · Ich fühle mich wohl im Team. · Ich bin zufrieden mit meiner Rolle im Team.
6. Krank? Nein / leicht / krank (→ Hinweis: kein Training)
7. Offene Beschwerden: besser / gleich / schlechter / weg + Stärke · neue Schmerzen? Ja → «Beschwerde melden»
8. Training gestern noch nicht bewertet? → Anstrengung 0–10 + Dauer (Belastung = RPE × Minuten)
9. Bemerkung (optional)

Körpergewicht wird bewusst **nicht** täglich abgefragt (freiwillig unter Stats, nur für den Spieler sichtbar).

## Beschwerde melden

Stelle auf der Körperfigur (vorne/hinten, links/rechts) · Art (Schmerz / Verletzung) · Beginn (plötzlich / schleichend) ·
wobei (Training, Spiel, Gym, Alltag) · Stärke 0–10 · drei Warnfragen · was kann ich (voll / eingeschränkt / nicht) · Notiz.
Danach fragt der Morgen-Check täglich nach, bis die Beschwerde «weg» ist. Ab 3 Tagen und Stärke ≥ 3: «Physio empfohlen».

### Schmerzskala

| | Was ich spüre | Bedeutung fürs Training |
|---|---|---|
| 🟢 0 | Keine Schmerzen, alles normal | Normal trainieren |
| 🟢 1 | Ich spüre etwas (leichtes Ziehen oder Spannen), es verschwindet beim Aufwärmen | Normal trainieren |
| 🟢 2 | Leichte Schmerzen nur bei voller Belastung (Sprints, Sprünge, Schüsse), danach sofort weg | Normal trainieren, beobachten |
| 🟡 3 | Leichte Schmerzen bei Belastung, die auch nach dem Training noch kurz da sind | Trainieren ok, Coach informieren |
| 🟡 4 | Deutliche Schmerzen bei Belastung, ich muss aufpassen und mich zurückhalten | Angepasst trainieren, Coach entscheidet |
| 🟠 5 | Schmerzen schon bei normalem Training (Laufen, Passen), ich kann nicht voll mitmachen | Nur eingeschränkt, Ersatzübungen |
| 🟠 6 | Schmerzen beim Gehen oder Treppensteigen | Kein Unihockey, Physio empfohlen |
| 🔴 7 | Schmerzen auch in Ruhe, beim Sitzen oder Stillhalten | Kein Training für diese Stelle, zum Physio oder Arzt |
| 🔴 8 | Starke Schmerzen, auch nachts oder sie wecken mich auf | Zum Arzt |
| 🔴 9 | Sehr starke Schmerzen, ich kann den Körperteil kaum bewegen oder belasten | Sofort zum Arzt |
| 🔴 10 | Unerträgliche Schmerzen | Notfall, Tel. 144 |

Warnfragen (jedes «Ja» → Hinweis Arzt/Physio): Schwellung/Bluterguss/Fehlstellung? · Taubheit/Kribbeln/Gelenk gibt nach? ·
Schlag auf den Kopf? (→ immer Pause und abklären). Der Regler hat keinen Startwert. Texte am besten von einem Physio gegenlesen lassen.

## Belastungs-Ampel (Stats, später Team)

Diese Woche im Vergleich zum Schnitt der letzten 4 Wochen (mind. 2 Wochen mit Daten): > 150 % rot · 130–150 % orange · 80–130 % grün.

## Datenmodell für Sync und Coach (SQL-Teil 11, noch nicht angelegt)

| Tabelle | Wichtige Spalten |
|---|---|
| `wellness` | `player_id`, `date`, `sleep_min`, `sleep_q`, `energy`, `soreness`, `sore_where` (text[]), `mood`, `ill`, `note` |
| `complaints` | `id`, `player_id`, `created`, `region`, `side`, `kind`, `onset`, `activity`, `effect`, `flags` (jsonb), `note`, `closed` |
| `complaint_entries` | `complaint_id`, `date`, `score`, `trend` |
| `load_entries` | `id`, `player_id`, `date`, `source` (plan/gym/team/spiel), `ref`, `name`, `duration_min`, `rpe`, `load` |
| `drills` | `id`, `coach_id`, `title`, `description`, `media` (jsonb), `duration_min`, `players_min/max`, `goalies`, `tags` (text[]) |
| `team_sessions` | `id`, `coach_id`, `group_id`, `starts_at`, `duration_min`, `kind`, `drills` (jsonb), `planned_rpe` |

RLS: Spieler sieht/schreibt nur eigene Einträge; Coach liest nur Spieler seiner Gruppen, die teilen. Körpergewicht bleibt privat.
Für Minderjährige vorher Einwilligung der Eltern einholen.
