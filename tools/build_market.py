# Saves a copy of the official price series the Market module reads live, so the page still works
# when the data service cannot be reached. Run:  python -I tools/build_market.py
# Source: Singapore Department of Statistics, through data.gov.sg (the same calls the page makes).
import json, sys, time, urllib.parse, urllib.request, os, re

API = "https://data.gov.sg/api/action/datastore_search?resource_id=%s&limit=400"
MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
START = 2000

# id: (dataset key, start of the row name as published)
DATASETS = {
    "mat": "d_29f7b431ad79f61f19a731a6a86b0247",   # Construction Material Market Prices, Monthly
    "ipi": "d_f0d327721805672aa181014c6ea821ec",   # Import Price Index, 3-digit, 2023 = 100, Monthly
    "fx":  "d_b2b7ffe00aaec3936ed379369fdf531b",   # Exchange Rates (Average For Period), Monthly
    "ulc": "d_f9fc9b5420d96bcab45bc31eeb8ae3c3",   # Unit Labour Cost Index (2015 = 100), Quarterly
    "con": "d_65a6470b0ecf935e6abaead765f7ecc0",   # Contracts Awarded By Sector And Development Type, Monthly
    "dem": "d_ba3c493ad160125ce347d5572712f14f",   # Demand For Construction Materials, Monthly
}
SERIES = [
    ("cem", "mat", "Cement In Bulk"), ("reb", "mat", "Steel Reinforcement Bars"), ("gra", "mat", "Granite"),
    ("snd", "mat", "Concreting Sand"), ("rmc", "mat", "Ready Mixed Concrete"),
    ("cu", "ipi", "Copper"), ("al", "ipi", "Aluminium"),
    ("pipe", "ipi", "Tubes, Pipes & Hollow Profiles"), ("strl", "ipi", "Structures & Parts Of Structures"),
    ("cable", "ipi", "Equipment For Distributing Electricity"), ("swg", "ipi", "Elec App To Switch Protect"),
    ("trf", "ipi", "Electric Power Machinery"), ("light", "ipi", "Lighting Fixtures"),
    ("hvac", "ipi", "Heating & Cooling Equipment"), ("pump", "ipi", "Pumps For Liquids"),
    ("fan", "ipi", "Pumps Excl Pumps For Liquids"), ("valve", "ipi", "Taps, Cocks, Valves"),
    ("inst", "ipi", "Measuring, Checking, Analysing"),
    ("usd", "fx", "US Dollar"), ("eur", "fx", "Euro"), ("jpy", "fx", "Japanese Yen"), ("cny", "fx", "Renminbi"),
    ("ulc", "ulc", "Unit Labour Cost Of Construction"),
    ("ind", "con", "#16"), ("all", "con", "#1"),       # by row number: private sector industrial, and all sectors
    ("drmc", "dem", "Ready-Mixed Concrete"),
]


def get(url):
    err = None
    for a in range(5):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            return json.loads(urllib.request.urlopen(req, timeout=60).read().decode("utf-8"))
        except Exception as e:  # the service limits how fast it can be called
            err = e
            time.sleep(4 + a * 6)
    raise err


def col_month(c):
    m = re.match(r"^(\d{4})([A-Z][a-z]{2})$", c)
    if m:
        return int(m.group(1)) * 12 + MON.index(m.group(2))
    q = re.match(r"^(\d{4})([1-4])Q$", c)
    if q:
        return int(q.group(1)) * 12 + int(q.group(2)) * 3 - 1   # a quarter is placed on its last month
    return None


def main():
    here = os.path.dirname(os.path.abspath(__file__))
    rows = {}
    for key, rid in DATASETS.items():
        rows[key] = get(API % rid)["result"]["records"]
        time.sleep(2)
    out, last = {}, 0
    for sid, key, start in SERIES:
        if start.startswith("#"):
            rec = [r for r in rows[key] if r["_id"] == int(start[1:])]
        else:
            rec = [r for r in rows[key] if r["DataSeries"].strip().startswith(start)]
        if len(rec) != 1:
            sys.exit("series %s: %d rows match %r" % (sid, len(rec), start))
        rec = rec[0]
        vals = {}
        for c, v in rec.items():
            m = col_month(c)
            if m is None or m < START * 12:
                continue
            try:
                vals[m] = float(v)
            except (TypeError, ValueError):
                pass
        last = max(last, max(vals))
        out[sid] = {"name": rec["DataSeries"].strip(), "raw": rec["DataSeries"], "row": rec["_id"], "set": key, "vals": vals}
    n = last - START * 12 + 1
    months = ["%d%s" % ((START * 12 + i) // 12, MON[(START * 12 + i) % 12]) for i in range(n)]
    series = {}
    for sid, o in out.items():
        series[sid] = {"name": o["name"], "raw": o["raw"], "row": o["row"], "set": o["set"],
                       "v": [o["vals"].get(START * 12 + i) for i in range(n)]}
        have = sorted(o["vals"])
        print("%-6s %-58s %s to %s  n=%d  last=%s" % (sid, o["name"][:58], months[have[0] - START * 12], months[have[-1] - START * 12], len(have), o["vals"][have[-1]]))
    snap = {"saved": time.strftime("%Y-%m-%d"), "months": months, "sets": DATASETS, "series": series}
    path = os.path.join(here, "..", "data", "market.js")
    with open(path, "w", encoding="utf-8") as f:
        f.write("/* Saved copy of official series (Singapore Department of Statistics, through data.gov.sg). The page replaces it with live figures when it can. Rebuild: python -I tools/build_market.py */\n")
        f.write("window.MARKET_SNAPSHOT = " + json.dumps(snap, separators=(",", ":")) + ";\n")
    print("written", os.path.getsize(path), "bytes,", n, "months to", months[-1])


main()
