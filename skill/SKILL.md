# SKILL — 만족도 설문 다지표 분석

설문 CSV를 여섯 지표로 계산하고, 지표가 갈리는 문항과 개선 우선순위를 뽑는다.
화면 없이 엔진만 쓸 수 있고, 정의가 분명해야 하는 보고서에 붙이기 좋다.

## 언제 쓰나

- 교육과정·행사 만족도 조사 결과를 보고용 표로 만들어야 할 때
- 기관 표준 5점 환산과 Top-2 Box가 크게 다른 문항을 설명해야 할 때
- 소속·직급별로 응답이 갈리는지 빠르게 볼 때

## 엔진 호출

```js
import { parseCSV, profileColumns, buildReport, crosstab, narrate, toMarkdown } from './assets/metrics.js';

const table = parseCSV(text);                 // 구분자 자동(, ; \t), 따옴표·BOM 처리
const columns = profileColumns(table);         // [{ index, name, type }] — type: scale5|scale7|nps|category|number|text|id
const report = buildReport(table, columns);    // opts: { bias: {pos,neu,neg}, listwise }
```

## 읽는 법

- `p100` 5점 환산(현행, 보통=50점) · `t2b` Top-2 Box · `tb` Top-Box · `b2b` Bottom-2 Box · `nss` 순만족도 · `bias7` 7점 보정
- `gap` = `t2b − p100`. 음수면 **보통이 두꺼워 T2B가 낮다**, 양수면 **5점 환산이 더 짰다**.
- `rankShift` = 5점 환산 등수 − Top-2 Box 등수. 절대값 2 이상이면 「지표 선택에 따라 결론이 바뀌는 문항」이다.
- `n` 은 문항별 응답 수(결측 제외). `listwise: true` 면 모든 척도에 응답한 사람만 쓴다.

## 판단 규칙 (그대로 지킬 것)

1. **7점 보정은 추정**이다. 보고서에는 「가정 기반 추정」으로 적고, 차기 회차에 7점 실측을 제안한다. 보정치를 대표값으로 쓰지 않는다.
2. 지표가 갈릴 때 하나를 골라 없애지 않는다. 두 지표를 병기하고 왜 갈리는지(보통 비중, 부정 비중)를 한 줄로 적는다.
3. `n < 5` 집단의 차이는 결론으로 쓰지 않는다. `crosstab().smallSample` 이 true면 반드시 표시한다.
4. 표본 대표성·응답률·신뢰도·유의성은 이 도구가 답하지 않는다. 결론에는 표본 수와 조사 방법을 함께 적는다.
5. 응답 원자료(CSV)에는 이름·연락처가 들어 있을 수 있다. 공개 저장소·블로그·발표자료에는 합성 자료만 올린다.

## 마무리 점검

```bash
python3 harness/check.py --with-e2e --with-audit
```

`H2`가 node 엔진과 `scripts/reference_metrics.py`(독립 구현)의 37개 수치를 대조하고,
`H6`이 디자인 17선 97점 이상을 요구한다.
