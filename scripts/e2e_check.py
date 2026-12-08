#!/usr/bin/env python3
"""화면 실조작 검증 (Playwright) — 24개 항목.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 샘플 분석·정렬·열 유형 변경·교차·
내보내기·파일 업로드까지 눌러 확인한다. 실패하면 종료코드 1.

사용법: python scripts/e2e_check.py [--headed] [--shots 폴더]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import json
import os
import pathlib
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")

from playwright.sync_api import sync_playwright  # noqa: E402


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path):
    httpd = socketserver.TCPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(directory)))
    httpd.allow_reuse_address = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--headed", action="store_true")
    ap.add_argument("--shots", default="")
    args = ap.parse_args()
    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"
    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.headed)
        page = browser.new_page(viewport={"width": 1440, "height": 950}, accept_downloads=True)
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="load")
        page.wait_for_timeout(300)

        check("랜딩 — h1 1개", page.locator("h1").count() == 1)
        check("랜딩 — 분석 버튼 잠김", page.is_disabled("#run-analyze"))
        check("랜딩 — 지표 섹션 숨김", page.is_hidden("#metrics"))

        page.click("#load-sample")
        page.wait_for_function("document.querySelectorAll('#map .map-item').length >= 10", timeout=8000)
        page.wait_for_selector("#kpis .kpi", timeout=10000)
        page.wait_for_timeout(400)
        check("샘플 — 열 매핑 11개", page.locator("#map .map-item").count() == 11, str(page.locator("#map .map-item").count()))
        check("샘플 — 5점 척도 자동 인식", page.locator('.map-item[data-type="scale5"]').count() == 6)
        check("샘플 — NPS 자동 인식", page.locator('.map-item[data-type="nps"]').count() == 1)

        kpi = page.inner_text("#kpis")
        check("분석 — KPI 4개", page.locator("#kpis .kpi").count() == 4)
        check("분석 — 응답 64", "64" in kpi)
        check("분석 — 표 7행(문항6+NPS)", page.locator("#metric-body tr").count() == 7, str(page.locator("#metric-body tr").count()))

        body = page.inner_text("#metric-body")
        check("분석 — Q4 70.31 · 40.63", "70.31" in body and "40.63" in body)
        check("분석 — 문항 카드 6", page.locator("#items-list .item").count() == 6)

        page.select_option("#sort-metric", "neutral")
        page.wait_for_timeout(200)
        first = page.locator("#metric-body tr").first.inner_text()
        check("정렬 — 보통 비중 1위 Q4", "Q4" in first, first.split("\n")[0][:40])
        page.select_option("#sort-metric", "p100")
        page.wait_for_timeout(150)
        check("정렬 — 5점 환산 1위 Q2", "Q2" in page.locator("#metric-body tr").first.inner_text())

        # 열 유형 변경 → 재분석
        page.select_option("#type-3", "category")
        page.wait_for_timeout(500)
        check("유형 변경 — 척도 문항 5개", page.locator("#items-list .item").count() == 5, str(page.locator("#items-list .item").count()))
        page.select_option("#type-3", "scale5")
        page.wait_for_timeout(500)
        check("유형 복원 — 척도 문항 6개", page.locator("#items-list .item").count() == 6)

        # 교차
        check("교차 — 집단 4개", page.locator("#cross-bars .bar-row").count() == 4)
        page.select_option("#cross-group", label="직급")
        page.wait_for_timeout(300)
        check("교차 — 직급 5집단", page.locator("#cross-bars .bar-row").count() == 5, str(page.locator("#cross-bars .bar-row").count()))
        check("교차 — 표본 주의 문구", "n=" in page.inner_text("#cross-note"))

        # 해석
        check("해석 — 문장 5개 이상", page.locator("#narrative li").count() >= 5)
        check("해석 — 지표 괴리 언급", "Top-2 Box" in page.inner_text("#narrative"))

        # 내보내기
        with page.expect_download() as dl:
            page.click("#exp-csv")
        csv_text = pathlib.Path(dl.value.path()).read_text(encoding="utf-8-sig")
        check("내보내기 — CSV", csv_text.startswith("문항,유형") and "70.31" in csv_text, f"{len(csv_text)}자")

        with page.expect_download() as dl2:
            page.click("#exp-md")
        md = pathlib.Path(dl2.value.path()).read_text(encoding="utf-8")
        check("내보내기 — Markdown", "# 만족도 설문 다지표 분석" in md and "지표 괴리" in md)

        with page.expect_download() as dl3:
            page.click("#exp-json")
        payload = json.loads(pathlib.Path(dl3.value.path()).read_text(encoding="utf-8"))
        check("내보내기 — JSON", payload["overall"]["respondents"] == 64 and len(payload["items"]) == 7)

        if shots:
            page.screenshot(path=str(shots / "e2e-metrics-1440.png"))
            page.evaluate("document.querySelector('#cross').scrollIntoView({block:'start'})")
            page.wait_for_timeout(300)
            page.screenshot(path=str(shots / "e2e-cross-1440.png"))

        # 모바일
        mobile = browser.new_page(viewport={"width": 390, "height": 844})
        mobile.goto(url, wait_until="load")
        mobile.click("#load-sample")
        mobile.wait_for_selector("#kpis .kpi", timeout=10000)
        mobile.wait_for_timeout(400)
        check("모바일 — 넘침 0", mobile.evaluate("document.documentElement.scrollWidth") <= 390, str(mobile.evaluate("document.documentElement.scrollWidth")))
        check("모바일 — 표 스크롤 컨테이너", mobile.evaluate("document.querySelector('.table-wrap').scrollWidth > 300"))
        if shots:
            mobile.evaluate("document.querySelector('#metrics').scrollIntoView({block:'start'})")
            mobile.wait_for_timeout(300)
            mobile.screenshot(path=str(shots / "e2e-metrics-390.png"))

        # 파일 업로드
        page.set_input_files("#csv-file", str(ROOT / "data" / "sample-survey.csv"))
        page.wait_for_timeout(900)
        check("파일 업로드 — 즉시 분석", page.locator("#metric-body tr").count() == 7)

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:2]))
        browser.close()

    httpd.shutdown()
    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n  {passed}/{len(results)} 통과")
    if passed != len(results):
        print("  실패:", ", ".join(n for n, ok, _ in results if not ok))
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
