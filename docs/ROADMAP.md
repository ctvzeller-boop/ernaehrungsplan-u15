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

## Schritte (gleiche Nummern wie Calvins «CZ Apps – Umsetzungsplan»)

| Nr. | Schritt | Status |
|---|---|---|
| 1–7 | Plan, Workout, DE/EN, Fundament, Stats + Morgen-Check + Beschwerden + RPE, Mental, Coach-Ansicht (SQL 11) | ✅ |
| 8 | Training bewerten mit Inhalt (`rpe[key].tags`, `CZW.TAGS`) | ✅ |
| 9 | Planung: Teams, mehrere Coaches, Spieler, wiederkehrende Trainings (`planung/`, SQL 12) | ✅ |
| 10 | Training planen: ein-/austragen, Gäste, Bereitschaft, «diese Woche schon trainiert» | ✅ |
| 11 | Ablauf aus Übungen (Unihockey, Gym, frei), Präsentieren (iPad), A4-Druck | ✅ |
| 12 | Unihockey-Übungsbibliothek: 226 Übungen von coach.floorball (Silvan, mit Erlaubnis) aus dem Instagram-Export: `planung/coach-floorball.js` (Titel, Kategorien, Spieler, Goalies, Dauer, Intensität von Hand; Beschreibung aus der Bildunterschrift), Videos verkleinert in `planung/videos/cf/` (480 px, ohne Ton), in der App abspielbar. Filter nach Quelle, neue Kategorie «Allein / zuhause». Links zu den einzelnen Posts fehlen im Export | ✅ |
| 13 | Teamtrainings erscheinen im Plan der Spieler (`CZW.teamSync` → `cz-team-v1`, Karte «Team» unter «Heute», Bewertung mit Schlüssel `t:<id>` bzw. `t:<slot>:<datum>`) | ✅ |
| 14 | Mannschaften wählen, Spiele von swissunihockey.ch (freie API `wc.swissunihockey.ch`: `clubs`, `teams?mode=by_club`, `games?mode=team` mit allen Seiten; `CZW.openSuSetup`, `suSync`, `suParseGames`, gespeichert in `wellness_state.su`) | ✅ Browser direkt blockiert (CORS) → über Edge Function `swissunihockey` (docs/supabase.md). Vereinstrainings: weiterhin im Plan als Eintrag |
| 15 | Navigation nach Rolle (`cz-coach`, Link «Planung» nur für Coaches) | ✅ |
| 16 | Einwilligung vor dem ersten Morgen-Check (unter 18: Name der Eltern + Bestätigung, `CZW.openConsent`, `consent` in wellness_state), ohne Einwilligung kein Sync; Stats: zurückziehen und alles löschen (`CZW.wipe`) | ✅ |
| 17 | Übersichten für Coaches: «Teams» (alle Teams auf- und zuklappbar, Spieler zuweisen, «Ohne Team»), «Trainings» (Spieler × wiederkehrende Trainings per Häkchen, nächste 14 Tage mit Empfehlung), «Spieler» (alle Spieler mit Ampel, Teams, Morgen-Check, Belastung, Beschwerden), «Belastung» (Spieler × Tag) | ✅ |
| 18 | Belastungsempfehlung pro Training (Spieltag MD±, Bereitschaft, Wochenbelastung, Entlastungswoche), geplant vs. tatsächlich | erste Version ✅, weiter mit Spielen aus Schritt 14 |
| 19 | Smartwatch (Phase 2) | später |

### Belastungsempfehlung (Planung, `recommend()` in `planung/planung.js`)

Stufen: Regeneration (RPE 2–3, 60 % Dauer) · leicht (3–4, 80 %) · normal (5–6) · streng möglich (7–8) · kurz und scharf (MD−1: 3–4, 65 %).
Regeln: Spiel gestern → Regeneration · Spiel morgen → kurz und scharf · MD−2 höchstens normal · MD−3/−4 Hauptbelastung möglich ·
≥ 30 % der Teilnehmer orange/rot, Ø Energie oder Muskelkater ≤ 2.5, Ø Schlaf < 7 h oder die Hälfte gestern RPE ≥ 7 → höchstens leicht ·
Belastung (letzte 7 Tage vs. Wochenschnitt der 4 Wochen davor, `CZW.loadRatio`) > 130 % → leicht, > 150 % → Regeneration · Gruppe frisch und < 80 % (nicht vor Spiel) → streng möglich ·
ausserhalb der Saison: 3 Wochen gesteigert → Entlastungswoche. Dazu Hinweise pro Spieler (rot, Beschwerde ≥ 3, > 150 %) und
Warnung, wer mit der geplanten Intensität über 150 % käme.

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

## Ursprüngliches Datenmodell-Konzept (umgesetzt anders: `wellness_state` als JSON, Teil 11; Teams/Planung Teil 12 – siehe docs/supabase.md)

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

### Simulation (`planung/?demo=normal|spiel|muede|spike`)

Erfundene Teams (RLZ Davos, U16 A, Goalies), 16 Spieler, 5 Wochen Morgen-Checks und Bewertungen (`demoData()` in `planung/planung.js`,
fester Zufallsstartwert). Nichts wird gespeichert (`demoClient()`). Szenarien: normale Woche · Spiel morgen · nach Turnier (müde) ·
Off-Season mit 3 Wochen Steigerung. Trainings in 2+ Tagen bekommen eine Prognose (nur Spieltag und Belastung, ohne heutiges Befinden).

## Schritte 20–26 (Ideen aus Floorball Lab, besser umgesetzt)

| Nr. | Schritt | Status |
|---|---|---|
| 20 | Trainings-Generator (`genDlg`, `generate`, `genTemplate` in planung.js): Aufbau nach Empfehlungsstufe, Schwerpunkt = wenig trainierte Inhalte der Woche, Teilnehmer/Goalies, ohne Übungen der letzten 14 Tage, 🎲 tauschen. Basis-Bibliothek `planung/basis-uebungen.js` (35 Übungen, nur lesen) | ✅ |
| 21 | Teams einteilen und Goalie-Rotation (`splitDlg`, `balance`, `goalieCount`): Position S/V/G und Stärke 1–3 in `team_player_info` (nur Coaches), Einteilung in `team_sessions.extra.teams` (SQL-Teil 13) | ✅ |
| 21b | Linien (Planung → Linien): Spielsystem 2:1:2, M-System, 2:2:1, 1:2:2 auf dem Feld (`SYSTEMS`), Spieler ziehen oder antippen, Vorschlag aus Positionen (`autoLines`), pro Spieler mögliche/bevorzugte Position und Stockauslage (`team_player_info`, SQL-Teil 14), Linien in Einheit, Präsentieren und Druck (fehlende Spieler durchgestrichen) | ✅ |
| 21c | Wiederholung der Trainings: einmalig, wöchentlich, alle 2 Wochen, monatlich (gleicher Wochentag wie das erste Datum, z. B. 1. Montag), optional «bis» (SQL-Teil 15, `CZW.slotOn` für Planung und Plan der Spieler) | ✅ |
| 21d | Linien: ganzes Feld mit beiden Toren, Aufstellungen nach Calvins Skizze (M-System gespiegelt), Goalie als Position jeder Linie (G) plus Ersatzgoalie, keine Verbindungslinien. Jedes Training hält seine Linien fest (`extra.lines`); ein neues Training übernimmt die Linien vom letzten, wer fehlt ist grau und lässt sich antippen und ersetzen | ✅ |
| 21e | Linien: eigene Formation (Positionen frei verschieben), Anzahl Teams (Standard 1; bei 2 Teams links Team A, rechts Team B), Bank grün = noch ohne Linie, grau = schon eingeteilt (zweite Linie möglich), Stockseite in Farbe und Vorschlag (Rechtsausleger links, Linksausleger rechts), Special Teams Powerplay 5:4 (+2 Ergänzung), 6:5 ohne Goalie, Boxplay 4:5 mit frei verschiebbaren Positionen, keine Mittellinie, M-System mit Center in der Mitte | ✅ |
| 21f | Linien: Positionen per Drag & Drop verschieben (Kreis aufs freie Feld), Special Teams nebeneinander (Powerplay, Boxplay 1, Boxplay 2, 6:5), Penaltyschützen 1–5 mit Statistik (letzte 10 im Spiel/Training, erfasst in der Einheit), Aufstellung als PDF (teilen/drucken). Trainings: Wiederholung direkt im Training einstellen und speichern, vergangene Trainings in der Liste | ✅ |
| 13b | Coach: Team mit swissunihockey.ch-Mannschaft verbinden, alle Spiele der Saison als «Spiel» übernehmen (alle 12 h aktualisiert, `teams.lines.su`, `extra.su`). Woche: Saison-Zeitstrahl (Spiel/Training/frei/fällt aus, Wochenbelastung leicht/normal/streng, aktuelle Woche) | ✅ |
| U1 | Übersicht Planung: 5 Reiter (Kalender, Kader, Spiel, Belastung, Übungen) mit Unterbereichen, ⚙ Einstellungen (Datenbank, swissunihockey.ch, Simulation) statt verstreuter SQL-Karten, «⋯»-Menüs für seltene Aktionen, Trainings-Filter Kommend/Vergangen/Serien, Spielerliste in den Linien als Schublade, leere Seiten mit nächstem Schritt | ✅ |
| U2 | Teams: beim Öffnen zugeklappt, nach Verein gruppiert (auf- und zuklappbar, Verein in `teams.lines.club`), Teamname antippen = bearbeiten. Spiele: Resultate (Sieg/Niederlage) aus swissunihockey.ch, nächstes Spiel, Tabelle der Gruppe (Edge Function erlaubt `rankings`, muss neu bereitgestellt werden) | ✅ |
| P1 | Spieler: vom Teamtraining mit Grund abmelden (Coach sieht es im Training und in der Woche), eigene Trainings mit Wiederholung eintragen (Verein ohne App). Coach: Trainingspräsenz pro Spieler (letzte 8 Wochen) in der Spielerliste (SQL-Teil 16) | ✅ |
| U3 | App-Leiste auf dem Handy unten mit Symbolen (Start, Plan, Workout, Stats, Planung für Coaches), `shared/appbar.css`; im Plan wandert die Bereichsleiste nach oben | ✅ |
| U4 | Start für Coaches: Karte «Heute» (nächste Trainings und Spiele, wer abgemeldet ist, wer rot/orange ist, «Handeln»). Einheitliche Farbsprache (Spiel = orange, Training = blau) mit Legende in ⚙ Einstellungen | ✅ |
| W1 | Workout: Kategorie «Challenges» – Bring Sally Up (Liegestütze halten, Stoppuhr bis 3:30) und Cindy (20 Min. AMRAP 5 Klimmzüge/10 Liegestütze/15 Kniebeugen, Runde antippen, Zeit pro Runde, Reste der angefangenen Runde), Ergebnis als Satz mit Bestwert und Verlauf | ✅ |
| L1 | Lehrgang (ganzer Tag, z. B. U15-Auswahl): in der Planung als Art «Lehrgang» anlegen (immer einmalig, 08:00–17:00), Tagesprogramm mit Vorlage (`extra.prog`; Arten Training, Theorieteil, Aktivierung, Footing/Spaziergang, Visualisieren, Active Recovery, Essen, Spass/Teambuilding, Spiel, Pause, Anreise/Abreise). Spieler: Programm, Vorher-Check (Befinden, Energie, Schlaf, Motivation, Beschwerden, Ziele – nur mit Einwilligung) und Feedback danach (Selbstfeedback, Stärken, Schwächen, Bewertung Infrastruktur, Wegzeit, Programmpunkte, Essen, Trainer, Stimmung, Gesamt) im Plan unter «Heute». Coach: Übersicht pro Spieler, Auswertung der Bewertungen, Feedback pro Spieler (Stärken, Woran arbeiten, Allgemein) mit «freigeben»; Spieler lesen es in Stats → Feedbacks. Tabelle `session_feedback` (SQL-Teil 17) | ✅ |
| U5 | Teams: statt «Verein» heisst es «Gruppe» (Verein, Verband wie UVSGA, Auswahl oder andere Gruppe; weiterhin `teams.lines.club`). «+» neben jeder Gruppe legt ein neues Team gleich in dieser Gruppe an; Art «Verband» ergänzt | ✅ |
| M1 | Matchday-Plan bei Spielen statt Übungen: Anreise (Car, Auto, ÖV, Heimspiel), Fahrzeit, Treffpunkt; Zeitplan rückwärts ab Anpfiff (Essen 3–4 h vorher, Abfahrt, Ankunft Halle 75 Min., Besprechung, Warm-up, Einlaufen 25 Min., Spiel, Auslaufen, Snack, Rückreise), frei anpassbar (`extra.prog`, `extra.trip`). Spieler sehen ihn im Plan beim Spiel, auch im A4-Druck | ✅ |
| B1 | Basis-Bibliothek (35 von Claude geschriebene Unihockey-Übungen, `basis-uebungen.js`) entfernt: die Bibliothek besteht nur noch aus eigenen Übungen und denen von coach.floorball | ✅ |
| A1 | Aufgebot für Spiele: pro Spieler Aufgebot / Pikett / Nein mit Grund (verletzt, rekonvaleszent, krank, abwesend, anderes Team …; Gründe nur für Coaches in `session_private`, SQL-Teil 18), Rückennummern, Captain, Staff, Mitnehmen, Vereinslogo (`teams.lines`). Blatt «Aufgebot <Team>» (#a/…) wie Calvins Matchday-Vorlage, druckbar. Matchday-Zeitplan neu nach dieser Vorlage: mit/ohne Anreise (Treffpunkt, Abfahrt, Ankunft Car), Heimspiel mit/ohne Aufstellen. Spieler sehen im Plan ihren Status | ✅ |
| S1 | Simulation zum Vorzeigen (Planung `?demo=normal`): 20 erfundene Spieler «Test Spieler 1–20» mit Position, Stockseite, Stärke, Rückennummern; Team «Test U16A» mit Linien, nächstem Spiel inkl. Matchday-Plan und Aufgebot (Pikett, Gründe), Lehrgang mit Vorher-Checks. Namen sortieren natürlich (2 vor 10) | ✅ |
| 22 | Taktiktafel mit Animation | offen |
| 23 | Saisonplanung (Phasen, Blöcke, Wochenschwerpunkt) | offen |
| 24 | Rollen im Staff | offen |
| 25 | Spielstatistik und xG | offen |
| 26 | Mehr Sprachen (FR, IT) | offen |
