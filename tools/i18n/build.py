#!/usr/bin/env python3
"""Baut i18n.js (im Repo-Hauptordner) aus den Übersetzungs-Quellen in diesem Ordner.

  de-en.json      deutscher Text (genau so, wie er in der App steht) -> englischer Text
                  Wert "" = auf Englisch ausblenden (z. B. deutsche Untertitel von Übungsnamen)
  templates.json  Texte mit Platzhaltern, z. B. ["{0} Sätze", "{0} sets"]
  engine.js       Laufzeit-Übersetzer (__DICT__ und __TPL__ werden hier eingesetzt)

Zusätzlich werden die deutschen Untertitel aller Übungsnamen «English (Deutsch)» aus
training/exercises.js automatisch auf Englisch ausgeblendet, falls sie nicht selbst im Wörterbuch stehen.

Aufruf:  python3 tools/i18n/build.py      (danach i18n.js committen)
Prüfen:  python3 tools/i18n/build.py --check   (Fehlercode 1, wenn i18n.js nicht aktuell ist)
"""
import json, re, sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent

D = json.loads((HERE / "de-en.json").read_text(encoding="utf-8"))
TP = json.loads((HERE / "templates.json").read_text(encoding="utf-8"))

src = ROOT / "training" / "exercises.js"
if not src.exists():
    src = ROOT / "training" / "index.html"
text = src.read_text(encoding="utf-8")
a = text.index("const EX=[")
block = text[a:text.index("];", a)]
for name in re.findall(r'\n \["[\w-]+","((?:[^"\\]|\\.)*)"', block):
    m = re.match(r"^.+? \((.+)\)$", name)
    if m and m.group(1) not in D:
        D[m.group(1)] = ""

out = (HERE / "engine.js").read_text(encoding="utf-8") \
    .replace("__DICT__", json.dumps(D, ensure_ascii=False)) \
    .replace("__TPL__", json.dumps(TP, ensure_ascii=False))
target = ROOT / "i18n.js"
if "--check" in sys.argv:
    ok = target.exists() and target.read_text(encoding="utf-8") == out
    print("i18n.js ist aktuell" if ok else "i18n.js ist NICHT aktuell – bitte python3 tools/i18n/build.py ausführen")
    sys.exit(0 if ok else 1)
target.write_text(out, encoding="utf-8")
print(f"i18n.js geschrieben: {len(D)} Texte, {len(TP)} Vorlagen")
