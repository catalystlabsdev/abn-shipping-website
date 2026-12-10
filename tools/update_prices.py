#!/usr/bin/env python3
"""Refresh data/prices.json with the latest benchmark energy prices.

Source: FRED (Federal Reserve Bank of St. Louis), which republishes
  - U.S. Energy Information Administration daily spot prices (Brent, WTI, Henry Hub)
  - IMF Primary Commodity Prices, monthly average (Dubai crude)

No API key and no third-party packages. Run from the repo root:

    python3 tools/update_prices.py

The scheduled workflow in .github/workflows/prices.yml runs this every weekday
and commits the file when a value has changed. The page reads data/prices.json
and simply leaves prices out of the ticker if the file is missing or stale.
"""
import csv
import datetime as dt
import io
import json
import pathlib
import sys
import urllib.request

OUT = pathlib.Path(__file__).resolve().parent.parent / "data" / "prices.json"
FRED = "https://fred.stlouisfed.org/graph/fredgraph.csv?id={id}&cosd={since}"

# key, ticker label, FRED series id, unit, frequency, publisher
SERIES = [
    ("brent", "BRENT CRUDE", "DCOILBRENTEU", "BBL", "daily", "EIA"),
    ("wti", "WTI CRUDE", "DCOILWTICO", "BBL", "daily", "EIA"),
    ("dubai", "DUBAI CRUDE", "POILDUBUSDM", "BBL", "monthly", "IMF"),
    ("henryhub", "NATURAL GAS", "DHHNGSP", "MMBTU", "daily", "EIA"),
]


def latest(series_id, since):
    """Return (date, value) of the most recent observation that has a value."""
    req = urllib.request.Request(
        FRED.format(id=series_id, since=since),
        headers={"User-Agent": "price-fetch/1.0"},
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        text = resp.read().decode("utf-8")
    rows = list(csv.reader(io.StringIO(text)))[1:]
    for date, value in reversed(rows):
        try:
            return date, float(value)  # FRED writes "." for days with no print
        except ValueError:
            continue
    raise RuntimeError(f"no observations returned for {series_id}")


def main():
    today = dt.date.today()
    items = []
    for key, label, series_id, unit, freq, publisher in SERIES:
        since = today - dt.timedelta(days=200 if freq == "monthly" else 45)
        try:
            date, value = latest(series_id, since.isoformat())
        except Exception as exc:  # keep the other series if one fails
            print(f"skip {series_id}: {exc}", file=sys.stderr)
            continue
        items.append({
            "key": key, "label": label, "value": round(value, 2), "unit": unit,
            "date": date, "freq": freq, "publisher": publisher, "series": series_id,
        })
    if not items:
        print("no prices fetched; leaving the existing file untouched", file=sys.stderr)
        return 1

    old = json.loads(OUT.read_text()) if OUT.exists() else {}
    if old.get("items") == items:
        print("prices unchanged")
        return 0
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({
        "source": "U.S. EIA and IMF, via FRED (Federal Reserve Bank of St. Louis)",
        "fetched": today.isoformat(),
        "items": items,
    }, indent=2) + "\n")
    print("wrote", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
