/* ageval post, Figures 1-5: the task folder, one run, swapping profiles, recovery, and one fault-injected campaign.
   File contents and commands follow the ageval repository (examples/datasets/minimal-demo, README, CLI reference). */
(function () {
  'use strict';
  var ZH = /^zh/.test(document.documentElement.lang);
  var L = ZH ? { play: '播放', pause: '暂停', ok: 'lock ok · lock.json written', unchanged: '未改动' } : { play: 'Play', pause: 'Pause', ok: 'lock ok · lock.json written', unchanged: 'unchanged' };
  var Q = new URLSearchParams(location.search);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function win(t, a, b) { return clamp((t - a) / (b - a)); }
  function soft(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  function $$(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* ---------- player: tabs with progress, pause, autoplay while visible ---------- */
  function player(fig, cfg) {
    var PH = cfg.PH, END = cfg.END, CYCLE = END + 1200, n = PH.length;
    var tabs = $$(fig, '[data-go]'), pp = fig.querySelector('.sc-pp'), main = fig.querySelector('.sc-main');
    var types = $$(fig, '.fx-type').map(function (el) {
      var txt = el.textContent; el.textContent = '';
      var on = document.createElement('span'), off = document.createElement('span');
      on.className = 'on'; off.className = 'off'; off.textContent = txt; el.appendChild(on); el.appendChild(off);
      return { el: el, on: on, off: off, txt: txt, a: +el.dataset.a, b: +el.dataset.b, n: -1 };
    });
    var fx = $$(fig, '.fx'), outs = $$(fig, '[data-x]'), ons = $$(fig, '[data-on]'), pane = $$(fig, '[data-p]'), terms = $$(fig, '.term');
    function phaseOf(t) { var p = 0; for (var i = 1; i < n; i++) if (t >= PH[i]) p = i; return p; }
    function render(t) {
      var ph = phaseOf(t);
      if (fig.getAttribute('data-phase') !== String(ph)) fig.setAttribute('data-phase', ph);
      pane.forEach(function (el) { el.classList.toggle('cur', el.getAttribute('data-p').split(' ').indexOf(String(ph)) >= 0); });
      tabs.forEach(function (tb) {
        var i = +tb.dataset.go, k = win(t, PH[i], i < n - 1 ? PH[i + 1] : END), bar = tb.querySelector('.sc-prog');
        if (bar) bar.style.setProperty('--p', (i === ph ? k : 0).toFixed(3));
        tb.classList.toggle('cur', i === ph);
      });
      fx.forEach(function (el) {
        var a = +el.dataset.a, k = soft(win(t, a, +el.dataset.b));
        if (el.dataset.x) k *= 1 - soft(win(t, +el.dataset.x, +el.dataset.x + 400));
        el.style.opacity = k.toFixed(3);
        if (el.classList.contains('tl') || el.classList.contains('ar') || el.classList.contains('ev-f')) el.style.display = t < a ? 'none' : '';
      });
      outs.forEach(function (el) { if (!el.classList.contains('fx')) el.style.display = t >= +el.dataset.x ? 'none' : ''; });
      ons.forEach(function (el) { el.classList.toggle('hit', t >= +el.dataset.on); });
      types.forEach(function (ty) {
        var k = win(t, ty.a, ty.b), m = Math.round(k * ty.txt.length);
        if (m !== ty.n) { ty.n = m; ty.on.textContent = ty.txt.slice(0, m); ty.off.textContent = ty.txt.slice(m); }
        ty.el.classList.toggle('caret', k > 0 && k < 1);
      });
      if (cfg.hook) cfg.hook(t, ph);
      terms.forEach(function (el) { el.scrollTop = el.scrollHeight; });
      if (main) main.style.opacity = (1 - win(t, END, CYCLE)).toFixed(3);
    }
    var freeze = Q.has(cfg.q) ? +Q.get(cfg.q) : null;
    var holdAt = function (i) { return i < n - 1 ? PH[i + 1] - 1 : END - 1; };
    if (reduce && freeze === null) {
      render(holdAt(cfg.hold != null ? cfg.hold : n - 1));
      tabs.forEach(function (tb) { tb.addEventListener('click', function () { render(holdAt(+tb.dataset.go)); }); });
      return { render: render };
    }
    if (pp) pp.hidden = false;
    var vt = 0, last = null, inView = false, paused = false, raf = 0;
    function now() { return freeze !== null ? freeze : vt % CYCLE; }
    function playing() { return freeze === null && inView && !paused && !document.hidden; }
    function frame(ts) {
      raf = 0;
      if (!playing()) { last = null; render(now()); return; }
      if (last !== null) vt += Math.min(ts - last, 100) * (fig._speed || 1);
      last = ts; render(now()); raf = requestAnimationFrame(frame);
    }
    function update() { if (playing()) { if (!raf) { last = null; raf = requestAnimationFrame(frame); } } else render(now()); }
    if (pp) pp.addEventListener('click', function () {
      paused = !paused; pp.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pp.querySelector('span').textContent = paused ? L.play : L.pause;
      pp.querySelector('svg').innerHTML = paused ? '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>' : '<rect x="2" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/>';
      update();
    });
    tabs.forEach(function (tb) { tb.addEventListener('click', function () { vt = PH[+tb.dataset.go]; if (cfg.stopOnClick) { paused = true; if (pp) { pp.setAttribute('aria-pressed', 'true'); pp.querySelector('span').textContent = L.play; } } render(now()); update(); }); });
    new IntersectionObserver(function (es) { es.forEach(function (e) { inView = e.isIntersecting && e.intersectionRatio > 0.15; update(); }); }, { threshold: [0, .15] }).observe(fig);
    document.addEventListener('visibilitychange', update);
    render(now());
    return { render: render };
  }

  /* ================= Figure 1: the task folder ================= */
  (function () {
    var fig = document.getElementById('ex'); if (!fig) return;
    player(fig, { PH: [0, 5000, 9500, 13500, 17500, 21000, 24800, 27500], END: 33000, q: 'f1t', hold: 7 });
  })();

  /* ================= Figure 2: one run ================= */
  (function () {
    var fig = document.getElementById('rd'); if (!fig) return;
    var ck = document.getElementById('rd-ck');
    var CK = [[9600, 2], [12600, 5], [15000, 6], [17500, 7], [20400, 8], [23400, 9]];
    player(fig, {
      PH: [0, 6000, 10000, 29800, 36000], END: 40000, q: 'f2t',
      hook: function (t) {
        var html = CK.filter(function (c) { return t >= c[0]; }).map(function (c) { return '<i' + (t < c[0] + 900 ? ' class="new"' : '') + '>seq_' + c[1] + '.json</i>'; }).join('');
        if (ck.innerHTML !== html) ck.innerHTML = html;
      }
    });
  })();

  /* ================= Figure 3: swap the profile ================= */
  (function () {
    var fig = document.getElementById('sw'); if (!fig) return;
    var yamlEl = document.getElementById('sw-yaml'), nameEl = document.getElementById('sw-name'), termEl = document.getElementById('sw-term');
    // the four profiles shipped with examples/datasets/minimal-demo (nooa: solver row only)
    var PROF = [
      { file: 'profiles.yaml', exec: 'acp', needs: ['attach_stdio'], lines: ['format: ageval.profiles/1', 'environment: docker', 'agent_profiles:', '  "*":', '    executor: acp', '    model:', '      id: zai-coding-cn/glm-5.3', '      reasoning:', '        effort: max', '    api_key: ${ZHIPU_API_KEY}', '    options:', '      entry: pi', '    extensions:', '      - plugin: acp', '      - plugin: docker'] },
      { file: 'profiles.openhands.yaml', exec: 'openhands', needs: ['exec', 'upload', 'download'], lines: ['format: ageval.profiles/1', 'environment: docker', 'agent_profiles:', "  '*':", '    executor: openhands', '    extensions:', '    - plugin: openhands', '    - plugin: docker', '    model:', '      id: openai/dashscope/qwen3.8-max', '      reasoning:', '        effort: max', '    api_key: ${litellm_api_key}', '    base_url: ${litellm_base_url}'] },
      { file: 'profiles.dsh.yaml', exec: 'dsh', needs: null, lines: ['format: ageval.profiles/1', 'environment: docker', 'agent_profiles:', "  '*':", '    executor: dsh', '    extensions:', '    - plugin: dsh', '      options:', '        composition: slim', '    - plugin: docker', '    model:', '      id: dashscope/deepseek-v4-flash', '      reasoning:', '        effort: max', '    api_key: ${litellm_api_key}', '    base_url: ${litellm_base_url}'] },
      { file: 'profiles.nooa.yaml', exec: 'nooa', needs: null, lines: ['format: ageval.profiles/1', 'environment: docker', 'agent_profiles:', '  solver:', '    executor: nooa', '    extensions:', '    - plugin: nooa', '      options:', '        agent: lib.agents:JsonlAggAgent', '        method: run', '    - plugin: docker', '    model:', '      id: openai/dashscope/qwen3.8-max', '      reasoning:', '        effort: max', '    api_key: ${litellm_api_key}', '    base_url: ${litellm_base_url}', '  # user, service, specialist, planner, reducer: one row each'] }
    ];
    var ENV = [['docker', ['exec', 'upload', 'download', 'attach_stdio', 'uid_gid', 'path_views', 'compose']], ['local', ['exec', 'upload', 'download', 'attach_stdio']], ['e2b', ['exec', 'upload', 'download', 'attach_stdio']], ['ssh', ['exec', 'upload', 'download', 'attach_stdio']], ['daytona', ['exec', 'upload', 'download', 'attach_stdio']]];
    var REQ = ZH ? ['无额外需求', '数据库边车容器'] : ['Nothing extra', 'A database sidecar'];
    var st = { e: 0, r: 0 }, shown = -1, prev = null;
    function segs(el, items, cur, pick) {
      el.innerHTML = '';
      items.forEach(function (it, i) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = it; b.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
        b.addEventListener('click', function () { $$(el, 'button').forEach(function (c, j) { c.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); pick(i); paint(shown, true); });
        el.appendChild(b);
      });
    }
    segs(document.getElementById('sw-envs'), ENV.map(function (e) { return e[0]; }), st.e, function (i) { st.e = i; });
    segs(document.getElementById('sw-req'), REQ, st.r, function (i) { st.r = i; });
    function paint(i, force) {
      if (i === shown && !force) return; shown = i;
      var p = PROF[i], env = ENV[st.e];
      var lines = p.lines.map(function (l) { return /^environment:/.test(l) ? 'environment: ' + env[0] : l; });
      if (st.r) lines.splice(2, 0, 'requires: [compose]   # set in task.yaml');
      yamlEl.innerHTML = lines.map(function (l, j) { return '<span class="cl' + (prev && prev.indexOf(l) < 0 ? ' chg' : '') + '">' + esc(l) + '</span>'; }).join('');
      prev = lines; nameEl.textContent = p.file;
      var caps = env[1], missH = p.needs ? p.needs.filter(function (c) { return caps.indexOf(c) < 0; }) : [], missT = st.r && caps.indexOf('compose') < 0;
      var out = ['<p class="tl cmd"><span class="ps">$</span>uv run ageval lock examples/datasets/minimal-demo --task terminal-jsonl-agg' + (i ? ' \\</p><p class="tl cmd">    --profiles examples/datasets/minimal-demo/' + p.file : '') + '</p>'];
      out.push('<p class="tl"><i class="ok">✓</i> ' + env[0] + ' provides ' + caps.join(' ') + '</p>');
      out.push('<p class="tl"><i class="' + (missH.length ? 'no' : 'ok') + '">' + (missH.length ? '✗' : '✓') + '</i> executor ' + p.exec + (p.needs ? ' needs ' + p.needs.join(' ') : ' · contract checked') + '</p>');
      out.push('<p class="tl"><i class="' + (missT ? 'no' : 'ok') + '">' + (missT ? '✗' : '✓') + '</i> ' + (st.r ? 'task requires compose' : 'task declares no extra capability') + '</p>');
      out.push((missH.length || missT) ? '<p class="tl bad">capability_missing · nothing started</p>' : '<p class="tl res">' + L.ok + '</p>');
      termEl.innerHTML = out.join('');
    }
    player(fig, { PH: [0, 6000, 12000, 18000], END: 24000, q: 'f3t', hold: 0, stopOnClick: true, hook: function (t, ph) { paint(ph); } });
  })();

  /* ================= Figure 4: crash, resume, fork, replay ================= */
  (function () {
    var fig = document.getElementById('rc'); if (!fig) return;
    var tape = document.getElementById('rc-tape'), note = document.getElementById('rc-note'), nameEl = document.getElementById('rc-logname'), acts = document.getElementById('rc-acts');
    var STEPS = [['attempt', 'locked'], ['phase', 'environment'], ['session', 'solver · acp · pi'], ['invoke', 'turn 1'], ['tool_call', 'execute ls'], ['tool_call', 'execute head -n 2 …'], ['tool_call', 'edit agg.py'], ['tool_call', 'execute python3 agg.py']];
    var NOTE = ZH ? ['没有 result.json：这次 Attempt 尚未封存，可以恢复。', '同一个 attempt_id。已完成的步骤不会再执行。', '一个新的 Attempt；源 Attempt 保持不变。', '不调用模型；输出与记录的结果逐一比较。']
      : ['No result.json: the Attempt is unsealed and can be resumed.', 'Same attempt_id. Completed steps are not run again.', 'A new Attempt; the source Attempt is untouched.', 'No model calls; each output is compared with the recorded one.'];
    function row(seq, kind, what, st, cls) { return '<p class="ar ' + (cls || '') + '"><b>' + seq + '</b><span>' + kind + '</span><em>' + esc(what) + '</em><i class="st ' + st + '">' + st.replace('-', ' ') + '</i></p>'; }
    function render(t, ph) {
      var h = '';
      if (ph === 0) {
        nameEl.textContent = 'attempt_3f9c…/activity.jsonl';
        STEPS.forEach(function (s, i) {
          var at = 500 + i * 380; if (t < at) return;
          var st = i === 3 ? 'in_flight' : i === 7 ? (t >= 3600 ? 'in_flight' : 'in_flight') : 'completed';
          h += row(i + 1, s[0], s[1], st === 'completed' && t < at + 300 ? 'in_flight' : st, i === 7 && t >= 3600 ? 'cut' : '');
        });
      } else if (ph === 1) {
        nameEl.textContent = 'attempt_3f9c…/activity.jsonl';
        STEPS.forEach(function (s, i) {
          var st = i === 7 ? (t >= 12800 ? 'interrupted' : 'in_flight') : (i === 3 ? (t >= 16200 ? 'completed' : 'in_flight') : 'completed');
          h += row(i + 1, s[0], s[1], st, t >= 10600 + i * 120 && i < 7 && i !== 3 ? 'logged' : '');
        });
        if (t >= 14400) h += row(9, 'tool_call', 'execute python3 agg.py', t >= 15000 ? 'completed' : 'in_flight', 'new');
        if (t >= 15400) h += row(10, 'tool_call', 'execute cat aggregates.json', t >= 15900 ? 'completed' : 'in_flight', 'new');
        if (t >= 16400) h += row(11, 'phase', 'run · seal_run', 'completed', 'new');
      } else if (ph === 2) {
        nameEl.textContent = 'attempt_a7…/checkpoints/';
        [6, 12, 18, 24].forEach(function (s, i) { if (t >= 21300 + i * 200) h += row(s, s === 24 ? 'phase' : 'tool_call', s === 24 ? 'run · seal_run' : 'seq_' + s + '.json', s === 24 ? 'sealed' : 'completed', s === 18 && t >= 22700 ? 'pick' : ''); });
        if (t >= 25000) { h += '<p class="fork">└─ fork · new Attempt · from seq 18 · another model</p>'; }
        if (t >= 25600) h += row(19, 'tool_call', 'continues under the new model', t >= 26400 ? 'completed' : 'in_flight', 'new');
      } else {
        nameEl.textContent = 'replay of attempt_a7…';
        var k = Math.floor(14 * win(t, 31000, 34400));
        for (var i = 0; i < 14; i++) if (i < k) h += '<i class="act">' + (i + 1) + '</i>';
        h = '<div class="acts">' + h + '</div>';
        acts.textContent = k + ' / 14 recorded actions matched';
      }
      if (tape.innerHTML !== h) tape.innerHTML = h;
      note.textContent = NOTE[ph];
    }
    player(fig, { PH: [0, 8000, 19000, 28000], END: 37000, q: 'f4t', hold: 1, hook: render });
  })();
  /* ================= Figure 5: one fault-injected campaign as an activity timeline ================= */
  (function () {
    var fig = document.getElementById('fi'); if (!fig) return;
    var sysEl = document.getElementById('fi-sys'), grid = document.getElementById('fi-grid'), spd = document.getElementById('fi-speed');
    var N = 20, R = 2, U = 240, MIN = 0.3, SPAN = 100;      // cases, requests per case, ms per unit, minutes per unit, units on the axis
    var F1 = [7, 16, 23, 35, 47, 52, 61, 69, 78, 88, 97];     // request numbers answered with 503 (p = 10%)
    var V = [['A', 'resume', 2, 2, '#3b5bdb', '#dfe6fb'], ['B', 'restart', 3, 2, '#6b7382', '#e7e9ee'], ['C', 'Harbor', 7, 4, '#a57f3c', '#f3ead9']];
    var T = ZH ? { lane: ['A · 恢复', 'B · 从头重跑', 'C · Harbor 重跑'], sub: ['ageval --resume', 'ageval 重跑', 'Harbor 重跑'], snap: 'A · 快照', proxy: '故障代理', model: 'DeepSeek V4.1 Flash', api: '模型 API', runs: '三次运行，同一种子', cond: ['p = 10%', '第 16 个用例时崩溃'], frame: 'mini-SWE-agent · Docker · 断网', case: '第 {k}/20 个用例', reruns: '重跑 {r}', pass: '通过', cap: '重跑用尽', lost: '丢失 {k} 个用例', setup: '准备', rebuild: '重建', min: ' 分', capline: '30 分钟上限', saved: 'A 比 B 少用 {x}% 的请求' }
      : { lane: ['A · resume', 'B · restart', 'C · Harbor'], sub: ['ageval --resume', 'ageval restart', 'Harbor restart'], snap: 'A · snapshots', proxy: 'Fault proxy', model: 'DeepSeek V4.1 Flash', api: 'model API', runs: 'Three runs, one seed', cond: ['p = 10%', 'crash at case 16'], frame: 'mini-SWE-agent · Docker · offline', case: 'case {k}/20', reruns: 'reruns {r}', pass: 'PASS', cap: 'rerun cap', lost: '{k} cases lost', setup: 'setup', rebuild: 'rebuild', min: ' min', capline: '30-min cap', saved: 'A used {x}% fewer requests than B' };
    function f(t, o) { for (var k in o) t = t.replace('{' + k + '}', o[k]); return t; }
    function rnd(i) { var x = Math.sin(i * 12.9898) * 43758.5453; return x - Math.floor(x); }
    // ---- simulate one lane into runs, requests, faults, setups and snapshots
    function sim(v, scen) {
      var o = { runs: [], req: [], fault: [], setup: [], snap: [], end: 0, kind: '', best: 0, ord: 0 }, t = 0, ord = 0, p = 0, c = 0, r = 0, fired = false, resume = v[0] === 'A', run = null;
      function newSetup(d, kind) { o.setup.push({ a: t, b: t + d, kind: kind }); t += d; run = { a: t, b: t, p0: p, p1: p, lost: false, at: 0 }; o.runs.push(run); }
      newSetup(v[3], 'setup');
      for (;;) {
        var isF = scen === 0 ? F1.indexOf(ord + 1) >= 0 : (!fired && p === 15 && c === 0);
        ord++;
        if (isF) {
          fired = true; o.fault.push({ t: t, ord: ord }); run.b = t + 1; run.p1 = p;
          if (r === 5) { t += 1; o.end = t; o.kind = 'cap'; break; }
          r++; t += 1;
          if (!resume) { run.lost = p > run.p0 || p > 0; run.lostK = p; run.at = t; p = 0; c = 0; }
          newSetup(v[2], v[0] === 'C' ? 'rebuild' : 'setup');
          continue;
        }
        o.req.push({ t: t, h: .35 + .6 * rnd(ord * 7 + v[2]) });
        t += 1; run.b = t;
        if (++c === R) { c = 0; p++; o.best = Math.max(o.best, p); if (resume) o.snap.push(t); run.p1 = p; }
        if (p === N) { t += 1.5; o.end = t; o.kind = 'pass'; break; }
      }
      o.ord = ord;
      // timeline of status for the lane label
      return o;
    }
    var SC = [0, 1].map(function (sc) { return V.map(function (v) { return sim(v, sc); }); });
    function X(u) { return (u / SPAN * 100).toFixed(3) + '%'; }
    // ---- system diagram
    var NS = 'http://www.w3.org/2000/svg';
    function sv(tag, at, par, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; }
    var svg = sv('svg', { viewBox: '0 0 1000 250', class: 'fi-svg' }, sysEl);
    sv('rect', { x: 18, y: 12, width: 640, height: 218, rx: 18, class: 'sy-frame' }, svg);
    sv('text', { x: 338, y: 234, 'text-anchor': 'middle', class: 'sy-frame-t' }, svg, T.frame);
    sv('rect', { x: 36, y: 28, width: 244, height: 186, rx: 14, class: 'sy-panel' }, svg);
    sv('text', { x: 56, y: 56, class: 'sy-h' }, svg, T.runs);
    var CY = [92, 140, 188], chips = [], wires = [];
    V.forEach(function (v, i) {
      var g = sv('g', { class: 'sy-chip v' + v[0] }, svg);
      sv('rect', { x: 50, y: CY[i] - 19, width: 216, height: 38, rx: 9, class: 'sy-chip-bg' }, g);
      sv('circle', { cx: 72, cy: CY[i], r: 12, fill: v[4] }, g); sv('text', { x: 72, y: CY[i] + 5, 'text-anchor': 'middle', class: 'sy-chip-l' }, g, v[0]);
      sv('text', { x: 94, y: CY[i] + 5, class: 'sy-chip-t' }, g, T.sub[i]);
      var mk = sv('text', { x: 254, y: CY[i] + 6, 'text-anchor': 'end', class: 'sy-mark' }, g, '');
      chips.push({ g: g, mk: mk });
      wires.push(sv('path', { d: 'M280 ' + CY[i] + ' H340 C370 ' + CY[i] + ' 366 140 398 140 H420', class: 'sy-wire' }, svg));
    });
    var px = sv('g', { class: 'sy-proxy' }, svg);
    sv('rect', { x: 420, y: 108, width: 208, height: 64, rx: 12, class: 'sy-proxy-bg' }, px);
    sv('text', { x: 524, y: 136, 'text-anchor': 'middle', class: 'sy-box-t' }, px, T.proxy);
    var condT = sv('text', { x: 524, y: 158, 'text-anchor': 'middle', class: 'sy-box-s' }, px, '');
    var mw = sv('path', { d: 'M628 140 H752', class: 'sy-wire' }, svg);
    sv('rect', { x: 752, y: 82, width: 226, height: 116, rx: 14, class: 'sy-model' }, svg);
    sv('text', { x: 865, y: 136, 'text-anchor': 'middle', class: 'sy-box-t' }, svg, T.model);
    sv('text', { x: 865, y: 160, 'text-anchor': 'middle', class: 'sy-box-s' }, svg, T.api);
    var pulses = V.map(function () { return sv('rect', { width: 26, height: 5, rx: 2.5, class: 'sy-pulse' }, svg); });
    function along(path, k) { var L = path.getTotalLength(), pt = path.getPointAtLength(Math.max(0, Math.min(1, k)) * L); return pt; }
    // ---- timeline grid
    var lanes = [], snapRow, axis, head, capLine, sumEl = document.createElement('span');
    sumEl.className = 'fi-sum'; fig.querySelector('.fi-tl-head').insertBefore(sumEl, fig.querySelector('.fi-tl-ctl'));
    function el(tag, cls, par, html) { var e = document.createElement(tag); e.className = cls; if (html != null) e.innerHTML = html; if (par) par.appendChild(e); return e; }
    var built = -1;
    function build(sc) {
      grid.innerHTML = ''; lanes = [];
      var ax = el('div', 'fi-row fi-axis', grid); el('span', 'fi-lab', ax); axis = el('div', 'fi-track', ax);
      for (var m = 0; m <= 30; m += 5) { var tk = el('span', 'fi-tick', axis, m + (m === 0 ? (ZH ? '' : '') : '') + (m === 30 ? T.min : '')); tk.style.left = X(m / MIN); }
      V.forEach(function (v, i) {
        var o = SC[sc][i], row = el('div', 'fi-row fi-lane v' + v[0], grid);
        var lab = el('span', 'fi-lab', row, '<b>' + T.lane[i] + '</b><small></small>'), tr = el('div', 'fi-track', row);
        var L = { o: o, lab: lab.querySelector('small'), row: row, runs: [], setups: [], req: [], fault: [], endEl: null };
        o.setup.forEach(function (sg) { var e = el('div', 'fi-set', tr); e.style.left = X(sg.a); L.setups.push({ e: e, a: sg.a, b: sg.b }); });
        o.runs.forEach(function (rn) { if (rn.b <= rn.a) return; var e = el('div', 'fi-run', tr); e.style.left = X(rn.a); e.style.setProperty('--c', v[4]); e.style.setProperty('--bg', v[5]); var lk = null; if (rn.lost && rn.lostK) { lk = el('em', 'fi-lk', tr, '−' + rn.lostK); lk.style.left = X(rn.b - .5); lk.title = f(T.lost, { k: rn.lostK }); } L.runs.push({ e: e, a: rn.a, b: rn.b, lost: rn.lost, at: rn.at, lk: lk }); });
        o.req.forEach(function (q) { var e = el('i', 'fi-q', tr); e.style.left = X(q.t + .2); e.style.height = (q.h * 70).toFixed(0) + '%'; e.style.background = v[4]; L.req.push({ e: e, t: q.t }); });
        o.fault.forEach(function (q) { var e = el('b', 'fi-x', tr); e.style.left = X(q.t + .5); L.fault.push({ e: e, t: q.t }); });
        L.endEl = el('em', 'fi-end ' + o.kind, tr, o.kind === 'pass' ? T.pass : T.cap); L.endEl.style.left = X(o.end);
        lanes.push(L);
      });
      var sr = el('div', 'fi-row fi-snaprow', grid); el('span', 'fi-lab', sr, '<b>' + T.snap + '</b>'); var st = el('div', 'fi-track', sr);
      snapRow = SC[sc][0].snap.map(function (t) { var e = el('i', 'fi-ck', st); e.style.left = X(t); return { e: e, t: t }; });
      var ov = el('div', 'fi-over', grid); capLine = el('i', 'fi-cap', ov, '<span>' + T.capline + '</span>'); capLine.style.left = X(30 / MIN);
      head = el('i', 'fi-head', ov);
      condT.textContent = T.cond[sc];
      built = sc;
    }
    function draw(sc, tm) {
      if (built !== sc) build(sc);
      var u = tm / U;
      head.style.left = X(Math.min(u, SPAN));
      var flash = false;
      lanes.forEach(function (L, i) {
        var o = L.o, uu = Math.min(u, o.end);
        L.setups.forEach(function (s) { s.e.style.display = u < s.a ? 'none' : ''; s.e.style.width = X(Math.min(uu, s.b) - s.a); });
        L.runs.forEach(function (r) { r.e.style.display = u < r.a ? 'none' : ''; r.e.style.width = X(Math.max(0, Math.min(uu, r.b) - r.a)); r.e.classList.toggle('lost', r.lost && u >= r.at); if (r.lk) r.lk.style.display = r.lost && u >= r.at ? '' : 'none'; });
        L.req.forEach(function (q) { var gone = L.runs.some(function (r) { return r.lost && u >= r.at && q.t >= r.a && q.t < r.b; }); q.e.classList.toggle('gone', gone); });
        L.req.forEach(function (q) { q.e.style.display = u >= q.t + .2 ? '' : 'none'; });
        L.fault.forEach(function (q) { q.e.style.display = u >= q.t + .5 ? '' : 'none'; });
        L.endEl.style.display = u >= o.end ? '' : 'none';
        // status for the label
        var p = 0, r = 0;
        o.runs.forEach(function (rn, k) { if (u >= rn.a) { r = k; p = rn.p0 + Math.min(rn.p1 - rn.p0, Math.floor(Math.max(0, Math.min(u, rn.b) - rn.a) / R)); } });
        if (!(V[i][0] === 'A')) { var cur = o.runs.filter(function (rn) { return u >= rn.a; }).pop(); if (cur) p = Math.min(cur.p1, Math.floor(Math.max(0, Math.min(u, cur.b) - cur.a) / R)); }
        L.lab.textContent = u >= o.end ? (o.kind === 'pass' ? T.pass + ' · ' + f(T.reruns, { r: o.fault.length }) : T.cap + ' · ' + f(T.case, { k: o.best })) : f(T.case, { k: Math.min(20, p + 1) }) + ' · ' + f(T.reruns, { r: o.fault.filter(function (q) { return u >= q.t + .5; }).length });
        L.row.classList.toggle('ok', u >= o.end && o.kind === 'pass'); L.row.classList.toggle('bad', u >= o.end && o.kind === 'cap');
        // diagram: pulse for the request in flight
        var pl = pulses[i], ch = chips[i], q = null, fl = null;
        for (var k = 0; k < o.req.length; k++) if (u >= o.req[k].t && u < o.req[k].t + 1) { q = o.req[k]; break; }
        for (k = 0; k < o.fault.length; k++) if (u >= o.fault[k].t && u < o.fault[k].t + 1) { fl = o.fault[k]; break; }
        var pt, red = false;
        if (q) { var kq = u - q.t; pt = kq < .5 ? along(wires[i], kq * 2) : along(mw, (kq - .5) * 2); }
        else if (fl) { var kf = u - fl.t; red = kf >= .5; pt = along(wires[i], kf < .5 ? kf * 2 : 1 - (kf - .5) * 2); flash = flash || red; }
        if (pt && u < o.end) { pl.setAttribute('x', pt.x - 13); pl.setAttribute('y', pt.y - 2.5); pl.style.opacity = 1; } else pl.style.opacity = 0;
        pl.classList.toggle('red', red);
        ch.g.classList.toggle('hit', red); ch.g.classList.toggle('ok', u >= o.end && o.kind === 'pass'); ch.g.classList.toggle('bad', u >= o.end && o.kind === 'cap');
        ch.mk.textContent = u >= o.end ? (o.kind === 'pass' ? '✓' : '✗') : '';
      });
      px.classList.toggle('hit', flash);
      snapRow.forEach(function (s) { s.e.style.display = u >= s.t ? '' : 'none'; });
      var a = SC[sc][0], b = SC[sc][1], show = sc === 1 && u >= b.end;
      sumEl.textContent = show ? f(T.saved, { x: Math.round((1 - a.ord / b.ord) * 100) }) : '';
    }
    var DUR = SC.map(function (L) { return Math.max.apply(null, L.map(function (o) { return o.end; })) * U + 2400; });
    var PH = [0, DUR[0]];
    var SPEEDS = [1, 2, 0.5], si = 0;
    if (spd) spd.addEventListener('click', function () { si = (si + 1) % SPEEDS.length; fig._speed = SPEEDS[si]; spd.textContent = SPEEDS[si] + '×'; });
    player(fig, { PH: PH, END: DUR[0] + DUR[1], q: 'f5t', hold: 1, hook: function (t, ph) { draw(ph, ph === 0 ? t : t - PH[1]); } });
  })();
})();
