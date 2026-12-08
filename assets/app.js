/* app.js — 화면 조립. 계산은 metrics.js 에만 있다. */
import {
  parseCSV,
  profileColumns,
  buildReport,
  crosstab,
  narrate,
  toCSV,
  toMarkdown,
  toJSON,
  VERSION,
} from './metrics.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const TYPE_LABEL = {
  scale5: '5점 척도',
  scale7: '7점 척도',
  nps: '추천의향(0~10)',
  category: '범주',
  number: '숫자',
  id: '식별자',
  text: '주관식',
  empty: '비어 있음',
};

const state = {
  table: null,
  columns: [],
  report: null,
  sort: 'p100',
  bias: [0.6, 0.3, 0.1],
  listwise: false,
  labels: { source: '붙여넣은 CSV' },
};

const el = {
  text: $('#csv-text'),
  file: $('#csv-file'),
  meta: $('#data-meta'),
  run: $('#run-analyze'),
  map: $('#map'),
  kpis: $('#kpis'),
  tableBody: $('#metric-body'),
  metricsNote: $('#metrics-note'),
  gaps: $('#gaps'),
  items: $('#items-list'),
  crossGroup: $('#cross-group'),
  crossItem: $('#cross-item'),
  crossNote: $('#cross-note'),
  crossBars: $('#cross-bars'),
  narrative: $('#narrative'),
  copyNote: $('#copy-note'),
  biasPreset: $('#bias-preset'),
  missing: $('#missing-opt'),
  sort: $('#sort-metric'),
};

/* ── 자료 읽기 ───────────────────────────────────────────── */

function readText(text, source) {
  if (!String(text || '').trim()) {
    state.table = null;
    state.columns = [];
    el.run.disabled = true;
    el.map.hidden = true;
    el.meta.textContent = '비어 있음';
    return;
  }
  state.table = parseCSV(text);
  state.labels.source = source || '붙여넣은 CSV';
  state.columns = profileColumns(state.table);
  el.meta.textContent = `${state.table.rows.length.toLocaleString('ko-KR')}행 × ${state.table.headers.length}열`;
  renderMap();
  el.run.disabled = state.table.rows.length === 0;
}

function renderMap() {
  if (!state.columns.length) {
    el.map.hidden = true;
    return;
  }
  el.map.hidden = false;
  el.map.innerHTML = state.columns
    .map((c, i) => `
      <div class="map-item" data-type="${c.type}">
        <span class="type-dot" aria-hidden="true"></span>
        <b title="${escapeAttr(c.name)}">${escapeHTML(c.name)}</b>
        <label class="visually-hidden" for="type-${i}">${escapeHTML(c.name)} 열 유형</label>
        <select id="type-${i}" data-index="${i}">
          ${Object.entries(TYPE_LABEL).map(([value, label]) => `<option value="${value}"${value === c.type ? ' selected' : ''}>${label}</option>`).join('')}
        </select>
      </div>`)
    .join('');
}

/* ── 분석 ────────────────────────────────────────────────── */

function analyze(opts = {}) {
  if (!state.table) return;
  const [pos, neu, neg] = state.bias;
  let table = state.table;
  if (state.listwise) {
    const scaleIdx = state.columns.filter((c) => c.type === 'scale5' || c.type === 'scale7').map((c) => c.index);
    table = {
      ...table,
      rows: table.rows.filter((r) => scaleIdx.every((i) => String(r[i]).trim() !== '')),
    };
  }
  const mapping = state.columns.map((c) => ({
    index: c.index,
    name: c.name,
    type: c.type === 'id' || c.type === 'empty' ? 'text' : c.type,
  }));
  const report = buildReport(table, mapping, { bias: { pos, neu, neg }, listwise: state.listwise });
  state.report = report;
  if (!report.ok) {
    el.metricsNote.textContent = report.reason;
    return;
  }
  $('#metrics').hidden = false;
  $('#items').hidden = false;
  $('#cross').hidden = false;
  $('#report').hidden = false;
  renderKPIs(report);
  renderTable();
  renderGaps(report);
  renderItems(report);
  buildCrossOptions(report);
  renderCross();
  renderNarrative(report);
  if (opts.scroll !== false) $('#metrics').scrollIntoView({ block: 'start', behavior: 'smooth' });
}

function grade(v) {
  if (v === null || v === undefined) return '';
  if (v >= 80) return 'good';
  if (v >= 60) return 'warn';
  return 'bad';
}

function gradeNPS(v) {
  if (v === null || v === undefined) return '';
  if (v >= 50) return 'good';
  if (v >= 0) return 'warn';
  return 'bad';
}

function renderKPIs(report) {
  const s = report.overall;
  el.kpis.innerHTML = `
    <div class="kpi"><span>응답</span><b>${s.respondents}</b><em>척도 문항 ${s.items}개</em></div>
    <div class="kpi ${grade(s.meanP100)}"><span>평균 5점 환산</span><b>${s.meanP100 ?? '—'}</b><em>현행 방식</em></div>
    <div class="kpi ${grade(s.meanT2B)}"><span>평균 Top-2 Box</span><b>${s.meanT2B ?? '—'}</b><em>긍정 응답 비율</em></div>
    <div class="kpi ${report.npsItem ? gradeNPS(report.npsItem.nps) : ''}"><span>NPS</span><b>${report.npsItem ? report.npsItem.nps : '—'}</b><em>${report.npsItem ? `추천 ${report.npsItem.promoters} · 비추천 ${report.npsItem.detractors}` : '추천의향 문항 없음'}</em></div>`;
}

function sortedItems(report) {
  const items = [...report.scaleItems];
  const key = state.sort;
  if (key === 'name') return items;
  if (key === 'neutral') return items.sort((a, b) => (b.neutralShare ?? 0) - (a.neutralShare ?? 0));
  if (key === 't2b') return items.sort((a, b) => (b.t2b ?? b.t3b ?? 0) - (a.t2b ?? a.t3b ?? 0));
  if (key === 'nss') return items.sort((a, b) => (b.nss ?? 0) - (a.nss ?? 0));
  return items.sort((a, b) => (b.p100 ?? 0) - (a.p100 ?? 0));
}

function shiftHTML(item) {
  if (item.rankShift === undefined || item.rankShift === null) return '';
  if (item.rankShift === 0) return '<span class="shift flat">–</span>';
  const cls = item.rankShift > 0 ? 'up' : 'down';
  const mark = item.rankShift > 0 ? '▲' : '▼';
  return `<span class="shift ${cls}">${mark}${Math.abs(item.rankShift)}</span>`;
}

const SEVEN_CLASS = { 7: 5, 6: 5, 5: 4, 4: 3, 3: 2, 2: 1, 1: 1 };

function distHTML(item, large = false) {
  const pct = item.distributionPct || {};
  const max = item.type === 'scale5' ? 5 : 7;
  const parts = [];
  for (let v = max; v >= 1; v--) {
    const w = pct[v] || 0;
    if (w <= 0) continue;
    const cls = max === 5 ? v : SEVEN_CLASS[v];
    parts.push(`<i class="p${cls}" style="width:${w}%" title="${v}점 ${w.toFixed(1)}%"></i>`);
  }
  return `<div class="dist${large ? ' lg' : ''}" role="img" aria-label="${escapeAttr(item.name)} 응답 분포">${parts.join('')}</div>`;
}

function renderTable() {
  const report = state.report;
  const items = sortedItems(report);
  const rows = items.map((i) => `
    <tr>
      <td>${escapeHTML(i.name)}${distHTML(i)}</td>
      <td>${i.n}</td>
      <td class="val-strong">${i.p100 ?? '—'}</td>
      <td class="val-strong">${i.t2b ?? i.t3b ?? '—'}</td>
      <td>${i.tb ?? '—'}</td>
      <td>${i.nss ?? '—'}</td>
      <td>${i.bias7 ?? '—'}</td>
      <td>${i.neutralShare ?? '—'}<span style="font-size:12px;color:var(--faint)">%</span></td>
      <td><span class="rank">${i.rankP100}</span>→<span class="rank">${i.rankT2B}</span> ${shiftHTML(i)}</td>
    </tr>`);
  if (report.npsItem) {
    const n = report.npsItem;
    rows.push(`
      <tr>
        <td>${escapeHTML(n.name)}<span class="mini">추천의향 0~10</span></td>
        <td>${n.n}</td>
        <td colspan="6" class="mini" style="text-align:left">추천 ${n.promoters}명 · 중립 ${n.passives}명 · 비추천 ${n.detractors}명</td>
        <td colspan="2"><span class="val-strong">NPS ${n.nps}</span></td>
      </tr>`);
  }
  el.tableBody.innerHTML = rows.join('');
  el.metricsNote.textContent = `문항 ${report.scaleItems.length}개 · 응답 ${report.overall.respondents}명`;
}

function renderGaps(report) {
  const list = report.gaps;
  if (!list.length) {
    el.gaps.innerHTML = '<p style="color:var(--muted);font-size:15px">5점 척도 문항이 없어 괴리를 계산하지 않았습니다.</p>';
    return;
  }
  el.gaps.innerHTML = list
    .map((g) => {
      const width = Math.min(50, Math.abs(g.gap) / 40 * 50);
      const neg = g.gap < 0;
      const style = neg ? `right:50%;width:${width}%` : `left:50%;width:${width}%`;
      return `
        <div class="gap-row">
          <b>${escapeHTML(g.name)}</b>
          <div class="gap-track"><span class="gap-bar ${neg ? 'neg' : ''}" style="${style}"></span></div>
          <span class="gap-val" style="color:${neg ? 'var(--rose)' : 'var(--teal)'}">${g.gap > 0 ? '+' : ''}${g.gap}</span>
        </div>`;
    })
    .join('');
}

function renderItems(report) {
  el.items.innerHTML = report.scaleItems
    .map((i) => {
      const t2b = i.t2b ?? i.t3b;
      const notes = [];
      if ((i.neutralShare ?? 0) >= 40) notes.push(`보통이 ${i.neutralShare}%입니다 — Top-2 Box(${t2b}%)와 5점 환산(${i.p100}점)의 간격이 ${i.gap ?? 0}점 벌어졌습니다.`);
      if ((i.b2b ?? 0) >= 20) notes.push(`부정 응답이 ${i.b2b}%입니다 — NSS(${i.nss})가 그만큼 끌어내려졌습니다.`);
      if (Math.abs(i.rankShift || 0) >= 2) notes.push(`5점 환산 ${i.rankP100}위·Top-2 Box ${i.rankT2B}위로 순위가 달라집니다.`);
      if (!notes.length) notes.push('두 지표가 같은 방향을 가리킵니다 — 분포와 점수가 어긋나지 않습니다.');
      return `
        <article class="item">
          <div class="item-top">
            <h3>${escapeHTML(i.name)}</h3>
            <span class="n">n=${i.n} · 평균 ${i.mean} · 표준편차 ${i.sd}</span>
            <span class="big">${i.p100}<small>5점 환산</small></span>
          </div>
          ${distHTML(i, true)}
          <div class="chips">
            <span class="chipm ${t2b >= 80 ? 'hi' : t2b < 60 ? 'lo' : ''}">Top-2 Box <b>${t2b}</b></span>
            <span class="chipm">Top-Box <b>${i.tb ?? '—'}</b></span>
            <span class="chipm ${(i.b2b ?? 0) >= 20 ? 'lo' : ''}">Bottom-2 <b>${i.b2b ?? '—'}</b></span>
            <span class="chipm ${(i.nss ?? 0) < 50 ? 'lo' : 'hi'}">NSS <b>${i.nss ?? '—'}</b></span>
            <span class="chipm">7점 보정 <b>${i.bias7 ?? '—'}</b></span>
            <span class="chipm">보통 <b>${i.neutralShare ?? '—'}%</b></span>
          </div>
          <p class="item-note">${escapeHTML(notes.join(' '))}</p>
        </article>`;
    })
    .join('');
}

/* ── 교차 ────────────────────────────────────────────────── */

function buildCrossOptions(report) {
  const cats = report.categories.filter((c) => c.unique >= 2 && c.unique <= 12);
  el.crossGroup.innerHTML = cats.map((c) => `<option value="${c.index}">${escapeHTML(c.name)}</option>`).join('');
  el.crossItem.innerHTML = report.scaleItems.map((i) => `<option value="${i.index}">${escapeHTML(i.name)}</option>`).join('');
  if (!cats.length) {
    el.crossBars.innerHTML = '<p style="color:var(--muted);font-size:15px">집단을 나눌 범주 열(소속·직급 등)이 없습니다.</p>';
    el.crossGroup.disabled = true;
  } else {
    el.crossGroup.disabled = false;
  }
}

function renderCross() {
  const report = state.report;
  if (!report || !report.ok) return;
  const gIdx = Number(el.crossGroup.value);
  const iIdx = Number(el.crossItem.value);
  if (Number.isNaN(gIdx) || Number.isNaN(iIdx)) return;
  const item = report.items.find((i) => i.index === iIdx);
  const ct = crosstab(state.table, gIdx, iIdx, item ? item.type : 'scale5', { bias: { pos: state.bias[0], neu: state.bias[1], neg: state.bias[2] } });
  const max = 100;
  el.crossBars.innerHTML = ct.rows
    .map((r) => `
      <div class="bar-row">
        <b>${escapeHTML(r.name)}${r.small ? ' <span class="mini">n&lt;5</span>' : ''}</b>
        <div class="bar-track"><div class="bar-fill" style="width:${Math.max(0, Math.min(100, r.p100 ?? 0)) / max * 100}%"></div></div>
        <span class="bar-val">${r.p100 ?? '—'} <span style="color:var(--faint)">· T2B ${r.t2b ?? '—'}</span></span>
      </div>`)
    .join('');
  el.crossNote.textContent = `n=${ct.rows.reduce((a, r) => a + r.n, 0)} · 집단 간 5점 환산 차이 ${ct.diff}점${ct.smallSample ? ' · 5명 미만 집단 포함(해석 주의)' : ''}`;
}

/* ── 리포트 ──────────────────────────────────────────────── */

function renderNarrative(report) {
  const lines = narrate(report);
  el.narrative.innerHTML = lines.map((line) => `<li>${escapeHTML(line)}</li>`).join('');
}

/* ── 내보내기 ────────────────────────────────────────────── */

function download(name, text, mime) {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function stamp() {
  return new Date().toISOString().slice(0, 10).replace(/-/g, '');
}

function meta() {
  return { title: '만족도 설문 다지표 분석', date: new Date().toISOString().slice(0, 10), source: state.labels.source };
}

function requireReport() {
  if (!state.report || !state.report.ok) {
    el.copyNote.textContent = '먼저 자료를 분석해 주세요.';
    return null;
  }
  return state.report;
}

/* ── 작은 도구 ───────────────────────────────────────────── */

function escapeHTML(s) {
  return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function escapeAttr(s) {
  return escapeHTML(s).replace(/"/g, '&quot;');
}

/* ── 이벤트 ─────────────────────────────────────────────── */

function bind() {
  let timer = null;
  el.text.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      readText(el.text.value, '붙여넣은 CSV');
      $('#metrics').hidden = true;
      $('#items').hidden = true;
      $('#cross').hidden = true;
      $('#report').hidden = true;
      state.report = null;
    }, 220);
  });

  el.file.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      el.text.value = String(reader.result || '');
      readText(el.text.value, file.name);
      analyze();
    };
    reader.readAsText(file, 'utf-8');
  });

  el.run.addEventListener('click', () => analyze());

  const loadSample = async () => {
    try {
      const res = await fetch('data/sample-survey.csv', { cache: 'no-store' });
      if (!res.ok) throw new Error('sample');
      el.text.value = await res.text();
      readText(el.text.value, '샘플 만족도 조사 64명');
      analyze();
    } catch (err) {
      el.meta.textContent = '샘플을 불러오지 못했습니다. 파일을 직접 선택해 주세요.';
    }
  };
  $('#load-sample').addEventListener('click', loadSample);
  $('#sample-2').addEventListener('click', loadSample);

  el.map.addEventListener('change', (e) => {
    const sel = e.target.closest('select[data-index]');
    if (!sel) return;
    const idx = Number(sel.dataset.index);
    state.columns[idx].type = sel.value;
    sel.closest('.map-item').dataset.type = sel.value;
    if (state.report) analyze({ scroll: false });
  });

  el.biasPreset.addEventListener('change', () => {
    state.bias = el.biasPreset.value.split(',').map(Number);
    if (state.report) analyze({ scroll: false });
  });

  el.missing.addEventListener('change', () => {
    state.listwise = el.missing.value === 'listwise';
    if (state.report) analyze({ scroll: false });
  });

  el.sort.addEventListener('change', () => {
    state.sort = el.sort.value;
    if (state.report) renderTable();
  });

  el.crossGroup.addEventListener('change', renderCross);
  el.crossItem.addEventListener('change', renderCross);

  $('#exp-csv').addEventListener('click', () => {
    const r = requireReport();
    if (r) download(`만족도-지표-${stamp()}.csv`, `\uFEFF${toCSV(r)}`, 'text/csv');
  });
  $('#exp-md').addEventListener('click', () => {
    const r = requireReport();
    if (r) download(`만족도-분석-${stamp()}.md`, toMarkdown(r, meta()), 'text/markdown');
  });
  $('#exp-json').addEventListener('click', () => {
    const r = requireReport();
    if (r) download(`만족도-분석-${stamp()}.json`, toJSON(r, meta()), 'application/json');
  });
  $('#exp-print').addEventListener('click', () => {
    const r = requireReport();
    if (r) window.print();
  });

  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && document.activeElement === el.text) {
      e.preventDefault();
      if (!el.run.disabled) analyze();
    }
  });
}

bind();

// ?demo=1 — 샘플을 바로 분석한 상태 (공유·검사용)
if (new URLSearchParams(location.search).get('demo') === '1') {
  (async () => {
    try {
      const res = await fetch('data/sample-survey.csv', { cache: 'no-store' });
      el.text.value = await res.text();
      readText(el.text.value, '샘플 만족도 조사 64명');
      analyze({ scroll: false });
    } catch (err) {
      /* 샘플이 없으면 빈 화면으로 둔다 */
    }
  })();
}

void VERSION;
