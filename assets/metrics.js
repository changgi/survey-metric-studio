/*!
 * metrics.js v1.0.0 — 설문 다지표 분석 엔진
 *
 * 브라우저 화면(index.html)과 Node 테스트(vitest)가 같은 파일을 쓴다. 외부 의존 0.
 *
 * 왜 여러 지표인가
 *   5점 척도를 100점으로 환산하는 관행식은 「보통」에 50점을 준다. 그래서 부정이 한 명도 없어도
 *   점수가 깎이고, 반대로 보통이 많은 문항은 70점대로 보여 실제 긍정 비율(40%)과 큰 간격이 생긴다.
 *   같은 데이터를 Top-2 Box·Top-Box·NSS·7점 보정으로 나란히 놓아야 그 간격이 보인다.
 *
 *  5점 환산(현행)   (매우만족×20 + 만족×16 + 보통×12 + 불만족×8 + 매우불만족×4) ÷ n ÷ 20 × 100
 *  Top-2 Box (T2B) (매우만족 + 만족) ÷ n × 100
 *  Top-Box (TB)     매우만족 ÷ n × 100
 *  NSS              ((매우만족+만족) − (불만족+매우불만족)) ÷ n × 100   (−100 ~ +100)
 *  7점 보정          보통 응답을 7점 척도였다면 다소만족·보통·다소불만으로 분산했다고 가정
 *                   (기본 0.6 / 0.3 / 0.1 → 66.67 · 50 · 33.33)
 */

export const SCALE5_WEIGHTS = { 5: 20, 4: 16, 3: 12, 2: 8, 1: 4 };
export const SCALE5_LABELS = ['매우 불만족', '불만족', '보통', '만족', '매우 만족'];
export const SCALE7_LABELS = ['매우 불만족', '불만족', '다소 불만족', '보통', '다소 만족', '만족', '매우 만족'];
export const DEFAULT_BIAS = { pos: 0.6, neu: 0.3, neg: 0.1 };
export const BIAS_SCORES = { pos: 66.6667, neu: 50, neg: 33.3333 };
export const VERSION = '1.0.0';

/* ── CSV ─────────────────────────────────────────────────────────────────── */

/** 구분자(, ; \t)를 세어 가장 많이 나오는 것을 고른다. 따옴표 안은 세지 않는다. */
export function detectDelimiter(text) {
  const sample = String(text || '').split(/\r?\n/).slice(0, 5).join('\n');
  const counts = { ',': 0, ';': 0, '\t': 0 };
  let quoted = false;
  for (const ch of sample) {
    if (ch === '"') quoted = !quoted;
    else if (!quoted && counts[ch] !== undefined) counts[ch]++;
  }
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0] || ',';
}

export function parseCSV(text, delimiter) {
  let src = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!src) return { headers: [], rows: [], delimiter: ',' };
  const d = delimiter || detectDelimiter(src);
  const rows = [];
  let field = '';
  let row = [];
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (quoted) {
      if (ch === '"') {
        if (src[i + 1] === '"') { field += '"'; i++; }
        else quoted = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') { quoted = true; continue; }
    if (ch === d) { row.push(field); field = ''; continue; }
    if (ch === '\n') { row.push(field); rows.push(row); row = []; field = ''; continue; }
    field += ch;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }

  let headers = (rows.shift() || []).map((h, i) => h.trim() || `열${i + 1}`);
  const width = headers.length;
  const body = rows
    .filter((r) => r.some((c) => String(c).trim() !== ''))
    .map((r) => {
      const out = r.slice(0, width);
      while (out.length < width) out.push('');
      return out.map((c) => String(c).trim());
    });
  if (!headers.length && body.length) headers = body[0].map((_, i) => `열${i + 1}`);
  return { headers, rows: body, delimiter: d };
}

/* ── 열 유형 ─────────────────────────────────────────────────────────────── */

const NUM_RE = /^-?\d+(\.\d+)?$/;

export function detectColumnType(header, values) {
  const clean = values.filter((v) => String(v).trim() !== '');
  if (!clean.length) return 'empty';
  const nums = clean.filter((v) => NUM_RE.test(String(v).trim())).map(Number);
  const numeric = nums.length / clean.length >= 0.9;
  const name = String(header || '');

  if (numeric) {
    const allInt = nums.every((n) => Number.isInteger(n));
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    if (allInt && min >= 1 && max <= 5 && max > 2) return 'scale5';
    if (allInt && min >= 1 && max <= 7 && max > 5) return 'scale7';
    if (allInt && min >= 0 && max <= 10) return /추천|nps|의향|recommend/i.test(name) ? 'nps' : 'number';
    return 'number';
  }
  const uniq = new Set(clean.map((v) => String(v).trim()));
  if (/^(응답\s*id|id|번호|no\.?)$/i.test(name)) return 'id';
  if (uniq.size <= Math.max(12, clean.length * 0.4) && clean.every((v) => String(v).length <= 24)) return 'category';
  return 'text';
}

export function profileColumns(table) {
  return table.headers.map((header, index) => {
    const values = table.rows.map((r) => r[index]);
    const type = detectColumnType(header, values);
    return { index, name: header, type, values };
  });
}

/* ── 지표 ────────────────────────────────────────────────────────────────── */

export function mean(values) {
  if (!values.length) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

export function stdev(values) {
  if (values.length < 2) return 0;
  const m = mean(values);
  const variance = values.reduce((acc, v) => acc + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

export function pct(part, whole) {
  return whole ? (part / whole) * 100 : null;
}

const round2 = (n) => (n === null || Number.isNaN(n) ? null : Math.round(n * 100) / 100);

/** 5점 척도 — 지표 6종을 한 번에 낸다. */
export function computeScale5(values, opts = {}) {
  const bias = { ...DEFAULT_BIAS, ...(opts.bias || {}) };
  const nums = values.map((v) => Number(v)).filter((n) => Number.isFinite(n) && n >= 1 && n <= 5);
  const missing = values.filter((v) => String(v).trim() === '').length;
  const invalid = values.length - nums.length - missing;
  const n = nums.length;
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const v of nums) counts[v]++;
  if (!n) {
    return { type: 'scale5', n: 0, missing, invalid, counts, mean: null, sd: null, p100: null, t2b: null, tb: null, b2b: null, nss: null, bias7: null, gap: null, neutralShare: null, distributionPct: {} };
  }
  const weighted = Object.entries(SCALE5_WEIGHTS).reduce((acc, [k, w]) => acc + counts[k] * w, 0);
  const p100 = (weighted / n / 20) * 100;
  const t2b = pct(counts[5] + counts[4], n);
  const tb = pct(counts[5], n);
  const b2b = pct(counts[1] + counts[2], n);
  const nss = pct(counts[5] + counts[4] - counts[1] - counts[2], n);
  const neutralScore = bias.pos * BIAS_SCORES.pos + bias.neu * BIAS_SCORES.neu + bias.neg * BIAS_SCORES.neg;
  const bias7 = (counts[5] * 100 + counts[4] * 75 + counts[3] * neutralScore + counts[2] * 25 + counts[1] * 0) / n;
  const distributionPct = {};
  for (let v = 1; v <= 5; v++) distributionPct[v] = pct(counts[v], n);
  return {
    type: 'scale5', n, missing, invalid, counts,
    mean: round2(mean(nums)), sd: round2(stdev(nums)),
    p100: round2(p100), t2b: round2(t2b), tb: round2(tb), b2b: round2(b2b), nss: round2(nss),
    bias7: round2(bias7), gap: round2(t2b - p100), neutralShare: round2(pct(counts[3], n)),
    distributionPct,
  };
}

/** 7점 척도 — 실제 7점 응답. */
export function computeScale7(values) {
  const nums = values.map((v) => Number(v)).filter((n) => Number.isFinite(n) && n >= 1 && n <= 7);
  const missing = values.filter((v) => String(v).trim() === '').length;
  const n = nums.length;
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0, 7: 0 };
  for (const v of nums) counts[v]++;
  if (!n) {
    return { type: 'scale7', n: 0, missing, counts, mean: null, sd: null, p100: null, t3b: null, nss: null, distributionPct: {} };
  }
  const m = mean(nums);
  return {
    type: 'scale7', n, missing, invalid: values.length - n - missing, counts,
    mean: round2(m), sd: round2(stdev(nums)),
    p100: round2(((m - 1) / 6) * 100),
    t3b: round2(pct(counts[7] + counts[6] + counts[5], n)),
    nss: round2(pct(counts[7] + counts[6] + counts[5] - counts[1] - counts[2] - counts[3], n)),
    distributionPct: Object.fromEntries(Object.entries(counts).map(([k, c]) => [k, pct(c, n)])),
  };
}

/** 추천의향(NPS) 0~10. */
export function computeNPS(values) {
  const nums = values.map((v) => Number(v)).filter((n) => Number.isFinite(n) && n >= 0 && n <= 10);
  const n = nums.length;
  const missing = values.filter((v) => String(v).trim() === '').length;
  const promoters = nums.filter((v) => v >= 9).length;
  const passives = nums.filter((v) => v >= 7 && v <= 8).length;
  const detractors = nums.filter((v) => v <= 6).length;
  return {
    type: 'nps', n, missing, invalid: values.length - n - missing,
    promoters, passives, detractors,
    nps: n ? round2(pct(promoters - detractors, n)) : null,
    mean: round2(mean(nums)),
    distributionPct: { promoters: pct(promoters, n), passives: pct(passives, n), detractors: pct(detractors, n) },
  };
}

/** 범주형 — 빈도. */
export function computeCategory(values) {
  const clean = values.filter((v) => String(v).trim() !== '');
  const freq = {};
  for (const v of clean) freq[v] = (freq[v] || 0) + 1;
  const entries = Object.entries(freq).sort((a, b) => b[1] - a[1]);
  return {
    type: 'category', n: clean.length, missing: values.length - clean.length,
    unique: entries.length, freq, top: entries[0] ? entries[0][0] : null,
    distributionPct: Object.fromEntries(entries.map(([k, c]) => [k, pct(c, clean.length)])),
  };
}

export function computeColumn(profile) {
  switch (profile.type) {
    case 'scale5': return computeScale5(profile.values);
    case 'scale7': return computeScale7(profile.values);
    case 'nps': return computeNPS(profile.values);
    case 'category': return computeCategory(profile.values);
    case 'number': {
      const nums = profile.values.map(Number).filter(Number.isFinite);
      return { type: 'number', n: nums.length, mean: round2(mean(nums)), min: Math.min(...nums), max: Math.max(...nums) };
    }
    default:
      return { type: profile.type, n: profile.values.filter((v) => String(v).trim() !== '').length };
  }
}

/* ── 리포트 ──────────────────────────────────────────────────────────────── */

export function buildReport(table, mapping, opts = {}) {
  const columns = mapping.map((m) => ({ ...m, values: table.rows.map((r) => r[m.index]) }));
  const items = [];
  for (const col of columns) {
    const m = computeColumn(col);
    if (m.type === 'scale5' || m.type === 'scale7' || m.type === 'nps') {
      items.push({ name: col.name, index: col.index, ...m });
    }
  }
  const scaleItems = items.filter((i) => i.type === 'scale5' || i.type === 'scale7');
  const byP100 = [...scaleItems].sort((a, b) => (b.p100 ?? -1) - (a.p100 ?? -1));
  const byT2B = [...scaleItems].sort((a, b) => (b.t2b ?? b.t3b ?? -1) - (a.t2b ?? a.t3b ?? -1));
  byP100.forEach((item, i) => { item.rankP100 = i + 1; });
  byT2B.forEach((item, i) => { item.rankT2B = i + 1; });
  for (const item of scaleItems) item.rankShift = item.rankP100 - item.rankT2B;

  const npsItem = items.find((i) => i.type === 'nps') || null;
  const respondents = table.rows.length;
  const overall = {
    respondents,
    columns: table.headers.length,
    items: scaleItems.length,
    meanP100: round2(mean(scaleItems.map((i) => i.p100).filter((v) => v !== null))),
    meanT2B: round2(mean(scaleItems.map((i) => (i.t2b ?? i.t3b)).filter((v) => v !== null))),
    nps: npsItem ? npsItem.nps : null,
    completion: round2(pct(scaleItems.reduce((a, i) => a + i.n, 0), respondents * Math.max(1, scaleItems.length))),
  };

  const gaps = scaleItems
    .map((i) => ({ name: i.name, gap: i.type === 'scale5' ? round2(i.t2b - i.p100) : null, neutralShare: i.neutralShare }))
    .filter((g) => g.gap !== null)
    .sort((a, b) => Math.abs(b.gap) - Math.abs(a.gap));

  return {
    ok: items.length > 0,
    reason: items.length ? '' : '척도 문항(1~5 · 1~7 · 0~10 추천의향)을 찾지 못했습니다. 열 유형을 직접 지정해 주세요.',
    generatedAt: new Date().toISOString(),
    options: opts,
    table: { headers: table.headers, rows: table.rows.length },
    columns: columns.map((c) => ({ index: c.index, name: c.name, type: c.type })),
    items,
    scaleItems,
    ranked: { byP100, byT2B },
    npsItem,
    overall,
    gaps,
    categories: columns.filter((c) => c.type === 'category').map((c) => ({ name: c.name, index: c.index, ...computeCategory(c.values) })),
  };
}

/* ── 교차분석 ────────────────────────────────────────────────────────────── */

export function crosstab(table, groupIndex, itemIndex, type = 'scale5', opts = {}) {
  const groups = new Map();
  for (const row of table.rows) {
    const key = row[groupIndex] || '(미기재)';
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(row[itemIndex]);
  }
  const rows = [];
  for (const [name, values] of groups) {
    const m = type === 'scale7' ? computeScale7(values) : type === 'nps' ? computeNPS(values) : computeScale5(values, opts);
    rows.push({
      name,
      n: m.n,
      mean: m.mean,
      p100: m.p100 ?? null,
      t2b: m.t2b ?? m.t3b ?? null,
      nss: m.nss,
      small: m.n < 5,
    });
  }
  rows.sort((a, b) => b.n - a.n);
  const diff = rows.length > 1 ? round2((rows[0].p100 ?? 0) - (rows[rows.length - 1].p100 ?? 0)) : 0;
  return { rows, diff, smallSample: rows.some((r) => r.small) };
}

/* ── 해석 문장 ───────────────────────────────────────────────────────────── */

export function narrate(report) {
  const out = [];
  const s = report.overall;
  if (!report.ok) return ['척도 문항을 찾지 못해 해석할 수 없습니다.'];
  out.push(`응답 ${s.respondents}명, 척도 문항 ${s.items}개. 완성도 ${s.completion}%.`);
  const top = report.ranked.byP100[0];
  const bottom = report.ranked.byP100[report.ranked.byP100.length - 1];
  if (top && bottom && top !== bottom) {
    out.push(`5점 환산 기준 가장 높은 문항은 「${top.name}」 ${top.p100}점, 가장 낮은 문항은 「${bottom.name}」 ${bottom.p100}점입니다.`);
  }
  const shifted = [...report.scaleItems].filter((i) => Math.abs(i.rankShift) >= 2).sort((a, b) => Math.abs(b.rankShift) - Math.abs(a.rankShift))[0];
  if (shifted) {
    out.push(`「${shifted.name}」은 5점 환산 ${shifted.rankP100}위·Top-2 Box ${shifted.rankT2B}위로 순위가 ${Math.abs(shifted.rankShift)}계단 달라집니다 — 어느 지표로 보고하느냐에 따라 결론이 바뀌는 문항입니다.`);
  }
  const widest = report.gaps[0];
  if (widest && Math.abs(widest.gap) >= 5) {
    if (widest.gap < 0) {
      out.push(`「${widest.name}」은 보통 응답이 ${widest.neutralShare}%로 많아 Top-2 Box(${report.scaleItems.find((i) => i.name === widest.name)?.t2b}%)가 5점 환산(${report.scaleItems.find((i) => i.name === widest.name)?.p100}점)보다 크게 낮습니다. 개선 여지가 「보통」에 숨어 있다는 뜻입니다.`);
    } else {
      out.push(`「${widest.name}」은 5점 환산이 Top-2 Box보다 ${widest.gap}점 낮습니다. 보통을 50점으로 계산하는 현행 환산의 특성입니다.`);
    }
  }
  if (report.npsItem) {
    const n = report.npsItem;
    const verdict = n.nps >= 50 ? '매우 우수' : n.nps >= 30 ? '양호' : n.nps >= 0 ? '보통' : '개선 필요';
    out.push(`추천의향은 NPS ${n.nps} (추천 ${n.promoters}명 · 중립 ${n.passives}명 · 비추천 ${n.detractors}명)으로 ${verdict} 구간입니다.`);
  }
  const weak = [...report.scaleItems].sort((a, b) => (a.t2b ?? a.t3b ?? 0) - (b.t2b ?? b.t3b ?? 0)).slice(0, 2);
  if (weak.length) {
    out.push(`개선 우선순위는 ${weak.map((w) => `「${w.name}」(T2B ${w.t2b ?? w.t3b}%)`).join(', ')}입니다.`);
  }
  return out;
}

/* ── 내보내기 ────────────────────────────────────────────────────────────── */

export function csvCell(v) {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCSV(report) {
  const head = ['문항', '유형', '응답수', '결측', '평균', '표준편차', '5점환산(100)', 'Top-2 Box(%)', 'Top-Box(%)', 'Bottom-2 Box(%)', 'NSS', '7점보정(100)', '보통비중(%)', '지표괴리(T2B−100)'];
  const lines = [head.map(csvCell).join(',')];
  for (const i of report.items) {
    if (i.type === 'nps') {
      lines.push([i.name, 'NPS', i.n, i.missing, i.mean, '', '', `추천 ${i.promoters}`, `중립 ${i.passives}`, `비추천 ${i.detractors}`, i.nps, '', '', ''].map(csvCell).join(','));
      continue;
    }
    lines.push([
      i.name,
      i.type === 'scale7' ? '7점 척도' : '5점 척도',
      i.n, i.missing, i.mean, i.sd, i.p100,
      i.t2b ?? i.t3b ?? '', i.tb ?? '', i.b2b ?? '', i.nss,
      i.bias7 ?? '', i.neutralShare ?? '', i.gap ?? '',
    ].map(csvCell).join(','));
  }
  return lines.join('\n');
}

export function toMarkdown(report, meta = {}) {
  const out = [];
  const s = report.overall;
  out.push(`# ${meta.title || '만족도 설문 다지표 분석'}`);
  out.push('');
  out.push(`- 분석일: ${meta.date || new Date().toISOString().slice(0, 10)}`);
  out.push(`- 자료: ${meta.source || '붙여넣은 CSV'}`);
  out.push(`- 응답 ${s.respondents}명 · 척도 문항 ${s.items}개 · 완성도 ${s.completion}%`);
  out.push('');
  out.push('## 지표 요약');
  out.push('');
  out.push('| 문항 | n | 5점 환산 | Top-2 Box | Top-Box | NSS | 7점 보정 | 보통 비중 |');
  out.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const i of report.scaleItems) {
    out.push(`| ${i.name} | ${i.n} | ${i.p100} | ${i.t2b ?? i.t3b} | ${i.tb ?? '—'} | ${i.nss} | ${i.bias7 ?? '—'} | ${i.neutralShare ?? '—'} |`);
  }
  if (report.npsItem) {
    const n = report.npsItem;
    out.push(`| ${n.name} (NPS) | ${n.n} | — | — | — | ${n.nps} | — | — |`);
  }
  out.push('');
  out.push('## 해석');
  out.push('');
  for (const line of narrate(report)) out.push(`- ${line}`);
  if (report.gaps.length) {
    out.push('');
    out.push('## 지표 괴리 (Top-2 Box − 5점 환산)');
    out.push('');
    for (const g of report.gaps) out.push(`- ${g.name}: ${g.gap > 0 ? '+' : ''}${g.gap} (보통 ${g.neutralShare}%)`);
  }
  return out.join('\n');
}

export function toJSON(report, meta = {}) {
  return JSON.stringify({
    generator: `survey-metric-studio ${VERSION}`,
    ...meta,
    overall: report.overall,
    items: report.items.map((i) => ({
      name: i.name, type: i.type, n: i.n, missing: i.missing,
      counts: i.counts || null, mean: i.mean, sd: i.sd ?? null,
      p100: i.p100 ?? null, t2b: i.t2b ?? i.t3b ?? null, tb: i.tb ?? null, b2b: i.b2b ?? null,
      nss: i.nss ?? null, bias7: i.bias7 ?? null, nps: i.nps ?? null,
      rankP100: i.rankP100 ?? null, rankT2B: i.rankT2B ?? null,
    })),
    gaps: report.gaps,
    narrative: narrate(report),
  }, null, 2);
}
