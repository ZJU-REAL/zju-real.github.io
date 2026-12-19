/* Step In, Step Out, Stand In. Figures 1, 3 and 5 are timeline scenes; Figures 2, 4 and 6 are charts with views.
   Numbers come from the papers: Pass the Baton (arXiv 2607.26057: Figure 2, Tables 1 and 8),
   RetireOPD (arXiv 2609.20784: Tables 1 and 2, Figure 5, Appendix E) and TTPO (arXiv 2608.27448: Tables 2 and 7, Figures 1, 3, 5, 6).
   Freeze any scene with ?f1t=, ?f3t=, ?f5t= (milliseconds); pick a chart view with ?f2=, ?f4=, ?f6=. */
(function () {
  'use strict';
  var ZH = /^zh/.test(document.documentElement.lang);
  var Q = new URLSearchParams(location.search);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function win(t, a, b) { return clamp((t - a) / (b - a)); }
  function soft(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  function ease(k) { k = clamp(k); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function $$(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
  function el(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  var T = ZH ? { play: '播放', pause: '暂停' } : { play: 'Play', pause: 'Pause' };
  var C = { st: '#2f6fb0', tc: '#c0642a', ok: '#3f8a4c', bad: '#c4553f', ink: '#20252d', grey: '#a9b1bc', grey2: '#cfd5dd' };

  function player(fig, cfg) {
    var PH = cfg.PH, END = cfg.END, CYCLE = END + 1200, n = PH.length;
    var tabs = $$(fig, '[data-go]'), pp = fig.querySelector('.sc-pp'), main = fig.querySelector('.sc-main');
    if (cfg.build) cfg.build();
    var types = $$(fig, '.fx-type').map(function (e) {
      var txt = e.textContent; e.textContent = '';
      var on = el('span', 'on', '', e), off = el('span', 'off', '', e); off.textContent = txt;
      return { el: e, on: on, off: off, txt: txt, a: +e.dataset.a, b: +e.dataset.b, n: -1 };
    });
    var fx = $$(fig, '.fx'), ons = $$(fig, '[data-on]');
    function phaseOf(t) { var p = 0; for (var i = 1; i < n; i++) if (t >= PH[i]) p = i; return p; }
    function render(t) {
      var ph = phaseOf(t);
      if (fig.getAttribute('data-phase') !== String(ph)) fig.setAttribute('data-phase', ph);
      tabs.forEach(function (tb) { var i = +tb.dataset.go, bar = tb.querySelector('.sc-prog'); if (bar) bar.style.setProperty('--p', (i === ph ? win(t, PH[i], i < n - 1 ? PH[i + 1] : END) : 0).toFixed(3)); tb.classList.toggle('cur', i === ph); });
      fx.forEach(function (e) {
        var k = soft(win(t, +e.dataset.a, +e.dataset.b));
        if (e.dataset.x) k *= 1 - soft(win(t, +e.dataset.x, +e.dataset.x + 400));
        e.style.opacity = k.toFixed(3); e.style.transform = k > 0 && k < 1 ? 'translateY(' + ((1 - k) * 6).toFixed(1) + 'px)' : '';
      });
      ons.forEach(function (e) { e.classList.toggle('hit', t >= +e.dataset.on); });
      types.forEach(function (ty) {
        var k = win(t, ty.a, ty.b), m = Math.round(k * ty.txt.length);
        if (m !== ty.n) { ty.n = m; ty.on.textContent = ty.txt.slice(0, m); ty.off.textContent = ty.txt.slice(m); }
        ty.el.classList.toggle('caret', k > 0 && k < 1);
      });
      if (cfg.hook) cfg.hook(t, ph);
      if (main) main.style.opacity = (1 - win(t, END, CYCLE)).toFixed(3);
    }
    var freeze = Q.has(cfg.q) ? +Q.get(cfg.q) : null;
    var holdAt = function (i) { return i < n - 1 ? PH[i + 1] - 1 : END - 1; };
    if (reduce && freeze === null) {
      render(holdAt(n - 1));
      tabs.forEach(function (tb) { tb.addEventListener('click', function () { render(holdAt(+tb.dataset.go)); }); });
      window.addEventListener('resize', function () { render(holdAt(n - 1)); });
      return;
    }
    if (pp) pp.hidden = false;
    var vt = 0, last = null, inView = false, paused = false, raf = 0;
    function now() { return freeze !== null ? freeze : vt % CYCLE; }
    function playing() { return freeze === null && inView && !paused && !document.hidden; }
    function frame(ts) { raf = 0; if (!playing()) { last = null; render(now()); return; } if (last !== null) vt += Math.min(ts - last, 100); last = ts; render(now()); raf = requestAnimationFrame(frame); }
    function update() { if (playing()) { if (!raf) { last = null; raf = requestAnimationFrame(frame); } } else render(now()); }
    if (pp) pp.addEventListener('click', function () {
      paused = !paused; pp.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pp.querySelector('span').textContent = paused ? T.play : T.pause;
      pp.querySelector('svg').innerHTML = paused ? '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>' : '<rect x="2" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/>';
      update();
    });
    tabs.forEach(function (tb) { tb.addEventListener('click', function () { vt = PH[+tb.dataset.go]; render(now()); update(); }); });
    new IntersectionObserver(function (es) { es.forEach(function (e) { inView = e.isIntersecting && e.intersectionRatio > 0.15; update(); }); }, { threshold: [0, .15] }).observe(fig);
    document.addEventListener('visibilitychange', update);
    window.addEventListener('resize', function () { render(now()); });
    render(now());
  }

  /* ================= Figure 1: the relay (Pass the Baton, Appendix E.1) ================= */
  (function () {
    var fig = document.getElementById('rl'); if (!fig) return;
    // Table 8: top-5 next-token probabilities (%) after "So that's valid."; r = reflection word
    var DT = [['But', 74.4, 1], ['So', 10.1], ['Wait', 7.8, 1], ['We', 4.2], ['-', 1.2]];
    var DS = [['So', 50.6], ['Now', 21.1], ['-', 16.4], ['Total', 5.3], ['Then', 2.9]];
    // track geometry is schematic: x positions are fractions of the lane
    var LA = [{ c: 's', t0: 600, t1: 4000, x0: 0, x1: .30 }, { c: 'm', t0: 4900, t1: 7600, x0: .30, x1: 1 }];
    var LB = [{ c: 's', t0: 9600, t1: 10300, x0: 0, x1: .30 }, { c: 't', t0: 17300, t1: 22900, x0: .30, x1: .52 }, { c: 's', t0: 25200, t1: 28800, x0: .52, x1: .70 }];
    var bars = [], A = {}, B = {}, buds, paras;
    function lane(id, segs, o) {
      var root = document.getElementById(id), ln = root.querySelector('.lane-t');
      o.segs = segs.map(function (s) { return { s: s, e: el('i', 'sg ' + s.c, '', ln) }; });
      o.rs = el('span', 'runner s', 'S', ln); o.rt = el('span', 'runner t', 'T', ln);
      o.bt = el('i', 'baton', '', ln); o.end = el('i', 'endf', '', ln); o.out = root.querySelector('.trk-o');
    }
    function drawSegs(o, t) {
      var front = 0;
      o.segs.forEach(function (g) {
        var k = ease(win(t, g.s.t0, g.s.t1)), w = (g.s.x1 - g.s.x0) * k;
        g.e.style.left = (g.s.x0 * 100) + '%'; g.e.style.width = (w * 100).toFixed(2) + '%';
        g.e.style.opacity = k > 0 ? 1 : 0;
        if (k > 0) front = g.s.x0 + w;
      });
      return front;
    }
    function put(e, x, y, show) { e.style.left = (x * 100).toFixed(2) + '%'; e.style.top = y; e.style.opacity = show ? 1 : 0; }
    player(fig, {
      PH: [0, 9500, 16500, 24500], END: 32000, q: 'f1t',
      build: function () {
        function dist(id, D, t0) {
          var box = document.getElementById(id);
          D.forEach(function (d, i) {
            var r = el('div', 'dr' + (d[2] ? ' rf' : '') + (i === 0 ? ' top' : ''), '<span>' + d[0] + '</span><i><b></b></i><em></em>', box);
            bars.push({ b: r.querySelector('b'), em: r.querySelector('em'), v: d[1], t: t0 + i * 180 });
          });
        }
        dist('rl-dt', DT, 10800); dist('rl-ds', DS, 12000);
        lane('trk-a', LA, A); lane('trk-b', LB, B);
        buds = $$(document.getElementById('rl-bud'), 'b'); paras = $$(document.getElementById('rl-paras'), 'b');
      },
      hook: function (t, ph) {
        bars.forEach(function (o) { var k = ease(win(t, o.t, o.t + 700)); o.b.style.width = (o.v / 80 * 100 * k).toFixed(1) + '%'; o.em.textContent = k > 0 ? (o.v * k).toFixed(1) + '%' : ''; });
        // lane A: the student alone
        var fa = drawSegs(A, t);
        put(A.rs, fa, '50%', t >= 600); A.rs.style.top = ''; put(A.bt, fa, '', t >= 600); A.bt.style.top = '';
        A.rt.style.opacity = 0; A.end.style.opacity = 0;
        A.out.textContent = t >= 7800 ? '17 ✗' : ''; A.out.className = 'trk-o bad';
        // lane B: the relay
        var fb = drawSegs(B, t), up = '-14px', mid = '50%';
        var sx = fb, tx = .30, holder = 's', k;
        if (t < 16600) { holder = 's'; }
        else if (t < 24600) { holder = 't'; tx = fb; sx = .30; }
        else { holder = 's'; tx = .52; }
        put(B.rs, sx, mid, t >= 9600);
        B.rs.style.filter = holder === 't' ? 'grayscale(.6) opacity(.55)' : '';
        put(B.rt, tx, up, t >= 16300 && t < 29400);
        B.rt.style.top = '-16px'; B.rs.style.top = '';
        // baton: rides with its holder; hops at 16600-17300 (to the teacher) and 24600-25200 (back)
        var bx, by;
        if (t < 16600) { bx = sx; by = 0; }
        else if (t < 17300) { k = ease(win(t, 16600, 17300)); bx = .30; by = -23 * k; }
        else if (t < 24600) { bx = tx; by = -23; }
        else { k = ease(win(t, 24600, 25200)); bx = t < 25200 ? .52 : sx; by = -23 * (1 - k); }
        B.bt.style.left = (bx * 100).toFixed(2) + '%'; B.bt.style.top = (-9 + by).toFixed(1) + 'px'; B.bt.style.opacity = t >= 9600 && t < 29400 ? 1 : 0;
        B.end.style.left = '70%'; B.end.style.opacity = t >= 29200 ? 1 : 0;
        B.out.textContent = t >= 29000 ? '15 ✓' : ''; B.out.className = 'trk-o ok';
        buds[0].classList.toggle('used', t >= 16600);
        paras.forEach(function (p, i) { p.classList.toggle('on', t >= [19300, 21800, 22900][i]); });
      }
    });
  })();

  /* ================= Figure 3: the teacher steps out (RetireOPD) ================= */
  (function () {
    var fig = document.getElementById('rt'); if (!fig) return;
    var ICON = [
      '<svg viewBox="0 0 52 46"><ellipse cx="26" cy="38" rx="22" ry="5" fill="#e2dccb"/><rect x="4" y="30" width="44" height="6" rx="2" fill="#c9b48a"/><circle cx="26" cy="21" r="10" fill="#d8483a"/><path d="M21 12 q5 -5 10 0 q-5 2 -10 0z" fill="#4e8a3a"/></svg>',
      '<svg viewBox="0 0 52 46"><rect x="12" y="2" width="28" height="42" rx="4" fill="#e9eef4" stroke="#9fb3c8" stroke-width="2"/><line x1="12" y1="16" x2="40" y2="16" stroke="#9fb3c8" stroke-width="2"/><rect x="34" y="7" width="2.5" height="6" rx="1" fill="#6f87a1"/><rect x="34" y="21" width="2.5" height="10" rx="1" fill="#6f87a1"/></svg>',
      '<svg viewBox="0 0 52 46"><rect x="3" y="12" width="46" height="28" rx="4" fill="#ecebe6" stroke="#9aa3ae" stroke-width="2"/><rect x="8" y="17" width="28" height="18" rx="2" fill="#3a404c"/><circle cx="43" cy="21" r="2.2" fill="#9aa3ae"/><circle cx="43" cy="29" r="2.2" fill="#9aa3ae"/></svg>'];
    // Appendix E retirement steps n*; Table 1 final scores: RetireOPD, skill teacher (Skill-GRPO*), GRPO
    var RUNS = [['Qwen2.5-1.5B', 'ALFWorld', 75, 89.8, 81.2, 72.8], ['Qwen2.5-3B', 'ALFWorld', 60, 93.8, 79.7, 75.0], ['Qwen2.5-7B', 'ALFWorld', 60, 95.3, 90.6, 81.2],
      ['Qwen2.5-1.5B', 'WebShop', 90, 75.8, 67.9, 56.8], ['Qwen2.5-3B', 'WebShop', 80, 77.3, 64.8, 63.3], ['Qwen2.5-7B', 'WebShop', 85, 84.4, 78.9, 72.6]];
    var L = ZH ? { agree: '⟨g, h⟩ < 0：教师的拉力与奖励同向，蒸馏加速了强化学习。', conflict: '⟨g, h⟩ > 0：教师的拉力转而与奖励相反，继续模仿会损失回报。', shrink: '在缩小', widen: '不再缩小，开始变大', step: '第 ', stepE: ' 步', ret: '退休 @ ', grpo: 'GRPO', tea: '技能教师', stu: 'RetireOPD', g: '奖励（GRPO）', t: '教师（OPD）', ws: 'WebShop 准确率', af: 'ALFWorld 成功率', steps: '150 步' }
      : { agree: '⟨g, h⟩ < 0: the teacher’s pull points the same way as the reward’s, so distillation speeds up RL.', conflict: '⟨g, h⟩ > 0: the teacher’s pull now points against the reward; matching it costs return.', shrink: 'shrinking', widen: 'stopped shrinking, now widening', step: 'step ', stepE: '', ret: 'retired @ ', grpo: 'GRPO', tea: 'skill teacher', stu: 'RetireOPD', g: 'reward (GRPO)', t: 'teacher (OPD)', ws: 'WebShop accuracy', af: 'ALFWorld success', steps: '150 steps' };
    var O = { x: 150, y: 132 }, gEl, tEl, arc, gl, tl, say, gap, gapd, gapv, agent, rows = [], stepEl;
    function gapY(x) { return x < .5 ? 0.92 - 0.55 * Math.sin(x / .5 * Math.PI / 2) : 0.37 + 0.36 * Math.pow((x - .5) / .5, 1.3); }
    function arrow(line, lab, deg, len, dx, dy) {
      var r = deg * Math.PI / 180, x = O.x + len * Math.cos(r), y = O.y - len * Math.sin(r);
      line.setAttribute('x2', x.toFixed(1)); line.setAttribute('y2', y.toFixed(1));
      lab.setAttribute('x', (x + dx).toFixed(1)); lab.setAttribute('y', (y + dy).toFixed(1));
      lab.setAttribute('text-anchor', Math.cos(r) < -0.2 ? 'start' : Math.cos(r) > 0.2 ? 'end' : 'middle');
      return { x: x, y: y };
    }
    player(fig, {
      PH: [0, 6500, 15000, 25000], END: 31500, q: 'f3t',
      build: function () {
        $$(fig, '.spot .ic').forEach(function (s, i) { s.innerHTML = ICON[i]; });
        gEl = document.getElementById('rt-g'); tEl = document.getElementById('rt-t'); arc = document.getElementById('rt-arc');
        gl = document.getElementById('rt-gl'); tl = document.getElementById('rt-tl'); gl.textContent = L.g; tl.textContent = L.t;
        say = document.getElementById('rt-say'); gap = document.getElementById('rt-gap'); gapd = document.getElementById('rt-gapd'); gapv = document.getElementById('rt-gapv');
        agent = document.getElementById('rt-agent'); stepEl = document.getElementById('rt-step');
        var box = document.getElementById('rt-rows');
        RUNS.forEach(function (r, i) {
          var row = el('div', 'bd-row', '', box);
          el('p', 'bd-l', r[0].replace('Qwen2.5-', '') + ' · ' + r[1] + '<small>' + r[0] + '</small>', row);
          var ln = el('div', 'bd-lane', '', row);
          var o = { r: r, lt: el('i', 'lt', '', ln), ls: el('i', 'ls', '', ln), flag: el('span', 'flag', '<em>' + L.ret + r[2] + '</em>', ln), ct: el('span', 'ct', 'T', ln), cs: el('span', 'cs', 'S', ln), mb: [] };
          o.flag.style.left = (r[2] / 150 * 100) + '%';
          var res = el('div', 'bd-res', '', row);
          [[L.grpo, r[5], ''], [L.tea, r[4], 't'], [L.stu, r[3], 's']].forEach(function (m) {
            var b = el('div', 'mb ' + m[2], '<span>' + m[0] + '</span><i><b></b></i><em></em>', res);
            o.mb.push({ b: b.querySelector('b'), em: b.querySelector('em'), v: m[1] });
          });
          o.i = i; rows.push(o);
        });
        var ax = el('div', 'ax', '', document.getElementById('rt-axis'));
        [[0, '0'], [50, '50'], [100, '100'], [150, L.steps]].forEach(function (a) { el('span', '', a[1], ax).style.left = (a[0] / 150 * 100) + '%'; });
      },
      hook: function (t, ph) {
        // stages 1-2: two pulls (illustrative directions, following Appendix A)
        var td = t < 6500 ? 70 - 62 * ease(win(t, 600, 4200)) : 8 + 157 * ease(win(t, 12800, 13900));
        var a = Math.max(0, Math.min(1, win(t, 200, 700)));
        gEl.style.opacity = tEl.style.opacity = gl.style.opacity = tl.style.opacity = a;
        arrow(gEl, gl, 28, 118 * a, 0, -10);
        var tp = arrow(tEl, tl, td, 104 * a, td > 90 ? 0 : -6, td > 90 ? -10 : 22);
        var r1 = 28 * Math.PI / 180, r2 = td * Math.PI / 180, R = 40;
        var big = Math.abs(td - 28) > 180 ? 1 : 0, sw = td > 28 ? 0 : 1;
        arc.setAttribute('d', 'M' + (O.x + R * Math.cos(r1)).toFixed(1) + ' ' + (O.y - R * Math.sin(r1)).toFixed(1) + ' A' + R + ' ' + R + ' 0 ' + big + ' ' + sw + ' ' + (O.x + R * Math.cos(r2)).toFixed(1) + ' ' + (O.y - R * Math.sin(r2)).toFixed(1));
        arc.style.opacity = a;
        say.textContent = t >= 13900 && t < 15000 ? L.conflict : t >= 3600 && t < 12800 ? L.agree : '';
        // gap curve (illustrative shape of the paper's Figure 2, right)
        var p = t < 12800 ? .5 * ease(win(t, 1200, 5500)) : .5 + .5 * ease(win(t, 12800, 14600));
        var d = '', N = 40;
        for (var i = 0; i <= N; i++) { var x = p * i / N; d += (i ? ' L' : 'M') + (8 + x * 284).toFixed(1) + ' ' + (6 + (1 - gapY(x)) * 52).toFixed(1); }
        gap.setAttribute('d', p > 0 ? d : '');
        gapd.setAttribute('cx', (8 + p * 284).toFixed(1)); gapd.setAttribute('cy', (6 + (1 - gapY(p)) * 52).toFixed(1)); gapd.style.opacity = p > 0 ? 1 : 0;
        gapv.textContent = t >= 14600 ? L.widen : t >= 5500 ? L.shrink : '';
        // the tomato episode (Figure 9)
        var ax = t < 7600 ? .30 - .16 * ease(win(t, 7100, 7600)) : t < 9400 ? .14 + .36 * ease(win(t, 8600, 9400)) : .50 + .34 * ease(win(t, 10100, 10900));
        agent.style.left = (ax * 100).toFixed(1) + '%';
        agent.classList.toggle('carry', t >= 7700); agent.classList.toggle('cold', t >= 9600);
        // stages 3-4: six runs on one clock
        var s = 150 * win(t, 15400, 23400);
        stepEl.textContent = L.step + Math.round(s) + L.stepE;
        rows.forEach(function (o) {
          var n = o.r[2], off = Math.max(0, s - n), k = soft(clamp(off / 10));
          o.ls.style.width = (s / 150 * 100).toFixed(2) + '%';
          o.lt.style.width = (Math.min(s, n) / 150 * 100).toFixed(2) + '%';
          o.lt.style.opacity = s > n ? .45 : 1;
          o.cs.style.left = (s / 150 * 100).toFixed(2) + '%';
          o.ct.style.left = (Math.min(s, n) / 150 * 100).toFixed(2) + '%';
          o.ct.style.opacity = (1 - k).toFixed(2); o.ct.style.transform = 'translateY(' + (-12 * k).toFixed(1) + 'px)';
          o.flag.style.opacity = s >= n ? 1 : 0;
          o.mb.forEach(function (m, j) { var q = ease(win(t, 25400 + o.i * 260 + j * 90, 26400 + o.i * 260 + j * 90)); m.b.style.width = ((m.v - 40) / 60 * 100 * q).toFixed(1) + '%'; m.em.textContent = q > 0 ? (m.v * q).toFixed(1) : ''; });
        });
      }
    });
  })();

  /* ================= Figure 5: TTPO ================= */
  (function () {
    var fig = document.getElementById('tp'); if (!fig || !window.Blog) return;
    var ANS = ['7', '√397', '7', '13', '7', '12', '7', '√397', '5', '7', '13', '7', '9', '√397', '7', '6'];
    // Appendix C.1: positive sample; weights follow the paper's low/high marks (illustrative levels)
    var POS = [['Since', .35], ['DA', .3], ['goes from', .25], ['D = (0, a)', .03], ['to', .1], ['A = (0, 0),', .03], ['the extension', .85], ['beyond A', .8], ['is the line', .7], ['x = 0,', .04], ['going downwards.', .9], ['So', .75], ['K is at', .85], ['(0, y),', .6], ['for some', .55], ['y < 0.', .8]];
    // Appendix C.2: negative sample; 1 = kept (penalized), -1 = masked, 0 = not marked in the excerpt
    var NEG = [['CL', 0], ['= 6', -1], [': Since C =', 0], ['(s, s)', -1], ['and L is on CD,', 0], ['we move', 1], ['6', 0], ['units from C along CD', 1], ['(which is vertical).', 1], ['So,', 1], ['point', 0], ['L =', 1], ['(s, s − 6)', 0]];
    // Figure 6: HMMT 2026, Qwen3-1.7B, steps 0/25/50/75/100
    var AVG = [28.8, 30.1, 31.3, 32.3, 33.6], MAJ = [33.3, 34.7, 36.4, 39.4, 42.4];
    var L = ZH ? { maj: '多数投票准确率 Maj@12', avg: '单样本准确率 Avg@12', base: '初始 Maj@12', step: '梯度更新步数', s: '第 ', e: ' 步' } : { maj: 'Maj@12', avg: 'Avg@12', base: 'base Maj@12', step: 'Gradient update steps', s: 'step ', e: '' };
    var pool = [], binA = [], binD = [], dots = [], ptk = [], ntk = [], pl, lc = {}, cn, cycArc, cycN;
    player(fig, {
      PH: [0, 6000, 13000, 20000, 27000], END: 34500, q: 'f5t',
      build: function () {
        var ch = document.getElementById('tp-chips'), ba = document.getElementById('tp-ba'), bd = document.getElementById('tp-bd');
        ANS.forEach(function (a, i) {
          pool.push(el('span', 'chip', a, ch));
          var c = el('span', 'chip', a, a === '7' ? ba : bd); (a === '7' ? binA : binD).push({ e: c, i: i });
        });
        pl = document.getElementById('tp-pl');
        // 100 rollouts: 13 agree, 69 disagree-and-wrong, 18 disagree-and-right (Figure 1a proportions)
        var box = document.getElementById('tp-dots'), perm = [], seed = 7;
        for (var i = 0; i < 100; i++) perm.push(i);
        for (i = 99; i > 0; i--) { seed = (seed * 9301 + 49297) % 233280; var j = Math.floor(seed / 233280 * (i + 1)), tmp = perm[i]; perm[i] = perm[j]; perm[j] = tmp; }
        var grp = []; for (i = 0; i < 100; i++) grp.push(i < 13 ? 0 : i < 82 ? 1 : 2);
        for (i = 0; i < 100; i++) dots.push(null);
        perm.forEach(function (pos, rank) { dots[pos] = { g: grp[rank], rank: rank }; });
        dots = dots.map(function (d) { d.e = el('i', 'g' + d.g, '', box); return d; });
        var pt = document.getElementById('tp-ptoks');
        POS.forEach(function (p, i) { var s = el('span', 'tk', p[0] + '<i class="w"></i>', pt); pt.appendChild(document.createTextNode(' ')); ptk.push({ e: s, w: s.querySelector('.w'), v: p[1], i: i }); });
        var nt = document.getElementById('tp-ntoks');
        NEG.forEach(function (p, i) { var s = el('span', 'tk' + (p[1] > 0 ? ' kept' : p[1] < 0 ? ' mask' : ''), p[0], nt); nt.appendChild(document.createTextNode(' ')); ntk.push({ e: s, i: i }); });
        cn = $$(fig, '.cn'); cycArc = document.getElementById('tp-arc'); cycN = document.getElementById('tp-cyc');
        // line chart
        var S = Blog.svg, W = 440, H = 250, m = { l: 40, r: 70, t: 14, b: 40 }, y0 = 27, y1 = 45;
        var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
        function X(i) { return m.l + i / 4 * (W - m.l - m.r); } function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
        [28, 32, 36, 40, 44].forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, svg); S('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, v); });
        [0, 25, 50, 75, 100].forEach(function (v, i) { S('text', { x: X(i), y: H - m.b + 16, 'text-anchor': 'middle', class: 'lbl' }, svg, v); });
        S('text', { x: (W - m.r + m.l) / 2, y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, svg, L.step);
        S('line', { x1: m.l, x2: W - m.r, y1: Y(33.3), y2: Y(33.3), stroke: '#7a7f88', 'stroke-dasharray': '4 4' }, svg);
        S('text', { x: X(2.5), y: Y(33.3) - 6, 'text-anchor': 'middle', class: 'lbl', fill: '#7a7f88' }, svg, L.base);
        function series(vals, col, name) {
          var d = vals.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join(' ');
          var path = S('path', { d: d, fill: 'none', stroke: col, 'stroke-width': 2.6, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, svg);
          var pts = vals.map(function (v, i) { return { c: S('circle', { cx: X(i), cy: Y(v), r: 4.5, fill: col, stroke: '#fff', 'stroke-width': 1.5, opacity: 0 }, svg), t: S('text', { x: X(i), y: Y(v) - 9, 'text-anchor': 'middle', class: 'val', fill: col, opacity: 0 }, svg, v.toFixed(1)) }; });
          var nm = S('text', { x: X(4) + 10, y: Y(vals[4]) + (name === 'Avg@12' ? 16 : 4), class: 'lbl-b', fill: col, opacity: 0 }, svg, name);
          return { path: path, pts: pts, nm: nm };
        }
        lc.maj = series(MAJ, C.tc, 'Maj@12');
        lc.avg = series(AVG, C.st, 'Avg@12');
        document.getElementById('tp-lc').appendChild(svg);
      },
      hook: function (t) {
        // stage 1: sample and vote
        pool.forEach(function (c, i) { c.classList.toggle('on', t >= 600 + i * 120); c.classList.toggle('gone', t >= 3600 + i * 130); });
        binA.concat(binD).forEach(function (o) { o.e.classList.toggle('on', t >= 3700 + o.i * 130); });
        pl.textContent = t >= 3300 ? '7' : '?';
        // stage 2: the vote is wrong
        dots.forEach(function (d) {
          var at = d.g === 0 ? 7000 + d.rank * 40 : d.g === 1 ? 7800 + (d.rank - 13) * 12 : 8800 + (d.rank - 82) * 20;
          d.e.classList.toggle('on', t >= at);
        });
        // stage 3: agree -> weighted distillation
        ptk.forEach(function (o) {
          o.e.classList.toggle('on', t >= 13400 + o.i * 140);
          var k = ease(win(t, 15600 + o.i * 70, 16300 + o.i * 70));
          o.w.style.transform = 'scaleX(' + k.toFixed(3) + ')'; o.w.style.height = (1 + o.v * 5).toFixed(1) + 'px'; o.w.style.opacity = (.15 + .85 * o.v).toFixed(2);
          o.e.style.background = 'rgba(192,100,42,' + (o.v * .32 * k).toFixed(3) + ')';
        });
        // stage 4: disagree -> masked penalty
        ntk.forEach(function (o) { o.e.classList.toggle('on', t >= 20400 + o.i * 140); o.e.classList.toggle('hit', t >= 22400 + o.i * 110); });
        // stage 5: the loop and Figure 6
        var p = win(t, 27600, 33200), st = p * 100;
        cycN.textContent = L.s + Math.round(st) + L.e;
        var ang = (t - 27000) / 2400 * 2 * Math.PI, a0 = -Math.PI / 2 + ang, a1 = a0 + 1.1;
        if (t >= 27000) {
          var R = 72, cx = 130, cy = 110;
          cycArc.setAttribute('d', 'M' + (cx + R * Math.cos(a0)).toFixed(1) + ' ' + (cy + R * Math.sin(a0)).toFixed(1) + ' A' + R + ' ' + R + ' 0 0 1 ' + (cx + R * Math.cos(a1)).toFixed(1) + ' ' + (cy + R * Math.sin(a1)).toFixed(1));
          var q = Math.floor(((ang + 0.55) / (Math.PI / 2)) % 4 + 4) % 4;
          cn.forEach(function (c, i) { c.classList.toggle('on', i === q); });
        }
        ['maj', 'avg'].forEach(function (k) {
          var s = lc[k]; s.path.setAttribute('stroke-dashoffset', (1 - p).toFixed(3));
          s.pts.forEach(function (o, i) { var on = p >= i / 4 - 1e-6 && t >= 27600 ? 1 : 0; o.c.setAttribute('opacity', on); o.t.setAttribute('opacity', on); });
          s.nm.setAttribute('opacity', p >= 1 ? 1 : 0);
        });
      }
    });
  })();

  /* ================= Charts ================= */
  if (!window.Blog) return;
  var S = Blog.svg, CW = 760;
  function mount(boxId, rootId, segId, views, q, extra) {
    var box = document.getElementById(boxId), root = document.getElementById(rootId); if (!box || !root) return;
    var btns = $$(document.getElementById(segId), 'button'), cur = Q.has(q) ? +Q.get(q) : 0;
    function show(i) {
      CW = Math.max(420, Math.min(760, Math.round(root.clientWidth || 760)));
      cur = i; root.innerHTML = ''; root.appendChild(views[i]());
      btns.forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.v === i ? 'true' : 'false'); });
      Blog.stagger(root, '.rb, .rbx, .rl, .rf', 35); if (box.classList.contains('in')) Blog.replay(box);
      if (extra) extra(i);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(+b.dataset.v); }); });
    var lastW = 0, rt = 0;
    window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { var w = Math.max(420, Math.min(760, Math.round(root.clientWidth || 760))); if (Math.abs(w - lastW) > 30) { lastW = w; show(cur); } }, 200); });
    Blog.rise(box); show(cur); lastW = CW;
    return { show: function () { show(cur); } };
  }
  function yAxis(svg, X0, X1, Y, ticks, fmt) {
    ticks.forEach(function (v) { S('line', { x1: X0, x2: X1, y1: Y(v), y2: Y(v), class: 'grid' }, svg); S('text', { x: X0 - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, fmt ? fmt(v) : v); });
  }
  // grouped vertical bars: groups = [{name, vals: []}], series = [{name, color, strong}]
  function grouped(groups, series, o) {
    var W = CW, lx = 48, ly = 20, unit = ZH ? 12.5 : 6.6;
    var items = series.map(function (s) { var w = 26 + s.name.length * unit; if (lx + w > W - 12) { lx = 48; ly += 20; } var it = { s: s, x: lx, y: ly }; lx += w; return it; });
    var H = (o.H || 340) + (ly - 20), m = { l: 48, r: 12, t: 20 + ly, b: 44 }, y0 = o.y0 || 0, y1 = o.y1 || 100;
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
    function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
    yAxis(svg, m.l, W - m.r, Y, o.ticks);
    if (o.ylab) S('text', { x: 12, y: (H - m.b + m.t) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 12 ' + (H - m.b + m.t) / 2 + ')', class: 'lbl' }, svg, o.ylab);
    items.forEach(function (it) { S('rect', { x: it.x, y: it.y - 10, width: 11, height: 11, rx: 3, fill: it.s.color, stroke: it.s.stroke || 'none' }, svg); S('text', { x: it.x + 16, y: it.y, class: 'lbl' }, svg, it.s.name); });
    var gw = (W - m.l - m.r) / groups.length, bw = Math.min(38, (gw - 30) / series.length);
    groups.forEach(function (g, gi) {
      var cx = m.l + gw * gi + gw / 2, x0 = cx - bw * series.length / 2;
      g.vals.forEach(function (v, si) {
        var s = series[si], x = x0 + si * bw;
        S('rect', { x: x + 2, y: Y(v), width: bw - 4, height: Y(y0) - Y(v), rx: 3, fill: s.color, stroke: s.stroke || 'none', class: 'rb', 'data-tv': v.toFixed(1), 'data-tl': g.name + ' · ' + s.name, 'data-tc': s.color }, svg);
        S('text', { x: x + bw / 2, y: Y(v) - 5, 'text-anchor': 'middle', class: s.strong ? 'val-b rf' : 'val rf', fill: s.strong ? s.color : undefined }, svg, v.toFixed(1));
      });
      S('text', { x: cx, y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl-b' }, svg, g.name);
      if (g.sub) S('text', { x: cx, y: H - m.b + 34, 'text-anchor': 'middle', class: 'lbl' }, svg, g.sub);
    });
    if (o.ref) o.ref.forEach(function (r) { S('line', { x1: m.l, x2: W - m.r, y1: Y(r[0]), y2: Y(r[0]), stroke: r[2] || '#7a7f88', 'stroke-dasharray': '5 4', 'stroke-width': 1.3 }, svg); S('text', { x: m.l + 4, y: Y(r[0]) - 5, class: 'lbl', fill: r[2] || '#7a7f88' }, svg, r[1]); });
    return svg;
  }
  function hbars(rows, o) {
    var W = CW, rh = o.rh || 34, m = { l: Math.min(o.ml || 270, Math.round(CW * .42)), r: 70, t: 8 }, H = m.t + rows.length * rh + 30, x0 = o.x0 || 0, x1 = o.x1 || 100;
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
    function X(v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); }
    o.ticks.forEach(function (v) { S('line', { x1: X(v), x2: X(v), y1: m.t, y2: H - 26, class: 'grid' }, svg); S('text', { x: X(v), y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, v); });
    if (o.ref) o.ref.forEach(function (r) { S('line', { x1: X(r[0]), x2: X(r[0]), y1: m.t, y2: H - 26, stroke: r[2] || '#7a7f88', 'stroke-dasharray': '4 4', 'stroke-width': 1.3 }, svg); S('text', { x: X(r[0]) + 4, y: m.t + 10, class: 'lbl', fill: r[2] || '#7a7f88' }, svg, r[1]); });
    rows.forEach(function (r, i) {
      var y = m.t + i * rh + rh / 2;
      S('text', { x: m.l - 10, y: y + 4, 'text-anchor': 'end', class: r.strong ? 'lbl-b' : 'lbl', fill: r.strong ? r.color : undefined }, svg, r.name);
      S('rect', { x: X(x0), y: y - 9, width: X(r.v) - X(x0), height: 18, rx: 3, fill: r.color, class: 'rbx', 'data-tv': r.v.toFixed(2), 'data-tl': r.name, 'data-tc': r.color }, svg);
      S('text', { x: X(r.v) + 6, y: y + 4, class: r.strong ? 'val-b rf' : 'val rf', fill: r.strong ? r.color : undefined }, svg, r.v.toFixed(2).replace(/0$/, '') + (r.note ? '  ' + r.note : ''));
    });
    return svg;
  }

  /* ---------- Figure 2: Relay-OPD numbers ---------- */
  (function () {
    var L = ZH ? { acc: '学生准确率（%）', ratio: '教师 token 占比（%）', L: '每次接管教师写的段落数 L', teacher: '教师 60.55', student: '学生 27.73', r0: '最早的触发点（r = 0）', r1: '每次跳过 1 个（r = 1）', r3: '每次跳过 3 个（r = 3）', len: '训练时平均 rollout 长度（token）', avg: '八个基准平均准确率（%）', teach: '教师 61.30', stu: '未训练学生 24.84' }
      : { acc: 'Student accuracy (%)', ratio: 'Teacher tokens (%)', L: 'Paragraphs the teacher writes per takeover, L', teacher: 'teacher 60.55', student: 'student 27.73', r0: 'Earliest triggers (r = 0)', r1: 'Skip 1 each time (r = 1)', r3: 'Skip 3 each time (r = 3)', len: 'Average rollout length during training (tokens)', avg: 'Average accuracy, eight benchmarks (%)', teach: 'teacher 61.30', stu: 'untrained student 24.84' };
    var ACC = [34.96, 35.35, 36.91, 41.99, 40.82, 43.36, 43.55], RAT = [0.35, 6.26, 11.76, 17.52, 21.48, 25.54, 28.52];
    function dose() {
      var W = CW, H = 400, m = { l: 52, r: 16, t: 16, b: 46 }, top = 232, gap = 26, y0 = 25, y1 = 65;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
      var cw = (W - m.l - m.r) / 7;
      function X(i) { return m.l + cw * (i + .5); }
      function Y(v) { return m.t + (y1 - v) / (y1 - y0) * (top - m.t); }
      var b0 = top + gap, b1 = H - m.b; function YB(v) { return b1 - v / 30 * (b1 - b0); }
      yAxis(svg, m.l, W - m.r, Y, [30, 40, 50, 60]);
      [0, 10, 20, 30].forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: YB(v), y2: YB(v), class: 'grid' }, svg); S('text', { x: m.l - 8, y: YB(v) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, v); });
      S('text', { x: m.l + 4, y: m.t + 2, class: 'lbl-b' }, svg, L.acc);
      S('text', { x: m.l + 4, y: b0 - 6, class: 'lbl-b' }, svg, L.ratio);
      [[60.55, L.teacher, C.tc], [27.73, L.student, C.st]].forEach(function (r) { S('line', { x1: m.l, x2: W - m.r, y1: Y(r[0]), y2: Y(r[0]), stroke: r[2], 'stroke-dasharray': '5 4', 'stroke-width': 1.3, class: 'rf' }, svg); S('text', { x: W - m.r - 4, y: Y(r[0]) - 6, 'text-anchor': 'end', class: 'lbl rf', fill: r[2] }, svg, r[1]); });
      S('path', { d: ACC.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join(' '), fill: 'none', stroke: C.ink, 'stroke-width': 2.4, pathLength: 1, class: 'rl' }, svg);
      ACC.forEach(function (v, i) {
        S('circle', { cx: X(i), cy: Y(v), r: i === 3 ? 6.5 : 5, fill: i === 3 ? C.tc : C.ink, stroke: '#fff', 'stroke-width': 1.5, class: 'rf', 'data-tv': v.toFixed(2) + '%', 'data-tl': 'L = ' + i }, svg);
        S('text', { x: X(i), y: Y(v) - 11, 'text-anchor': 'middle', class: i === 3 ? 'val-b rf' : 'val rf', fill: i === 3 ? C.tc : undefined }, svg, v.toFixed(2));
        S('rect', { x: X(i) - 20, y: YB(RAT[i]), width: 40, height: b1 - YB(RAT[i]), rx: 3, fill: i === 3 ? C.tc : '#e4b897', class: 'rb', 'data-tv': RAT[i] + '%', 'data-tl': 'L = ' + i }, svg);
        S('text', { x: X(i), y: YB(RAT[i]) - 5, 'text-anchor': 'middle', class: 'val rf' }, svg, RAT[i].toFixed(2));
        S('text', { x: X(i), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl-b' }, svg, i);
      });
      S('text', { x: (W + m.l) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, L.L);
      return svg;
    }
    function late() {
      return hbars([{ name: L.r0, v: 41.99, color: C.tc, strong: 1 }, { name: L.r1, v: 33.98, color: '#e4b897' }, { name: L.r3, v: 29.49, color: '#efd3bd' }],
        { x0: 20, x1: 65, ticks: [20, 30, 40, 50, 60], ref: [[27.73, L.student, C.st], [60.55, L.teacher, C.tc]], ml: 230, rh: 44 });
    }
    function trained() {
      var P = [['SFT', 4262, 33.20, 'l'], ['KD', 4262, 33.75, 'r'], ['GRPO', 2558, 34.42, 'r'], ['OPD', 4658, 41.23, 'r'], ['TRD', 2785, 30.69, 'r'], ['FastOPD', 2709, 45.47, 'b'], ['SKD', 4753, 42.35, 'l'], ['Relay-OPD', 2296, 46.96, 'l', 1]];
      var W = CW, H = 380, m = { l: 56, r: 24, t: 20, b: 48 }, x0 = 2000, x1 = 5000, y0 = 28, y1 = 50;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
      function X(v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); } function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
      yAxis(svg, m.l, W - m.r, Y, [30, 35, 40, 45, 50]);
      [2000, 3000, 4000, 5000].forEach(function (v) { S('text', { x: X(v), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, svg, v.toLocaleString('en-US')); });
      S('text', { x: (W + m.l) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, L.len);
      S('text', { x: 14, y: (H - m.b + m.t) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (H - m.b + m.t) / 2 + ')', class: 'lbl' }, svg, L.avg);
      S('path', { d: 'M' + X(4658) + ' ' + Y(41.23) + ' L' + (X(2296) + 10) + ' ' + (Y(46.96) + 4), stroke: C.tc, 'stroke-width': 1.4, 'stroke-dasharray': '4 4', fill: 'none', class: 'rf' }, svg);
      S('text', { x: (X(4658) + X(2296)) / 2 + 40, y: Y(44.4) + 4, class: 'lbl rf', fill: C.tc }, svg, ZH ? '准确率 +5.73，长度 −50.7%' : '+5.73 accuracy, −50.7% length');
      P.forEach(function (p) {
        S('circle', { cx: X(p[1]), cy: Y(p[2]), r: p[4] ? 7.5 : 5.5, fill: p[4] ? C.tc : '#fff', stroke: p[4] ? C.tc : C.grey, 'stroke-width': 2, class: 'rf', 'data-tv': p[2].toFixed(2) + '%', 'data-tl': p[0], 'data-tn': p[1].toLocaleString('en-US') + (ZH ? ' token' : ' tokens') }, svg);
        S('text', { x: X(p[1]) + (p[3] === 'r' ? 11 : p[3] === 'b' ? 4 : -11), y: Y(p[2]) + (p[3] === 'b' ? 22 : 4), 'text-anchor': p[3] === 'l' ? 'end' : 'start', class: p[4] ? 'val-b rf' : 'lbl rf', fill: p[4] ? C.tc : undefined }, svg, p[0] + ' ' + p[2].toFixed(2));
      });
      return svg;
    }
    mount('ch-rl-box', 'ch-rl', 'ch-rl-v', [dose, late, trained], 'f2');
  })();

  /* ---------- Figure 4: RetireOPD numbers ---------- */
  (function () {
    var env = 0;
    var L = ZH ? { grpo: 'GRPO', tea: '技能教师', keep: 'GRPO+OPD（教师不退休）', ret: 'RetireOPD', y0: 'ALFWorld 成功率（%）', y1: 'WebShop 准确率（%）', t: '教师', wo: '学生，不退休', w: '学生，自适应退休', prompted: '仅提示', trained: 'GRPO 训练', grpoRef: 'GRPO 75.0', full: 'RetireOPD（完整规则）', noA: '去掉“差距停滞”', noC: '去掉“相对能力”', noR: '不退休', only: '只用 GRPO', at: '退休 @ ' }
      : { grpo: 'GRPO', tea: 'Skill teacher', keep: 'GRPO+OPD (teacher kept)', ret: 'RetireOPD', y0: 'ALFWorld success (%)', y1: 'WebShop accuracy (%)', t: 'Teacher', wo: 'Student, never retired', w: 'Student, adaptive retirement', prompted: 'prompted', trained: 'trained with GRPO', grpoRef: 'GRPO 75.0', full: 'RetireOPD (full rule)', noA: 'without gap stagnation', noC: 'without relative competence', noR: 'without retirement', only: 'GRPO only', at: 'retires @ ' };
    var D = [{ g: [72.8, 75.0, 81.2], t: [81.2, 79.7, 90.6], k: [87.5, 82.8, 92.2], r: [89.8, 93.8, 95.3] }, { g: [56.8, 63.3, 72.6], t: [67.9, 64.8, 78.9], k: [69.9, 74.2, 81.2], r: [75.8, 77.3, 84.4] }];
    var SER = [{ name: L.grpo, color: '#c9ced6' }, { name: L.tea, color: '#e4b897' }, { name: L.keep, color: '#9fb5cf' }, { name: L.ret, color: C.st, strong: 1 }];
    function vs() {
      var d = D[env];
      return grouped(['1.5B', '3B', '7B'].map(function (s, i) { return { name: 'Qwen2.5-' + s, vals: [d.g[i], d.t[i], d.k[i], d.r[i]] }; }), SER,
        { y0: env ? 40 : 60, y1: 100, ticks: env ? [40, 50, 60, 70, 80, 90, 100] : [60, 70, 80, 90, 100], ylab: env ? L.y1 : L.y0 });
    }
    function which() {
      var G = [['3B', L.prompted, [28.9, 73.4, 78.1]], ['7B', L.prompted, [23.4, 75.8, 86.7]], ['Skill-3B', L.trained, [79.7, 82.8, 93.8]], ['Skill-7B', L.trained, [90.6, 89.8, 91.4]]];
      return grouped(G.map(function (g) { return { name: g[0], sub: g[1], vals: g[2] }; }), [{ name: L.t, color: '#e4b897' }, { name: L.wo, color: '#9fb5cf' }, { name: L.w, color: C.st, strong: 1 }],
        { y0: 0, y1: 100, ticks: [0, 20, 40, 60, 80, 100], ylab: L.y0, ref: [[75.0, L.grpoRef]], H: 360 });
    }
    function rule() {
      return hbars([{ name: L.full, v: 92.2, color: C.st, strong: 1, note: L.at + 60 }, { name: L.noA, v: 89.0, color: '#9fb5cf', note: L.at + 50 }, { name: L.noC, v: 89.0, color: '#9fb5cf', note: L.at + 100 }, { name: L.noR, v: 82.8, color: '#c9ced6' }, { name: L.only, v: 75.0, color: '#c9ced6' }],
        { x0: 60, x1: 100, ticks: [60, 70, 80, 90, 100], ml: 240, rh: 38 });
    }
    var envSeg = document.getElementById('ch-rt-e'), eb = envSeg ? $$(envSeg, 'button') : [];
    var api = mount('ch-rt-box', 'ch-rt', 'ch-rt-v', [vs, which, rule], 'f4', function (i) { if (envSeg) envSeg.style.visibility = i === 0 ? 'visible' : 'hidden'; });
    eb.forEach(function (b) { b.addEventListener('click', function () { env = +b.dataset.e; eb.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); if (api) api.show(); }); });
  })();

  /* ---------- Figure 6: TTPO numbers ---------- */
  (function () {
    var L = ZH ? { base: '基座模型', y: '平均 Avg@12（%）', aime: 'AIME 2026 Avg@12（%）', gt: 'TTPO，真实答案分流', vote: 'TTPO，多数投票分流', leak: 'OPSD，在 AIME 2026 上用答案训练', step: '梯度更新步数', fkl: 'FKL', grpo: 'GRPO', none: '不更新', P: '一致 P', N: '不一致 N', baseR: '基座 37.8', yo: '平均准确率，关闭思考（%）' }
      : { base: 'Base', y: 'Average Avg@12 (%)', aime: 'AIME 2026 Avg@12 (%)', gt: 'TTPO, ground-truth routing', vote: 'TTPO, majority-vote routing', leak: 'OPSD trained on AIME 2026 with answers', step: 'Gradient update steps', fkl: 'FKL', grpo: 'GRPO', none: 'no update', P: 'agree P', N: 'disagree N', baseR: 'base 37.8', yo: 'Average accuracy, thinking off (%)' };
    function ttt() {
      var V = [[38.0, 40.2, 41.9, 45.2], [57.4, 58.8, 59.4, 61.1], [60.7, 63.0, 63.7, 65.3]];
      return grouped(['1.7B', '4B', '8B'].map(function (s, i) { return { name: 'Qwen3-' + s, vals: V[i] }; }),
        [{ name: L.base, color: '#dfe3e8' }, { name: 'TTRL', color: '#c9ced6' }, { name: 'OPSD-TTT', color: '#9fb5cf' }, { name: 'TTPO', color: C.st, strong: 1 }],
        { y0: 30, y1: 70, ticks: [30, 40, 50, 60, 70], ylab: L.y });
    }
    function where() {
      var CF = { F: '#a9d3b0', G: '#ecb3b8', '0': '#ffffff' };
      var B = [['F', '0', 46.7], ['0', 'F', 43.9], ['G', '0', 37.2], ['0', 'G', 40.6], ['F', 'F', 46.3, ZH ? 'OPSD + 投票' : 'OPSD + vote'], ['G', 'G', 39.2, 'TTRL'], ['G', 'F', 37.2], ['F', 'G', 48.9, 'TTPO']];
      var W = CW, nar = CW < 640, H = nar ? 380 : 340, m = { l: 48, r: 12, t: nar ? 60 : 40, b: 50 }, y0 = 34, y1 = 50;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
      function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
      yAxis(svg, m.l, W - m.r, Y, [34, 38, 42, 46, 50]);
      S('text', { x: 12, y: (H - m.b + m.t) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 12 ' + (H - m.b + m.t) / 2 + ')', class: 'lbl' }, svg, L.aime);
      var lx = m.l;
      [[CF.F, L.fkl], [CF.G, L.grpo], [CF['0'], L.none]].forEach(function (k) { S('rect', { x: lx, y: 10, width: 11, height: 11, rx: 3, fill: k[0], stroke: '#9aa3ae' }, svg); S('text', { x: lx + 16, y: 20, class: 'lbl' }, svg, k[1]); lx += 30 + k[1].length * (ZH ? 12.5 : 7); });
      S('text', { x: nar ? m.l : W - m.r, y: nar ? 40 : 20, 'text-anchor': nar ? 'start' : 'end', class: 'lbl' }, svg, ZH ? '每根柱子：左半 = 一致 rollout，右半 = 不一致 rollout；虚线 = 基座 37.8' : 'each bar: left half = agreeing rollouts, right half = disagreeing; dashed line = base 37.8');
      var cw = (W - m.l - m.r) / B.length, bw = Math.min(50, cw - 8), NM = { F: 'FKL', G: 'GRPO', '0': '—' };
      B.forEach(function (b, i) {
        var cx = m.l + cw * (i + .5), top = Y(b[2]), bot = Y(y0), best = b[3] === 'TTPO';
        var g = S('g', { class: 'rb', 'data-tv': b[2].toFixed(1) + '%', 'data-tl': 'P: ' + ({ F: 'FKL', G: 'GRPO', '0': '—' })[b[0]] + ' · N: ' + ({ F: 'FKL', G: 'GRPO', '0': '—' })[b[1]] }, svg);
        S('rect', { x: cx - bw / 2, y: top, width: bw / 2, height: bot - top, fill: CF[b[0]], stroke: best ? C.ink : '#9aa3ae', 'stroke-width': best ? 2 : 1 }, g);
        S('rect', { x: cx, y: top, width: bw / 2, height: bot - top, fill: CF[b[1]], stroke: best ? C.ink : '#9aa3ae', 'stroke-width': best ? 2 : 1 }, g);
        S('text', { x: cx, y: top - 6, 'text-anchor': 'middle', class: best ? 'val-b rf' : 'val rf' }, svg, b[2].toFixed(1));
        if (nar) { S('text', { x: cx, y: bot + 14, 'text-anchor': 'middle', class: 'lbl' }, svg, NM[b[0]]); S('text', { x: cx, y: bot + 28, 'text-anchor': 'middle', class: 'lbl' }, svg, NM[b[1]]); }
        else S('text', { x: cx, y: bot + 16, 'text-anchor': 'middle', class: 'lbl' }, svg, NM[b[0]] + ' / ' + NM[b[1]]);
        if (b[3]) S('text', { x: cx, y: bot + (nar ? 44 : 32), 'text-anchor': 'middle', class: best ? 'lbl-b' : 'lbl', fill: best ? C.ink : '#7a7f88' }, svg, b[3]);
      });
      S('line', { x1: m.l, x2: W - m.r, y1: Y(37.8), y2: Y(37.8), stroke: '#7a7f88', 'stroke-dasharray': '5 4', 'stroke-width': 1.3, class: 'rf' }, svg);
      return svg;
    }
    function gt() {
      var X5 = [0, 25, 50, 75, 100], SE = [[L.vote, C.st, [37.8, 40.6, 45.6, 48.9, 47.8], 1], [L.leak, '#7fae86', [37.8, 41.4, 45.8, 45.8, 47.5]], [L.gt, '#9fb5cf', [37.8, 40.0, 42.5, 42.2, 44.4]]];
      var W = CW, H = 380, m = { l: 52, r: 24, t: 70, b: 46 }, y0 = 36, y1 = 50;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
      function X(v) { return m.l + v / 100 * (W - m.l - m.r); } function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
      yAxis(svg, m.l, W - m.r, Y, [36, 40, 44, 48]);
      X5.forEach(function (v) { S('text', { x: X(v), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, svg, v); });
      S('text', { x: (W - m.r + m.l) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, L.step);
      S('text', { x: 14, y: (H - m.b + m.t) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (H - m.b + m.t) / 2 + ')', class: 'lbl' }, svg, L.aime);
      SE.forEach(function (s, k) {
        S('line', { x1: m.l, x2: m.l + 22, y1: 12 + k * 18, y2: 12 + k * 18, stroke: s[1], 'stroke-width': s[3] ? 3 : 2 }, svg);
        S('text', { x: m.l + 30, y: 16 + k * 18, class: s[3] ? 'lbl-b' : 'lbl', fill: s[1] }, svg, s[0]);
        S('path', { d: s[2].map(function (v, i) { return (i ? 'L' : 'M') + X(X5[i]) + ' ' + Y(v); }).join(' '), fill: 'none', stroke: s[1], 'stroke-width': s[3] ? 3 : 2, 'stroke-dasharray': s[3] ? null : null, pathLength: 1, class: 'rl' }, svg);
        s[2].forEach(function (v, i) {
          if (!i) return;
          S('circle', { cx: X(X5[i]), cy: Y(v), r: s[3] ? 5.5 : 4.5, fill: s[1], stroke: '#fff', 'stroke-width': 1.5, class: 'rf', 'data-tv': v.toFixed(1) + '%', 'data-tl': s[0], 'data-tn': (ZH ? '第 ' + X5[i] + ' 步' : 'step ' + X5[i]) }, svg);
          if ((s[3] && i > 1) || i === 4) S('text', { x: X(X5[i]), y: Y(v) + (s[3] ? (i < 3 ? 20 : -10) : 16), 'text-anchor': 'middle', class: s[3] ? 'val-b rf' : 'val rf', fill: s[1] }, svg, v.toFixed(1));
        });
      });
      return svg;
    }
    function off() {
      var V = [[9.5, 16.6, 34.7], [19.9, 25.7, 50.5], [20.3, 23.8, 56.7]];
      return grouped(['1.7B', '4B', '8B'].map(function (s, i) { return { name: 'Qwen3-' + s, vals: V[i] }; }),
        [{ name: L.base, color: '#dfe3e8' }, { name: ZH ? 'OPSD（使用标签）' : 'OPSD (uses labels)', color: '#9fb5cf' }, { name: ZH ? 'TTPO（不用标签）' : 'TTPO (no labels)', color: C.st, strong: 1 }],
        { y0: 0, y1: 60, ticks: [0, 20, 40, 60], ylab: L.yo });
    }
    mount('ch-tp-box', 'ch-tp', 'ch-tp-v', [ttt, where, gt, off], 'f6');
  })();
})();
