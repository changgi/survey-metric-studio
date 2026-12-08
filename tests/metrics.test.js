import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  parseCSV,
  detectDelimiter,
  detectColumnType,
  profileColumns,
  computeScale5,
  computeScale7,
  computeNPS,
  computeCategory,
  mean,
  stdev,
  buildReport,
  crosstab,
  narrate,
  toCSV,
  toMarkdown,
  toJSON,
  VERSION,
} from '../assets/metrics.js';

const root = path.resolve(__dirname, '..');
const SAMPLE = fs.readFileSync(path.join(root, 'data/sample-survey.csv'), 'utf8');
const Q = { 1: 'Q1 내용 유용성', 2: 'Q2 강사 전문성', 3: 'Q3 현장 적용 가능성', 4: 'Q4 운영 시간 적절성', 5: 'Q5 자료 충실성', 6: 'Q6 전반 만족도' };
const table = parseCSV(SAMPLE);
const mapping = profileColumns(table);
const report = buildReport(table, mapping);

describe('CSV 파싱', () => {
  it('따옴표·쉼표·줄바꿈을 지킨다', () => {
    const t = parseCSV('이름,의견\n"김, 철수","좋았습니다.\n다음에도"');
    expect(t.headers).toEqual(['이름', '의견']);
    expect(t.rows[0][0]).toBe('김, 철수');
    expect(t.rows[0][1]).toContain('\n');
  });

  it('따옴표 안의 큰따옴표를 되살린다', () => {
    const t = parseCSV('a,b\n"그는 ""좋다""고 했다",2');
    expect(t.rows[0][0]).toBe('그는 "좋다"고 했다');
  });

  it('BOM·CRLF를 걷어낸다', () => {
    const t = parseCSV('\uFEFFa,b\r\n1,2\r\n');
    expect(t.headers).toEqual(['a', 'b']);
    expect(t.rows).toEqual([['1', '2']]);
  });

  it('구분자를 스스로 고른다', () => {
    expect(detectDelimiter('a\tb\tc\n1\t2\t3')).toBe('\t');
    expect(detectDelimiter('a;b;c\n1;2;3')).toBe(';');
    expect(detectDelimiter('a,b,c\n1,2,3')).toBe(',');
  });

  it('빈 줄과 열 수가 모자란 행을 정리한다', () => {
    const t = parseCSV('a,b,c\n1,2\n\n3,4,5\n');
    expect(t.rows).toHaveLength(2);
    expect(t.rows[0][2]).toBe('');
  });
});

describe('열 유형 판별', () => {
  it('1~5 → 5점 척도', () => {
    expect(detectColumnType('Q1', ['1', '3', '5', '4'])).toBe('scale5');
  });
  it('1~7 → 7점 척도', () => {
    expect(detectColumnType('Q1', ['1', '7', '6', '3'])).toBe('scale7');
  });
  it('추천의향 0~10 → NPS', () => {
    expect(detectColumnType('추천의향', ['0', '10', '9', '6'])).toBe('nps');
  });
  it('0~10 이지만 이름이 추천이 아니면 숫자', () => {
    expect(detectColumnType('나이', ['21', '35', '48'])).toBe('number');
  });
  it('짧은 범주 → category, 긴 문장 → text', () => {
    expect(detectColumnType('소속', ['기록관리과', '전산팀', '전산팀'])).toBe('category');
    expect(detectColumnType('의견', ['오후 시간대는 점심과 겹쳐 아쉬웠습니다. 오전 편성 부탁드립니다.'])).toBe('text');
  });
  it('샘플 파일의 열 유형', () => {
    const types = Object.fromEntries(mapping.map((c) => [c.name, c.type]));
    expect(types['응답ID']).toBe('id');
    expect(types['소속']).toBe('category');
    expect(types[Q[1]]).toBe('scale5');
    expect(types['추천의향']).toBe('nps');
    expect(types['개선의견']).toBe('text');
  });
});

describe('기술 통계', () => {
  it('평균·표본표준편차', () => {
    expect(mean([1, 2, 3, 4])).toBe(2.5);
    expect(stdev([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3);
    expect(stdev([5])).toBe(0);
  });
});

describe('5점 척도 지표', () => {
  const m = computeScale5([5, 5, 5, 4, 4, 3, 2]);
  it('응답 수·결측', () => {
    expect(m.n).toBe(7);
    expect(m.missing).toBe(0);
  });
  it('5점 환산은 (가중합 ÷ n ÷ 20 × 100)', () => {
    // (3*20 + 2*16 + 1*12 + 1*8) = 112 → 112/7/20*100 = 80
    expect(m.p100).toBe(80);
  });
  it('Top-2 Box · Top-Box · Bottom-2 Box', () => {
    expect(m.t2b).toBeCloseTo(71.43, 2);
    expect(m.tb).toBeCloseTo(42.86, 2);
    expect(m.b2b).toBeCloseTo(14.29, 2);
  });
  it('NSS는 (긍정 − 부정)', () => {
    expect(m.nss).toBeCloseTo(57.14, 2);
  });
  it('지표 괴리는 T2B − 5점 환산', () => {
    expect(m.gap).toBeCloseTo(71.43 - 80, 2);
  });
  it('보통 비중', () => {
    expect(m.neutralShare).toBeCloseTo(14.29, 2);
  });
  it('7점 보정 — 보통 1명을 0.6/0.3/0.1로 분산', () => {
    const neutral = 0.6 * 66.6667 + 0.3 * 50 + 0.1 * 33.3333;
    const expect7 = (3 * 100 + 2 * 75 + neutral + 25) / 7;
    expect(m.bias7).toBeCloseTo(Math.round(expect7 * 100) / 100, 2);
  });
  it('보정 파라미터를 바꾸면 값이 바뀐다', () => {
    const a = computeScale5([3, 3, 3, 3]);
    const b = computeScale5([3, 3, 3, 3], { bias: { pos: 1, neu: 0, neg: 0 } });
    expect(a.bias7).toBeCloseTo(58.33, 1);
    expect(b.bias7).toBeCloseTo(66.67, 1);
  });
  it('응답이 없으면 null을 돌려주고 0으로 나누지 않는다', () => {
    const empty = computeScale5(['', '']);
    expect(empty.n).toBe(0);
    expect(empty.p100).toBeNull();
    expect(empty.missing).toBe(2);
  });
});

describe('7점 척도 · NPS · 범주', () => {
  it('7점 환산은 (평균−1)/6×100', () => {
    const m = computeScale7([7, 6, 5, 4, 3, 2, 1]);
    expect(m.mean).toBe(4);
    expect(m.p100).toBe(50);
    expect(m.t3b).toBeCloseTo(42.86, 2);
    expect(m.nss).toBeCloseTo(0, 2);
  });
  it('NPS는 추천(9~10) − 비추천(0~6)', () => {
    const n = computeNPS([10, 9, 8, 7, 6, 0]);
    expect(n.promoters).toBe(2);
    expect(n.passives).toBe(2);
    expect(n.detractors).toBe(2);
    expect(n.nps).toBe(0);
  });
  it('범주 빈도와 최빈값', () => {
    const c = computeCategory(['가', '나', '가', '']);
    expect(c.n).toBe(3);
    expect(c.top).toBe('가');
    expect(c.freq['가']).toBe(2);
  });
});

describe('샘플 리포트', () => {
  it('응답 64명 · 척도 문항 6 · NPS 1', () => {
    expect(report.ok).toBe(true);
    expect(report.overall.respondents).toBe(64);
    expect(report.overall.items).toBe(6);
    expect(report.npsItem.name).toBe('추천의향');
  });

  it('Q1 수치 — p100 83.13 · T2B 81.25', () => {
    const q1 = report.items.find((i) => i.name === Q[1]);
    expect(q1.n).toBe(64);
    expect(q1.p100).toBe(83.13);
    expect(q1.t2b).toBe(81.25);
    expect(q1.counts[5]).toBe(24);
    expect(q1.counts[4]).toBe(28);
  });

  it('Q4 — 보통 38명, T2B가 5점 환산보다 크게 낮다', () => {
    const q4 = report.items.find((i) => i.name === Q[4]);
    expect(q4.counts[3]).toBe(38);
    expect(q4.p100).toBe(70.31);
    expect(q4.t2b).toBe(40.63);
    expect(q4.gap).toBe(-29.69);
    expect(q4.neutralShare).toBe(59.38);
  });

  it('Q3 — 부정 15명이 NSS를 끌어내린다', () => {
    const q3 = report.items.find((i) => i.name === Q[3]);
    expect(q3.b2b).toBe(23.44);
    expect(q3.nss).toBe(45.31);
  });

  it('순위는 두 지표에서 다르게 매겨진다', () => {
    const byP = report.ranked.byP100.map((i) => i.name);
    const byT = report.ranked.byT2B.map((i) => i.name);
    expect(byP[0]).toBe(Q[2]);
    expect(byT[0]).toBe(Q[2]);
    expect(byP).not.toEqual(byT);
    const q6 = report.scaleItems.find((i) => i.name === Q[6]);
    expect(Math.abs(q6.rankShift)).toBeGreaterThanOrEqual(2);
  });

  it('NPS 17.19 (추천 26 · 중립 23 · 비추천 15)', () => {
    expect(report.npsItem.nps).toBe(17.19);
    expect(report.npsItem.promoters).toBe(26);
    expect(report.npsItem.detractors).toBe(15);
  });

  it('괴리 목록은 절대값 큰 순서', () => {
    expect(report.gaps[0].name).toBe(Q[4]);
    expect(Math.abs(report.gaps[0].gap)).toBeGreaterThan(Math.abs(report.gaps[1].gap));
  });
});

describe('교차분석', () => {
  const gi = mapping.findIndex((c) => c.name === '소속');
  const qi = mapping.findIndex((c) => c.name === Q[4]);
  const ct = crosstab(table, gi, qi);

  it('소속 4개 집단의 n 합이 64', () => {
    expect(ct.rows).toHaveLength(4);
    expect(ct.rows.reduce((a, r) => a + r.n, 0)).toBe(64);
  });
  it('집단별 T2B 를 낸다', () => {
    const total = ct.rows.reduce((a, r) => a + r.t2b, 0);
    expect(total).toBeGreaterThan(0);
    expect(ct.rows.every((r) => r.t2b !== null)).toBe(true);
  });
  it('5명 미만 집단을 표시한다', () => {
    const small = crosstab(
      parseCSV('g,q\nA,5\nA,4\nA,5\nB,3\nB,4\nB,5\nB,4\nB,5'),
      0, 1,
    );
    expect(small.rows.find((r) => r.name === 'A').small).toBe(true);
    expect(small.smallSample).toBe(true);
  });
});

describe('해석과 내보내기', () => {
  it('해석 문장에 핵심 수치가 들어간다', () => {
    const lines = narrate(report).join(' ');
    expect(lines).toContain('응답 64명');
    expect(lines).toContain('Q4');
    expect(lines).toContain('NPS');
    expect(lines).toContain('개선 우선순위');
  });

  it('CSV 내보내기 — 머리글과 문항 수', () => {
    const csv = toCSV(report);
    const lines = csv.split('\n');
    expect(lines[0]).toContain('5점환산(100)');
    expect(lines).toHaveLength(1 + report.items.length);
    expect(csv).toContain(`${Q[4]},5점 척도,64`);
  });

  it('Markdown 내보내기 — 표와 해석', () => {
    const md = toMarkdown(report, { title: '테스트 분석', date: '2026-12-08' });
    expect(md).toContain('# 테스트 분석');
    expect(md).toContain('| 문항 | n | 5점 환산 |');
    expect(md).toContain('## 지표 괴리');
  });

  it('JSON 내보내기 — 파싱 가능하고 수치가 보존된다', () => {
    const payload = JSON.parse(toJSON(report));
    expect(payload.overall.respondents).toBe(64);
    expect(payload.items.find((i) => i.name === Q[4]).t2b).toBe(40.63);
    expect(payload.narrative.length).toBeGreaterThan(3);
  });

  it('버전', () => {
    expect(VERSION).toBe('1.0.0');
  });
});
