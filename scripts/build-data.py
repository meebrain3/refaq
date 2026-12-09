#!/usr/bin/env python3
"""يبني ملفات src/data من خريطة الحالات (xlsx).

    python3 scripts/build-data.py /path/to/map.xlsx

الفئات وأرقامها وترتيبها بتتقرأ من الخريطة كما هي، مفيش تعديل يدوي ومفيش فئات مخترعة.
نصوص البطاقات بتيجي من scripts/content/cards.json لو موجود (شوف scripts/content/README.md).
لحد ما الملف ده يتكتب، كل الفئات بتخرج بـ card = null والواجهة بتعرض إطار فاضي.
"""
import json
import sys
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src" / "data"
CONTENT = ROOT / "scripts" / "content" / "cards.json"
DEFAULT_MAP = "/downloads/تصنيف-الحالات-خريطة-مشددة-8ae54f6c.xlsx"


def stage_title(ws):
    raw = ws.cell(row=1, column=1).value or ""
    return raw.split("—")[0].replace("المرحلة:", "").strip()


def main():
    map_path = Path(sys.argv[1] if len(sys.argv) > 1 else DEFAULT_MAP)
    wb = openpyxl.load_workbook(map_path, data_only=True)
    content = json.loads(CONTENT.read_text(encoding="utf-8")) if CONTENT.exists() else {}

    stage_sheets = [n for n in wb.sheetnames if n not in ("الملخص", "الخريطة الكاملة")]
    OUT.mkdir(parents=True, exist_ok=True)

    index = {"source": "خريطة تصنيف كلام الأهل", "stages": []}
    total_cases = 0

    for sheet in stage_sheets:
        ws = wb[sheet]
        rows = []
        for r in ws.iter_rows(values_only=True):
            if isinstance(r[0], (int, float)) and r[1]:
                rows.append(
                    {
                        "rank": int(r[0]),
                        "name": str(r[1]).strip(),
                        "count": int(r[2]),
                        "pct": int(r[3]),
                    }
                )
        rows.sort(key=lambda x: x["rank"])

        stage_content = content.get(sheet, {})
        cards = stage_content.get("cards", {})
        routine = stage_content.get("routine", [])

        categories = [{**row, "card": cards.get(row["name"])} for row in rows]

        cases = sum(r["count"] for r in rows)
        total_cases += cases
        payload = {
            "id": sheet,
            "title": stage_title(ws),
            "cases": cases,
            "categoryCount": len(categories),
            "readyCount": sum(1 for c in categories if c["card"]),
            "routine": routine,
            "categories": categories,
        }
        (OUT / f"stage-{sheet}.json").write_text(
            json.dumps(payload, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
        )
        index["stages"].append(
            {
                "id": sheet,
                "title": payload["title"],
                "cases": cases,
                "categoryCount": len(categories),
                "readyCount": payload["readyCount"],
            }
        )
        print(f"{sheet}: {len(categories)} فئة · {cases} حالة · {payload['readyCount']} بطاقة بنص")

    index["totalCases"] = total_cases
    (OUT / "index.json").write_text(
        json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(f"الإجمالي: {total_cases} حالة في {len(index['stages'])} مراحل")


if __name__ == "__main__":
    main()
