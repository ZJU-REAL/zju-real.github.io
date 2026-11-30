/* Figures for "ageval". Mechanisms follow the paper and the repository's design notes (github.com/ZJU-REAL/ageval/tree/main/docs);
   results are from the paper (Table 2 and Appendix Tables 3, 4, 5 and 8). */
(function () {
  'use strict';
  var B = window.Blog, S = B.svg, reduce = B.reduce;
  var C = { ag: '#3b5bdb', agInk: '#2a43a8', ok: '#3f8a4c', bad: '#c4553f', gold: '#b7791f', ink: '#151a22', mute: '#6b7382', line: '#e2e6ec', ghost: '#cfd5dd',
    pi: '#2b6cb0', oc: '#d9772b', ms: '#3f8a6a', http: '#7a5bb0', alt: '#8c6bb1', rep: '#5f7894' };
  var HAR = { pi: ['pi (ACP)', C.pi], opencode: ['opencode (ACP)', C.oc], miniswe: ['mini-SWE-agent', C.ms], 'openai-http': ['openai-http', C.http] };
  var Q = new URLSearchParams(location.search);
  function qv(k, n) { var v = +(Q.get(k) || 0); return v >= 0 && v < n ? v : 0; }

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(k) { return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function soft(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  function win(t, a, b) { return clamp((t - a) / (b - a)); }
  function mount(id, draw) {
    var el = typeof id === 'string' ? document.getElementById(id) : id; if (!el) return null;
    var w = 0;
    function go() { var nw = el.clientWidth; if (nw && Math.abs(nw - w) > 2) { w = nw; el.innerHTML = ''; draw(el, w); } }
    if ('ResizeObserver' in window) new ResizeObserver(go).observe(el); else window.addEventListener('resize', go);
    go();
    return { redraw: function () { w = 0; go(); } };
  }
  function press(el, i) { Array.prototype.forEach.call(el.children, function (c, j) { c.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); }
  function seg(el, items, cur, onPick) {
    el.innerHTML = '';
    items.forEach(function (it, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = it; b.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
      b.addEventListener('click', function () { press(el, i); onPick(i, true); });
      el.appendChild(b);
    });
  }
  function visible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting && e.intersectionRatio > 0.2); }); }, { threshold: [0, .2] }).observe(el);
  }
  function legend(el, items) {
    if (!el) return;
    el.innerHTML = items.map(function (it) { return '<span><i style="background:' + it[1] + '"></i>' + it[0] + '</span>'; }).join('');
  }
  function pct(v, d) { return (v * 100).toFixed(d === undefined ? 1 : d) + '%'; }
  var SORT0 = 'Paper order', RANK = function (r, n) { return 'rank ' + r + ' of ' + n; };
  var V5 = ['Task outcomes', 'Tool calls', 'Run time'], UNIT1 = ' calls per task';
  var L5 = { both: 'passed with both', pi: 'only with pi', oc: 'only with opencode', none: 'neither', axis: '89 tasks per model' };
  var V6 = ['Audited passes', 'If counted as failures', 'Deep-SWE failures'], OTHER4 = 'other 4 configurations', OTHER9 = 'other 9 configurations';
  var L6 = { oracle: 'used as an oracle', read: 'read', passes: 'audited passes', settled: 'settled pass rate', counted: 'retrievals counted as FAIL', partial: 'some target tests pass', allfail: 'all target tests fail', regress: 'targets pass, regression', other: 'other', tasks: 'tasks' };

  /* ---------- Paper results (Table 2 and Appendix Tables 3-5, 8) ---------- */
  var MODELS = ['Claude Opus 5.5', 'GPT-6.1 Sol', 'Qwen3.8 Max', 'Qwen3.7 Max', 'DeepSeek V4 Pro', 'DeepSeek V4.1 Flash', 'Kimi K2.7 Code', 'GLM-5.3'];
  var COLS = [['Deep-SWE', 'mini-SWE-agent', 'Deep-SWE', 'mini-SWE'], ['τ³ airline', '', 'τ³', 'airline'], ['τ³ retail', '', 'τ³', 'retail'], ['τ³ telecom', '', 'τ³', 'telecom'], ['Terminal-Bench 2', 'pi', 'TB2', 'pi'], ['Terminal-Bench 2', 'opencode', 'TB2', 'opencode'], ['HLE', '', 'HLE', 'Verified'], ['AutomationBench', '', 'Automation', 'Bench']];
  var T2 = [
    [80.5, null, null, null, 71.9, null, 64.7, 45.0],
    [59.3, null, null, null, 68.5, null, 78.5, 48.3],
    [68.1, 90.0, 84.2, 86.0, 38.2, 37.1, 70.5, 49.3],
    [7.1, 82.0, 80.7, 88.6, 51.7, 50.6, 68.8, 21.0],
    [15.0, 88.0, 82.5, 95.6, 25.8, 30.3, 69.1, 17.7],
    [71.7, 86.0, 86.0, 92.1, 68.5, 65.2, 62.1, 44.5],
    [21.2, 84.0, 75.4, 89.5, 49.4, 46.1, 56.9, 8.7],
    [57.5, 84.0, 90.4, 93.9, 23.6, 34.8, 55.0, 46.5]
  ];
  var TB = [ // [model, pi %, opencode %, both, only pi, only opencode, neither, p, pi calls, oc calls, pi median s, oc median s]
    ['Qwen3.7 Max', 51.7, 50.6, 37, 9, 8, 35, 1.000, 25.4, 21.7, 224, 294],
    ['Kimi K2.7 Code', 49.4, 46.1, 34, 10, 7, 38, 0.629, 33.6, 29.4, 350, 653],
    ['DeepSeek V4.1 Flash', 68.5, 65.2, 50, 11, 8, 20, 0.648, 27.3, 24.5, 360, 282],
    ['Qwen3.8 Max', 38.2, 37.1, 17, 17, 16, 39, 1.000, 23.1, 11.6, 784, 1760],
    ['DeepSeek V4 Pro', 25.8, 30.3, 13, 10, 14, 52, 0.541, 18.6, 11.2, 453, 1793],
    ['GLM-5.3', 23.6, 34.8, 14, 7, 17, 51, 0.064, 19.8, 11.7, 392, 1364]
  ];

  /* ================= Result cards ================= */
  var CARDS = [
    { max: 100, d: 1, u: '%', rows: [['Deep-SWE · Claude Opus 5.5', 80.5, C.ag], ['HLE · GPT-6.1 Sol', 78.5, C.http], ['τ³ telecom · DeepSeek V4 Pro', 95.6, C.ms], ['AutomationBench · Qwen3.8 Max', 49.3, C.oc]] },
    { max: 89, d: 0, u: '', rows: [['Passed with both', 14, C.ok], ['Passed only with pi', 7, C.pi], ['Passed only with opencode', 17, C.oc], ['Passed with neither', 51, '#b5bcc6']] },
    { max: 25, d: 1, u: '%', rows: [['All 918 audited passes', 4.6, C.bad], ['DeepSeek V4.1 Flash · Deep-SWE', 22.2, C.bad], ['DeepSeek V4.1 Flash · Terminal-Bench 2 (pi)', 18.0, C.bad]] },
    { max: 100, d: 1, u: '%', rows: [['Solver time saved', 66.1, C.ok], ['Token cost saved', 54.8, C.ok]] }
  ];
  Array.prototype.forEach.call(document.querySelectorAll('.card-chart'), function (el) {
    var cd = CARDS[+el.dataset.card]; el.id = 'card-' + el.dataset.card;
    function f(v) { return v.toFixed(cd.d) + cd.u; }
    mount(el.id, function (host, W) {
      var rowH = 30, H = cd.rows.length * rowH + 4, vw = W - 64;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': cd.rows.map(function (r) { return r[0] + ' ' + f(r[1]); }).join(', ') }, host);
      cd.rows.forEach(function (r, i) {
        var y = i * rowH;
        S('text', { x: 0, y: y + 10, class: 'lbl', style: 'font-size:11.5px' }, s, r[0]);
        S('rect', { x: 0, y: y + 15, width: vw, height: 8, rx: 3, fill: '#f0f2f5' }, s);
        S('rect', { x: 0, y: y + 15, width: Math.max(2, vw * r[1] / cd.max), height: 8, rx: 3, fill: r[2], class: 'rbx', style: '--d:' + (i * 90) + 'ms', 'data-tv': f(r[1]), 'data-tl': r[0], 'data-tc': r[2] }, s);
        S('text', { x: vw * r[1] / cd.max + 6, y: y + 22.5, class: 'val-b rf', style: '--d:' + (i * 90) + 'ms' }, s, f(r[1]));
      });
      B.rise(s);
    });
  });

  /* ================= Figure 1: one Attempt ================= */
  (function () {
    var fig = document.querySelector('#fig-1 .a1'); if (!fig) return;
    var PH = [0, 6500, 11000, 19500, 24800], END = 28800, CYCLE = 30000, HOLD = 28500;
    var RUN = [12400, 16600], NSTEP = 9, SEAL = 17000, GOLD = 20200, OFF = 27000;
    var tabs = fig.querySelectorAll('.a1-tab'), pp = fig.querySelector('.a1-pp'), fx = fig.querySelectorAll('.fx');
    var steps = document.getElementById('a1-steps'), st = document.getElementById('a1-st'), gold = document.getElementById('a1-gold'), goldst = document.getElementById('a1-goldst');
    var main = fig.querySelector('.a1-main');
    var TXT = { working: 'working', sealed: 'sealed', steps: ' steps', host: 'kept on the host', up: 'uploaded after seal_run' };
    var lastN = -1;
    function phase(t) { var p = 0; for (var i = 1; i < PH.length; i++) if (t >= PH[i]) p = i; return p; }
    function render(t) {
      var ph = phase(t);
      if (fig.getAttribute('data-phase') !== String(ph)) fig.setAttribute('data-phase', ph);
      Array.prototype.forEach.call(tabs, function (tb, i) {
        tb.querySelector('.a1-prog').style.setProperty('--p', win(t, PH[i], i < PH.length - 1 ? PH[i + 1] : END).toFixed(3));
      });
      Array.prototype.forEach.call(fx, function (el) {
        var k = soft(win(t, +el.dataset.a, +el.dataset.b));
        el.style.opacity = k.toFixed(3);
        el.style.transform = k < 1 ? 'translateY(' + ((1 - k) * 5).toFixed(1) + 'px)' : '';
      });
      var n = Math.round(NSTEP * win(t, RUN[0], RUN[1]));
      if (n !== lastN) { lastN = n; steps.textContent = n ? '· ' + n + TXT.steps : ''; }
      var working = t >= 11800 && t < SEAL;
      fig.classList.toggle('working', working);
      st.textContent = t < SEAL ? TXT.working : TXT.sealed;
      var up = t >= GOLD;
      gold.classList.toggle('up', up); goldst.textContent = up ? TXT.up : TXT.host;
      fig.classList.toggle('off', t >= OFF && t < END + 600);
      main.style.opacity = (1 - win(t, END, CYCLE)).toFixed(3);
    }
    var freeze = Q.has('f1t') ? +Q.get('f1t') : null;
    if (reduce && freeze === null) {
      render(HOLD); fig.classList.remove('off');
      Array.prototype.forEach.call(tabs, function (tb, i) { tb.addEventListener('click', function () { fig.setAttribute('data-phase', i); }); });
      return;
    }
    pp.hidden = false;
    var vt = 0, lastTs = null, inView = false, paused = false, raf = 0;
    function now() { return freeze !== null ? freeze : vt % CYCLE; }
    function playing() { return freeze === null && inView && !paused && !document.hidden; }
    function frame(ts) {
      raf = 0;
      if (!playing()) { lastTs = null; render(now()); return; }
      if (lastTs !== null) vt += Math.min(ts - lastTs, 100);
      lastTs = ts; render(now()); raf = requestAnimationFrame(frame);
    }
    function update() { if (playing()) { if (!raf) { lastTs = null; raf = requestAnimationFrame(frame); } } else render(now()); }
    function setPaused(p) {
      paused = p; pp.setAttribute('aria-pressed', p ? 'true' : 'false');
      pp.querySelector('span').textContent = p ? 'Play' : 'Pause';
      pp.querySelector('svg').innerHTML = p ? '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>' : '<rect x="2" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/>';
      update();
    }
    pp.addEventListener('click', function () { setPaused(!paused); });
    Array.prototype.forEach.call(tabs, function (tb, i) { tb.addEventListener('click', function () { vt = PH[i]; render(now()); update(); }); });
    visible(fig, function (v) { inView = v; update(); });
    document.addEventListener('visibilitychange', update);
    render(now());
  })();

  /* ================= Figure 2: swap plugins, keep the task ================= */
  (function () {
    var yamlEl = document.getElementById('a2-yaml'), lockEl = document.getElementById('a2-lock'); if (!yamlEl) return;
    var ENV = [ // [id, capabilities]
      ['local', ['exec', 'upload', 'download', 'attach_stdio']],
      ['docker', ['exec', 'upload', 'download', 'attach_stdio', 'uid_gid', 'path_views', 'compose']],
      ['e2b', ['exec', 'upload', 'download', 'attach_stdio']],
      ['ssh', ['exec', 'upload', 'download', 'attach_stdio']],
      ['daytona', ['exec', 'upload', 'download', 'attach_stdio']]
    ];
    var HARN = [ // [label, executor, entry or null, needs]
      ['pi', 'acp', 'pi', ['attach_stdio']], ['Codex', 'acp', 'codex', ['attach_stdio']], ['Claude Code', 'acp', 'claude-code', ['attach_stdio']],
      ['opencode', 'acp', 'opencode', ['attach_stdio']], ['mini-SWE-agent', 'miniswe', null, ['exec']], ['OpenHands', 'openhands', null, ['exec', 'upload', 'download']]
    ];
    var MOD = [['GLM-5.3', 'zai-coding-cn/glm-5.3'], ['Qwen3.8 Max', 'litellm/dashscope/qwen3.8-max'], ['Kimi K2.7 Code', 'litellm/dashscope/kimi-k2.7-code'], ['MiniMax-M2.7', 'litellm/MiniMax-M2.7']];
    var REQ = ['Nothing extra', 'A database sidecar'];
    var L = { ok: 'lock ok · lock.json written', miss: 'capability_missing', task: 'the task needs', exec: 'needs', prov: 'provides', none: 'the task declares no extra capability', comp: 'requires: [compose]' };
    var st = { e: 1, h: 0, m: 0, r: 0 }, prev = [];
    seg(document.getElementById('a2-env'), ENV.map(function (x) { return x[0]; }), st.e, function (i) { st.e = i; paint(); });
    seg(document.getElementById('a2-har'), HARN.map(function (x) { return x[0]; }), st.h, function (i) { st.h = i; paint(); });
    seg(document.getElementById('a2-mod'), MOD.map(function (x) { return x[0]; }), st.m, function (i) { st.m = i; paint(); });
    seg(document.getElementById('a2-req'), REQ, st.r, function (i) { st.r = i; paint(); });
    function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
    function paint() {
      var env = ENV[st.e], h = HARN[st.h], m = MOD[st.m];
      var lines = ['environment: ' + env[0], 'agent_profiles:', '  "*":', '    executor: ' + h[1], '    model:', '      id: ' + m[1]];
      if (h[2]) { lines.push('    options:'); lines.push('      entry: ' + h[2]); }
      yamlEl.innerHTML = lines.map(function (l, i) { return '<span class="ln' + (prev.length && prev[i] !== l ? ' chg' : '') + '">' + esc(l) + '</span>'; }).join('');
      prev = lines;
      var caps = env[1], missH = h[3].filter(function (c) { return caps.indexOf(c) < 0; }), missT = st.r && caps.indexOf('compose') < 0;
      var items = [];
      items.push(['ok', '<code>' + env[0] + '</code> ' + L.prov + ' ' + caps.map(function (c) { return '<code>' + c + '</code>'; }).join(' ')]);
      items.push([missH.length ? 'no' : 'ok', '<code>' + h[1] + '</code> ' + L.exec + ' ' + h[3].map(function (c) { return '<code>' + c + '</code>'; }).join(' ')]);
      items.push([missT ? 'no' : 'ok', st.r ? L.task + ' <code>compose</code> (' + L.comp + ')' : L.none]);
      var bad = missH.length || missT;
      lockEl.innerHTML = '<ul>' + items.map(function (it) { return '<li class="' + it[0] + '">' + it[1] + '</li>'; }).join('') + '</ul>' +
        '<span class="a2-res ' + (bad ? 'no' : 'ok') + '">' + (bad ? L.miss + ': ' + (missT ? 'compose' : missH.join(', ')) : L.ok) + '</span>';
    }
    paint();
  })();

  /* ================= Figure 3: resume, fork, replay ================= */
  (function () {
    var host = document.getElementById('a3'); if (!host) return;
    var cmd = document.getElementById('a3-cmd'), note = document.getElementById('a3-note'), ppb = document.getElementById('a3-pp');
    var STEPS = ['m', 't', 'm', 't', 'm', 't', 'm', 't'], CK = { 1: 1, 3: 2, 5: 3, 7: 4 }; // step index -> checkpoint seq
    var MODES = ['Crash', 'Resume', 'Fork', 'Replay'];
    var T = {
      lanes: ['Attempt a7', 'Attempt a7 (same ID)', 'new Attempt b2 · model B', 'fresh environment'],
      env: 'env', seal: 'seal', eval: 'evaluate', rec: 'record', killed: 'process killed', kept: 'not run again', restore: 'restore checkpoint 2', rerun: 'retried if safe to repeat',
      pass: 'PASS', sealed: 'solver_sealed', exposed: 'gold_exposed', prefix: 'shared prefix', replayed: 'recorded actions only', verdict: 'same verdict?'
    };
    var CMD = [
      '',
      '<span class="p">$</span> ageval run &lt;dataset&gt; --task &lt;id&gt; --resume a7',
      '<span class="p">$</span> ageval checkpoints &lt;dataset&gt; --run a7\n<span class="p">$</span> ageval run &lt;dataset&gt; --task &lt;id&gt; --fork a7 --checkpoint 2 --model &lt;model B&gt;',
      '<span class="p">$</span> ageval replay &lt;dataset&gt; --run a7 --evaluate'
    ];
    var NOTE = [
      'The evaluation process dies during step 6, a tool call. <code>activity.jsonl</code> ends with that call marked in flight; checkpoint 2 holds the workspace and the agent’s home directory as they were after step 4.',
      'Same Attempt ID. If the container is still alive and matches the log, ageval reattaches to it; otherwise it rebuilds one and restores checkpoint 2. Steps 1 to 5 are answered from the log. Step 6 has an unknown outcome: it is retried only if it is marked safe to repeat, and otherwise the agent is told it was interrupted.',
      'A new Attempt starts from checkpoint 2 under another model, with the same task and harness, and continues on its own. Checkpoints after the solver is sealed, or after the reference answer is uploaded, cannot be forked.',
      'The recorded terminal actions (the squares) are executed again in a clean environment without calling the model; ageval reports where the results differ and can grade the new artifacts.'
    ];
    var mode = qv('a3', 4), api, paused = false, inView = false, timer = 0;
    var segEl = document.getElementById('a3-m');
    seg(segEl, MODES, mode, function (i) { mode = i; api.redraw(); restart(); });
    api = mount(host, function (el, W) {
      var narrow = W < 600, lw = narrow ? 0 : 150, top = narrow ? 18 : 6, laneH = 74;
      var lanes = mode === 0 ? 1 : 2, H = top + lanes * laneH + 10;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': MODES[mode] }, el);
      var x0 = lw + 8, x1 = W - 8, envW = 40, tailW = narrow ? 120 : 170, sx0 = x0 + envW + 14, sx1 = x1 - tailW, dx = (sx1 - sx0) / (STEPS.length - 1);
      function sx(i) { return sx0 + i * dx; }
      var d = 0;
      function lane(li, label, opt) {
        var y = top + li * laneH + 30;
        if (!narrow) S('text', { x: 0, y: y + 4, class: 'lbl-b rf', style: '--d:' + (li * 300) + 'ms;font-size:12px' }, s, label);
        else S('text', { x: x0, y: y - 22, class: 'lbl-b rf', style: '--d:' + (li * 300) + 'ms;font-size:11.5px' }, s, label);
        var envOn = opt.env !== false;
        if (envOn) {
          S('rect', { x: x0, y: y - 11, width: envW, height: 22, rx: 6, fill: opt.envFill || '#eef1f5', stroke: C.ghost, class: 'rf', style: '--d:' + (li * 300) + 'ms' }, s);
          S('text', { x: x0 + envW / 2, y: y + 4, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:' + (li * 300) + 'ms;font-size:10.5px' }, s, T.env);
        }
        S('line', { x1: x0 + envW, x2: sx1, y1: y, y2: y, stroke: C.ghost, 'stroke-width': 1.5 }, s);
        STEPS.forEach(function (k, i) {
          var state = opt.state(i), col = { done: C.ok, kept: '#a9cfb1', fly: C.oc, todo: '#fff', alt: C.alt, rerun: C.ag, rep: C.rep, none: null }[state];
          if (!col) return;
          var dd = (li * 300 + i * 70) + 'ms', x = sx(i), stroke = state === 'todo' ? C.ghost : col;
          var attrs = { fill: state === 'todo' ? '#fff' : col, stroke: stroke, 'stroke-width': state === 'fly' ? 3 : 1.5, class: 'rf', style: '--d:' + dd, 'stroke-dasharray': state === 'todo' ? '3 3' : '' };
          if (k === 'm') { attrs.cx = x; attrs.cy = y; attrs.r = 8; S('circle', attrs, s); }
          else { attrs.x = x - 8; attrs.y = y - 8; attrs.width = 16; attrs.height = 16; attrs.rx = 3; S('rect', attrs, s); }
          if (CK[i] && opt.flag && opt.flag(i)) {
            var fc = opt.flag(i) === 'hi' ? C.gold : '#8a93a2';
            S('path', { d: 'M' + (x + 4) + ' ' + (y - 10) + 'v-18l12 5-12 5', fill: fc, stroke: fc, 'stroke-width': 1.5, 'stroke-linejoin': 'round', class: 'rf', style: '--d:' + dd }, s);
            S('text', { x: x + 18, y: y - 21, class: 'lbl rf', style: '--d:' + dd + ';font-size:10px' }, s, CK[i]);
          }
        });
        if (opt.tail) {
          var tx = sx1 + 22;
          opt.tail.forEach(function (tl, j) {
            var w = tl[2] || 50;
            S('rect', { x: tx, y: y - 11, width: w, height: 22, rx: 6, fill: tl[1] || '#eef1f5', stroke: tl[3] || C.ghost, 'stroke-dasharray': tl[4] ? '3 3' : '', class: 'rf', style: '--d:' + (li * 300 + 640 + j * 120) + 'ms' }, s);
            S('text', { x: tx + w / 2, y: y + 4, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:' + (li * 300 + 640 + j * 120) + 'ms;font-size:10.5px', fill: tl[5] || null }, s, tl[0]);
            tx += w + 6;
          });
        }
        return y;
      }
      var tailDone = [[T.seal, '#eef1f5', 36], [T.eval, '#fbf0dc', narrow ? 52 : 58, '#d9b46a'], [T.pass, '#e3f1e5', 40, C.ok, false, '#2f7a3e']];
      if (mode === 0) {
        var y0 = lane(0, T.lanes[0], { state: function (i) { return i < 5 ? 'done' : i === 5 ? 'fly' : 'todo'; }, flag: function (i) { return i < 5 ? (i === 3 ? 'hi' : 'lo') : null; }, tail: [[T.seal, '#fff', 36, C.ghost, true], [T.eval, '#fff', narrow ? 52 : 58, C.ghost, true]] });
        var bx = sx(5);
        S('path', { d: 'M' + (bx + 4) + ' ' + (y0 + 14) + 'l-6 10h6l-4 10', fill: 'none', stroke: C.bad, 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'rf', style: '--d:700ms' }, s);
        S('text', { x: bx + 10, y: y0 + 32, class: 'lbl rf', style: '--d:800ms;font-size:11px', fill: C.bad }, s, T.killed);
      } else if (mode === 1) {
        lane(0, T.lanes[0], { state: function (i) { return i < 5 ? 'done' : i === 5 ? 'fly' : 'todo'; }, flag: function (i) { return i < 5 ? (i === 3 ? 'hi' : 'lo') : null; }, envFill: '#fff' });
        var y1 = lane(1, T.lanes[1], { state: function (i) { return i < 5 ? 'kept' : i === 5 ? 'rerun' : 'done'; }, flag: function (i) { return i === 3 ? 'hi' : i > 5 ? 'lo' : null; }, tail: tailDone });
        S('path', { d: 'M' + (sx(3) + 10) + ' ' + (top + 30 - 30) + ' C' + (sx(3) + 40) + ' ' + (top + 30 + laneH / 2) + ' ' + (sx(4) + 10) + ' ' + (y1 - 40) + ' ' + (sx(5) - 4) + ' ' + (y1 - 12), fill: 'none', stroke: C.gold, 'stroke-width': 1.8, 'stroke-dasharray': '4 3', class: 'rf', style: '--d:500ms' }, s);
        S('text', { x: (sx(0) + sx(4)) / 2, y: y1 + 26, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:600ms;font-size:11px' }, s, T.kept);
        S('text', { x: sx(5), y: y1 + 26, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:700ms;font-size:11px', fill: C.ag }, s, T.rerun);
      } else if (mode === 2) {
        lane(0, T.lanes[0], { state: function () { return 'done'; }, flag: function (i) { return i === 3 ? 'hi' : 'lo'; }, tail: [[T.seal, '#eef1f5', 36], [T.eval, '#fbf0dc', narrow ? 52 : 58, '#d9b46a']] });
        var y2 = lane(1, T.lanes[2], { env: true, state: function (i) { return i < 4 ? 'kept' : 'alt'; }, flag: function (i) { return i === 3 ? 'hi' : i > 3 ? 'lo' : null; }, tail: [[T.seal, '#eef1f5', 36], [T.eval, '#fbf0dc', narrow ? 52 : 58, '#d9b46a']] });
        S('path', { d: 'M' + sx(3) + ' ' + (top + 30 + 10) + ' C' + sx(3) + ' ' + (top + 30 + laneH / 2) + ' ' + (sx(4) - 6) + ' ' + (y2 - 30) + ' ' + (sx(4) - 6) + ' ' + (y2 - 10), fill: 'none', stroke: C.alt, 'stroke-width': 2, class: 'rf', style: '--d:500ms' }, s);
        S('text', { x: (sx(0) + sx(3)) / 2, y: y2 + 26, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:600ms;font-size:11px' }, s, T.prefix);
        var ty = top + 30 + 26, tx0 = sx1 + 22;
        S('text', { x: tx0 + 18, y: ty, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:900ms;font-size:10px', fill: C.bad }, s, '✕ ' + T.sealed);
        S('text', { x: tx0 + 42 + (narrow ? 26 : 29), y: ty + 12, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:1000ms;font-size:10px', fill: C.bad }, s, '✕ ' + T.exposed);
      } else {
        lane(0, T.lanes[0], { state: function () { return 'done'; }, flag: function () { return 'lo'; }, tail: tailDone });
        var y3 = lane(1, T.lanes[3], { state: function (i) { return STEPS[i] === 't' ? 'rep' : 'none'; }, tail: [[T.eval, '#fbf0dc', narrow ? 52 : 58, '#d9b46a'], [T.verdict, '#fff', narrow ? 74 : 86, C.ink]] });
        S('text', { x: (sx(0) + sx(7)) / 2, y: y3 + 26, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:600ms;font-size:11px', fill: C.rep }, s, T.replayed);
      }
      cmd.innerHTML = CMD[mode] || '<span class="p">#</span> ' + T.killed;
      note.innerHTML = NOTE[mode];
      B.rise(s); B.replay(s);
    });
    function tick() { timer = 0; if (!paused && inView && !reduce) { mode = (mode + 1) % MODES.length; press(segEl, mode); api.redraw(); } restart(); }
    function restart() { if (timer) clearTimeout(timer); timer = 0; if (!paused && inView && !reduce) timer = setTimeout(tick, 7000); }
    ppb.addEventListener('click', function () {
      paused = !paused; ppb.setAttribute('aria-pressed', paused ? 'true' : 'false');
      ppb.querySelector('span').textContent = paused ? PLAY : PAUSE;
      ppb.querySelector('svg').innerHTML = paused ? '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>' : '<rect x="2" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/>';
      restart();
    });
    var PLAY = 'Play', PAUSE = 'Pause';
    if (reduce) ppb.hidden = true;
    visible(host, function (v) { inView = v; restart(); });
  })();

  /* ================= Figure 4: main results ================= */
  (function () {
    var host = document.getElementById('a4'); if (!host) return;
    var LO = 0, HI = 100;
    function mix(a, b, k) { var p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16); return 'rgb(' + [16, 8, 0].map(function (sh) { return Math.round(((p >> sh) & 255) * (1 - k) + ((q >> sh) & 255) * k); }).join(',') + ')'; }
    function col(v) { return v < 50 ? mix('#f6e7dc', '#f8f6f1', v / 50) : mix('#f8f6f1', '#3b5bdb', Math.pow((v - 50) / 50, 1.1)); }
    document.getElementById('a4-scale').innerHTML = '<span>0</span><i style="background:linear-gradient(90deg,#f6e7dc,#f8f6f1 50%,#3b5bdb)"></i><span>100%</span>';
    var sortBy = -1, rowsG = [], top = 64, rh = 30;
    var segEl = document.getElementById('a4-s');
    seg(segEl, [SORT0].concat(COLS.map(function (c) { return c[0] + (c[1] ? ' · ' + c[1] : ''); })), 0, function (i) { sortBy = i - 1; place(); });
    function place() {
      var order = MODELS.map(function (_, i) { return i; });
      if (sortBy >= 0) order.sort(function (a, b) { var x = T2[a][sortBy], y = T2[b][sortBy]; return (y === null ? -1 : y) - (x === null ? -1 : x); });
      order.forEach(function (m, k) { if (rowsG[m]) rowsG[m].style.transform = 'translate(0px,' + (top + k * rh) + 'px)'; });
      Array.prototype.forEach.call(host.querySelectorAll('.b4-col'), function (c) { c.style.opacity = +c.dataset.c === sortBy ? '1' : '0'; });
    }
    mount(host, function (el, W) {
      var lw = 150, cw = Math.max(70, Math.floor((W - lw) / COLS.length)), TW = lw + cw * COLS.length, H = top + MODELS.length * rh + 6;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + TW + ' ' + H, width: TW, height: H, role: 'img', 'aria-label': 'Pass rates of eight models on five benchmarks' }, el);
      var best = COLS.map(function (_, j) { var b = -1, bi = -1; T2.forEach(function (r, i) { if (r[j] !== null && r[j] > b) { b = r[j]; bi = i; } }); return bi; });
      COLS.forEach(function (c, j) {
        var x = lw + j * cw + cw / 2;
        S('rect', { x: lw + j * cw + 1, y: top - 4, width: cw - 2, height: MODELS.length * rh + 6, rx: 6, fill: 'none', stroke: C.ag, 'stroke-width': 1.5, class: 'b4-col', 'data-c': j, style: 'opacity:0;transition:opacity .3s' }, s);
        S('text', { x: x, y: 22, 'text-anchor': 'middle', class: 'lbl-b', style: 'font-size:11.5px' }, s, c[2]);
        S('text', { x: x, y: 38, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:10.5px' }, s, c[3]);
      });
      rowsG = [];
      MODELS.forEach(function (m, i) {
        var g = S('g', { style: 'transform:translate(0px,' + (top + i * rh) + 'px);transition:transform .7s cubic-bezier(.2,.75,.25,1)' }, s);
        S('text', { x: lw - 10, y: 18, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, g, m);
        T2[i].forEach(function (v, j) {
          var x = lw + j * cw, dd = (j * 40 + i * 20) + 'ms';
          if (v === null) { S('text', { x: x + cw / 2, y: 18, 'text-anchor': 'middle', class: 'lbl rf', style: '--d:' + dd, fill: '#b5bcc6' }, g, '—'); return; }
          var rank = 1 + T2.filter(function (r) { return r[j] !== null && r[j] > v; }).length, n = T2.filter(function (r) { return r[j] !== null; }).length;
          S('rect', { x: x + 2, y: 2, width: cw - 4, height: rh - 4, rx: 4, fill: col(v), stroke: best[j] === i ? C.ink : 'none', 'stroke-width': best[j] === i ? 1.6 : 0, class: 'rf', style: '--d:' + dd, tabindex: 0,
            'data-tl': m + ' · ' + COLS[j][0] + (COLS[j][1] ? ' (' + COLS[j][1] + ')' : ''), 'data-tv': v.toFixed(1) + '% · ' + RANK(rank, n) }, g);
          S('text', { x: x + cw / 2, y: 18.5, 'text-anchor': 'middle', class: 'rf', style: '--d:' + dd + ';font-size:12px;pointer-events:none' + (best[j] === i ? ';font-weight:700' : ''), fill: v > 82 ? '#fff' : '#2a303a' }, g, v.toFixed(1));
        });
        rowsG[i] = g;
      });
      place(); B.rise(s);
    });
  })();

  /* ================= Figure 5: pi vs opencode on Terminal-Bench 2 ================= */
  (function () {
    var host = document.getElementById('a5'); if (!host) return;
    var lg = document.getElementById('a5-legend'), view = qv('a5', 3), api;
    seg(document.getElementById('a5-v'), V5, view, function (i) { view = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var narrow = W < 560, lw = narrow ? 112 : 150, rh = 40, top = 8, H = top + TB.length * rh + 26;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': V5[view] }, el);
      if (view === 0) {
        var K = [[L5.both, C.ok], [L5.pi, C.pi], [L5.oc, C.oc], [L5.none, '#d3d8df']];
        legend(lg, K.map(function (k) { return [k[0], k[1]]; }));
        var rw = narrow ? 70 : 150, vw = W - lw - rw - 10;
        TB.forEach(function (r, i) {
          var y = top + i * rh, x = lw, dd = (i * 80) + 'ms';
          S('text', { x: lw - 10, y: y + 18, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, s, r[0]);
          [r[3], r[4], r[5], r[6]].forEach(function (n, k) {
            var w = vw * n / 89;
            S('rect', { x: x, y: y + 5, width: Math.max(0, w - 1.5), height: 20, fill: K[k][1], class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + K[k][0], 'data-tc': K[k][1], 'data-tv': n + ' / 89' }, s);
            if (w > 22) S('text', { x: x + w / 2, y: y + 19, 'text-anchor': 'middle', class: 'rf', style: '--d:' + dd + ';font-size:11px;font-weight:700;pointer-events:none', fill: k === 3 ? '#4a5160' : '#fff' }, s, n);
            x += w;
          });
          S('text', { x: W - rw + 4, y: y + 13, class: 'val rf', style: '--d:' + dd + ';font-size:11px' }, s, (narrow ? '' : 'pi ' + r[1].toFixed(1) + ' · oc ' + r[2].toFixed(1)));
          S('text', { x: W - rw + 4, y: y + (narrow ? 19 : 27), class: 'val-b rf', style: '--d:' + dd + ';font-size:11px', fill: r[7] < .1 ? C.oc : C.mute }, s, 'p = ' + r[7].toFixed(3));
        });
        S('text', { x: lw, y: H - 6, class: 'lbl', style: 'font-size:11px' }, s, L5.axis);
      } else {
        legend(lg, [['pi', C.pi], ['opencode', C.oc]]);
        var ci = view === 1 ? 8 : 10, mx = view === 1 ? 35 : 1900, rw2 = 70, vw2 = W - lw - rw2;
        function px(v) { return lw + vw2 * v / mx; }
        var ticks = view === 1 ? [0, 10, 20, 30] : [0, 500, 1000, 1500];
        ticks.forEach(function (g) { S('line', { x1: px(g), x2: px(g), y1: top, y2: H - 22, class: 'grid' }, s); S('text', { x: px(g), y: H - 6, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, g + (view === 2 ? ' s' : '')); });
        TB.forEach(function (r, i) {
          var y = top + i * rh + 16, a = r[ci], b = r[ci + 1], dd = (i * 80) + 'ms';
          S('text', { x: lw - 10, y: y + 4, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, s, r[0]);
          S('line', { x1: px(Math.min(a, b)), x2: px(Math.max(a, b)), y1: y, y2: y, stroke: '#c3cad4', 'stroke-width': 3, 'stroke-linecap': 'round', class: 'rf', style: '--d:' + dd }, s);
          [[a, C.pi, 'pi'], [b, C.oc, 'opencode']].forEach(function (q) {
            S('circle', { cx: px(q[0]), cy: y, r: 7, fill: q[1], stroke: '#fff', 'stroke-width': 1.5, class: 'rf', style: '--d:' + dd, tabindex: 0, 'data-tl': r[0] + ' · ' + q[2], 'data-tc': q[1], 'data-tv': (view === 1 ? q[0].toFixed(1) + UNIT1 : q[0].toLocaleString('en-US') + ' s') }, s);
          });
          var ratio = b / a;
          S('text', { x: W - rw2 + 8, y: y + 4, class: 'val-b rf', style: '--d:' + dd, fill: ratio > 1.25 ? C.oc : ratio < .8 ? C.pi : C.mute }, s, '×' + ratio.toFixed(2));
        });
      }
      B.rise(s); B.replay(s);
    });
  })();

  /* ================= Figure 6: what the trajectories show ================= */
  (function () {
    var host = document.getElementById('a6'); if (!host) return;
    var lg = document.getElementById('a6-legend'), view = qv('a6', 3), api;
    var AUD = [ // [benchmark, configuration, audited, used as oracle, read]
      ['Deep-SWE', 'DeepSeek V4.1 Flash', 81, 4, 14], ['Deep-SWE', 'Claude Opus 5.5', 91, 2, 0], ['Deep-SWE', OTHER4, 157, 0, 0],
      ['Terminal-Bench 2', 'DeepSeek V4.1 Flash · pi', 61, 6, 5], ['Terminal-Bench 2', 'DeepSeek V4.1 Flash · opencode', 58, 4, 3], ['Terminal-Bench 2', 'Qwen3.8 Max · pi', 34, 0, 2],
      ['Terminal-Bench 2', 'GLM-5.3 · opencode', 31, 1, 0], ['Terminal-Bench 2', 'Qwen3.8 Max · opencode', 33, 0, 1], ['Terminal-Bench 2', OTHER9, 372, 0, 0]
    ];
    var SENS = [['Deep-SWE', 71.7, 55.8], ['Terminal-Bench 2 · pi', 68.5, 56.2], ['Terminal-Bench 2 · opencode', 65.2, 57.3]];
    var FT = [ // Deep-SWE FAIL types: partial target pass, all targets failed, all pass with regression, other
      ['Claude Opus 5.5', 12, 1, 4, 5], ['DeepSeek V4.1 Flash', 16, 6, 6, 4], ['Qwen3.8 Max', 24, 3, 8, 1], ['GPT-6.1 Sol', 32, 6, 8, 0],
      ['GLM-5.3', 34, 3, 8, 3], ['Kimi K2.7 Code', 79, 6, 3, 1], ['DeepSeek V4 Pro', 85, 9, 2, 0], ['Qwen3.7 Max', 82, 11, 2, 10]
    ];
    seg(document.getElementById('a6-v'), V6, view, function (i) { view = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var narrow = W < 560;
      if (view === 0) {
        legend(lg, [[L6.oracle, C.bad], [L6.read, '#e9a89a']]);
        var lw = narrow ? 150 : 250, rh = 30, top = 6, H = top + AUD.length * rh + 30, mx = .25, vw = W - lw - 110;
        var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': V6[0] }, el);
        [0, .1, .2].forEach(function (g) { S('line', { x1: lw + vw * g / mx, x2: lw + vw * g / mx, y1: top, y2: H - 24, class: 'grid' }, s); S('text', { x: lw + vw * g / mx, y: H - 7, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, (g * 100) + '%'); });
        AUD.forEach(function (r, i) {
          var y = top + i * rh, dd = (i * 60) + 'ms';
          if (i === 3) S('line', { x1: 0, x2: W, y1: y - 1, y2: y - 1, stroke: C.line, 'stroke-dasharray': '3 4' }, s);
          S('text', { x: lw - 10, y: y + 17, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12px' }, s, narrow ? r[1] : r[0] + ' · ' + r[1]);
          var x = lw;
          [[r[3], C.bad, L6.oracle], [r[4], '#e9a89a', L6.read]].forEach(function (q) {
            var w = vw * (q[0] / r[2]) / mx; if (!w) return;
            S('rect', { x: x, y: y + 6, width: w, height: 16, fill: q[1], class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + r[1] + ' · ' + q[2], 'data-tc': q[1], 'data-tv': q[0] + ' / ' + r[2] + ' ' + L6.passes }, s);
            x += w;
          });
          var n = r[3] + r[4];
          S('text', { x: x + 6, y: y + 18, class: (n ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:11.5px' }, s, n ? (n / r[2] * 100).toFixed(1) + '% (' + n + '/' + r[2] + ')' : '0 / ' + r[2]);
        });
      } else if (view === 1) {
        legend(lg, [[L6.settled, C.ag], [L6.counted, C.bad]]);
        var lw1 = narrow ? 150 : 210, rh1 = 44, H1 = SENS.length * rh1 + 34, X0 = 50, X1 = 75, vw1 = W - lw1 - 60;
        function px(v) { return lw1 + (v - X0) / (X1 - X0) * vw1; }
        var s1 = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H1, width: W, height: H1, role: 'img', 'aria-label': V6[1] }, el);
        [50, 55, 60, 65, 70, 75].forEach(function (g) { S('line', { x1: px(g), x2: px(g), y1: 0, y2: H1 - 24, class: 'grid' }, s1); S('text', { x: px(g), y: H1 - 7, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s1, g + '%'); });
        SENS.forEach(function (r, i) {
          var y = i * rh1 + 22, dd = (i * 120) + 'ms';
          S('text', { x: lw1 - 10, y: y - 2, 'text-anchor': 'end', class: 'lbl-b', style: 'font-size:12px' }, s1, 'DeepSeek V4.1 Flash');
          S('text', { x: lw1 - 10, y: y + 13, 'text-anchor': 'end', class: 'lbl', style: 'font-size:11.5px' }, s1, r[0]);
          S('line', { x1: px(r[2]), x2: px(r[1]), y1: y + 4, y2: y + 4, stroke: '#e9a89a', 'stroke-width': 3, class: 'rl', pathLength: 1, style: '--d:' + dd }, s1);
          S('circle', { cx: px(r[1]), cy: y + 4, r: 7, fill: C.ag, class: 'rf', style: '--d:' + dd, tabindex: 0, 'data-tl': r[0] + ' · ' + L6.settled, 'data-tc': C.ag, 'data-tv': r[1].toFixed(1) + '%' }, s1);
          S('circle', { cx: px(r[2]), cy: y + 4, r: 7, fill: C.bad, class: 'rf', style: '--d:' + (i * 120 + 400) + 'ms', tabindex: 0, 'data-tl': r[0] + ' · ' + L6.counted, 'data-tc': C.bad, 'data-tv': r[2].toFixed(1) + '%' }, s1);
          S('text', { x: px(r[1]) + 12, y: y + 8, class: 'val-b rf', style: '--d:' + (i * 120 + 600) + 'ms', fill: C.bad }, s1, '−' + (r[1] - r[2]).toFixed(1));
        });
      } else {
        var K6 = [[L6.partial, '#3b5bdb'], [L6.allfail, C.bad], [L6.regress, C.gold], [L6.other, '#b5bcc6']];
        legend(lg, K6);
        var lw2 = narrow ? 118 : 150, rh2 = 30, H2 = FT.length * rh2 + 30, vw2 = W - lw2 - 50;
        var s2 = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H2, width: W, height: H2, role: 'img', 'aria-label': V6[2] }, el);
        [0, 25, 50, 75, 100].forEach(function (g) { S('line', { x1: lw2 + vw2 * g / 113, x2: lw2 + vw2 * g / 113, y1: 0, y2: H2 - 24, class: 'grid' }, s2); S('text', { x: lw2 + vw2 * g / 113, y: H2 - 7, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s2, g); });
        FT.forEach(function (r, i) {
          var y = i * rh2 + 4, x = lw2, dd = (i * 60) + 'ms', tot = r[1] + r[2] + r[3] + r[4];
          S('text', { x: lw2 - 10, y: y + 15, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, s2, r[0]);
          r.slice(1).forEach(function (n, k) {
            var w = vw2 * n / 113; if (!n) return;
            S('rect', { x: x, y: y + 4, width: Math.max(1, w - 1), height: 17, fill: K6[k][1], class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + K6[k][0], 'data-tc': K6[k][1], 'data-tv': n + ' ' + L6.tasks }, s2);
            x += w;
          });
          S('text', { x: x + 6, y: y + 17, class: 'val-b rf', style: '--d:' + dd + ';font-size:11.5px' }, s2, tot + ' / 113');
        });
      }
      var sv = el.querySelector('svg'); B.rise(sv); B.replay(sv);
    });
  })();
})();
