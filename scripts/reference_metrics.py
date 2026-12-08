#!/usr/bin/env python3
"""독립 기준 구현 — metrics.js 와 같은 정의를 파이썬으로 다시 계산한다.

CSV → 문항별 지표(5점 환산·Top-2 Box·Top-Box·Bottom-2 Box·NSS·7점 보정·NPS)를
표준 라이브러리만으로 계산해 JSON 으로 낸다. `scripts/parity_check.py` 가
브라우저 엔진(node)과 이 값을 비교한다.

실행: python scripts/reference_metrics.py [CSV경로]
"""
from __future__ import annotations

import csv
import json
import pathlib
import statistics
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
WEIGHTS = {5: 20, 4: 16, 3: 12, 2: 8, 1: 4}
BIAS = {"pos": 0.6, "neu": 0.3, "neg": 0.1}
BIAS_SCORES = {"pos": 66.6667, "neu": 50, "neg": 33.3333}
NUM_RE = None  # 아래에서 판정


def r2(x):
    return None if x is None else round(x + 0.0, 2)


def is_num(v: str) -> bool:
    try:
        float(v)
        return True
    except (TypeError, ValueError):
        return False


def classify(header: str, values: list[str]) -> str:
    clean = [v.strip() for v in values if v.strip() != ""]
    if not clean:
        return "empty"
    numeric = sum(1 for v in clean if is_num(v)) / len(clean) >= 0.9
    if numeric:
        nums = [float(v) for v in clean]
        ints = all(float(n).is_integer() for n in nums)
        lo, hi = min(nums), max(nums)
        if ints and lo >= 1 and hi <= 5 and hi > 2:
            return "scale5"
        if ints and lo >= 1 and hi <= 7 and hi > 5:
            return "scale7"
        if ints and lo >= 0 and hi <= 10:
            return "nps" if any(k in header.lower() for k in ("추천", "nps", "의향", "recommend")) else "number"
        return "number"
    if header in ("응답ID", "응답 ID", "id", "ID", "번호"):
        return "id"
    if len(set(clean)) <= max(12, len(clean) * 0.4) and all(len(v) <= 24 for v in clean):
        return "category"
    return "text"


def scale5(values: list[str]) -> dict:
    nums = [int(v) for v in values if v.strip() != "" and is_num(v) and 1 <= float(v) <= 5]
    n = len(nums)
    counts = {k: nums.count(k) for k in range(1, 6)}
    out = {"type": "scale5", "n": n, "counts": counts}
    if not n:
        return {**out, "p100": None, "t2b": None, "tb": None, "b2b": None, "nss": None, "bias7": None}
    weighted = sum(counts[k] * WEIGHTS[k] for k in counts)
    neutral = BIAS["pos"] * BIAS_SCORES["pos"] + BIAS["neu"] * BIAS_SCORES["neu"] + BIAS["neg"] * BIAS_SCORES["neg"]
    bias7 = (counts[5] * 100 + counts[4] * 75 + counts[3] * neutral + counts[2] * 25) / n
    return {
        **out,
        "mean": r2(statistics.mean(nums)),
        "sd": r2(statistics.stdev(nums)) if n > 1 else 0.0,
        "p100": r2(weighted / n / 20 * 100),
        "t2b": r2((counts[5] + counts[4]) / n * 100),
        "tb": r2(counts[5] / n * 100),
        "b2b": r2((counts[1] + counts[2]) / n * 100),
        "nss": r2((counts[5] + counts[4] - counts[1] - counts[2]) / n * 100),
        "bias7": r2(bias7),
        "neutralShare": r2(counts[3] / n * 100),
    }


def scale7(values: list[str]) -> dict:
    nums = [int(v) for v in values if v.strip() != "" and is_num(v) and 1 <= float(v) <= 7]
    n = len(nums)
    counts = {k: nums.count(k) for k in range(1, 8)}
    if not n:
        return {"type": "scale7", "n": 0, "p100": None, "t3b": None, "nss": None}
    m = statistics.mean(nums)
    return {
        "type": "scale7", "n": n, "counts": counts, "mean": r2(m),
        "p100": r2((m - 1) / 6 * 100),
        "t3b": r2((counts[7] + counts[6] + counts[5]) / n * 100),
        "nss": r2((counts[7] + counts[6] + counts[5] - counts[1] - counts[2] - counts[3]) / n * 100),
    }


def nps(values: list[str]) -> dict:
    nums = [int(v) for v in values if v.strip() != "" and is_num(v) and 0 <= float(v) <= 10]
    n = len(nums)
    p = sum(1 for v in nums if v >= 9)
    pa = sum(1 for v in nums if 7 <= v <= 8)
    d = sum(1 for v in nums if v <= 6)
    return {
        "type": "nps", "n": n, "promoters": p, "passives": pa, "detractors": d,
        "nps": r2((p - d) / n * 100) if n else None,
        "mean": r2(statistics.mean(nums)) if n else None,
    }


def main() -> None:
    path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data" / "sample-survey.csv"
    with open(path, encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))
    headers = list(rows[0].keys()) if rows else []
    result = {"respondents": len(rows), "items": {}}
    for h in headers:
        values = [r[h] for r in rows]
        t = classify(h, values)
        if t == "scale5":
            result["items"][h] = scale5(values)
        elif t == "scale7":
            result["items"][h] = scale7(values)
        elif t == "nps":
            result["items"][h] = nps(values)
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
