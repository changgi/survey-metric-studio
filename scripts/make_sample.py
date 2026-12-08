#!/usr/bin/env python3
"""합성 설문 데이터 생성기 — 만족도 분석 스튜디오의 시연 자료.

실제 응답이 아니라, 지표가 갈리는 지점을 보여 주도록 분포를 설계한 가상 데이터다.
seed 고정 → 같은 파일이 다시 나온다. 64명 · 문항 6개(5점) · 추천의향(NPS) · 소속/직급 · 주관식.

의도한 구조
  Q1 유용성      매우만족 우세 (지표 모두 높음)
  Q2 전문성      매우만족 우세
  Q3 현장 적용   양극화 — 5점과 2·1점이 함께, 보통이 적음 (T2B와 평균의 간격이 벌어짐)
  Q4 운영 시간   보통에 몰림 — 부정 0명인데 5점 환산이 낮게 나오는 사례
  Q5 자료 충실성 고른 분포
  Q6 전반 만족   5점 우세
  추천의향       0~10 (NPS)

실행: python scripts/make_sample.py
"""
from __future__ import annotations

import pathlib
import random

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "sample-survey.csv"

SEED = 20261208
UNITS = [("기록관리과", 22), ("정보서비스과", 18), ("기획협력과", 14), ("전산팀", 10)]
GRADES = [("5급", 8), ("6급", 20), ("7급", 22), ("8급", 10), ("기간제", 4)]

# 문항별 5점 분포 가중치 (1점, 2점, 3점, 4점, 5점)
WEIGHTS = {
    "Q1": [0, 1, 10, 28, 25],  # 유용성
    "Q2": [0, 0, 6, 24, 34],   # 전문성
    "Q3": [7, 9, 6, 18, 24],   # 현장 적용 — 양극화
    "Q4": [0, 0, 34, 20, 10],  # 운영 시간 — 보통에 몰림
    "Q5": [0, 2, 14, 28, 20],  # 자료
    "Q6": [0, 0, 8, 46, 10],   # 전반 — 4점에 몰림 (T2B는 높고 5점 환산은 중간)
}

# 추천의향 0~10 가중치 (0..10)
NPS_WEIGHTS = [0, 0, 1, 1, 2, 3, 5, 9, 10, 17, 16]

OPINIONS = [
    ("Q4", "오후 2시 시작은 점심시간과 겹쳐 아쉬웠습니다. 오전 편성도 부탁드립니다."),
    ("Q3", "실습 시간이 더 있었으면 합니다. 현장 사례를 직접 다뤄보고 싶습니다."),
    ("Q5", "교재가 잘 정리되어 있었지만 사례집이 있으면 좋겠습니다."),
    ("Q1", "내용은 좋았는데 우리 부서 업무와 연결되는 부분을 더 듣고 싶었습니다."),
    ("Q2", "강사님 설명이 명확했습니다. 질문에 대한 답도 구체적이었습니다."),
    ("Q6", "전반적으로 만족합니다. 다음 과정도 신청하겠습니다."),
    ("Q3", "기록물 정리 실습이 인상적이었습니다. 시간이 조금 짧았습니다."),
    ("Q4", "2일 집중보다 3일로 나누면 좋겠습니다."),
    ("Q5", "자료를 PDF로도 받을 수 있으면 좋겠습니다."),
    ("Q1", "기초 개념 설명이 도움이 되었습니다."),
    ("Q6", "현장 견학이 포함되면 더 좋을 것 같습니다."),
    ("Q2", "사례 중심 설명이 이해에 도움이 되었습니다."),
]


def weighted_choice(rng: random.Random, weights: list[int], offset: int = 1) -> int:
    pool = []
    for i, w in enumerate(weights):
        pool.extend([i + offset] * w)
    return rng.choice(pool)


def main() -> None:
    rng = random.Random(SEED)
    units = [u for u, n in UNITS for _ in range(n)]
    grades = [g for g, n in GRADES for _ in range(n)]
    rng.shuffle(units)
    rng.shuffle(grades)

    rows = []
    opinion_slots = set(rng.sample(range(64), len(OPINIONS)))
    opinions = {slot: text for slot, (_, text) in zip(sorted(opinion_slots), OPINIONS)}

    for i in range(64):
        answers = {q: weighted_choice(rng, w) for q, w in WEIGHTS.items()}
        nps = weighted_choice(rng, NPS_WEIGHTS, offset=0)
        # 문항 간 상관을 조금 넣는다 — 만족도가 높은 응답자는 추천의향도 높다
        base = sum(answers.values()) / len(answers)
        if base >= 4.6 and nps < 8 and rng.random() < 0.6:
            nps = min(10, nps + 2)
        if base <= 2.6 and nps > 8 and rng.random() < 0.6:
            nps = max(0, nps - 2)
        rows.append([
            f"R{i + 1:03d}",
            units[i],
            grades[i],
            answers["Q1"], answers["Q2"], answers["Q3"],
            answers["Q4"], answers["Q5"], answers["Q6"],
            nps,
            opinions.get(i, ""),
        ])

    header = [
        "응답ID", "소속", "직급",
        "Q1 내용 유용성", "Q2 강사 전문성", "Q3 현장 적용 가능성",
        "Q4 운영 시간 적절성", "Q5 자료 충실성", "Q6 전반 만족도",
        "추천의향", "개선의견",
    ]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    lines = [",".join(header)]
    for r in rows:
        cells = [str(c) for c in r]
        cells[-1] = f'"{cells[-1]}"' if cells[-1] else ""
        lines.append(",".join(cells))
    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")

    print(f"{OUT} — {len(rows)}행")
    for q in WEIGHTS:
        idx = [i for i, h in enumerate(header) if h.startswith(q + " ")][0]
        counts = {v: sum(1 for r in rows if r[idx] == v) for v in range(1, 6)}
        print(q, counts)


if __name__ == "__main__":
    main()
