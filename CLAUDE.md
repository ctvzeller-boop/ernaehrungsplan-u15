# CZ Apps – Projektanleitung

Diese Datei lesen Claude und Menschen zuerst. Sie erklärt Aufbau, Regeln und Arbeitsablauf.
Besitzer: Calvin Zeller (Unihockey-Coach, Davos). Sprache im Code, in Kommentaren und Commits: **Deutsch**.

## Was ist das?

Drei Web-Apps für Coach und Spieler, live über GitHub Pages:
**https://ctvzeller-boop.github.io/ernaehrungsplan-u15/**

| App | Pfad | Dateien | Zweck |
|---|---|---|---|
| **Start** | `start/` | `index.html`, `start.css`, `start.js` | Anmelden/Konto; Coach-Übersicht: Spieler, Gruppen, Pläne und Trainings schicken |
| **Plan** | `/` | `index.html`, `plan.css`, `plan.js` | Wochenplan: Schule, Trainings, Spiele, Gym, Schlaf und Ernährung |
| **Workout** | `training/` | `index.html`, `training.css`, `exercises.js`, `training.js` | Trainingseinheiten, Sätze/Gewichte loggen, Verlauf, Muskel-Heatmap |
| **Stats** | `stats/` | `index.html`, `stats.css`, `stats.js` | Spieler: Feedbacks vom Coach (Lehrgänge), Belastung, Recovery (Morgen-Check), Beschwerden, Körpergewicht, Gym, Muskeln, Verlauf |
| **Planung** | `planung/` | `index.html`, `planung.css`, `planung.js`, `coach-floorball.js` (+ Videos in `videos/cf/`) | Coach: Reiter Kalender (Woche, Trainings, Spiele mit Matchday-Plan und Aufgebot, Lehrgänge mit Tagesprogramm und Feedback, Saison-Zeitstrahl), Kader (Teams, Spieler), Spiel (Linien, Special Teams, Penaltys), Belastung, Übungen, ⚙ Einstellungen. Wiederkehrende Trainings, Teilnehmer pro Datum, Bereitschaft, Belastungsempfehlung, Generator, Spiele von swissunihockey.ch, iPad-Ansicht, A4-Druck, Aufstellung als PDF |
| (alt) Planner | `planner/` | `index.html` | Abgelöst durch «Plan», funktioniert noch für alte Links. Nicht weiterentwickeln. |

Gemeinsam: `i18n.js` (Deutsch/Englisch), Supabase (Konten + Daten), Service Worker (`sw.js`, `training/sw.js`) und `shared/`:
- `shared/wellness.js/.css` – Morgen-Check, «Beschwerde melden» (Körperfigur, Schmerzskala 0–10, Warnfragen), Trainingsbewertung (RPE),
  Karte für «Heute». Schnittstelle `window.CZW`. Wird von Plan, Workout und Stats geladen.
- `shared/heatmap.js/.css` – Muskel-Heatmap (Workout und Stats). Braucht `esc`, `exById`, `isSimpleId`, `isCardioId` der Seite.
- `shared/appbar.css` + `shared/appbar.js` – App-Leiste (`.appnav`): auf dem Handy (≤ 600 px) unten mit Symbolen, sonst oben. In jeder App nach dem eigenen CSS laden. Auf dem Handy klebt die Leiste mit `position:sticky` (body ist eine Flex-Spalte, Leiste mit `order` zuunterst), nicht `fixed`: iOS 26 verschiebt fixierte Elemente beim Scrollen. `appbar.js` blendet die Leiste aus, solange die Tastatur offen ist, und lässt Safari danach die Höhe neu berechnen (iOS-26-Fehler nach dem Schliessen der Tastatur). Fixierte Elemente (Toasts, Pausen-Balken) nie über `body>*`-Regeln stylen.
Die Spieler benutzen die Apps täglich, meist auf dem Handy, oft als App auf dem Homescreen.

**Roadmap und geplante Erweiterungen:** `docs/ROADMAP.md` (Schritte mit Status, gleiche Nummern wie Calvins «Umsetzungsplan»). **Datenbank:** `docs/supabase.md`.

## Technik

- **Kein Build-Schritt, kein Framework.** Reines HTML/CSS/JavaScript. Was im Repo steht, wird so ausgeliefert.
- **Skripte sind klassische `<script src>`** (keine Module). Alles auf oberster Ebene ist global und für spätere
  Skripte sichtbar. **Die Reihenfolge der `<script>`-Tags zählt**: im Workout zuerst `exercises.js`, dann `training.js`.
- **Achtung `const`/`let` vor der Deklaration:** Eine Funktion, die beim Laden aufgerufen wird (z. B. `syncNames`
  in `let state=load();syncNames(state)`), darf keine `const` benutzen, die weiter unten in der Datei steht –
  das gibt einen Absturz beim Laden (passiert schon einmal). Neue Konstanten darum oben oder in der Funktion definieren.
- **Daten zuerst lokal** (localStorage), dann mit Supabase synchronisiert, wenn angemeldet:
  - `u15-ernaehrungswoche-v2` – Plan (Woche + Ernährung)
  - `u15-trainingseinheit-v1` – Workout (Einheiten, Verlauf, eigene Übungen)
  - `cz-planner-v1` – alter Planner
  - `cz-wellness-v1` – Morgen-Check, Beschwerden, RPE (Format oben in `shared/wellness.js`). Sync über Tabelle `wellness_state` (SQL-Teil 11, `CZW.attach(sb,user)` in jeder App); Coach liest in Start und `stats/?p=<id>`
  - `cz-training-auth` – Supabase-Login, **gemeinsam für alle Apps** (gleicher `storageKey`)
  - `cz-lang` (`de`/`en`), `cz-theme` (`light`/`dark`)
  - `cz-team-v1` – Teamtrainings/Spiele des Spielers aus der Planung (von `CZW.teamSync`, nur lesen)
  - `cz-coach` (`1`, von Start gesetzt) – blendet «Planung» in der oberen Leiste ein (`<a data-coach hidden>`); `cz-planung-ui` – Teamfilter der Planung
- **Bibliotheken** von CDNs (Version fest): Supabase JS 2.118.0 (jsDelivr), jsPDF 2.5.1 + autotable 3.8.2 (cdnjs).
- **Teilen per Link:** Einheiten als `training/#e=y…` (oder `?e=y…`), Pläne als `/#plan=z…`.
  Inhalt = JSON, `deflate-raw` komprimiert, base64url. Format siehe `packItem`/`unpackItem` in `training.js`.

## Übersetzung (Deutsch → Englisch)

Die Apps sind **auf Deutsch geschrieben**. `i18n.js` übersetzt zur Laufzeit alles Sichtbare, wenn oben «EN» gewählt ist
(Texte, `placeholder`, `title`, `aria-label`, `alert/confirm/prompt`, PDF-Export). Vom Nutzer eingegebene Texte bleiben, wie sie sind.

- Quellen: `tools/i18n/de-en.json` (genauer deutscher Text → Englisch), `tools/i18n/templates.json`
  (Platzhalter `{0}`, z. B. `["{0} Sätze","{0} sets"]`), Laufzeit `tools/i18n/engine.js`.
- **`i18n.js` nie von Hand ändern.** Nach Änderungen an den Quellen: `python3 tools/i18n/build.py` und `i18n.js` mitcommitten.
- **Neuer sichtbarer Text = neuer Eintrag in `de-en.json`** (Schlüssel exakt wie in der App). Übungsnamen im Format
  `"English (Deutsch)"` brauchen keinen Eintrag: Auf Englisch wird nur der englische Teil gezeigt.
- Wert `""` blendet einen Text auf Englisch aus.
- Prüfen: App mit «EN» öffnen und nach deutschen Resten suchen (der Smoke-Test lädt jede App auch auf Englisch).

## Service Worker (wichtig bei jedem Update)

Eigene `.js`/`.css`-Dateien und Seiten werden zuerst frisch aus dem Netz geladen, Bilder/Icons aus dem Cache.
**Bei jeder Änderung an einer App die Cache-Version erhöhen**, sonst behalten installierte Apps alte Dateien:
- Plan/Start/Stats/Planung: `sw.js` → `const C="nutrition-vN"`
- Workout: `training/sw.js` → `const C="training-vN"`
Neue Dateien, die offline gebraucht werden, in die `CORE`-Liste des passenden Service Workers aufnehmen. Videos (`.mp4`) gehen am Service Worker vorbei (Safari braucht Range-Anfragen).

## Supabase

Projekt-URL und **publishable** Key stehen im Code (das ist so gedacht, Schutz läuft über Row Level Security).
**Nie** den `service_role`-Key oder Passwörter ins Repo schreiben.
SQL-Änderungen: als neue Datei in `supabase/` ablegen (nächste Nummer) und im Supabase-Dashboard → SQL Editor ausführen.
Die Start-Seite prüft mit `cz_sql_version()`, ob die nötigen SQL-Teile ausgeführt wurden. Details: `docs/supabase.md`.

## Arbeitsablauf (zu zweit)

1. **Nie direkt auf `main` arbeiten** – `main` ist sofort live bei den Spielern.
   Eigener Branch pro Änderung (`feature/floorball-uebungen`, `fix/heatmap-…`), am Schluss Pull Request.
2. **Pro App aufteilen**, damit nicht beide gleichzeitig dieselbe grosse Datei ändern.
3. Vor dem Pull Request:
   - `npm test` (oder `node tests/smoke.js`) – lädt Plan, Workout und Start auf Deutsch und Englisch,
     klickt die wichtigsten Abläufe durch und scheitert bei JavaScript-Fehlern.
     Mit `--shots ordner` gibt es Screenshots, mit `--snap ordner` den sichtbaren Text jedes Schritts (vorher/nachher vergleichen).
   - Neue Texte übersetzt? `python3 tools/i18n/build.py --check`
   - Service-Worker-Version erhöht?
   - Auf Handy-Breite (≈ 390 px) und im Dunkelmodus angeschaut?
4. Commit-Nachrichten auf Deutsch, kurz, mit App-Präfix: `Workout: …`, `Plan: …`, `Start: …`.

## Workout: Übungen ergänzen

Alles in `training/exercises.js`:
1. Zeile in `EX`: `["id","English Name (Deutscher Name)","kategorie","Sätze","Wdh/Zeit","Pause","RIR","Ausführung",[Videos]]`
   Kategorien: `warm`, `plyo`, `beine`, `ober`, `rumpf`, `cardio`, `chall` (Challenges: Ablauf in `CHAL`, `hold` = halten mit Stoppuhr, `amrap` = Runden antippen mit Zeit pro Runde). Videos mit `Y("id")` (YouTube) oder `YS("id")` (Shorts).
2. `MAT` (Belastung `kw`/`gew`/`band` + Material, `?` = optional, `|` = oder), `MUS` (Muskeln, erster = Hauptmuskel;
   genaue Namen in Klammern, Kommas in Klammern sind erlaubt), `FOC` (Fokus), `ALT` (Alternativen), `GRP` (Gruppe in der Liste).
3. Gleiche Bewegung mit anderem Gerät? Als eigene Übung anlegen und in `FAM` als Variante eintragen (eigener Verlauf je Variante).
4. Muskeln steuern auch die Heatmap (`MRULES` in `training.js` ordnet Wörter wie «Gesäss» den Körperflächen zu).
5. `python3 tools/i18n/build.py` (blendet deutsche Untertitel neuer Übungen auf Englisch aus), Service Worker hochzählen.

## Einzeldatei-Version

`python3 tools/build_single_file.py index.html out/plan.html` bettet alle eigenen CSS/JS-Dateien ein
(z. B. für eine Vorschau als Claude-Artefakt). Nicht ins Repo committen (`out/` ist ignoriert).

## Datenschutz

Viele Spieler sind minderjährig. Gesundheitsdaten (Schlaf, Wellness, Körpergewicht) nur mit Einwilligung (bei Minderjährigen der Eltern),
sparsam erheben und so, dass nur der Spieler und berechtigte Coaches sie sehen. Körpergewicht sieht der Coach heute nie.
Planung: «Präsentieren» (iPad in der Halle) und «Drucken» zeigen **keine** Gesundheitsdaten, nur Namen und Ablauf.
Einwilligung: Morgen-Check, Beschwerden und Bewertungen erst nach `CZW.openConsent` (unter 18 mit Name der Eltern); ohne Einwilligung kein Upload.
In Stats kann der Spieler die Einwilligung zurückziehen und alles löschen.
