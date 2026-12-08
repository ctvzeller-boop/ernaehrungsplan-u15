#!/usr/bin/env python3
"""Baut aus einer App eine einzige HTML-Datei (alle eigenen CSS/JS-Dateien eingebettet).
Nützlich für eine Offline-Kopie oder eine Vorschau ausserhalb von GitHub Pages
(z. B. als Claude-Artefakt). Externe Bibliotheken (Supabase, jsPDF, Fonts) bleiben Links.

Aufruf:  python3 tools/build_single_file.py index.html out/plan.html
         python3 tools/build_single_file.py training/index.html out/workout.html
"""
import re, sys, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = (ROOT / sys.argv[1]).resolve()
html = src.read_text(encoding="utf-8")
base = src.parent

def local(href):
    return not re.match(r"^(https?:)?//", href)

def css(m):
    href = m.group(1)
    if not local(href):
        return m.group(0)
    return "<style>\n" + (base / href).read_text(encoding="utf-8") + "\n</style>"

def js(m):
    href = m.group(1)
    if not local(href):
        return m.group(0)
    code = (base / href).read_text(encoding="utf-8").replace("</script", "<\\/script")
    return "<script>\n" + code + "\n</script>"

html = re.sub(r'<link rel="stylesheet" href="([^"]+)">', css, html)
html = re.sub(r'<script src="([^"]+)"></script>', js, html)
out = pathlib.Path(sys.argv[2])
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html, encoding="utf-8")
print(f"{out} geschrieben ({len(html)//1024} KB)")
