"""Real official retail trade per person for the regions of Kazakhstan (stat.gov.kz).

One published file per region: "Розничная торговля на душу населения" (tenge per person per
year). The tool takes the region's own row (the first data row of the sheet) for 2024 and 2025,
writes docs/real-data/kz/regions_retail_per_capita.csv and SOURCES_REGIONS.json.
A region whose file does not reach 2025 or whose values are not on a per-person scale is left
out and listed in `skipped` with the reason; nothing is estimated.

    uv run --with xlrd --with openpyxl python -m tools.real_data.kz_regions ../../docs/real-data/kz

Centre coordinates are the well-known locations of the regional centres (decimal degrees,
2 places); they place a bar on the map and are not borders.
"""

import argparse
import csv
import hashlib
import http.cookiejar
import io
import json
import re
import sys
import urllib.request
from datetime import UTC, datetime
from pathlib import Path

URL = "https://stat.gov.kz/api/iblock/element/region/{id}/file/ru/"
PAGE = "https://stat.gov.kz/ru/region/{slug}/dynamic-tables/1448/"
# slug: (file id, name ru, name kk, centre, lat, lon)
REGIONS = {
    "abay": (90728, "Абай", "Абай", "Семей", 50.43, 80.26),
    "akmola": (178732, "Акмолинская", "Ақмола", "Кокшетау", 53.28, 69.38),
    "aktobe": (48149, "Актюбинская", "Ақтөбе", "Актобе", 50.28, 57.21),
    "almaty": (45579, "г. Алматы", "Алматы қ.", "Алматы", 43.24, 76.89),
    "astana": (43257, "г. Астана", "Астана қ.", "Астана", 51.17, 71.43),
    "atyrau": (46949, "Атырауская", "Атырау", "Атырау", 47.12, 51.88),
    "karagandy": (43853, "Карагандинская", "Қарағанды", "Караганда", 49.80, 73.10),
    "kostanay": (41300, "Костанайская", "Қостанай", "Костанай", 53.21, 63.63),
    "kyzylorda": (44798, "Кызылординская", "Қызылорда", "Кызылорда", 44.85, 65.51),
    "mangystau": (47733, "Мангистауская", "Маңғыстау", "Актау", 43.65, 51.15),
    "pavlodar": (44757, "Павлодарская", "Павлодар", "Павлодар", 52.29, 76.97),
    "shymkent": (43030, "г. Шымкент", "Шымкент қ.", "Шымкент", 42.32, 69.59),
    "sko": (13907, "Северо-Казахстанская", "Солтүстік Қазақстан", "Петропавловск", 54.87, 69.14),
    "turkestan": (45235, "Туркестанская", "Түркістан", "Туркестан", 43.30, 68.25),
    "zhambyl": (47227, "Жамбылская", "Жамбыл", "Тараз", 42.90, 71.37),
    "zko": (48167, "Западно-Казахстанская", "Батыс Қазақстан", "Уральск", 51.23, 51.37),
    # Listed here so that the reason they are missing is on record.
    "almatyobl": (28433, "Алматинская", "Алматы облысы", "Конаев", 43.87, 77.07),
    "vko": (14805, "Восточно-Казахстанская", "Шығыс Қазақстан", "Усть-Каменогорск", 49.95, 82.61),
    "zhetisu": (42292, "Жетісу", "Жетісу", "Талдыкорган", 45.02, 78.37),
}
YEARS = (2024, 2025)
PLAUSIBLE = (50_000, 8_000_000)  # tenge per person per year


def number(cell):
    if cell is None:
        return None
    text = re.sub(r"г\.?$", "", str(cell).replace("\xa0", "").replace(" ", "").replace(",", "."))
    try:
        return float(text)
    except ValueError:
        return None


def sheets(raw):
    if raw[:2] == b"PK":
        import openpyxl  # noqa: PLC0415

        book = openpyxl.load_workbook(io.BytesIO(raw), data_only=True)
        return [[list(r) for r in ws.iter_rows(values_only=True)] for ws in book.worksheets]
    import xlrd  # noqa: PLC0415

    book = xlrd.open_workbook(file_contents=raw)
    return [[ws.row_values(r) for r in range(ws.nrows)] for ws in book.sheets()]


def region_row(raw):
    """(label, {year: value}) of the first data row under the year header."""
    for rows in sheets(raw):
        for k, row in enumerate(rows):
            years = [number(c) for c in row[1:]]
            if sum(1 for y in years if y and 1999 < y < 2030) < 3:
                continue
            header = [int(y) if y and 1999 < y < 2030 else None for y in years]
            for nxt in rows[k + 1 : k + 3]:
                values = [number(c) for c in nxt[1:]]
                if any(values):
                    data = {y: v for y, v in zip(header, values, strict=False) if y and v}
                    return str(nxt[0]).strip(), data
    return None, {}


def decide(data):
    """Return (values, reason): values for YEARS, or None with the reason it is left out."""
    if not all(y in data for y in YEARS):
        return None, f"file ends {max(data) if data else 'empty'}, no {YEARS[-1]}"
    values = {y: data[y] for y in YEARS}
    if not all(PLAUSIBLE[0] <= v <= PLAUSIBLE[1] for v in values.values()):
        return None, "values are not on a tenge-per-person scale"
    return values, ""


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    parser.add_argument("--web", type=Path, help="compact JSON for the web map")
    args = parser.parse_args(argv)
    opener = urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar())
    )
    rows, skipped, sources = [], [], []
    for slug, (file_id, ru, kk, centre, lat, lon) in REGIONS.items():
        request = urllib.request.Request(
            URL.format(id=file_id), headers={"User-Agent": "qadam-real-data/1.0"}
        )
        raw = opener.open(request, timeout=60).read()
        label, data = region_row(raw)
        values, reason = decide(data)
        sources.append(
            {
                "region": slug,
                "page": PAGE.format(slug=slug),
                "download_url": URL.format(id=file_id),
                "sha256_raw": hashlib.sha256(raw).hexdigest(),
                "row_label": label,
                "used": values is not None,
            }
        )
        if values is None:
            skipped.append({"region": slug, "reason": reason})
            continue
        rows.append(
            {
                "region": slug,
                "name_ru": ru,
                "name_kk": kk,
                "centre": centre,
                "lat": lat,
                "lon": lon,
                **{f"per_capita_{y}_kzt": round(values[y]) for y in YEARS},
            }
        )
    args.out.mkdir(parents=True, exist_ok=True)
    with open(args.out / "regions_retail_per_capita.csv", "w", newline="", encoding="utf-8") as h:
        writer = csv.DictWriter(h, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    meta = {
        "title": "Розничная торговля на душу населения (по областям)",
        "publisher": "Бюро национальной статистики АСПиР РК",
        "unit": "KZT per person per year",
        "retrieved_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "skipped": skipped,
        "sources": sources,
    }
    with open(args.out / "SOURCES_REGIONS.json", "w", encoding="utf-8") as h:
        json.dump(meta, h, ensure_ascii=False, indent=2)
        h.write("\n")
    if args.web:
        web = {
            "source": {k: meta[k] for k in ("title", "publisher", "unit", "retrieved_at")},
            "page": "https://stat.gov.kz/ru/region/",
            "years": list(YEARS),
            "skipped": skipped,
            "regions": rows,
        }
        with open(args.web, "w", encoding="utf-8") as h:
            json.dump(web, h, ensure_ascii=False, separators=(",", ":"))
            h.write(chr(10))
    print(f"{len(rows)} regions, skipped: {skipped}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
