# CZ Apps – Start · Plan · Workout · Stats

Web-Apps für Unihockey-Spieler und Coaches von Calvin Zeller:

- **Start** – Konto, Coach-Übersicht mit Spielern und Gruppen, Pläne und Trainings schicken
- **Plan** – Wochenplan mit Schule, Trainings, Spielen, Gym, Schlaf und Ernährung
- **Workout** – Trainingseinheiten, Sätze und Gewichte, Verlauf, Muskel-Heatmap
- **Stats** – Belastung, Morgen-Check, Beschwerden, Körpergewicht, Gym, Muskeln

Live: https://ctvzeller-boop.github.io/ernaehrungsplan-u15/ · Deutsch und Englisch (Umschalter oben).

## Mitarbeiten

Bitte zuerst **[CLAUDE.md](CLAUDE.md)** lesen (Aufbau, Regeln, Arbeitsablauf). Kurz:

```bash
npm install            # einmal: Playwright für die Tests
npm test               # Smoke-Test: Plan, Workout, Start auf Deutsch und Englisch
npm run i18n           # i18n.js aus tools/i18n/ neu bauen (nach neuen Texten)
```

Nie direkt auf `main` arbeiten (ist sofort live) – Branch + Pull Request.
Roadmap: [docs/ROADMAP.md](docs/ROADMAP.md) · Datenbank: [docs/supabase.md](docs/supabase.md)
