"""Real loopback-only Qwen trial; synthetic inputs, no DB, keys or cloud calls.

Run from apps/api: python -m tools.local_compact_eval
Short schema/prompt evaluates whether the installed small model can become useful.
Passing these small cases alone does not authorize production model selection.
"""

import argparse
import json
import time
from pathlib import Path

import httpx

from app.services.strict_json import strict_json_object

CASES = [
    ("ru", "Продал Марату на 7000, получил 3000", [7000, 3000]),
    ("kk", "Асқарға 5000 теңгеге саттым, 2000 төледі", [5000, 2000]),
    ("mixed", "Асанға 4500-ге бердім, 1500 оплатил", [4500, 1500]),
    ("unknown", "Продал Марату на 7000, оплату не уточнил", [7000, None]),
]
SCHEMA = {
    "type": "object",
    "additionalProperties": False,
    "properties": {k: {"type": ["integer", "null"]} for k in ("sale", "paid")},
    "required": ["sale", "paid"],
}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--bilingual", action="store_true")
    args = parser.parse_args()
    suffix = "bilingual" if args.bilingual else "baseline"
    output = Path(__file__).resolve().parents[3] / f"tmp/local-compact-{suffix}.json"
    results = []
    with httpx.Client(
        base_url="http://127.0.0.1:11435", timeout=45, trust_env=False, follow_redirects=False
    ) as client:
        tags = client.get("/api/tags").json()
        model = next(m for m in tags["models"] if m["name"] == "qwen3:0.6b")
        for label, command, expected in CASES:
            start = time.monotonic()
            row = {"case": label, "input": command, "expected": expected}
            try:
                response = client.post(
                    "/api/chat",
                    json={
                        "model": model["name"],
                        "stream": False,
                        "think": False,
                        "keep_alive": "2m",
                        "format": SCHEMA,
                        "options": {
                            "num_ctx": 1024,
                            "num_predict": 48,
                            "num_thread": 4,
                            "num_gpu": 0,
                            "temperature": 0,
                            "seed": 1,
                        },
                        "messages": [
                            {
                                "role": "system",
                                "content": "Extract sale price and payment received "
                                "in tenge. Output JSON sale, paid. "
                                "Unspecified payment must be null. "
                                "Do not calculate or guess."
                                + (
                                    " Саттым/бердім/продал: sale. Төледі/оплатил/получил: paid. "
                                    "Соманы теңгемен жаз. Белгісіз төлем: null."
                                    if args.bilingual
                                    else ""
                                ),
                            },
                            {"role": "user", "content": command},
                        ],
                    },
                )
                response.raise_for_status()
                body = response.json()
                parsed = strict_json_object(body["message"]["content"])
                row.update(
                    output=parsed,
                    done_reason=body.get("done_reason"),
                    correct=(
                        parsed == dict(zip(("sale", "paid"), expected, strict=True))
                        and body.get("done_reason") == "stop"
                    ),
                )
            except (httpx.HTTPError, ValueError, KeyError) as error:
                row.update(correct=False, error=type(error).__name__)
            row["seconds"] = round(time.monotonic() - start, 3)
            results.append(row)
            print(json.dumps(row, ensure_ascii=True), flush=True)
        client.post("/api/generate", json={"model": model["name"], "keep_alive": 0})
    output.parent.mkdir(exist_ok=True)
    output.write_text(
        json.dumps(
            {"model_digest": model["digest"], "cases": results, "external_calls": 0},
            indent=2,
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    print(output)


if __name__ == "__main__":
    main()
