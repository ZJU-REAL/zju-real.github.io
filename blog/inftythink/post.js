/* InftyThink and InftyThink+ post. Figures 1, 2 and 5 are timeline scenes; Figures 3, 4 and 6 are charts.
   Numbers come from arXiv 2503.06692v5 (InftyThink: Table 1, Appendix U.2, R.1) and arXiv 2602.06960v3
   (InftyThink+: Tables 1-3, Sections 3.3 and 5.2, Appendix P). Illustrative parts are labelled in the captions. */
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
  function rel(e, root) { var a = e.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
  function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
  function sgn(v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v).toFixed(d === undefined ? 2 : d); }
  var T = ZH ? { play: '播放', pause: '暂停' } : { play: 'Play', pause: 'Pause' };
  function boxW(root) { return Math.round(Math.max(320, Math.min(760, root.clientWidth || 760))); }
  function onWidth(root, draw) { var w = boxW(root); window.addEventListener('resize', function () { var n = boxW(root); if (n !== w) { w = n; draw(); } }); }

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
        if (e.dataset.min) k = Math.max(k, +e.dataset.min);
        e.style.opacity = k.toFixed(3); e.style.transform = k > 0 && k < 1 ? 'translateY(' + ((1 - k) * 6).toFixed(1) + 'px)' : '';
        e.style.visibility = k <= 0.001 ? 'hidden' : '';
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

  /* ================= Figure 1: the context window on one AIME 2024 problem ================= */
  (function () {
    var fig = document.getElementById('cw'); if (!fig || !window.Blog) return;
    var S = Blog.svg, CELL = 128, NC = 128;
    var L = ZH ? { v: '长思维链 · 单一上下文', r: 'InftyThink · 第 {r} 轮（共 4 轮）', reset: 'InftyThink · 重置：只留问题 + S{r}', gen: '已生成的 token 数', ctx: '上下文中的 token', lv: '长思维链', li: 'InftyThink', cap: '每轮上限 8k' }
      : { v: 'Long chain of thought · one context', r: 'InftyThink · round {r} of 4', reset: 'InftyThink · reset: question + S{r}', gen: 'tokens generated so far', ctx: 'in context', lv: 'long CoT', li: 'InftyThink', cap: '8k per round' };
    // Paper, Appendix U.2: vanilla 13,172 thinking + 911 conclusion; InftyThink rounds (thinking, summary or conclusion)
    var VAN = { think: [800, 6800], rp: 13172, concl: [6800, 7600], c: 911 };
    var R = [
      { start: 9000, think: [9600, 14600], rp: 4307, sum: [14600, 15800], s: 274, comp: [17200, 18400] },
      { start: 19000, think: [19400, 23300], rp: 4159, sum: [23300, 24300], s: 377, comp: [24900, 25600] },
      { start: 25600, think: [26000, 29600], rp: 4079, sum: [29600, 30400], s: 343, comp: [31400, 32200] },
      { start: 32500, think: [32800, 35800], rp: 2459, sum: [35800, 36800], s: 435, comp: null, last: true }];
    var G0 = [0]; R.forEach(function (r, i) { G0.push(G0[i] + r.rp + r.s); });
    var box = document.getElementById('cw-box'), wrap = document.getElementById('cw-boxw'), cap = document.getElementById('cw-cap');
    var nEl = document.getElementById('cw-n'), gEl = document.getElementById('cw-g'), labEl = document.getElementById('cw-lab');
    var cells = [], ghost, chart = {}, bills = [];
    function state(t) {
      if (t < R[0].start) {
        var x = VAN.rp * win(t, VAN.think[0], VAN.think[1]), c = VAN.c * win(t, VAN.concl[0], VAN.concl[1]);
        return { mode: 'v', segs: [['r', x, 1], ['c', c, 1]], ctx: x + c, gen: x + c, lab: L.v };
      }
      var r = 0; for (var i = 1; i < R.length; i++) if (t >= R[i].start) r = i;
      var o = R[r], h = r > 0 ? R[r - 1].s : 0, x1 = o.rp * win(t, o.think[0], o.think[1]), x2 = o.s * win(t, o.sum[0], o.sum[1]);
      var k = o.comp ? win(t, o.comp[0], o.comp[1]) : 0, full = h + x1 + x2;
      var st = { mode: 'i', r: r, h: h, k: k, full: full, gen: G0[r] + x1 + x2, lab: L.r.replace('{r}', r + 1) };
      if (k >= 1) { st.segs = [['h', o.s, 1]]; st.ctx = o.s; st.lab = L.reset.replace('{r}', r + 1); }
      else { st.segs = [['h', h, 1], ['r', x1, 1 - k], [o.last ? 'c' : 's', x2, 1 - k]]; st.ctx = full - k * (full - o.s); }
      return st;
    }
    function paint(st) {
      var types = new Array(NC), fill = new Array(NC), op = new Array(NC);
      types[0] = 'q'; fill[0] = 1; op[0] = 1;
      for (var i = 1; i < NC; i++) { types[i] = ''; fill[i] = 0; op[i] = 1; }
      var off = 0, sumFirst = -1;
      st.segs.forEach(function (sg) {
        var a = off, b = off + sg[1]; if (sg[1] <= 0) return;
        if ((sg[0] === 's' || sg[0] === 'c') && sumFirst < 0) sumFirst = 1 + Math.floor(a / CELL);
        for (var c = Math.floor(a / CELL); c * CELL < b && c < NC - 1; c++) {
          var ci = c + 1; types[ci] = sg[0]; fill[ci] = clamp((b - c * CELL) / CELL); op[ci] = sg[2];
        }
        off = b;
      });
      cells.forEach(function (ce, i) {
        var cls = 'cw-c' + (types[i] ? ' t-' + types[i] : '');
        if (ce.className !== cls) ce.className = cls;
        ce.style.setProperty('--f', fill[i].toFixed(3)); ce.style.setProperty('--o', op[i].toFixed(3));
      });
      return sumFirst;
    }
    function drawChart(t, st) {
      var X = chart.X, Y = chart.Y;
      var vk = t < R[0].start ? st.gen : 14083;
      chart.lv.setAttribute('d', 'M' + X(0) + ' ' + Y(0) + ' L' + X(vk) + ' ' + Y(vk));
      chart.lv.style.opacity = t < R[0].start ? 1 : .45;
      chart.av.style.opacity = (0.16 * win(t, 40400, 41400)).toFixed(3);
      chart.ai.style.opacity = (0.2 * win(t, 40400, 41400)).toFixed(3);
      var pts = [[0, 0]];
      if (st.mode === 'i') {
        for (var j = 0; j < st.r; j++) { var Lj = R[j].rp + R[j].s, hj = j > 0 ? R[j - 1].s : 0; pts.push([G0[j] + Lj, hj + Lj]); pts.push([G0[j] + Lj, R[j].s]); }
        var o = R[st.r], Lr = o.rp + o.s;
        if (st.k > 0) { pts.push([G0[st.r] + Lr, st.h + Lr]); pts.push([G0[st.r] + Lr, st.ctx]); }
        else pts.push([st.gen, st.ctx]);
      }
      chart.li.setAttribute('d', pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' '));
      chart.li.style.opacity = st.mode === 'i' ? 1 : 0;
      var hp = st.mode === 'i' ? pts[pts.length - 1] : [st.gen, st.ctx];
      chart.hd.setAttribute('cx', X(hp[0])); chart.hd.setAttribute('cy', Y(hp[1]));
      chart.hd.style.opacity = t >= 40000 ? 0 : 1;
      chart.capL.style.opacity = chart.tc.style.opacity = st.mode === 'i' ? 1 : 0;
      chart.tv.style.opacity = st.mode === 'i' || t >= VAN.concl[1] ? 1 : 0;
      chart.ti.style.opacity = t >= R[3].sum[1] ? 1 : 0;
    }
    function chartW() { var w = document.getElementById('cw-chart').clientWidth - 20; return Math.round(Math.max(320, Math.min(760, w || 760))); }
    function buildChart() {
      var host = document.getElementById('cw-chart'); host.innerHTML = '';
      var W = chartW(), nar = W < 560, H = nar ? 190 : 200, m = { l: nar ? 34 : 50, r: 12, t: 14, b: 34 }, x1 = 17000, y1 = 15000;
      var X = function (v) { return m.l + v / x1 * (W - m.l - m.r); }, Y = function (v) { return H - m.b - v / y1 * (H - m.t - m.b); };
      chart.X = X; chart.Y = Y;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': ZH ? '上下文长度随生成 token 数的变化' : 'Tokens in context against tokens generated' }, host);
      [0, 4000, 8000, 12000].forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: v ? 'gr' : 'ax' }, svg); S('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end' }, svg, v ? v / 1000 + 'k' : '0'); });
      [0, 4000, 8000, 12000, 16000].forEach(function (v) { S('text', { x: X(v), y: H - m.b + 16, 'text-anchor': 'middle' }, svg, v ? v / 1000 + 'k' : '0'); });
      S('text', { x: W - m.r, y: H - 4, 'text-anchor': 'end' }, svg, L.gen);
      S('text', { x: m.l + 6, y: m.t - 2 }, svg, L.ctx);
      chart.capL = S('line', { x1: m.l, x2: W - m.r, y1: Y(8192), y2: Y(8192), stroke: '#b9bec8', 'stroke-dasharray': '4 4' }, svg);
      chart.av = S('path', { d: 'M' + X(0) + ' ' + Y(0) + ' L' + X(14083) + ' ' + Y(14083) + ' L' + X(14083) + ' ' + Y(0) + ' Z', class: 'av' }, svg);
      var ip = [[0, 0]]; R.forEach(function (r, j) { var Lj = r.rp + r.s, hj = j > 0 ? R[j - 1].s : 0; ip.push([G0[j] + Lj, hj + Lj]); if (!r.last) ip.push([G0[j] + Lj, r.s]); });
      ip.push([G0[4], 0]);
      chart.ai = S('path', { d: ip.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1); }).join(' ') + ' Z', class: 'ai' }, svg);
      chart.lv = S('path', { class: 'lv' }, svg);
      chart.li = S('path', { class: 'li' }, svg);
      chart.hd = S('circle', { r: 4.5, class: 'hd' }, svg);
      chart.tv = S('text', { x: X(14083) - 6, y: Y(14083) - 2, 'text-anchor': 'end', class: 'lbl-v' }, svg, L.lv + ' · 14,083');
      chart.ti = S('text', { x: X(16433) - 4, y: Y(3237) - 10, 'text-anchor': 'end', class: 'lbl-i' }, svg, L.li + ' · 16,433');
      chart.tc = S('text', { x: W - m.r, y: Y(8192) - 6, 'text-anchor': 'end' }, svg, L.cap);
    }
    function placeCap() {
      if (!cells[63]) return;
      var a = rel(cells[0], box), b = rel(cells[63], box);
      cap.style.height = (b.y + b.h - a.y + 8) + 'px';
    }
    player(fig, {
      PH: [0, 9000, 19000, 32500, 40000], END: 48000, q: 'f1t',
      build: function () {
        for (var i = 0; i < NC; i++) { var c = el('span', 'cw-c', '<i></i>', box); cells.push(c); }
        cells[0].setAttribute('title', 'Q');
        ghost = el('span', 'cw-ghost', 'S1', wrap);
        buildChart();
        var lastW = 0; window.addEventListener('resize', function () { var w = chartW(); if (w !== lastW) { lastW = w; buildChart(); } });
        bills = $$(fig, '.cw-bill .bar b').map(function (b) { var row = b.closest('.bars'), mx = Math.max.apply(null, $$(row, 'b').map(function (x) { return +x.dataset.w; })); return { b: b, w: +b.dataset.w / mx, t: +b.dataset.t }; });
        placeCap();
        window.addEventListener('resize', placeCap);
      },
      hook: function (t) {
        var st = state(t), sf = paint(st);
        nEl.textContent = fmt(st.ctx); gEl.textContent = fmt(st.gen);
        if (labEl.textContent !== st.lab) labEl.textContent = st.lab;
        // the summary flies to the history slot
        var gk = st.mode === 'i' && st.k > 0 && st.k < 1 ? st.k : 0;
        if (gk && sf > 0 && cells[sf]) {
          var a = rel(cells[sf], wrap), b = rel(cells[1], wrap), e = ease(gk);
          ghost.textContent = 'S' + (st.r + 1);
          ghost.style.left = (a.x + (b.x - a.x) * e) + 'px'; ghost.style.top = (a.y + (b.y - a.y) * e - 2) + 'px';
          ghost.style.opacity = (Math.min(1, gk * 6) * Math.min(1, (1 - gk) * 6)).toFixed(2);
        } else ghost.style.opacity = 0;
        drawChart(t, st);
        bills.forEach(function (o) { o.b.style.width = (o.w * ease(win(t, o.t, o.t + 900)) * 100).toFixed(1) + '%'; });
        if (!cap.style.height) placeCap();
      }
    });
  })();

  /* ================= Figure 2: rewriting one long trace into training rounds ================= */
  (function () {
    var fig = document.getElementById('dr'); if (!fig) return;
    var rib = document.getElementById('dr-rib'), n2 = document.getElementById('dr-n2');
    function rnd(i) { var x = Math.sin(i * 91.17 + 3.3) * 43758.5453; return x - Math.floor(x); }
    var RP = 9800, CC = 600, TOT = RP + CC, ETA = 4096, sent = [], acc = 0, i = 0;
    while (acc < RP) { var l = Math.round(140 + rnd(i++) * 380); if (acc + l > RP) l = RP - acc; sent.push([acc, l]); acc += l; }
    var cut1 = 0, cut2 = 0;
    sent.forEach(function (s) { var e = s[0] + s[1]; if (e <= ETA) cut1 = e; });
    sent.forEach(function (s) { var e = s[0] + s[1]; if (e <= cut1 + ETA) cut2 = e; });
    var BND = [0, cut1, cut2, RP, TOT], GAP = 1.4; // percent gap between segments once cut
    function segOf(a) { return a < cut1 ? 0 : a < cut2 ? 1 : a < RP ? 2 : 3; }
    function P(tok) { return tok / TOT * (100 - 3 * GAP); }
    var chunks = [], cuts = [], labs = [], etas = [];
    var LAB = ['RP1', 'RP2', 'RP3', 'C'];
    player(fig, {
      PH: [0, 7000, 14000], END: 21000, q: 'f2t',
      build: function () {
        sent.concat([[RP, CC]]).forEach(function (s, j) {
          var c = el('i', 'dr-ch' + (s[0] >= RP ? ' c' : ''), undefined, rib);
          c.style.left = P(s[0]) + '%'; c.style.width = P(s[1]) + '%';
          chunks.push({ e: c, a: s[0], seg: segOf(s[0]), t: 300 + s[0] / TOT * 2200 });
        });
        [ETA, 2 * ETA].forEach(function (v, j) { var e = el('i', 'dr-eta', '<span>' + (j ? '2η' : 'η = 4k') + '</span>', rib); e.style.left = P(v) + '%'; etas.push(e); });
        [[ETA, cut1, 3200], [cut1 + ETA, cut2, 4300]].forEach(function (c) { var e = el('i', 'dr-cut', undefined, rib); cuts.push({ e: e, from: c[0], to: c[1], t: c[2] }); });
        for (var k = 0; k < 4; k++) { var e = el('span', 'dr-seg' + (k === 3 ? ' c' : ''), LAB[k], rib); labs.push(e); }
      },
      hook: function (t, ph) {
        var g = ease(win(t, 5200, 5900));
        chunks.forEach(function (c) {
          c.e.style.opacity = soft(win(t, c.t, c.t + 300)).toFixed(2);
          c.e.style.transform = 'translateX(0)';
          c.e.style.marginLeft = (c.seg * GAP * g) + '%';
          var lit = ph === 1 && ((t >= 10400 && t < 11500 && c.seg === 0) || (t >= 11500 && c.seg <= 1));
          c.e.style.filter = ph === 1 && t >= 10400 && !lit ? 'saturate(.2) opacity(.45)' : '';
        });
        etas.forEach(function (e) { e.style.opacity = win(t, 2600, 3000) * (1 - g); });
        cuts.forEach(function (c, k) {
          var a = win(t, c.t, c.t + 700), pos = c.from + (c.to - c.from) * ease(a);
          c.e.style.left = (P(pos) + (k + 1) * GAP * g - GAP * g / 2) + '%';
          c.e.style.opacity = (win(t, c.t - 200, c.t) * (1 - 0.6 * g)).toFixed(2);
        });
        labs.forEach(function (e, k) { var mid = (BND[k] + BND[k + 1]) / 2; e.style.left = (P(mid) + k * GAP) + '%'; e.style.opacity = soft(win(t, 5600 + k * 150, 5900 + k * 150)).toFixed(2); });
        var kc = ease(win(t, 18000, 19500));
        n2.textContent = Math.round(220 + 113 * kc) + 'K';
      }
    });
  })();

  /* ================= Figure 3: supervised InftyThink vs long CoT (InftyThink Table 1) ================= */
  (function () {
    var root = document.getElementById('sf'); if (!root || !window.Blog) return;
    var S = Blog.svg;
    // [ACC, TOK, LAT] x [MATH500, AIME24, GPQA-D, Average]; first vanilla, then InftyThink
    var D = [
      ['Qwen2.5-Math-1.5B', [75.24, 5.94, 1.42, 16.04, 16.03, 3.75, 26.48, 10.51, 2.44, 59.54, 7.60, 1.79], [79.57, 6.79, 0.80, 26.04, 20.16, 2.88, 35.89, 10.59, 1.83, 65.48, 8.38, 1.17]],
      ['Qwen2.5-Math-7B', [89.51, 4.32, 1.26, 32.92, 14.26, 4.15, 43.94, 8.95, 2.39, 74.78, 5.99, 1.69], [91.29, 4.72, 0.76, 43.96, 22.11, 4.66, 52.97, 9.54, 2.63, 78.92, 6.75, 1.43]],
      ['Llama-3.1-8B', [82.10, 5.50, 2.58, 20.83, 16.70, 10.01, 41.35, 10.33, 5.02, 68.49, 7.27, 3.55], [82.28, 6.28, 2.35, 34.17, 20.87, 12.99, 47.51, 10.30, 4.81, 70.84, 7.97, 3.46]],
      ['Qwen2.5-14B', [93.86, 3.88, 1.49, 48.75, 13.87, 11.30, 57.42, 7.71, 3.24, 82.09, 5.33, 2.37], [93.07, 3.38, 1.43, 51.67, 18.66, 7.11, 59.44, 9.04, 3.08, 82.22, 5.55, 2.11]],
      ['Qwen2.5-32B', [96.24, 2.51, 1.91, 57.11, 11.96, 13.43, 63.45, 7.07, 4.31, 85.71, 4.14, 3.04], [95.75, 3.84, 1.48, 64.38, 16.18, 8.88, 68.18, 7.86, 4.14, 86.93, 4.99, 2.58]],
      ['Qwen2.5-Math-1.5B-Instruct', [73.99, 3.89, 1.64, 11.67, 17.49, 5.16, 17.77, 12.42, 3.51, 56.13, 6.77, 2.29], [81.10, 6.51, 0.87, 26.04, 20.05, 3.20, 27.87, 12.10, 2.59, 64.35, 8.59, 1.43]],
      ['R1-Distill-Qwen-1.5B', [85.54, 5.07, 1.09, 24.79, 14.03, 3.18, 34.69, 10.01, 2.32, 69.21, 6.78, 1.51], [88.06, 5.75, 0.89, 29.38, 21.37, 4.96, 35.54, 12.80, 1.21, 71.36, 8.31, 1.14]]];
    var BN = ['MATH500', 'AIME24', 'GPQA-Diamond', ZH ? '加权平均' : 'Weighted average'];
    var ML = ZH ? ['准确率（%）', '每次生成的平均耗时（秒，越低越好）'] : ['Accuracy (%)', 'Seconds per generation (lower is better)'];
    var sel = { b: 1, m: 0 };
    function draw() {
      root.innerHTML = '';
      var off = sel.b * 3 + (sel.m === 0 ? 0 : 2), lower = sel.m === 1;
      var vals = []; D.forEach(function (d) { vals.push(d[1][off], d[2][off]); });
      var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), span = hi - lo;
      var x0 = lower ? 0 : Math.max(0, Math.floor((lo - span * .15) / 5) * 5), x1 = lower ? Math.ceil(hi * 1.1 + .2) : Math.min(100, Math.ceil((hi + span * .12) / 5) * 5);
      var W = boxW(root), nar = W < 560, rh = 40, m = { l: nar ? 150 : 196, r: nar ? 58 : 70, t: 8, b: 40 }, H = m.t + D.length * rh + m.b;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': BN[sel.b] + ' · ' + ML[sel.m] }, root);
      function X(v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); }
      var step = (x1 - x0) > 40 ? 10 : (x1 - x0) > 16 ? 5 : (x1 - x0) > 6 ? 2 : (x1 - x0) > 3 ? 1 : .5;
      for (var v = Math.ceil(x0 / step) * step; v <= x1 + 1e-9; v += step) { S('line', { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b + 4, class: 'grid' }, svg); S('text', { x: X(v), y: H - m.b + 20, 'text-anchor': 'middle', class: 'lbl' }, svg, +v.toFixed(1)); }
      S('text', { x: (m.l + W - m.r) / 2, y: H - 4, 'text-anchor': 'middle', class: 'lbl' }, svg, BN[sel.b] + ' · ' + ML[sel.m]);
      D.forEach(function (d, i) {
        var y = m.t + i * rh + rh / 2, a = d[1][off], b = d[2][off], better = lower ? b < a : b > a;
        S('text', { x: m.l - 12, y: y + 4, 'text-anchor': 'end', class: 'lbl', fill: '#20252d', style: nar ? 'font-size:11px' : null }, svg, nar ? d[0].replace('-Instruct', '-Inst.') : d[0]);
        S('path', { d: 'M' + X(a) + ' ' + y + ' L' + X(b) + ' ' + y, pathLength: 1, class: 'rl', stroke: better ? '#3b6fb6' : '#c4553f', 'stroke-width': 3, 'stroke-opacity': .45, fill: 'none' }, svg);
        S('circle', { cx: X(a), cy: y, r: 6, class: 'dot-v', 'data-tv': a.toFixed(2), 'data-tl': d[0] + (ZH ? ' · 长思维链' : ' · long CoT'), tabindex: 0 }, svg);
        S('circle', { cx: X(b), cy: y, r: 7, class: 'dot-i rf', 'data-tv': b.toFixed(2), 'data-tl': d[0] + ' · InftyThink', tabindex: 0 }, svg);
        var dx = b - a, txt = (lower ? (dx <= 0 ? '−' : '+') + Math.abs(dx).toFixed(2) + (ZH ? ' 秒' : ' s') : sgn(dx));
        S('text', { x: Math.max(X(a), X(b)) + 12, y: y + 4, class: 'val-b rf', fill: better ? '#2c568f' : '#a33a26' }, svg, txt);
      });
      Blog.stagger(root, '.rl, .rf', 60);
    }
    function wire(id, key) { var bs = $$(document.getElementById(id), 'button'); bs.forEach(function (b) { b.addEventListener('click', function () { sel[key] = +b.dataset.v; bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(); Blog.replay(root); }); }); }
    wire('sf-b', 'b'); wire('sf-m', 'm');
    if (Q.has('f3')) { var p = Q.get('f3').split(','); sel.b = +p[0] || 0; sel.m = +p[1] || 0;
      [['sf-b', 'b'], ['sf-m', 'm']].forEach(function (g) { $$(document.getElementById(g[0]), 'button').forEach(function (x) { x.setAttribute('aria-pressed', +x.dataset.v === sel[g[1]] ? 'true' : 'false'); }); }); }
    draw(); Blog.rise(root); onWidth(root, draw);
  })();

  /* ================= Figure 4: taking the loop out of the model's hands (InftyThink+ Tables 2, 3) ================= */
  (function () {
    var root = document.getElementById('sw'); if (!root || !window.Blog) return;
    var S = Blog.svg, B = ['AIME24', 'AIME25', 'AMC23'];
    var OWN = [[29.48, 27.92, 71.64], [50.94, 35.83, 85.86]];
    var V = [
      { bars: [[ZH ? '换成 Qwen3-4B-Instruct-2507 写的摘要' : 'summaries by Qwen3-4B-Instruct-2507', '#d0702a', [[2.92, 0.83, 2.11], [-2.52, -2.20, -1.24]]]] },
      { bars: [[ZH ? '随机时机（3k–6k）' : 'random timing (3k–6k)', '#8f98a6', [[-0.94, -1.67, 0.94], [-3.02, -2.00, -1.70]]], [ZH ? '固定时机（5k）' : 'fixed timing (5k)', '#5d6675', [[-1.04, -1.88, 0.39], [-2.50, -2.83, -1.33]]]] }];
    var PT = ZH ? ['仅监督冷启动之后', '强化学习之后'] : ['After the supervised cold start', 'After RL'];
    var OW = ZH ? '自身 ' : 'own ';
    var cur = 0;
    function draw() {
      root.innerHTML = '';
      var v = V[cur], W = boxW(root), nar = W < 600, pw = nar ? W : (W - 40) / 2, gap = 40, rh = v.bars.length > 1 ? 62 : 52, m = { t: 44, b: 30 }, PHh = B.length * rh + 30 + 34, H = nar ? 10 + 2 * PHh + 10 : m.t + B.length * rh + m.b, lo = -3.5, hi = 3.5;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' }, root);
      var key = S('g', {}, svg), kx = 0;
      v.bars.forEach(function (b, k) { var ky = nar ? 2 + k * 18 : 2; if (nar) kx = 0; S('rect', { x: kx, y: ky, width: 12, height: 12, rx: 3, fill: b[1] }, key); S('text', { x: kx + 18, y: ky + 10, class: 'lbl' }, key, b[0]); kx += 26 + b[0].length * 6.6; });
      if (nar) { H += (v.bars.length - 1) * 18; }
      [0, 1].forEach(function (p) {
        var ox = nar ? 0 : p * (pw + gap), lx = ox + 70, oy = nar ? p * PHh + (v.bars.length - 1) * 18 : 0;
        function X(val) { return lx + (val - lo) / (hi - lo) * (pw - 70); }
        var yb = oy + m.t + B.length * rh;
        S('text', { x: ox, y: oy + 34, class: 'lbl-b' }, svg, PT[p]);
        [-3, -2, -1, 0, 1, 2, 3].forEach(function (g) { S('line', { x1: X(g), x2: X(g), y1: oy + m.t - 4, y2: yb, class: g ? 'grid' : 'axis', stroke: g ? undefined : '#9aa3ae' }, svg); S('text', { x: X(g), y: yb + 16, 'text-anchor': 'middle', class: 'lbl' }, svg, g > 0 ? '+' + g : g); });
        B.forEach(function (bn, i) {
          var y0 = oy + m.t + i * rh;
          S('text', { x: ox, y: y0 + 18, class: 'lbl', fill: '#20252d' }, svg, bn);
          S('text', { x: ox, y: y0 + 34, class: 'val' }, svg, OW + OWN[p][i].toFixed(2));
          v.bars.forEach(function (b, j) {
            var val = b[2][p][i], bh = 16, y = y0 + 8 + j * (bh + 6), x = Math.min(X(0), X(val)), w = Math.abs(X(val) - X(0));
            var r = S('rect', { x: x, y: y, width: Math.max(w, 1), height: bh, rx: 3, fill: b[1], class: 'rbx', 'data-tv': sgn(val), 'data-tl': bn + ' · ' + b[0], tabindex: 0 }, svg);
            if (val < 0) r.style.transformOrigin = '100% 50%';
            S('text', { x: val < 0 ? x - 5 : x + w + 5, y: y + 12, 'text-anchor': val < 0 ? 'end' : 'start', class: 'val-b rf', fill: val > 0 ? '#2f6b39' : '#a33a26' }, svg, sgn(val));
          });
        });
      });
      Blog.stagger(root, '.rbx, .rf', 50);
    }
    var bs = $$(document.getElementById('sw-v'), 'button');
    bs.forEach(function (b) { b.addEventListener('click', function () { cur = +b.dataset.v; bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(); Blog.replay(root); }); });
    if (Q.has('f4')) { cur = +Q.get('f4'); bs.forEach(function (x) { x.setAttribute('aria-pressed', +x.dataset.v === cur ? 'true' : 'false'); }); }
    draw(); Blog.rise(root); onWidth(root, draw);
  })();

  /* ================= Figure 5: one InftyThink+ RL step ================= */
  (function () {
    var fig = document.getElementById('rl'); if (!fig || !window.Blog) return;
    var S = Blog.svg, PHI = 5;
    // illustrative group: rounds used and outcome (cap = reached phi without a conclusion)
    var LN = [{ n: 2, ok: 1 }, { n: 3, ok: 1 }, { n: 1, ok: 0 }, { n: 4, ok: 1 }, { n: 5, ok: 0, cap: 1 }, { n: 2, ok: 1 }, { n: 3, ok: 0 }, { n: 1, ok: 1 }];
    function reff(n) { var x = (n - 1) / PHI; return 1 - x * x; }
    LN.forEach(function (l) { l.rt = l.ok ? 1 : 0; l.re = reff(l.n); l.r = l.rt * l.re; });
    var mu = LN.reduce(function (s, l) { return s + l.r; }, 0) / LN.length;
    var sd = Math.sqrt(LN.reduce(function (s, l) { return s + (l.r - mu) * (l.r - mu); }, 0) / LN.length);
    LN.forEach(function (l) { l.a = (l.r - mu) / sd; });
    var H = ZH ? ['', '轨迹（每格一轮）', 'R_task', 'R_eff', 'R', 'Â'] : ['', 'trajectory (one box per round)', 'R_task', 'R_eff', 'R', 'Â'];
    var TX = ZH ? { cap: '达上限', stats: '组内 8 个奖励：均值 μ = {m}，标准差 σ = {s}；优势 = (R − μ) / σ', call: 'rollout 1 的第一轮摘要也拿到 {a}，尽管它本身没有给出答案' }
      : { cap: 'cap', stats: 'over the 8 rewards: mean μ = {m}, std σ = {s}; advantage = (R − μ) / σ', call: 'Rollout 1’s first summary also gets {a}, though it answered nothing itself' };
    var rows = [], pts = [], stats, callEl;
    function tA(i, j) { return 300 + i * 110 + j * 1050; }
    player(fig, {
      PH: [0, 8000, 14000, 20500], END: 27000, q: 'f5t',
      build: function () {
        var grid = document.getElementById('rl-grid');
        var hd = el('div', 'rl-row hd', '', grid); H.forEach(function (h, i) { el('span', i > 1 ? 'rl-v' : '', h.replace('_task', '<sub>task</sub>').replace('_eff', '<sub>eff</sub>'), hd).style.opacity = 1; });
        LN.forEach(function (l, i) {
          var row = el('div', 'rl-row lane l' + i, '', grid);
          el('span', 'id', 'o' + (i + 1), row);
          var tr = el('div', 'rl-track', '', row), rds = [], lks = [];
          for (var j = 0; j < l.n; j++) {
            if (j) lks.push(el('i', 'rl-lk', undefined, tr));
            var last = j === l.n - 1 && !l.cap;
            var rd = el('span', 'rl-rd' + (last ? ' last' : ''), '<i class="h"></i><i class="g"></i><i class="e"></i><i class="tint"></i>', tr);
            if (j === 0) rd.querySelector('.h').style.width = '0';
            rds.push(rd);
          }
          var end = el('span', 'rl-end ' + (l.ok ? 'y' : 'n'), l.ok ? '✓' : '✗' + (l.cap ? '<small>' + TX.cap + '</small>' : ''), tr);
          var v1 = el('span', 'rl-v' + (l.rt ? '' : ' zero'), String(l.rt), row);
          var v2 = el('span', 'rl-v', l.re.toFixed(2), row);
          var v3 = el('span', 'rl-v' + (l.r ? '' : ' zero'), l.r.toFixed(2), row);
          var v4 = el('span', 'rl-v adv ' + (l.a >= 0 ? 'p' : 'm'), sgn(l.a), row);
          rows.push({ l: l, rds: rds, lks: lks, end: end, v: [v1, v2, v3, v4] });
        });
        stats = document.getElementById('rl-stats');
        el('span', '', TX.stats.replace('{m}', mu.toFixed(2)).replace('{s}', sd.toFixed(2)), stats);
        callEl = el('span', 'rl-call', TX.call.replace('{a}', sgn(LN[0].a)), stats);
        // efficiency-reward inset
        var W = 240, Hh = 118, m = { l: 30, r: 10, t: 14, b: 26 };
        var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, role: 'img', 'aria-label': 'R_eff' }, document.getElementById('rl-curve'));
        function X(n) { return m.l + (n - 1) / 4 * (W - m.l - m.r); } function Y(v) { return Hh - m.b - v * (Hh - m.t - m.b); }
        [0, .5, 1].forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: '#eef0f3' }, svg); S('text', { x: m.l - 5, y: Y(v) + 4, 'text-anchor': 'end' }, svg, v); });
        [1, 2, 3, 4, 5].forEach(function (n) { S('text', { x: X(n), y: Hh - m.b + 14, 'text-anchor': 'middle' }, svg, n); });
        S('text', { x: W - m.r, y: Hh - 1, 'text-anchor': 'end' }, svg, ZH ? '轮数 n' : 'rounds n');
        function curve(f) { var d = ''; for (var k = 0; k <= 40; k++) { var n = 1 + k / 10; d += (k ? 'L' : 'M') + X(n).toFixed(1) + ' ' + Y(f((n - 1) / PHI)).toFixed(1); } return d; }
        S('path', { d: curve(function (x) { return 1 - x; }), class: 'cl' }, svg);
        S('path', { d: curve(function (x) { return 1 - Math.log(1 + x) / Math.LN2; }), class: 'cl', 'stroke-dasharray': '1.5 3' }, svg);
        S('path', { d: curve(function (x) { return 1 - x * x; }), class: 'cq' }, svg);
        [1, 2, 3, 4, 5].forEach(function (n) { pts[n] = S('circle', { cx: X(n), cy: Y(reff(n)), r: 3.5, class: 'pt' }, svg); });
        S('text', { x: X(3.1), y: Y(reff(3.1)) - 7, fill: '#3b6fb6' }, svg, ZH ? '二次（采用）' : 'quadratic (used)');
        S('text', { x: X(4.1), y: Y(0.12) + 2, 'text-anchor': 'middle' }, svg, ZH ? '线性 · 对数' : 'linear · log');
      },
      hook: function (t, ph) {
        var on = {};
        rows.forEach(function (o, i) {
          var l = o.l;
          o.rds.forEach(function (rd, j) {
            var a = tA(i, j), k = win(t, a, a + 800);
            rd.style.opacity = soft(win(t, a - 100, a + 100)).toFixed(2);
            rd.querySelector('.g').style.width = ((j ? 68 : 86) * win(t, a, a + 600)).toFixed(1) + '%';
            rd.querySelector('.e').style.width = (14 * win(t, a + 600, a + 800)).toFixed(1) + '%';
            var tint = rd.querySelector('.tint'), tk = win(t, 16400 + i * 200, 16900 + i * 200);
            tint.style.background = l.a >= 0 ? 'rgba(63,138,76,' + (0.25 + 0.4 * Math.min(1, l.a)).toFixed(2) + ')' : 'rgba(196,85,63,' + (0.25 + 0.4 * Math.min(1, -l.a)).toFixed(2) + ')';
            tint.style.opacity = tk.toFixed(2);
            if (j && o.lks[j - 1]) o.lks[j - 1].style.opacity = soft(win(t, a - 200, a)).toFixed(2);
            void k;
          });
          var te = tA(i, l.n - 1) + 900;
          o.end.style.opacity = soft(win(t, te, te + 300)).toFixed(2);
          var ts = [8300 + i * 150, 9800 + i * 150, 11300 + i * 150, 15200 + i * 150];
          o.v.forEach(function (v, k) { v.style.opacity = soft(win(t, ts[k], ts[k] + 300)).toFixed(2); });
          if (t >= ts[1]) on[l.n] = 1;
        });
        pts.forEach(function (p, n) { if (p) p.classList.toggle('on', !!on[n]); });
        stats.style.opacity = soft(win(t, 14300, 14700)).toFixed(2);
        callEl.style.opacity = soft(win(t, 18300, 18700)).toFixed(2);
      }
    });
  })();

  /* ================= Figure 6: InftyThink+ results (InftyThink+ Table 1, Section 5.2) ================= */
  (function () {
    var root = document.getElementById('pp'); if (!root || !window.Blog) return;
    var S = Blog.svg;
    var CF = ZH ? ['长思维链 · SFT', '长思维链 · RL', 'InftyThink+ · 冷启动', 'InftyThink+ · RL（任务奖励）', 'InftyThink+ · RL（任务 + 效率）']
      : ['Long CoT · SFT', 'Long CoT · RL', 'InftyThink+ · cold start', 'InftyThink+ · RL (task)', 'InftyThink+ · RL (task + efficiency)'];
    var COL = ['#cdd2da', '#8f98a6', '#a9c4e2', '#0a4d8c', '#3f8f5a'];
    var BN = ['MATH500', 'AIME24', 'AIME25', 'GPQA-D', ZH ? '平均' : 'Average'];
    // per model: per config: [acc x5], [lat x5], [tok x5]
    var D = [
      [[[86.20, 26.67, 24.48, 29.40, 41.69], [48.71, 158.95, 134.34, 101.84, 110.96], [5.32, 17.08, 15.53, 10.45, 12.10]],
       [[89.63, 38.75, 31.04, 29.81, 47.31], [56.05, 175.00, 169.38, 197.33, 149.44], [5.93, 18.26, 18.11, 15.48, 14.45]],
       [[86.54, 29.48, 27.92, 32.31, 44.06], [34.82, 103.04, 98.10, 74.31, 77.57], [5.77, 20.23, 19.18, 11.77, 14.24]],
       [[91.56, 50.94, 35.83, 37.50, 53.96], [34.26, 102.85, 113.78, 149.93, 100.21], [6.10, 23.36, 26.34, 24.27, 20.02]],
       [[89.96, 43.96, 32.92, 35.46, 50.58], [17.71, 57.50, 68.39, 49.87, 48.37], [3.36, 13.13, 7.45, 8.69, 10.66]]],
      [[[91.97, 44.06, 33.65, 45.65, 53.83], [139.60, 439.62, 448.98, 254.73, 320.73], [4.52, 15.02, 14.93, 8.10, 10.64]],
       [[92.89, 50.31, 38.31, 47.02, 57.13], [254.09, 571.18, 733.78, 579.22, 534.57], [6.32, 17.16, 18.70, 12.32, 13.63]],
       [[91.99, 43.65, 34.38, 44.65, 53.67], [85.66, 242.66, 250.33, 166.54, 186.30], [4.64, 16.14, 16.55, 8.05, 11.35]],
       [[94.09, 52.29, 39.48, 48.99, 58.71], [120.16, 319.15, 349.12, 272.24, 265.17], [6.01, 21.44, 23.41, 11.89, 15.69]],
       [[92.64, 49.06, 36.77, 48.17, 56.66], [58.67, 185.79, 217.94, 156.09, 154.62], [3.41, 13.46, 16.82, 7.58, 10.32]]]];
    var MN = ['DeepSeek-R1-Distill-Qwen-1.5B', 'Qwen3-4B-Base'];
    var L = ZH ? { acc: '准确率（%）', lat: '平均推理耗时（秒，越低越好）', sx: '平均推理耗时（秒）', sy: '平均准确率（%）', step: '每个 RL 训练步的平均耗时（秒）', tr: ['长思维链 · RL', 'InftyThink+ · RL（任务奖励）', 'InftyThink+ · RL（任务 + 效率）'], trn: '训练过程中从约 225 秒降到约 175 秒', tok: 'K token' }
      : { acc: 'Accuracy (%)', lat: 'Average inference time (s, lower is better)', sx: 'Average inference time (s)', sy: 'Average accuracy (%)', step: 'Average time per RL training step (s)', tr: ['Long CoT · RL', 'InftyThink+ · RL (task)', 'InftyThink+ · RL (task + efficiency)'], trn: 'falls from about 225 s to 175 s during training', tok: 'K tokens' };
    var sel = { v: 0, m: 0 }, key = document.getElementById('pp-key'), mBtns = $$(document.getElementById('pp-m'), 'button');
    function legend(idx) { key.innerHTML = idx.map(function (i) { return '<span><i style="background:' + COL[i] + '"></i>' + CF[i] + '</span>'; }).join(''); }
    function bars(metric) {
      var d = D[sel.m], W = boxW(root), nar = W < 560, H = nar ? 280 : 320, m = { l: nar ? 36 : 48, r: 6, t: 22, b: 34 };
      var mx = 0; d.forEach(function (c) { c[metric].forEach(function (v) { mx = Math.max(mx, v); }); });
      var top = metric === 0 ? 100 : Math.ceil(mx / 100) * 100, step = metric === 0 ? 20 : top <= 200 ? 50 : top <= 400 ? 100 : 200;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': (metric ? L.lat : L.acc) + ' · ' + MN[sel.m] }, root);
      function Y(v) { return H - m.b - v / top * (H - m.t - m.b); }
      for (var v = 0; v <= top + 1e-9; v += step) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: v ? 'grid' : 'axis' }, svg); S('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, v); }
      S('text', { x: m.l, y: 12, class: 'lbl' }, svg, metric ? L.lat : L.acc);
      var gw = (W - m.l - m.r) / 5, bw = Math.min(24, (gw - 22) / 5), show = nar ? [metric === 0 ? 3 : 4] : metric === 0 ? [1, 3] : [1, 4];
      BN.forEach(function (bn, g) {
        var gx = m.l + g * gw + (gw - bw * 5 - 8) / 2;
        S('text', { x: m.l + g * gw + gw / 2, y: H - m.b + 18, 'text-anchor': 'middle', class: g === 4 ? 'lbl-b' : 'lbl', style: nar ? 'font-size:11px' : null }, svg, nar && g === 4 ? (ZH ? '平均' : 'Avg.') : bn);
        d.forEach(function (c, ci) {
          var val = c[metric][g], x = gx + ci * (bw + 2), y = Y(val);
          S('rect', { x: x, y: y, width: bw, height: Y(0) - y, rx: 2, fill: COL[ci], class: 'rb', 'data-tv': val.toFixed(2) + (metric ? ' s' : ''), 'data-tl': bn + ' · ' + CF[ci], 'data-tn': metric === 0 ? (c[2][g].toFixed(2) + ' ' + L.tok) : '', 'data-tc': COL[ci], tabindex: 0 }, svg);
          if (show.indexOf(ci) >= 0) S('text', { x: x + bw / 2, y: y - 5, 'text-anchor': 'middle', class: 'val rf', fill: ci === 1 ? '#5d6675' : COL[ci] }, svg, metric ? Math.round(val) : val.toFixed(1));
        });
      });
      legend([0, 1, 2, 3, 4]);
    }
    function scatter() {
      var d = D[sel.m], W = boxW(root), nar = W < 560, H = nar ? 300 : 340, m = { l: 56, r: nar ? 14 : 30, t: 16, b: 44 };
      var xs = d.map(function (c) { return c[1][4]; }), ys = d.map(function (c) { return c[0][4]; });
      var x1 = Math.ceil(Math.max.apply(null, xs) * 1.12 / 50) * 50, y0 = Math.floor(Math.min.apply(null, ys) - 3), y1 = Math.ceil(Math.max.apply(null, ys) + 2);
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' }, root);
      function X(v) { return m.l + v / x1 * (W - m.l - m.r); } function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
      var xs2 = x1 <= 200 ? 25 : x1 <= 400 ? 50 : 100;
      for (var v = 0; v <= x1; v += xs2) { S('line', { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b, class: 'grid' }, svg); S('text', { x: X(v), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, svg, v); }
      for (v = Math.ceil(y0); v <= y1; v += 2) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, svg); S('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, v); }
      S('text', { x: (W + m.l) / 2, y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, svg, L.sx);
      S('text', { x: 14, y: (H - m.b + m.t) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (H - m.b + m.t) / 2 + ')', class: 'lbl' }, svg, L.sy);
      [[0, 1], [2, 3], [2, 4]].forEach(function (p, k) {
        S('path', { d: 'M' + X(xs[p[0]]) + ' ' + Y(ys[p[0]]) + ' L' + X(xs[p[1]]) + ' ' + Y(ys[p[1]]), pathLength: 1, class: 'rl', stroke: COL[p[1]], 'stroke-width': 2.2, fill: 'none', 'stroke-dasharray': '1' }, svg);
      });
      var lab = [[10, 18, 'start'], [10, -10, 'start'], [-10, 18, 'end'], [-10, -10, 'end'], [0, -14, 'middle']], TXC = ['#6b7382', '#5d6675', '#5b86b8', COL[3], COL[4]];
      d.forEach(function (c, i) {
        var px = X(xs[i]); if (lab[i][2] === 'start' && px > W * .62) lab[i] = [-10, lab[i][1], 'end'];
        S('circle', { cx: X(xs[i]), cy: Y(ys[i]), r: 7, fill: COL[i], stroke: '#fff', 'stroke-width': 2, class: 'rf', 'data-tv': ys[i].toFixed(2) + '% · ' + xs[i].toFixed(1) + ' s', 'data-tl': CF[i], 'data-tc': COL[i], tabindex: 0 }, svg);
        S('text', { x: X(xs[i]) + lab[i][0], y: Y(ys[i]) + lab[i][1], 'text-anchor': lab[i][2], class: 'val rf', fill: TXC[i] }, svg, (nar ? '' : CF[i] + ' · ') + ys[i].toFixed(1) + '%, ' + Math.round(xs[i]) + ' s');
      });
      legend([0, 1, 2, 3, 4]);
    }
    function training() {
      var R = [300, 225, 175], W = boxW(root), nar = W < 560, rh = nar ? 64 : 46, m = { l: nar ? 6 : 250, r: nar ? 90 : 80, t: nar ? 22 : 10, b: 36 }, H = m.t + R.length * rh + m.b;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' }, root);
      function X(v) { return m.l + v / 320 * (W - m.l - m.r); }
      [0, 100, 200, 300].forEach(function (v) { S('line', { x1: X(v), x2: X(v), y1: m.t, y2: H - m.b, class: v ? 'grid' : 'axis' }, svg); S('text', { x: X(v), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, svg, v); });
      S('text', { x: (m.l + W - m.r) / 2, y: H - 2, 'text-anchor': 'middle', class: 'lbl' }, svg, L.step);
      var cols = [COL[1], COL[3], COL[4]];
      R.forEach(function (v, i) {
        var y = m.t + i * rh + 8;
        if (nar) S('text', { x: m.l, y: y - 6, class: 'lbl', fill: '#20252d' }, svg, L.tr[i]);
        else S('text', { x: m.l - 12, y: y + 17, 'text-anchor': 'end', class: 'lbl', fill: '#20252d' }, svg, L.tr[i]);
        S('rect', { x: X(0), y: y, width: X(v) - X(0), height: 24, rx: 3, fill: cols[i], class: 'rbx' }, svg);
        S('text', { x: X(v) + 8, y: y + 17, class: 'val-b rf' }, svg, '≈' + v + ' s' + (i ? '  (−' + Math.round((1 - v / 300) * 100) + '%)' : ''));
        if (i === 2) S('text', { x: X(0) + 8, y: y + 40, class: 'val rf' }, svg, L.trn);
      });
      key.innerHTML = '<span>' + MN[0] + '</span>';
    }
    function draw() {
      root.innerHTML = '';
      if (sel.v === 0) bars(0); else if (sel.v === 1) bars(1); else if (sel.v === 2) scatter(); else training();
      mBtns.forEach(function (b) { b.disabled = sel.v === 3; b.style.opacity = sel.v === 3 ? .45 : ''; });
      Blog.stagger(root, '.rb, .rbx, .rl, .rf', 22);
    }
    function wire(id, k) { var bs = $$(document.getElementById(id), 'button'); bs.forEach(function (b) { b.addEventListener('click', function () { sel[k] = +b.dataset.v; bs.forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); draw(); Blog.replay(root); }); }); }
    wire('pp-v', 'v'); wire('pp-m', 'm');
    if (Q.has('f6')) { var p = Q.get('f6').split(','); sel.v = +p[0] || 0; sel.m = +p[1] || 0;
      $$(document.getElementById('pp-v'), 'button').forEach(function (x) { x.setAttribute('aria-pressed', +x.dataset.v === sel.v ? 'true' : 'false'); });
      mBtns.forEach(function (x) { x.setAttribute('aria-pressed', +x.dataset.v === sel.m ? 'true' : 'false'); }); }
    draw(); Blog.rise(root); onWidth(root, draw);
  })();
})();
