#!/usr/bin/env python3
"""
Regenerate the on-call calendar feeds in /cal/ from /v2/data.json.

Run from repo root:  python3 scripts/regenerate_oncall_ics.py

Writes one feed per doctor (cal/oncall-<code>.ics, code in lower case) with only
that doctor's shifts, and cal/oncall-all.ics with the whole roster. The On call
page's "Add my on call to my calendar" button points subscribers at these.

Hours match the On call page: Monday to Friday 4.30 pm to 8 am next day;
weekends and public holidays 8 am to 8 am. Back-to-back shifts for the same
doctor in the same role are joined into one event (a weekend is one block).

Output is deterministic for the same data.json, so an unchanged roster
produces no diff. No phone numbers are written to these files.
"""
from __future__ import annotations
import json
from datetime import date, datetime, time, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

SYDNEY = ZoneInfo("Australia/Sydney")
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


def shift_window(day: date, public_holidays: dict) -> tuple[datetime, datetime]:
    """Start and end of the on-call shift that begins on this date, Sydney time."""
    all_day = day.weekday() >= 5 or day.isoformat() in public_holidays
    start = datetime.combine(day, time(8, 0) if all_day else time(16, 30), SYDNEY)
    end = datetime.combine(day + timedelta(days=1), time(8, 0), SYDNEY)
    return start, end


def utc(dt: datetime) -> str:
    return dt.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")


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
    """One record per rostered date: start, end, first, second (codes) and display names."""
    ph = data.get("publicHolidays") or {}
    out = []
    for key in sorted(data.get("oncallRoster") or {}):
        e = data["oncallRoster"][key]
        if not e or not e.get("first"):
            continue
        start, end = shift_window(date.fromisoformat(key), ph)
        out.append({
            "start": start, "end": end,
            "first": e["first"], "second": e.get("second") or None,
            "firstName": display_name(e["first"], e),
            "secondName": display_name(e["second"], e) if e.get("second") else None,
        })
    return out


def merge(blocks: list[dict]) -> list[dict]:
    """Join blocks that touch (one ends when the next starts) and share the same label."""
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
        f"DTSTAMP:{utc(b['start'])}",
        f"DTSTART:{utc(b['start'])}",
        f"DTEND:{utc(b['end'])}",
        fold_line(f"SUMMARY:{escape_text(b['label'])}"),
        fold_line(f"DESCRIPTION:{escape_text(b['desc'])}"),
        f"URL:{SITE}",
    ]
    if alarm:
        lines += ["BEGIN:VALARM", "ACTION:DISPLAY", fold_line(f"DESCRIPTION:{escape_text(b['label'])}"),
                  "TRIGGER:-PT1H", "END:VALARM"]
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
        if s["first"] == code:
            desc = (f"Second on call: {s['secondName']}. " if s["secondName"] else "") + NOTE
            blocks.append({"start": s["start"], "end": s["end"], "role": "first",
                           "label": "On call (palliative care)", "desc": desc})
        elif s["second"] == code:
            blocks.append({"start": s["start"], "end": s["end"], "role": "second",
                           "label": "Second on call (palliative care)",
                           "desc": f"First on call: {s['firstName']}. " + NOTE})
    events = [event(f"oncall-{code.lower()}-{b['role']}-{b['start']:%Y%m%d}@islhd-palliative", b, True)
              for b in merge(blocks)]
    name = NAMES.get(code, code)
    return calendar(f"On call: {name}", f"Palliative care after-hours on call for {name}, ISLHD", events)


def all_feed(all_shifts: list[dict]) -> str:
    blocks = [{"start": s["start"], "end": s["end"],
               "label": f"On call: {s['firstName']}" + (f" (2nd {s['secondName']})" if s["secondName"] else ""),
               "desc": NOTE} for s in all_shifts]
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
