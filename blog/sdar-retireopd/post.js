/* SDAR + RetireOPD post. Numbers marked as the papers' come from arXiv 2605.15155 and 2609.20784. */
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

  /* ================= Figure 1: the gate ================= */
  (function () {
    var fig = document.getElementById('gt'); if (!fig) return;
    var HIST = ['go to drawer 1', 'open drawer 1', 'open cabinet 10', 'go to diningtable 1', 'take lettuce 2 from diningtable 1', 'examine lettuce 2', 'go to sinkbasin 1', 'examine lettuce 2'];
    // student's step-8 response (illustrative wording) and illustrative teacher-student gaps
    var TOK = [['Lettuce', .05], ['in', -.10], ['hand', -.05], [',', -.30], ['so', -.45], ['clean', .55], ['it', .08], ['first', .40], [':', -.20], ['clean', .62], ['lettuce', .15], ['2', -.08], ['with', -.12], ['sinkbasin', .45], ['1', -.05]];
    var ACT0 = 9; // index where the action starts
    var R = [[1, 1.06], [0, -.94], [1, 1.06], [0, -.94], [0, -.94], [1, 1.06], [0, -.94], [1, 1.06]];
    var L = ZH ? { hi: '教师比学生更愿意写这个 token', lo: '教师更不愿意', step: '第 8 步 · 学生的回复', gate: '门控', act: '动作', group: 'GRPO：同一任务的 8 条轨迹，按奖励计算优势', ok: '成功', no: '失败' }
      : { hi: 'teacher more willing than the student', lo: 'teacher less willing', step: 'Step 8 · the student’s response', gate: 'gate', act: 'action', group: 'GRPO: eight episodes of the same task, advantage from the reward', ok: 'success', no: 'failure' };
    var cells = [], hist = [], rows = [];
    function sig(x) { return 1 / (1 + Math.exp(-x)); }
    player(fig, {
      PH: [0, 6500, 13500, 20000], END: 27000, q: 'f1t',
      build: function () {
        var h = document.getElementById('gt-hist');
        HIST.forEach(function (a, i) { var e = el('span', 'gt-h', '<b>' + i + '</b>' + a, h); hist.push(e); });
        var cur = el('span', 'gt-h cur', '<b>8</b>…', h); hist.push(cur);
        var s = document.getElementById('gt-strip');
        el('p', 'gt-lab', '<span>' + L.step + '</span><em class="gt-hi">' + L.hi + '</em><em class="gt-lo">' + L.lo + '</em>', s);
        var row = el('div', 'gt-row', '', s);
        TOK.forEach(function (t, i) {
          var c = el('div', 'gt-c' + (i >= ACT0 ? ' act' : ''), '', row);
          var up = el('div', 'gt-up', '', c), bu = el('i', 'gt-bar up', '', up);
          var tk = el('span', 'gt-tok', '', c); tk.textContent = t[0];
          var dn = el('div', 'gt-dn', '', c), bd = el('i', 'gt-bar dn', '', dn);
          var g = sig(5 * t[1]), chip = el('em', 'gt-g', g.toFixed(2), c);
          chip.style.setProperty('--g', g.toFixed(3));
          cells.push({ c: c, tk: tk, bu: bu, bd: bd, chip: chip, d: t[1], g: g });
        });
        el('p', 'gt-glab', '<span class="mi">g</span> = σ(5·Δ)', s);
        var grp = document.getElementById('gt-group');
        el('p', 'k', L.group, grp);
        var gw = el('div', 'gt-gw', '', grp);
        R.forEach(function (r, i) { var e = el('span', 'gt-ep ' + (r[0] ? 'ok' : 'no'), '<i></i><b>' + (r[0] ? '✓' : '✗') + '</b><em>' + (r[1] > 0 ? '+' : '−') + Math.abs(r[1]).toFixed(2) + '</em>', gw); rows.push(e); });
      },
      hook: function (t, ph) {
        hist.forEach(function (e, i) { e.classList.toggle('on', t >= 200 + i * 220); });
        cells.forEach(function (c, i) {
          var a = 1600 + i * 260; c.c.classList.toggle('on', t >= a);
          var k = ease(win(t, 8000 + i * 280, 8600 + i * 280)), h = Math.min(1, Math.abs(c.d) / .65) * 100 * k;
          c.bu.style.height = (c.d > 0 ? h : 0) + '%'; c.bd.style.height = (c.d < 0 ? h : 0) + '%';
          var gk = win(t, 14000 + i * 260, 14400 + i * 260);
          c.chip.style.opacity = gk; c.c.classList.toggle('pass', ph >= 2 && t >= 14000 + i * 260 && c.g > .5);
          c.c.classList.toggle('soft', ph >= 2 && t >= 14000 + i * 260 && c.g <= .5);
        });
        rows.forEach(function (r, i) { r.classList.toggle('on', t >= 21200 + i * 220); });
      }
    });
  })();

  /* ================= Figure 3: two teachers, one trajectory ================= */
  (function () {
    var fig = document.getElementById('tc'); if (!fig) return;
    // paper Appendix C, Figure 8 (steps, states, skills, actions); scores at step 8 are the paper's
    var S = [['initial search', 'Clean before placing', 'go to drawer 1'], ['drawer search', 'Search likely containers', 'open drawer 1'], ['cabinet search after empty drawer', 'Search likely containers', 'open cabinet 10'],
      ['moving to likely food surface', 'Search likely food surfaces', 'go to diningtable 1'], ['lettuce found on dining table', 'Pick target object', 'take lettuce 2 from diningtable 1'], ['checking object state', 'Verify object state', 'examine lettuce 2'],
      ['lettuce held; cleaning required', 'Use sink for cleaning', 'go to sinkbasin 1'], ['before cleaning', 'Verify object state', 'examine lettuce 2'], ['at sink; cleaning should happen', 'Use sink for cleaning · Clean before placing', 'clean lettuce 2 with sinkbasin 1'],
      ['after cleaning; place target object', 'Place after cleaning', 'move lettuce 2 to countertop 1']];
    var L = ZH ? { st: '状态', sk: '检索到的技能', ac: '学生的动作', a: '训练过的教师', b: 'OPSD 中的技能分支', bars: '技能条件教师与学生在 ALFWorld 上的成功率（%）', grpo: 'GRPO 基线 75.0', g1: '只给技能提示的教师', g2: '用环境奖励训练后的教师', g3: '学生：教师一直保留', g4: '学生：教师适时退休', t3: '3B 教师', t7: '7B 教师' }
      : { st: 'State', sk: 'Retrieved skill', ac: 'Student action', a: 'trained teacher', b: 'skill branch in OPSD', bars: 'ALFWorld success (%) of skill-conditioned teachers and of students trained from them', grpo: 'GRPO baseline 75.0', g1: 'teacher, prompted with skills', g2: 'teacher, trained with rewards', g3: 'student, teacher kept', g4: 'student, teacher retired', t3: '3B teacher', t7: '7B teacher' };
    var rows = [], bars = [];
    var B = [[L.g1, 28.9, 23.4], [L.g2, 79.7, 90.6], [L.g3, 82.8, 89.8], [L.g4, 92.2, 91.4]];
    player(fig, {
      PH: [0, 17500], END: 27000, q: 'f3t',
      build: function () {
        var tr = document.getElementById('tc-traj');
        el('div', 'tc-hd', '<span>#</span><span>' + L.st + '</span><span>' + L.sk + '</span><span>' + L.ac + '</span><span class="m a">' + L.a + '</span><span class="m b">' + L.b + '</span>', tr);
        S.forEach(function (s, i) {
          var key = i === 8;
          var r = el('div', 'tc-r' + (key ? ' key' : ''), '<span class="n">' + i + '</span><span class="st">' + s[0] + '</span><span class="sk">' + s[1] + '</span><span class="ac">' + (key ? '<b class="kt">clean</b> lettuce 2 with sinkbasin 1' : s[2]) + '</span><span class="m a"><i><b></b></i><em></em></span><span class="m b"><i><b></b></i><em></em></span>', tr);
          rows.push({ r: r, a: r.querySelector('.m.a b'), b: r.querySelector('.m.b b'), ea: r.querySelector('.m.a em'), eb: r.querySelector('.m.b em'), key: key });
        });
        var bx = document.getElementById('tc-bars');
        el('p', 'k', L.bars, bx);
        var grid = el('div', 'tc-bg', '', bx);
        el('span', '', '', grid); el('span', 'tc-col', L.t3, grid); el('span', 'tc-col', L.t7, grid);
        B.forEach(function (b, i) {
          el('span', 'tc-bl', b[0], grid);
          [1, 2].forEach(function (j) { var c = el('span', 'tc-bc', '<i class="g' + i + '"></i><em></em>', grid); bars.push({ i: c.querySelector('i'), e: c.querySelector('em'), v: b[j], t: 18500 + i * 1500 + (j - 1) * 300 }); });
        });
        el('p', 'tc-base', L.grpo, bx);
      },
      hook: function (t, ph) {
        rows.forEach(function (o, i) {
          var a = 500 + i * 1400, on = t >= a, k = ease(win(t, a, a + 600));
          o.r.classList.toggle('on', on); o.r.classList.toggle('cur', t >= a && t < a + 1400 && ph === 0);
          var va = o.key ? .96 : .74 + .06 * Math.sin(i * 2.1), vb = o.key ? .06 : .70 + .06 * Math.cos(i * 1.7);
          o.a.style.width = (va * 100 * k) + '%'; o.b.style.width = (vb * 100 * k) + '%';
          o.ea.textContent = o.key && k > .9 ? '−0.826' : ''; o.eb.textContent = o.key && k > .9 ? '−16.625' : '';
        });
        bars.forEach(function (b) { var k = ease(win(t, b.t, b.t + 900)); b.i.style.width = (b.v * k) + '%'; b.e.textContent = k > .05 ? (b.v * k).toFixed(1) : ''; });
      }
    });
  })();

  /* ================= Figure 4: adaptive retirement ================= */
  (function () {
    var fig = document.getElementById('rt'); if (!fig) return;
    var NS = 'http://www.w3.org/2000/svg';
    function sv(tag, at, par, txt) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; }
    // anchored at the paper's values (retire @60, 76.6% → 93.8%, teacher 79.7%, kept 82.8%); shapes sketched
    var STU = [[0, 18], [10, 30], [20, 44], [30, 56], [40, 65], [50, 71], [55, 73.5], [60, 76.6], [70, 81], [80, 85], [90, 88], [100, 90], [120, 92.5], [150, 93.8]];
    var KEEP = [[60, 76.6], [70, 79], [80, 80.5], [100, 81.8], [150, 82.8]], OPDO = [[60, 76.6], [70, 77], [90, 76], [120, 75], [150, 74]];
    var GAP = [[0, -.28], [10, -.22], [20, -.18], [30, -.14], [40, -.11], [50, -.09], [55, -.08], [60, -.08]], GAPK = [[60, -.08], [80, -.10], [100, -.13], [150, -.18]], GAPO = [[60, -.08], [80, -.06], [150, -.03]];
    var TEA = 79.7, GAM = .9;
    var L = ZH ? { sr: '学生成功率（%）', tea: '教师 79.7', thr: '0.9 × 教师', gap: '师生差距 K̄', step: '训练步数', ret: '教师退休', keep: '一直保留教师', opd: '只用蒸馏', win: '第 {n} 步的检查', rho: '差距变化 ρ', eta: '相对能力 η', still: '差距仍在缩小', stall: '差距不再缩小', weak: '还没追上教师', ok: '已达到教师的 90%', go: '→ 退休：关闭蒸馏，只用 GRPO', wait: '→ 继续向教师学习', after: '教师已退休 · 不再需要教师前向计算' }
      : { sr: 'Student success (%)', tea: 'teacher 79.7', thr: '0.9 × teacher', gap: 'teacher–student gap K̄', step: 'training step', ret: 'teacher retired', keep: 'teacher kept', opd: 'distillation only', win: 'Check at step {n}', rho: 'gap change ρ', eta: 'relative competence η', still: 'gap still shrinking', stall: 'gap stopped shrinking', weak: 'not yet near the teacher', ok: 'at 90% of the teacher', go: '→ retire: turn off distillation, GRPO only', wait: '→ keep learning from the teacher', after: 'Teacher retired · no more teacher forward passes' };
    function at(P, x) { for (var i = 1; i < P.length; i++) if (x <= P[i][0]) { var a = P[i - 1], b = P[i], k = (x - a[0]) / (b[0] - a[0]); return a[1] + (b[1] - a[1]) * k; } return P[P.length - 1][1]; }
    var W = 600, H = 352, m = { l: 40, r: 86, t: 30 }, h1 = 170, g0 = 240, g1 = 304;
    var svg, pStu, pKeep, pOpd, pGap, pGapK, pGapO, head, retEl, retLine, chk, dots = [];
    function X(s) { return m.l + (W - m.l - m.r) * s / 150; } function Y(v) { return m.t + h1 * (1 - v / 100); } function YG(v) { return g0 + (g1 - g0) * (v / -.3); }
    function path(P, x0, x1, fy) { var d = '', n = 0; for (var s = x0; s <= x1 + 1e-6; s += 1) { d += (n++ ? 'L' : 'M') + X(s).toFixed(1) + ' ' + fy(at(P, s)).toFixed(1); } return d; }
    player(fig, {
      PH: [0, 12500, 25000], END: 37000, q: 'f4t',
      build: function () {
        var host = document.getElementById('rt-plot');
        svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart rt-svg' }, host);
        [0, 25, 50, 75, 100].forEach(function (v) { sv('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, svg); sv('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, v); });
        [0, 30, 60, 90, 120, 150].forEach(function (s) { sv('text', { x: X(s), y: H - 4, 'text-anchor': 'middle', class: 'lbl' }, svg, s); });
                sv('text', { x: m.l - 30, y: 14, class: 'lbl-b' }, svg, L.sr);
        sv('line', { x1: m.l, x2: W - m.r, y1: Y(TEA), y2: Y(TEA), class: 'rt-tea' }, svg); sv('text', { x: m.l + 6, y: Y(TEA) - 5, class: 'rt-tl' }, svg, L.tea);
        sv('line', { x1: m.l, x2: W - m.r, y1: Y(TEA * GAM), y2: Y(TEA * GAM), class: 'rt-thr' }, svg); sv('text', { x: m.l + 6, y: Y(TEA * GAM) + 13, class: 'rt-tl thr' }, svg, L.thr);
        sv('text', { x: m.l - 30, y: g0 - 12, class: 'lbl-b' }, svg, L.gap);
        sv('line', { x1: m.l, x2: W - m.r, y1: YG(0), y2: YG(0), class: 'grid' }, svg); sv('text', { x: m.l - 8, y: YG(0) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, '0');
        for (var s = 5; s <= 150; s += 5) dots.push({ s: s, e: sv('circle', { cx: X(s), cy: g1 + 12, r: 2.6, class: 'rt-dot' }, svg) });
        pKeep = sv('path', { class: 'rt-keep', d: '' }, svg); pOpd = sv('path', { class: 'rt-opd', d: '' }, svg);
        pStu = sv('path', { class: 'rt-stu', d: '' }, svg);
        pGapK = sv('path', { class: 'rt-gapk', d: '' }, svg); pGapO = sv('path', { class: 'rt-gapo', d: '' }, svg); pGap = sv('path', { class: 'rt-gap', d: '' }, svg);
        retLine = sv('line', { x1: X(60), x2: X(60), y1: m.t - 6, y2: g1 + 16, class: 'rt-ret' }, svg);
        retEl = sv('text', { x: X(60) + 6, y: m.t + 6, class: 'rt-retl' }, svg, L.ret);
        head = sv('circle', { r: 5, class: 'rt-head' }, svg);
        var kl = sv('text', { x: W - m.r + 6, y: Y(82.8) + 4, class: 'rt-tl keep' }, svg, L.keep), ol = sv('text', { x: W - m.r + 6, y: Y(74) + 6, class: 'rt-tl opd' }, svg, L.opd);
        var fl = sv('text', { x: W - m.r + 6, y: Y(93.8) + 4, class: 'rt-tl fin' }, svg, '93.8');
        svg._lab = [kl, ol, fl];
        chk = document.getElementById('rt-check');
      },
      hook: function (t, ph) {
        var step = ph === 0 ? 55 * win(t, 300, 12000) : ph === 1 ? 55 + 95 * win(t, 12800, 23500) : 150;
        if (ph === 1 && t < 13600) step = Math.min(step, 60);
        pStu.setAttribute('d', path(STU, 0, Math.max(1, step), Y));
        var gs = Math.min(step, 60); pGap.setAttribute('d', path(GAP, 0, Math.max(1, gs), YG));
        var g2 = ph === 2 ? 60 + 90 * win(t, 25500, 33000) : 60;
        pKeep.setAttribute('d', ph === 2 ? path(KEEP, 60, g2, Y) : ''); pOpd.setAttribute('d', ph === 2 ? path(OPDO, 60, g2, Y) : '');
        pGapK.setAttribute('d', ph === 2 ? path(GAPK, 60, g2, YG) : ''); pGapO.setAttribute('d', ph === 2 ? path(GAPO, 60, g2, YG) : '');
        head.setAttribute('cx', X(step)); head.setAttribute('cy', Y(at(STU, step)));
        var retired = step >= 60 && !(ph === 0);
        retLine.style.opacity = retired ? 1 : 0; retEl.style.opacity = retired ? 1 : 0;
        svg._lab[0].style.opacity = ph === 2 && g2 > 140 ? 1 : 0; svg._lab[1].style.opacity = ph === 2 && g2 > 140 ? 1 : 0; svg._lab[2].style.opacity = step >= 149 ? 1 : 0;
        dots.forEach(function (d) { d.e.classList.toggle('on', step >= d.s); d.e.classList.toggle('go', d.s === 60 && step >= 60); d.e.classList.toggle('off', d.s > 60 && step >= d.s); });
        // the latest check
        var n = Math.floor(Math.min(step, 60) / 5) * 5;
        if (n >= 10) {
          var K = at(GAP, n), Kp = at(GAP, n - 5), rho = (K - Kp) / K, eta = (at(STU, n) + at(STU, n - 5)) / (2 * TEA);
          var r1 = rho >= -1e-9, r2 = eta >= GAM, go = r1 && r2;
          var html = '<p class="k">' + L.win.replace('{n}', n) + '</p>' +
            '<p class="rt-c ' + (r1 ? 'y' : 'n') + '"><span>' + L.rho + '</span><b>' + (Math.abs(rho) < 5e-3 ? '0.00' : rho.toFixed(2)) + '</b><em>' + (r1 ? '✓ ' + L.stall : '✗ ' + L.still) + '</em></p>' +
            '<p class="rt-c ' + (r2 ? 'y' : 'n') + '"><span>' + L.eta + '</span><b>' + eta.toFixed(2) + '</b><em>' + (r2 ? '✓ ' + L.ok : '✗ ' + L.weak) + '</em></p>' +
            '<p class="rt-v ' + (go ? 'go' : '') + '">' + (go ? L.go : L.wait) + '</p>' + (step > 62 ? '<p class="rt-after">' + L.after + '</p>' : '');
          if (chk._h !== html) { chk.innerHTML = html; chk._h = html; }
        } else if (chk._h !== '') { chk.innerHTML = ''; chk._h = ''; }
      }
    });
  })();

  /* ================= Figures 2 and 5: charts ================= */
  function views(segId, legId, hostId, names, draws, legends, q) {
    var seg = document.getElementById(segId), leg = document.getElementById(legId), host = document.getElementById(hostId); if (!host) return;
    var cur = Q.has(q) ? +Q.get(q) : 0, w = 0;
    names.forEach(function (n, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === cur ? 'true' : 'false'); b.addEventListener('click', function () { cur = i; $$(seg, 'button').forEach(function (c, j) { c.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); w = 0; go(); }); seg.appendChild(b); });
    function go() { var nw = host.clientWidth; if (!nw || Math.abs(nw - w) < 2) return; w = nw; host.innerHTML = ''; leg.innerHTML = (legends[cur] || []).map(function (l) { return '<span><i style="background:' + l[1] + '"></i>' + l[0] + '</span>'; }).join(''); draws[cur](host, w); }
    go(); window.addEventListener('resize', go);
  }
  function bars(host, W, groups, series, opt) {
    var S = window.Blog.svg, H = opt.h || 300, m = { l: 40, r: 10, t: 22, b: 50 }, s = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': opt.label }, host);
    var y0 = opt.min || 0, y1 = opt.max || 100, Y = function (v) { return m.t + (H - m.t - m.b) * (1 - (v - y0) / (y1 - y0)); };
    for (var v = y0; v <= y1 + 1e-9; v += opt.step || 20) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, s); S('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, s, v); }
    var gw = (W - m.l - m.r) / groups.length, bw = Math.min(26, (gw - 14) / series.length);
    groups.forEach(function (g, i) {
      var x0 = m.l + i * gw + (gw - bw * series.length) / 2;
      g.v.forEach(function (v, j) {
        if (v == null) return;
        var x = x0 + j * bw, last = j === series.length - 1;
        S('rect', { x: x + 1, y: Y(v), width: bw - 2, height: Y(y0) - Y(v), rx: 2, fill: series[j][1], opacity: last ? 1 : .9 }, s);
        if (W > 560 && (last || opt.allVals)) S('text', { x: x + bw / 2, y: Y(v) - 5, 'text-anchor': 'middle', class: 'val', fill: last ? series[j][1] : '#4a5160' }, s, v.toFixed(1));
      });
      S('text', { x: m.l + i * gw + gw / 2, y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl-b', fill: '#20252d' }, s, g.n);
      if (g.sub) S('text', { x: m.l + i * gw + gw / 2, y: H - m.b + 34, 'text-anchor': 'middle', class: 'lbl' }, s, g.sub);
    });
    if (opt.base != null) { S('line', { x1: m.l, x2: W - m.r, y1: Y(opt.base), y2: Y(opt.base), stroke: '#c4553f', 'stroke-dasharray': '4 4' }, s); }
    return s;
  }
  (function () {
    var C = ['#9aa3ae', '#c9a46a', '#7fa3c6', '#a98fd0', '#0a4d8c'];
    var SER = [['GRPO', C[0]], ['GRPO+OPSD', C[1]], ['Skill-SD', C[2]], ['RLSD', C[3]], ['SDAR', C[4]]];
    var D = { ALFWorld: [[75.0, 81.2, 73.4, 79.7, 84.4], [81.2, 80.4, 85.1, 82.0, 85.9], [46.1, 32.0, 52.3, 42.2, 53.9]],
      'Search-QA': [[36.4, 44.6, 44.1, 43.8, 43.4], [42.0, 47.0, 47.8, 49.0, 49.0], [40.8, 42.2, 40.8, 40.6, 41.9]],
      WebShop: [[63.3, 66.4, 64.0, 66.4, 68.0], [72.6, 76.5, 76.5, 77.3, 82.8], [38.3, 38.3, 53.9, 50.8, 58.6]] };
    var MOD = ['Qwen2.5-3B', 'Qwen2.5-7B', 'Qwen3-1.7B'];
    var RET = [['UCB', 86.8, 87.5, 81.2], ['KM', 85.9, 89.4, 82.8], ['Full', 83.2, 87.2, 78.1], ['Random', 83.1, 82.5, 73.6]], BASE = [81.2, 80.9, 72.6];
    var L = ZH ? { v: ['三个基准', '技能质量'], m: ['ALFWorld 成功率', 'WebShop 得分', 'WebShop 准确率'], base: 'GRPO（不蒸馏）' } : { v: ['Three benchmarks', 'Skill quality'], m: ['ALFWorld success', 'WebShop score', 'WebShop accuracy'], base: 'GRPO (no distillation)' };
    function three(host, W) {
      var narrow = W < 640, cols = narrow ? 1 : 3;
      Object.keys(D).forEach(function (k, i) {
        var box = el('div', 'sd-panel', '<p class="sd-t">' + k + (k === 'WebShop' ? (ZH ? '（准确率）' : ' (accuracy)') : '') + '</p>', host);
        box.style.width = (100 / cols) + '%';
        var min = k === 'Search-QA' ? 30 : 20, max = k === 'Search-QA' ? 55 : 100;
        bars(box, Math.floor(W / cols) - 8, MOD.map(function (mn, j) { return { n: mn.replace('Qwen', 'Q').replace('-Instruct', ''), v: D[k][j] }; }), SER, { h: 260, min: min, max: max, step: k === 'Search-QA' ? 5 : 20, label: k });
      });
    }
    function skill(host, W) {
      var groups = L.m.map(function (n, j) { return { n: n, v: RET.map(function (r) { return r[j + 1]; }) }; });
      var s = bars(host, W, groups, RET.map(function (r, i) { return [r[0], ['#0a4d8c', '#3f74b8', '#8fb0d6', '#c8d6e8'][i]]; }), { h: 300, min: 60, max: 95, step: 5, allVals: true, label: 'Retrieval quality' });
      var S = window.Blog.svg, gw = (W - 50) / 3, Y = function (v) { return 22 + (300 - 72) * (1 - (v - 60) / 35); };
      BASE.forEach(function (b, j) { var x0 = 40 + j * gw; S('line', { x1: x0 + 8, x2: x0 + gw - 8, y1: Y(b), y2: Y(b), stroke: '#c4553f', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, s); S('text', { x: x0 + gw - 8, y: Y(b) + 14, 'text-anchor': 'end', class: 'lbl', fill: '#c4553f' }, s, b.toFixed(1)); });
    }
    views('sd-v', 'sd-legend', 'sd', L.v, [three, skill], [SER, [['UCB', '#0a4d8c'], ['KM', '#3f74b8'], ['Full', '#8fb0d6'], ['Random', '#c8d6e8'], [L.base, '#c4553f']]], 'f2');
  })();
  (function () {
    var C = ['#9aa3ae', '#7fa3c6', '#c9a46a', '#b7791f', '#0a4d8c'];
    var L = ZH ? { v: ['ALFWorld', 'WebShop', '退休规则'], tea: '技能教师（带技能评测）', rule: ['完整 RetireOPD', '去掉“差距停滞”', '去掉“相对能力”', '不退休', '只用 GRPO'], at: '退休于第 {s} 步', never: '从不退休', none: '没有教师' }
      : { v: ['ALFWorld', 'WebShop', 'Retiring rule'], tea: 'skilled teacher (tested with skills)', rule: ['full RetireOPD', 'without gap stagnation', 'without relative competence', 'never retire', 'GRPO only'], at: 'retired at step {s}', never: 'never retired', none: 'no teacher' };
    var SER = [['GRPO', C[0]], ['GiGPO', C[1]], ['GRPO+OPD', C[2]], [L.tea, C[3]], ['RetireOPD', C[4]]];
    var A = [[72.8, 86.7, 87.5, 81.2, 89.8], [75.0, 92.2, 82.8, 79.7, 93.8], [81.2, 90.8, 92.2, 90.6, 95.3]];
    var Wb = [[56.8, 65.0, 69.9, 67.9, 75.8], [63.3, 69.5, 74.2, 64.8, 77.3], [72.6, 72.8, 81.2, 78.9, 84.4]];
    var M = ['Qwen2.5-1.5B', 'Qwen2.5-3B', 'Qwen2.5-7B'];
    var RULE = [[60, 92.2], [50, 89.0], [100, 89.0], [null, 82.8], [0, 75.0]];
    function grp(D, min) { return function (host, W) { bars(host, W, M.map(function (n, j) { return { n: n, v: D[j] }; }), SER, { h: 310, min: min, max: 100, step: 10, label: 'RetireOPD results' }); }; }
    function rule(host, W) {
      var S = window.Blog.svg, lw = W < 560 ? 150 : 230, rh = 40, H = 20 + RULE.length * rh + 24, x0 = lw, x1 = W - 120, s = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart' }, host);
      function X(v) { return x0 + (x1 - x0) * (v - 70) / 25; }
      [70, 75, 80, 85, 90, 95].forEach(function (v) { S('line', { x1: X(v), x2: X(v), y1: 10, y2: H - 22, class: 'grid' }, s); S('text', { x: X(v), y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, v); });
      RULE.forEach(function (r, i) {
        var y = 18 + i * rh, best = i === 0;
        S('text', { x: lw - 10, y: y + 15, 'text-anchor': 'end', class: best ? 'val' : 'lbl', fill: best ? '#0a4d8c' : '#20252d' }, s, L.rule[i]);
        S('rect', { x: X(70), y: y + 2, width: X(r[1]) - X(70), height: 20, rx: 3, fill: best ? '#0a4d8c' : i === 4 ? '#c9ccd3' : '#8fb0d6' }, s);
        S('text', { x: X(r[1]) + 6, y: y + 16, class: 'val', fill: best ? '#0a4d8c' : '#20252d' }, s, r[1].toFixed(1));
        S('text', { x: X(r[1]) + 44, y: y + 16, class: 'lbl', fill: '#6b7382' }, s, r[0] == null ? L.never : r[0] === 0 ? L.none : L.at.replace('{s}', r[0]));
      });
    }
    views('ro-v', 'ro-legend', 'ro', L.v, [grp(A, 50), grp(Wb, 40), rule], [SER, SER, []], 'f5');
  })();
})();
