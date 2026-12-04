/* ageval post, Figures 1-4: the task folder, one run, swapping profiles, recovery.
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
      if (last !== null) vt += Math.min(ts - last, 100);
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
})();
