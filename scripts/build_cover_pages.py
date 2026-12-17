#!/usr/bin/env python3
"""Build the main Home / Today / Roster / On call / Leave pages at the site root from the lab copies in v2/.

The root pages are the v2/*-cover.html pages with three differences: they load the
stylesheet and modules from v2/lib/, they use the main page names, and they have no LAB tag.
Edit the v2 pages, then run:  python3 scripts/build_cover_pages.py
"""
import pathlib, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
PAGES = {'today': 'today.html', 'roster': 'roster.html', 'oncall': 'oncall.html', 'leave': 'leave.html', 'home': 'index.html'}
CONFIG = ("<script>window.COVER_PAGES = { today: 'today.html', roster: 'roster.html', oncall: 'oncall.html', "
          "leave: 'leave.html', home: 'index.html', admin: 'admin.html', print: 'print-roster.html', lab: false, "
          "classic: { today: 'today-classic.html', roster: 'roster-classic.html', oncall: 'oncall-classic.html', leave: 'leave-classic.html', home: 'index-classic.html' } };</script>\n")
NOTE = "<!-- GENERATED from v2/%s by scripts/build_cover_pages.py. Edit that file, not this one. -->\n"

for key, out in PAGES.items():
    src = f'{key}-cover.html'
    t = (ROOT / 'v2' / src).read_text(encoding='utf-8')
    for a, b in (('href="lib/cover.css"', 'href="v2/lib/cover.css"'), ("'./lib/", "'./v2/lib/")):
        if a not in t:
            sys.exit(f'{src}: expected to find {a}')
        t = t.replace(a, b)
    marker = '<script type="module">'
    if t.count(marker) != 1:
        sys.exit(f'{src}: expected exactly one module script')
    t = t.replace(marker, CONFIG + marker)
    t = t.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n' + NOTE % src, 1)
    (ROOT / out).write_text(t, encoding='utf-8')
    print('wrote', out)
