/*!
 * KO/EN bilingual switch — dictionary overlay, zero network requests.
 *
 *   <script src="i18n.js" data-theme="light" data-slot=".topbar__inner" defer></script>
 *
 * Reads ?lang=en · writes <html lang="en" data-lang="en"> so hub-nav.js follows.
 * The KO/EN control sits in the page header (data-slot) and falls back to a fixed pill.
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"(매우만족×20 + 만족×16 + 보통×12 + 불만족×8 + 매우불만족×4) ÷ n ÷ 20 × 100. 기관 표준으로 널리 쓰이지만, 보통 응답이 많으면 점수가 실제 긍정 비율보다 높게 남습니다.": "(very satisfied×20 + satisfied×16 + neutral×12 + dissatisfied×8 + very dissatisfied×4) ÷ n ÷ 20 × 100. Widely used as an institutional standard, but when neutrals are many the score lands above the real share of positive answers.",
"0 전송 CSV가 브라우저를 떠나지 않음": "0 bytes sent — the CSV stays in the browser",
"01 — 자료": "01 — Data",
"02 — 지표": "02 — Metrics",
"03 — 문항": "03 — Items",
"04 — 교차": "04 — Cross-tab",
"05 — 리포트": "05 — Report",
"06 — 정의": "06 — Definitions",
"37 파이썬 교차검증 항목": "37 Python cross-checks",
"4+2 지표 6종 동시 계산": "4+2 metrics computed together",
"5점 환산": "5-point scale",
"5점 환산 (현행)": "5-point scale (current)",
"5점 환산 높은 순": "5-point scale, high to low",
"5점 환산은 「보통」에 50점을 줍니다. 그래서 부정이 한 명도 없어도 점수가 깎이고, 보통이 몰린 문항은 70점대로 보입니다. 네 가지 지표를 나란히 놓으면 그 간격이 먼저 보입니다.": "A 5-point conversion gives “neutral” 50 points, so the score drops even when nobody answers negatively, and an item crowded with neutrals reads in the low 70s. Put four metrics side by side and that gap is the first thing you see.",
"5점의 「보통」 응답자가 7점 척도였다면 다소만족·보통·다소불만으로 나뉘었을 것이라 가정합니다(기본 60·30·10%). 가정 기반이므로 차기 회차에서 7점으로 실측하는 것이 먼저입니다.": "It assumes that the “neutral” answers on a 5-point scale would have split into somewhat satisfied, neutral and somewhat dissatisfied on a 7-point scale (60·30·10% by default). Because it rests on an assumption, measuring on a 7-point scale next round comes first.",
"7점 보정": "7-pt adj.",
"7점 보정 가정": "7-point adjustment",
"CSV 파일 선택": "Choose CSV file",
"CSV 한 장이면 됩니다": "One CSV is enough",
"GitHub 저장소": "GitHub repository",
"MIT 라이선스": "MIT licence",
"Metric 만족도 설문 다지표 분석 스튜디오. 5점 환산·Top-2 Box·Top-Box·NSS·7점 보정을 한 번에 계산하고, 지표가 갈리는 문항을 드러냅니다. 계산은 전부 브라우저에서.": "The Metric satisfaction-survey studio. It computes a 5-point score, Top-2 Box, Top-Box, NSS and a 7-point adjustment in one go and shows which items split by metric. Every calculation runs in the browser.",
"Metric 홈": "Metric home",
"NSS = ((매우만족+만족) − (불만족+매우불만족)) ÷ n × 100. −100~+100이며 보통을 중립으로 둡니다. 추천의향 문항은 9~10 추천, 0~6 비추천으로 NPS를 냅니다.": "NSS = ((very satisfied + satisfied) − (dissatisfied + very dissatisfied)) ÷ n × 100, running from −100 to +100 with neutral held as the middle. For a recommendation item, 9–10 count as promoters and 0–6 as detractors, giving NPS.",
"NSS · NPS": "NSS · NPS",
"NSS 높은 순": "NSS, high to low",
"Q4 운영 시간 적절성": "Q4 Opening hours suit me",
"T2B = (매우만족 + 만족) ÷ n × 100, TB = 매우만족 ÷ n × 100. 「몇 %가 긍정적으로 답했나」를 그대로 보여 줍니다. 보통은 긍정에 넣지 않습니다.": "T2B = (very satisfied + satisfied) ÷ n × 100, TB = very satisfied ÷ n × 100. It shows, plainly, what percentage answered positively. Neutral is not counted as positive.",
"Top-2 Box · Top-Box": "Top-2 Box · Top-Box",
"Top-2 Box 높은 순": "Top-2 Box, high to low",
"© 2026 송창기 · MIT License · 자료 전송 없음": "© 2026 Song Chang-gi · MIT License · no data sent",
"· 외부 CDN 0 · 정적 페이지": "· 0 external CDNs · static page",
"가정을 밝힌 추정": "an estimate with its assumption stated",
"같은 데이터, 다른 점수": "Same data,<br><em>different scores</em>",
"같은 응답을 5점 환산·Top-2 Box·Top-Box·Bottom-2 Box·NSS·7점 보정으로 각각 계산합니다. 「순위」는 5점 환산과 Top-2 Box에서 매긴 등수이고, 두 등수가 다르면 그 문항은 지표 선택에 따라 결론이 바뀝니다.": "The same responses are computed as a 5-point score, Top-2 Box, Top-Box, Bottom-2 Box, NSS and a 7-point adjustment. “Rank” is the position under the 5-point score and under Top-2 Box; when the two differ, the conclusion for that item depends on the metric you pick.",
"결측": "Missing data",
"계산식": "Formulas",
"계산식과 한계": "Formulas and limits",
"교차": "Cross-tab",
"구글 폼·네이버 폼·엑셀에서 받은 응답 파일을 그대로 붙여넣으세요. 1~5점 척도, 1~7점 척도, 0~10 추천의향, 범주형(소속·직급), 주관식을 스스로 구분하고, 잘못 잡힌 열은 직접 바꿀 수 있습니다.": "Paste the response file from Google Forms, NAVER Form or Excel as it is. It tells 1–5 scales, 1–7 scales, 0–10 recommendation scores, categorical columns (team, grade) and free text apart, and you can correct a column it read wrongly.",
"균형과 추천": "balance and recommendation",
"긍정의 비율": "the share positive",
"내 CSV 넣기": "Use my CSV",
"다소만족 60% · 보통 30% · 다소불만 10%": "Somewhat satisfied 60% · neutral 30% · somewhat dissatisfied 10%",
"막대가 왼쪽이면 「보통이 많아 T2B가 낮다」, 오른쪽이면 「5점 환산이 더 짰다」는 뜻입니다. 괴리가 큰 문항부터 읽으세요.": "A bar to the left means “many neutrals, so Top-2 Box is low”; to the right it means “the 5-point score was harsher”. Start with the items where the gap is widest.",
"만든 사람": "Made by",
"만족": "Satisfied",
"만족도 설문 다지표 분석": "Multi-metric survey analysis",
"매우 만족": "Very satisfied",
"매우 만족 10.9% · 만족 29.7% · 보통 59.4%": "Very satisfied 10.9% · satisfied 29.7% · neutral 59.4%",
"매우 불만족": "Very dissatisfied",
"문항": "Items",
"문항 순서": "Item order",
"문항마다 무슨 일이 있었나": "What happened in each item",
"문항별 수치 전체.json": "every figure by item.json",
"문항별 제외 (문항마다 n)": "Exclude per item (n per item)",
"문항별 지표 비교": "Metrics by item",
"버전": "version",
"보고에 붙일 문장과 파일": "Sentences and files for the report",
"보고용 Markdown": "Reporting Markdown",
"보통": "Neutral",
"보통 38명": "38 neutral",
"보통 비중 높은 순": "Share of neutral, high to low",
"보통에 50점": "50 points for neutral",
"부정 응답 0명인데, 두 지표가 30점 벌어집니다.": "No negative answers, yet the two metrics are 30 points apart.",
"분석 결과 JSON": "Results JSON",
"분석하기": "Analyse",
"분포를 그대로 그리고, 지표 사이의 간격을 한 줄로 설명합니다. 표에서 숫자만 볼 때 놓치는 「보통의 두께」가 여기서 보입니다.": "It draws the distribution as it is and explains the gap between metrics in one line. The “thickness of neutral”, easy to miss when you only read the numbers in a table, shows up here.",
"불만족": "Dissatisfied",
"비어 있음": "empty",
"사용 안내": "How to use",
"샘플 64명": "sample of 64",
"샘플 불러오기": "Load the sample",
"샘플로 체험하기": "Try the sample",
"설문 응답 CSV": "Survey response CSV",
"소속·직급 같은 범주 열과 문항을 골라 집단별 점수를 비교합니다. 응답이 5명 미만인 집단은 표시해 두니, 그 차이를 결론으로 쓰지 마세요.": "Pick a categorical column such as team or grade and an item, and compare scores by group. Groups with fewer than five responses are marked, so do not turn that difference into a conclusion.",
"소스": "Source",
"순위": "Rank",
"어느 집단이 다르게 답했나": "Which group answered differently",
"엑셀에서 이어 작업.csv": "continue in Excel.csv",
"여섯 지표를 한 표에": "Six metrics in one table",
"완전응답만 (모든 척도 응답자)": "Complete responses only (answered every scale)",
"요약 표 + 해석 + 괴리.md": "summary + reading + gaps.md",
"응답": "Responses",
"응답 자료": "Response data",
"이 도구가 하지 않는 것": "What this tool does not do",
"인쇄 / PDF": "Print / PDF",
"자료": "Data",
"자료 입력으로 바로 가기": "Skip to the data input",
"전체": "All",
"정렬": "Sort",
"주요 섹션": "Main sections",
"지표": "Metrics",
"지표 괴리 — Top-2 Box − 5점 환산": "Metric gap — Top-2 Box − 5-point score",
"지표 분석에서 이어가기": "carry on from the metric analysis",
"지표 표 CSV": "Metrics CSV",
"지표마다 무엇을 세는지 분명히 적어 둡니다. 같은 숫자도 정의가 다르면 다른 이야기를 하기 때문입니다.": "For each metric it writes down what is counted, because the same number tells a different story under a different definition.",
"집단": "Group",
"표본이 모집단을 대표하는지는 판단하지 않습니다. 응답률·무응답 편향·문항 간 신뢰도(Cronbach α)·유의성 검정은 다루지 않으며, 교차분석의 차이는 기술 통계일 뿐입니다. 결론에는 반드시 표본 수와 함께 적으세요. 자료는 서버로 전송되지 않고, 내보낸 파일만 남습니다.": "It does not judge whether the sample represents the population, and it does not cover response rates, non-response bias, inter-item reliability (Cronbach α) or significance tests; a difference in a cross-tab is descriptive only. Always state the sample size with a conclusion. The data is never sent to a server, and only the files you export remain.",
"표와 문항 카드를 그대로": "the table and item cards as shown",
"해석 문장은 계산 결과에서 바로 만듭니다. 숫자를 옮겨 적다 틀리는 일을 줄이고, 결재 문서에는 요약과 함께 원자료(JSON)를 남기세요.": "The interpretation is written straight from the results, so there is less to get wrong while copying numbers; keep the JSON alongside the summary in the sign-off file.",
"📝 처리방침 개정 대조 ↗": "📝 Privacy-policy redline ↗",
"🔗 이어서": "🔗 Continue",
"🛡️ aic 무결성 검사 ↗": "🛡️ Integrity check with aic ↗"
};
  var RULES = [["([\\d.]+)%", "g", "$1%"]];
  var TITLE_EN = "Metric — a multi-metric survey analytics studio";
  var META_EN = {"description": "Turn one satisfaction-survey CSV into a 5-point score, Top-2 Box, Top-Box, NSS and a 7-point adjustment side by side. It shows where the same data reads differently by metric and which items to fix first. Your data never leaves the browser.", "og:title": "Same data, different scores — multi-metric survey analysis", "og:description": "5-point scale, Top-2 Box, Top-Box, NSS and 7-point adjustment side by side. See which items split by metric and where to improve first.", "twitter:title": "Same data, different scores — multi-metric survey analysis", "twitter:description": "A 5-point scale gives “neutral” 50 points. Put it beside Top-2 Box, NSS and a 7-point adjustment and you see what it hides."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var theme = ds.theme || 'light';
  var slotSel = ds.slot || '';

  var params;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  /* ── 접속 환경 자동 언어 (2026-12-08) ──────────────────────────────────────
     우선순위: ① ?lang=ko|en  ② KO|EN 을 직접 눌러 저장한 localStorage  ③ 자동 판별.
     시간대가 Asia/Seoul 이거나 브라우저 언어가 ko* 이면 한국어, 그 외(해외 시간대 +
     비한국어 브라우저)면 영어. 외부 네트워크 요청 없음 — Intl·localStorage 만 쓴다. */
  var LKEY = 'ls-lang:' + (location.pathname.split('/')[1] || 'root');
  var qLang = '', savedLang = '';
  try { qLang = String((params && params.get('lang')) || '').toLowerCase(); } catch (e) { qLang = ''; }
  try { savedLang = String(localStorage.getItem(LKEY) || '').toLowerCase(); } catch (e) { savedLang = ''; }

  function autoLang() {
    try {
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nl = ((navigator.languages && navigator.languages[0]) || navigator.language || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nl.indexOf('ko') === 0) return 'ko';
    } catch (e) { /* noop */ }
    return 'en';
  }

  var LANG = (qLang === 'ko' || qLang === 'en') ? qLang
           : (savedLang === 'ko' || savedLang === 'en') ? savedLang
           : autoLang();
  var isEN = LANG === 'en';

  /* 자동으로 정한 언어도 주소에 반영한다 — 일부 앱 스크립트가 ?lang= 을 직접 읽어
     데이터 라벨·영문 스냅샷을 고르기 때문(예: regional-balance-finder·semi-dashboard).
     방문 기록을 늘리지 않도록 replaceState 로만 바꾼다. */
  if (!qLang) {
    try {
      var u0 = new URL(location.href);
      u0.searchParams.set('lang', LANG);
      history.replaceState(null, '', u0.pathname + (u0.search || '') + u0.hash);
    } catch (e) { /* noop */ }
  }

  /* KO|EN 을 직접 누르면 그 선택을 저장한다 — 해외에서도 한국어로 고정되고 다음 방문에도 유지된다 */
  document.addEventListener('click', function (ev) {
    var a = ev.target && ev.target.closest ? ev.target.closest('.ls a[lang], #lang-switch a[lang]') : null;
    if (!a) return;
    var v = String(a.getAttribute('hreflang') || a.getAttribute('lang') || '').toLowerCase();
    if (v !== 'ko' && v !== 'en') return;
    try { localStorage.setItem(LKEY, v); } catch (e) { /* noop */ }
  }, true);

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Interactive or media descendants are never replaced unless the EN edition carries
     its own <a> markup, so links, buttons, images and players keep working. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  function applyAll() {
    applyBlocks(document.body);
    applyTextNodes(document.body);
    applyAttrs(document.body);
    setMeta();
    document.documentElement.lang = 'en';
    document.documentElement.setAttribute('data-lang', 'en');
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.30);--ls-hover:rgba(255,255,255,.12);--ls-on:rgba(255,255,255,.18)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 좁은 화면: 헤더 흐름에서 빠져 왼쪽 아래에 떠 있는다 (사이트 내비가 세로로 접히지 않게).
       backdrop-filter 가 걸린 헤더 안에서는 position:fixed 의 기준이 헤더가 되므로 body 로 옮겨 단다. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:12px;z-index:2147483000;--ls-ink:#f8fafc;' +
    '--ls-line:rgba(255,255,255,.30);--ls-hover:rgba(255,255,255,.14);--ls-on:rgba(255,255,255,.20);' +
    'background:rgba(18,22,30,.86);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed{position:fixed;left:12px;bottom:12px;z-index:2147483000;background:rgba(18,22,30,.82);' +
    'color:#f8fafc;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.9);color:#0f172a}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(lang) {
    var u;
    try { u = new URL(location.href); } catch (e) { return lang === 'en' ? '?lang=en' : '?'; }
    /* KO 도 ?lang=ko 로 남긴다 — 해외 접속자가 링크를 복사·북마크해도 한국어로 고정된다 */
    u.searchParams.set('lang', lang === 'en' ? 'en' : 'ko');
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' hreflang="' + (isEN ? 'ko' : 'en') + '" aria-label="' + (isEN ? '한국어로 보기' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    function place() {
      if (!host) { box.id = 'ls-fixed'; box.setAttribute('data-placed', 'float'); document.body.appendChild(box); return; }
      var float = narrow();
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
