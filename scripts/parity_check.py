#!/usr/bin/env python3
"""두 길 대조 — 브라우저 엔진(node)과 독립 기준 구현(python)의 수치를 비교한다.

같은 CSV 를 ① assets/metrics.js(node) ② scripts/reference_metrics.py 로 각각 계산해
문항별 p100·t2b·tb·b2b·nss·bias7·NPS 를 0.02 이내로 비교한다. 하나라도 어긋나면 종료코드 1.

사용법: python scripts/parity_check.py [CSV경로]
"""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
NODE = pathlib.Path("/workspace/.tools/node-v22.14.0-linux-x64/bin/node")
NODE_BIN = str(NODE) if NODE.exists() else "node"
CSV = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "data" / "sample-survey.csv"
TOL = 0.02

PROBE = """
import fs from 'node:fs';
import { parseCSV, profileColumns, buildReport } from './assets/metrics.js';
const t = parseCSV(fs.readFileSync(process.argv[2], 'utf8'));
const r = buildReport(t, profileColumns(t));
const out = { respondents: r.overall.respondents, items: {} };
for (const i of r.items) {
  out.items[i.name] = {
    type: i.type, n: i.n,
    p100: i.p100 ?? null, t2b: i.t2b ?? i.t3b ?? null, tb: i.tb ?? null,
    b2b: i.b2b ?? null, nss: i.nss ?? null, bias7: i.bias7 ?? null, nps: i.nps ?? null,
  };
}
console.log(JSON.stringify(out));
"""


def close(a, b) -> bool:
    if a is None or b is None:
        return a == b
    return abs(float(a) - float(b)) <= TOL


def main() -> int:
    probe = ROOT / "_parity_probe.mjs"
    probe.write_text(PROBE, encoding="utf-8")
    try:
        js_out = subprocess.run([NODE_BIN, str(probe), str(CSV)], cwd=ROOT, capture_output=True, text=True, timeout=60)
        if js_out.returncode != 0:
            print("node 실패:", js_out.stderr[-400:])
            return 1
        js = json.loads(js_out.stdout)
    finally:
        probe.unlink(missing_ok=True)

    py_out = subprocess.run([sys.executable, "scripts/reference_metrics.py", str(CSV)], cwd=ROOT, capture_output=True, text=True, timeout=60)
    if py_out.returncode != 0:
        print("python 실패:", py_out.stderr[-400:])
        return 1
    py = json.loads(py_out.stdout)

    keys = ["p100", "t2b", "tb", "b2b", "nss", "bias7", "nps"]
    rows = []
    failures = 0
    print(f"{'문항':<14}{'지표':<8}{'node':>10}{'python':>10}  판정")
    for name, item in py["items"].items():
        node_item = js["items"].get(name)
        if node_item is None:
            rows.append((name, "—", "없음", "있음", "FAIL"))
            failures += 1
            continue
        for k in keys:
            a, b = node_item.get(k), item.get(k)
            if a is None and b is None:
                continue
            ok = close(a, b)
            failures += 0 if ok else 1
            print(f"{name:<14}{k:<8}{str(a):>10}{str(b):>10}  {'OK' if ok else 'FAIL'}")
            rows.append((name, k, a, b, "OK" if ok else "FAIL"))

    print(f"\n응답 수 — node {js['respondents']} · python {py['respondents']}")
    total = len(rows)
    print(f"비교 {total}건 · 불일치 {failures}건")
    return 0 if failures == 0 and js["respondents"] == py["respondents"] else 1


if __name__ == "__main__":
    sys.exit(main())
