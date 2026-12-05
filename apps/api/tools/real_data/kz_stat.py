# ruff: noqa: E501
"""Real official data for Zhambyl region from the Bureau of National Statistics of Kazakhstan.

Downloads the published spreadsheets from stat.gov.kz, parses them and writes small CSV files to
docs/real-data/kz/ together with SOURCES.json (URL, download time, SHA-256 of the raw file).
Nothing is estimated or filled in: a cell that is empty, "x" or "-" in the source stays empty.

    uv run --with xlrd python -m tools.real_data.kz_stat ../../docs/real-data/kz

Needs the network and xlrd (only for this script; the app and its tests do not import it).
"""

import argparse
import csv
import hashlib
import json
import sys
import urllib.request
from datetime import UTC, datetime
from decimal import Decimal, InvalidOperation
from pathlib import Path

BASE = "https://stat.gov.kz/api/iblock/element/region/{id}/file/ru/"
PAGE = "https://stat.gov.kz/ru/region/zhambyl/dynamic-tables/{page}/"
# id: (page, file title as published, output name)
FILES = {
    507877: (1448, "5. Розничная торговля по месяцам", "zhambyl_retail_monthly.csv"),
    42918: (37, "ИПЦ к предыдущему месяцу (Жамбылская область)", "zhambyl_cpi_monthly.csv"),
    47232: (1448, "Сеть торговых рынков", "zhambyl_markets_yearly.csv"),
}
MONTHS = 12


def fetch(file_id):
    request = urllib.request.Request(
        BASE.format(id=file_id), headers={"User-Agent": "qadam-real-data/1.0"}
    )
    with urllib.request.urlopen(request, timeout=60) as response:
        return response.read(), response.geturl()


def number(cell):
    text = str(cell).strip().replace(" ", "").replace(",", ".")
    if text in {"", "-", "x", "х", "…", "..."}:
        return None
    try:
        return Decimal(text)
    except InvalidOperation:
        return None


def year_of(cell):
    value = number(cell)
    return int(value) if value is not None and value == int(value) and 1990 < value < 2100 else None


def monthly_rows(sheet, stop_label=None):
    """Rows `year | Jan..Dec` until a non-year row after data started (or stop_label)."""
    rows, started = [], False
    for r in range(sheet.nrows):
        values = sheet.row_values(r)
        year = year_of(values[0])
        if year is None:
            if started:
                break
            continue
        started = True
        for month in range(MONTHS):
            rows.append((year, month + 1, number(values[month + 1])))
    return rows


def retail(book):
    sheet = book.sheet_by_name("Показатель")
    out = []
    for year, month, value in monthly_rows(sheet):
        if value is None:
            continue
        # Published in million tenge with one decimal: store exact integer thousand tenge.
        out.append({"month": f"{year}-{month:02d}", "retail_thousand_kzt": int(value * 1000)})
    return out


def cpi(book):
    sheet = book.sheet_by_index(0)
    out = []
    for year, month, value in monthly_rows(sheet):
        if value is not None and year >= 2014:
            out.append({"month": f"{year}-{month:02d}", "cpi_prev_month_pct": str(value)})
    return out


def markets(book):
    sheet = book.sheet_by_name("Жамбылская область")
    out, measure, years = [], None, []
    for r in range(sheet.nrows):
        values = sheet.row_values(r)
        label = str(values[0]).strip()
        if label.startswith(("Количество", "Площадь")):
            measure = label
        if year_of(values[1]) is not None:
            years = [year_of(v) for v in values[1:]]
            continue
        if label in {"Жамбылская область", "г.Тараз"} and years:
            for year, cell in zip(years, values[1:], strict=False):
                if year:
                    value = number(cell)
                    out.append(
                        {
                            "area": label,
                            "measure": measure,
                            "year": year,
                            "value": "" if value is None else str(int(value)),
                        }
                    )
    return out


def write(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as handle:
        writer = csv.DictWriter(handle, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def main(argv=None):
    import xlrd  # noqa: PLC0415 - optional, only for refreshing the files

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("out", type=Path)
    args = parser.parse_args(argv)
    args.out.mkdir(parents=True, exist_ok=True)
    sources = []
    for file_id, (page, title, name) in FILES.items():
        raw, final_url = fetch(file_id)
        book = xlrd.open_workbook(file_contents=raw)
        rows = {507877: retail, 42918: cpi, 47232: markets}[file_id](book)
        if not rows:
            raise SystemExit(f"no rows parsed from {file_id}")
        write(args.out / name, rows)
        sources.append(
            {
                "file": name,
                "title": title,
                "publisher": "Бюро национальной статистики АСПиР РК",
                "page": PAGE.format(page=page),
                "download_url": BASE.format(id=file_id),
                "resolved_url": final_url,
                "retrieved_at": datetime.now(UTC).isoformat(timespec="seconds"),
                "sha256_raw": hashlib.sha256(raw).hexdigest(),
                "rows": len(rows),
            }
        )
    (args.out / "SOURCES.json").write_text(
        json.dumps(sources, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    for source in sources:
        print(source["file"], source["rows"])
    return 0


if __name__ == "__main__":
    sys.exit(main())
