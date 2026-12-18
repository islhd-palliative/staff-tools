#!/usr/bin/env python3
"""
Regenerate the on-call calendar feeds in /cal/ from /v2/data.json.

Run from repo root:  python3 scripts/regenerate_oncall_ics.py

Writes one feed per doctor (cal/oncall-<code>.ics, code in lower case) with only
that doctor's shifts, and cal/oncall-all.ics with the whole roster. The On call
page's "Add my on call to my calendar" button points subscribers at these.

Each shift is an all-day entry on its roster date, the same date the On call
page and the emailed roster show it under, with the hours in the description
(Monday to Friday 4.30 pm to 8 am next day; weekends and public holidays 8 am
to 8 am). Timed entries were tried first and dropped on 18 Dec 2026: a shift
that ends at 8 am also painted the next day in month views, which read as
being on call that day too. Entries on consecutive dates with the same title and description are
joined, so a weekend is one two-day entry.

Output is deterministic for the same data.json, so an unchanged roster
produces no diff. No phone numbers are written to these files.
"""
from __future__ import annotations
import json
from datetime import date, timedelta
from pathlib import Path

SITE = "https://www.palliative.page/oncall.html"

# Names as shown on the On call page (v2/lib/cover-data.js ONCALL_NAMES).
NAMES = {
    "BT": "Dr Thomas", "AL": "Dr Lo", "GB": "Dr Barclay", "RW": "Dr Wai", "HY": "Dr Yourlo",
    "MK": "Dr Khou", "LS": "Dr Scarborough", "SR": "Dr Robinson", "Fadz": "Dr Wan Bahrum",
    "MP": "Dr Petersen", "PL": "Dr Loui", "DS": "Dr Sellers",
}


def display_name(code: str, entry: dict) -> str:
    if code == "Locum":
        n = (entry.get("locumName") or "").strip()
        if n.lower().startswith("dr"):
            n = n[2:].lstrip(". ").strip()
        return f"Dr {n.split(' ')[-1]} (locum)" if n else "Locum"
    return NAMES.get(code, code)


def is_24h(day: date, public_holidays: dict) -> bool:
    """Weekends and public holidays are 8 am to 8 am; other days 4.30 pm to 8 am."""
    return day.weekday() >= 5 or day.isoformat() in public_holidays


HOURS = {True: "24 hours from 8 am", False: "4.30 pm to 8 am next day"}
# Alert offset from the start of the roster date: one hour before the shift starts.
ALERT = {True: "PT7H", False: "PT15H30M"}


def escape_text(s: str) -> str:
    return s.replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;").replace("\n", "\\n")


def fold_line(line: str, limit: int = 75) -> str:
    if len(line) <= limit:
        return line
    parts, rest = [line[:limit]], line[limit:]
    while rest:
        parts.append(" " + rest[: limit - 1])
        rest = rest[limit - 1:]
    return "\r\n".join(parts)


def shifts(data: dict) -> list[dict]:
    """One record per rostered date: the date, whether it is a 24-hour shift, codes and names."""
    ph = data.get("publicHolidays") or {}
    out = []
    for key in sorted(data.get("oncallRoster") or {}):
        e = data["oncallRoster"][key]
        if not e or not e.get("first"):
            continue
        day = date.fromisoformat(key)
        out.append({
            "start": day, "end": day + timedelta(days=1), "long": is_24h(day, ph),
            "first": e["first"], "second": e.get("second") or None,
            "firstName": display_name(e["first"], e),
            "secondName": display_name(e["second"], e) if e.get("second") else None,
        })
    return out


def merge(blocks: list[dict]) -> list[dict]:
    """Join blocks on consecutive dates that share the same title and description."""
    out: list[dict] = []
    for b in blocks:
        if out and out[-1]["end"] == b["start"] and out[-1]["label"] == b["label"] and out[-1]["desc"] == b["desc"]:
            out[-1]["end"] = b["end"]
        else:
            out.append(dict(b))
    return out


def event(uid: str, b: dict, alarm: bool) -> list[str]:
    lines = [
        "BEGIN:VEVENT",
        f"UID:{uid}",
        f"DTSTAMP:{b['start']:%Y%m%d}T000000Z",
        f"DTSTART;VALUE=DATE:{b['start']:%Y%m%d}",
        f"DTEND;VALUE=DATE:{b['end']:%Y%m%d}",
        fold_line(f"SUMMARY:{escape_text(b['label'])}"),
        fold_line(f"DESCRIPTION:{escape_text(b['desc'])}"),
        f"URL:{SITE}",
        "TRANSP:TRANSPARENT",
    ]
    if alarm:
        lines += ["BEGIN:VALARM", "ACTION:DISPLAY", fold_line(f"DESCRIPTION:{escape_text(b['label'])}"),
                  f"TRIGGER:{ALERT[b['long']]}", "END:VALARM"]
    lines.append("END:VEVENT")
    return lines


def calendar(name: str, desc: str, events: list[list[str]]) -> str:
    out = [
        "BEGIN:VCALENDAR", "VERSION:2.0",
        "PRODID:-//ISLHD Palliative Care//On Call Roster//EN",
        fold_line(f"X-WR-CALNAME:{escape_text(name)}"),
        fold_line(f"X-WR-CALDESC:{escape_text(desc)}"),
        "X-WR-TIMEZONE:Australia/Sydney",
        "REFRESH-INTERVAL;VALUE=DURATION:PT6H", "X-PUBLISHED-TTL:PT6H", "METHOD:PUBLISH",
    ]
    for e in events:
        out.extend(e)
    out.append("END:VCALENDAR")
    return "\r\n".join(out) + "\r\n"


NOTE = "Check palliative.page for changes made after publication."


def person_feed(code: str, all_shifts: list[dict]) -> str:
    blocks = []
    for s in all_shifts:
        base = {"start": s["start"], "end": s["end"], "long": s["long"]}
        if s["first"] == code:
            desc = f"{HOURS[s['long']].capitalize()}. " + (f"Second on call: {s['secondName']}. " if s["secondName"] else "") + NOTE
            blocks.append({**base, "role": "first", "label": "On call", "desc": desc})
        elif s["second"] == code:
            blocks.append({**base, "role": "second", "label": "Second on call",
                           "desc": f"{HOURS[s['long']].capitalize()}. First on call: {s['firstName']}. " + NOTE})
    events = [event(f"oncall-{code.lower()}-{b['role']}-{b['start']:%Y%m%d}@islhd-palliative", b, True)
              for b in merge(blocks)]
    name = NAMES.get(code, code)
    return calendar(f"On call: {name}", f"Palliative care after-hours on call for {name}, ISLHD", events)


def all_feed(all_shifts: list[dict]) -> str:
    blocks = [{"start": s["start"], "end": s["end"], "long": s["long"],
               "label": f"On call: {s['firstName']}" + (f" (2nd {s['secondName']})" if s["secondName"] else ""),
               "desc": f"{HOURS[s['long']].capitalize()}. " + NOTE} for s in all_shifts]
    events = [event(f"oncall-all-{b['start']:%Y%m%d}@islhd-palliative", b, False) for b in merge(blocks)]
    return calendar("Palliative care on call", "After-hours on-call roster, ISLHD Palliative Care", events)


def feed_codes(data: dict, all_shifts: list[dict]) -> list[str]:
    """Doctors who get their own feed: current staff, plus anyone named who is on the roster."""
    codes = {s["code"] for s in data.get("staff") or []}
    for s in all_shifts:
        codes.update(c for c in (s["first"], s["second"]) if c in NAMES)
    return sorted(codes)


def regenerate(data_path: Path, out_dir: Path) -> dict[str, str]:
    data = json.loads(data_path.read_text())
    all_shifts = shifts(data)
    files = {"oncall-all.ics": all_feed(all_shifts)}
    for code in feed_codes(data, all_shifts):
        files[f"oncall-{code.lower()}.ics"] = person_feed(code, all_shifts)
    out_dir.mkdir(exist_ok=True)
    for stale in out_dir.glob("oncall-*.ics"):
        if stale.name not in files:
            stale.unlink()
    for name, body in files.items():
        (out_dir / name).write_text(body, newline="")
    return files


if __name__ == "__main__":
    root = Path(__file__).resolve().parent.parent
    written = regenerate(root / "v2" / "data.json", root / "cal")
    print(f"wrote {len(written)} feeds to cal/")
