/* BEACON · Agent-G² · VALVE joint post.
   Figures 1-4 and 6-8 are timeline scenes (player); Figures 5, 9 and 10 are charts that build when visible.
   Numbers come from arXiv 2605.06078 (BEACON), EMNLP 2026 main 268 / arXiv 2608.23318 (Agent-G²) and the
   ICLR 2027 submission of VALVE; anything else is marked illustrative in the captions. */
(function () {
  'use strict';
  var ZH = /^zh/.test(document.documentElement.lang);
  var Q = new URLSearchParams(location.search);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function win(t, a, b) { return clamp((t - a) / (b - a)); }
  function soft(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  function ease(k) { k = clamp(k); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function $$(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
  function el(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function S(tag, attrs, parent, text) { var n = document.createElementNS(NS, tag); for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]); if (text !== undefined) n.textContent = text; if (parent) parent.appendChild(n); return n; }
  function sgn(v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d === undefined ? 2 : d); }
  function fmt(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d === undefined ? 2 : d); }
  var T = ZH ? { play: '播放', pause: '暂停' } : { play: 'Play', pause: 'Pause' };

  /* ---------- player: tabs with progress, pause, autoplay while visible, ?fNt= freeze ---------- */
  function player(fig, cfg) {
    var PH = cfg.PH, END = cfg.END, CYCLE = END + 1200, n = PH.length;
    var tabs = $$(fig, '[data-go]'), pp = fig.querySelector('.sc-pp'), main = fig.querySelector('.sc-main');
    if (cfg.build) cfg.build();
    var fx = $$(fig, '.fx');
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
      if (cfg.hook) cfg.hook(t, ph);
      if (main) main.style.opacity = (1 - win(t, END, CYCLE)).toFixed(3);
    }
    var freeze = Q.has(cfg.q) ? +Q.get(cfg.q) : null;
    var holdAt = function (i) { return i < n - 1 ? PH[i + 1] - 1 : END - 1; };
    if (reduce && freeze === null) {
      var cur = n - 1;
      render(holdAt(cur));
      tabs.forEach(function (tb) { tb.addEventListener('click', function () { cur = +tb.dataset.go; render(holdAt(cur)); }); });
      window.addEventListener('resize', function () { render(holdAt(cur)); });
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

  /* ---------- floor plans ---------- */
  function room(svg, W, H, furn, walls) {
    S('rect', { x: 8, y: 8, width: W - 16, height: H - 16, rx: 6, class: 'floor' }, svg);
    (walls || []).forEach(function (d) { S('path', { d: d, class: 'wall' }, svg); });
    var f = {};
    furn.forEach(function (o) {
      var r = S('rect', { x: o.x, y: o.y, width: o.w, height: o.h, rx: 5, class: 'fur' }, svg);
      S('text', { x: o.x + o.w / 2, y: o.y + o.h / 2 + 4, 'text-anchor': 'middle', class: 'fl' }, svg, o.l);
      f[o.id] = { r: r, p: o.p, o: o };
    });
    return f;
  }
  function robot(svg, s) {
    var g = S('g', { class: 'bot' }, svg);
    S('line', { x1: 0, y1: -9, x2: 0, y2: -15, stroke: '#20252d', 'stroke-width': 2 }, g);
    S('circle', { cx: 0, cy: -16, r: 2.4, fill: '#d0801f' }, g);
    S('circle', { cx: 0, cy: 0, r: s || 10, class: 'b' }, g);
    S('circle', { cx: -3.4, cy: -1.5, r: 2, class: 'e' }, g);
    S('circle', { cx: 3.4, cy: -1.5, r: 2, class: 'e' }, g);
    return g;
  }
  function put(g, x, y, sc) { g.setAttribute('transform', 'translate(' + x.toFixed(1) + ',' + y.toFixed(1) + ')' + (sc ? ' scale(' + sc + ')' : '')); }
  function along(pts, k) {
    var L = [], tot = 0;
    for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
    if (tot === 0) return pts[0];
    var s = clamp(k) * tot;
    for (i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) { var q = L[i] ? s / L[i] : 1; return [lerp(pts[i][0], pts[i + 1][0], clamp(q)), lerp(pts[i][1], pts[i + 1][1], clamp(q))]; } s -= L[i]; }
    return pts[pts.length - 1];
  }
  function polyD(pts) { return pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' '); }
  function rng(seed) { var s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  /* ================= Figure 1: one bit at the end ================= */
  (function () {
    var fig = document.getElementById('bt'); if (!fig) return;
    var L = ZH ? { key: '8 条 rollout · GRPO 优势 = (R − 均值) / 标准差', ms: '里程碑', st: '普通步骤',
      n1: '有三条 rollout 完成了里程碑，却和一事无成的 rollout 一样得到 <b>−0.58</b>。',
      n2: '没有一条成功：均值为 0，所有优势都是 <b>0.00</b>，这个任务对梯度毫无贡献。GRPO 训练初期，几乎所有样本都是这样。' }
      : { key: '8 rollouts of one task · GRPO advantage = (R − mean) / std', ms: 'milestone', st: 'other step',
      n1: 'Three runs completed a milestone and still get <b>−0.58</b>, exactly what the runs that achieved nothing get.',
      n2: 'No run succeeds: the mean is 0, every advantage is <b>0.00</b>, and the task adds nothing to the gradient. Early in GRPO training, nearly every sample looks like this.' };
    // Paper Figure 8a: failed trajectory, five shown steps, GRPO credit −2.50 on each
    var STEPS = [['S0', 'go to toilet', 0, 'toilet'], ['S3', 'put soapbar', 1, 'toilet'], ['S4', 'go to counter', 1, 'counter'], ['S5', 'go to counter', 0, 'counter'], ['S7', 'go to holder', 0, 'holder']];
    // Illustrative groups of eight: step pattern (m = milestone) and outcome
    var G = [
      [['xmxmx', 1], ['xxmxm', 1], ['xmxxx', 0], ['xmxmx', 0], ['xxxmx', 0], ['xxxxx', 0], ['xxxxx', 0], ['xxxx', 0]],
      [['xmxxx', 0], ['xxxxx', 0], ['xxxxx', 0], ['xxmxx', 0], ['xxxxx', 0], ['xxxx', 0], ['xxxxx', 0], ['xxxxx', 0]]];
    function advs(g) { var R = g.map(function (x) { return x[1]; }), m = R.reduce(function (a, b) { return a + b; }, 0) / R.length, v = 0; R.forEach(function (r) { v += (r - m) * (r - m); }); var sd = Math.sqrt(v / R.length); return R.map(function (r) { return sd ? (r - m) / sd : 0; }); }
    var PHs = [0, 9000, 17000];
    var svg, f, bot, soap, rows = [], lanes = [], ghosts = [], note, curG = -1, START = [200, 150];
    var ST = ['toilet', 'sink', 'counter', 'holder', 'garbage', 'cabinet'];
    player(fig, {
      PH: PHs, END: 24500, q: 'f1t',
      build: function () {
        svg = document.getElementById('bt-room');
        f = room(svg, 400, 300, [
          { id: 'toilet', x: 28, y: 28, w: 74, h: 50, l: 'toilet 1', p: [65, 98] },
          { id: 'sink', x: 150, y: 24, w: 86, h: 44, l: 'sinkbasin 1', p: [193, 88] },
          { id: 'counter', x: 268, y: 24, w: 104, h: 52, l: 'countertop 1', p: [320, 96] },
          { id: 'holder', x: 300, y: 140, w: 72, h: 36, l: 'holder 1', p: [278, 158] },
          { id: 'garbage', x: 28, y: 214, w: 96, h: 40, l: 'garbagecan 1', p: [76, 198] },
          { id: 'cabinet', x: 166, y: 236, w: 92, h: 40, l: 'cabinet 1', p: [212, 220] }]);
        soap = S('rect', { x: 78, y: 22, width: 20, height: 11, rx: 5, fill: '#c9e3f6', stroke: '#2f6fb0', 'stroke-width': 1.5, opacity: 0 }, svg);
        for (var i = 0; i < 8; i++) ghosts.push(S('circle', { r: 5.5, class: 'ghost', fill: '#9aa3ae', opacity: 0 }, svg));
        bot = robot(svg);
        var tape = document.getElementById('bt-tape');
        STEPS.forEach(function (s) {
          var li = el('li', '', '<span class="chip' + (s[2] ? ' m' : '') + '">' + s[0] + '</span><span><span class="act">' + s[1] + '</span>' + (s[2] ? '<span class="ok-m">✓</span>' : '') + '</span><em class="adv neg">−2.50</em>', tape);
          rows.push({ li: li, adv: li.querySelector('.adv') });
        });
        var grp = document.getElementById('bt-grp');
        el('p', 'k', L.key, grp);
        el('p', 'grp-key', '<span><i class="m"></i>' + L.ms + '</span><span><i></i>' + L.st + '</span>', grp);
        var box = el('div', 'lanes8', '', grp);
        for (i = 0; i < 8; i++) {
          var ln = el('div', 'ln', '<span class="lid">#' + (i + 1) + '</span><span class="dots"></span><span class="o"></span><span class="r"></span><em class="adv"></em>', box);
          var dots = ln.querySelector('.dots'), ds = [];
          for (var j = 0; j < 5; j++) ds.push(el('i', '', '', dots));
          lanes.push({ e: ln, ds: ds, o: ln.querySelector('.o'), r: ln.querySelector('.r'), a: ln.querySelector('.adv') });
        }
        note = el('p', 'grp-note', '', grp);
      },
      hook: function (t, ph) {
        // stage 1: the walk
        var pos = START, T0 = 600, STEP = 1100;
        var pts = [START].concat(STEPS.map(function (s) { return f[s[3]].p; }));
        for (var i = 0; i < STEPS.length; i++) {
          var a = T0 + i * STEP;
          if (t >= a) { var k = ease(win(t, a, a + 700)); pos = [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; }
          rows[i].li.classList.toggle('on', t >= a);
          rows[i].li.classList.toggle('cur', t >= a && t < a + STEP && ph === 0);
          rows[i].adv.classList.toggle('on', t >= 7400 + i * 180);
        }
        if (i === STEPS.length && t >= T0 + 3 * STEP && t < T0 + 3 * STEP + 700) pos = [pos[0] + Math.sin((t - T0 - 3 * STEP) / 40) * 3, pos[1]];
        put(bot, pos[0], pos[1]);
        bot.style.opacity = ph === 0 ? 1 : 0;
        soap.setAttribute('opacity', ph === 0 ? soft(win(t, T0 + STEP + 400, T0 + STEP + 800)) : 0);
        f.toilet.r.classList.toggle('hit', ph === 0 && t >= T0 + STEP + 600);
        f.counter.r.classList.toggle('hit', ph === 0 && t >= T0 + 2 * STEP + 700);
        // stages 2-3: groups of eight
        var g = ph === 0 ? -1 : ph - 1;
        if (g !== curG) {
          curG = g;
          if (g >= 0) {
            var A = advs(G[g]);
            lanes.forEach(function (ln, i) {
              var d = G[g][i], pat = d[0], hasM = pat.indexOf('m') >= 0;
              ln.ds.forEach(function (x, j) { x.className = j < pat.length ? (pat[j] === 'm' ? 'm' : '') : 'gone'; x.style.display = j < pat.length ? '' : 'none'; });
              ln.o.textContent = d[1] ? '✓' : '✗'; ln.o.className = 'o ' + (d[1] ? 'y' : 'n');
              ln.r.textContent = 'R=' + d[1];
              ln.a.textContent = sgn(A[i]); ln.a.className = 'adv ' + (A[i] > 0 ? 'pos' : A[i] < 0 ? 'neg' : 'zero');
              ln.e.classList.toggle('part', hasM && !d[1]);
            });
            note.innerHTML = g === 0 ? L.n1 : L.n2;
          }
        }
        if (g >= 0) {
          var t0 = PHs[ph];
          lanes.forEach(function (ln, i) {
            ln.ds.forEach(function (x, j) { x.classList.toggle('on', t >= t0 + 300 + i * 140 + j * 110); });
            ln.o.classList.toggle('on', t >= t0 + 2400 + i * 60);
            ln.r.classList.toggle('on', t >= t0 + 3000);
            ln.a.classList.toggle('on', t >= t0 + 3800 + i * 60);
          });
          fig.classList.toggle('hl-part', g === 0 && t >= t0 + 5000);
          note.classList.toggle('on', t >= t0 + (g === 0 ? 5000 : 4600));
          var paths = G[g];
          ghosts.forEach(function (c, i) {
            var r = rng(31 + i * 7 + g * 101), p = [[START[0] + (r() - .5) * 30, START[1] + (r() - .5) * 30]];
            for (var j = 0; j < 3; j++) p.push(f[ST[Math.floor(r() * ST.length)]].p.map(function (v) { return v + (r() - .5) * 18; }));
            var q = along(p, ease(win(t, t0 + 300 + i * 140, t0 + 2400 + i * 60)));
            c.setAttribute('cx', q[0].toFixed(1)); c.setAttribute('cy', q[1].toFixed(1));
            c.setAttribute('opacity', '1');
            var done = t >= t0 + 2400 + i * 60;
            c.setAttribute('fill', !done ? '#9aa3ae' : paths[i][1] ? '#3f8a4c' : paths[i][0].indexOf('m') >= 0 ? '#e39a2b' : '#c4553f');
          });
        } else {
          ghosts.forEach(function (c) { c.setAttribute('opacity', '0'); });
          fig.classList.remove('hl-part');
        }
      }
    });
  })();

  /* ================= Figure 2: BEACON on the paper's Figure 1 example ================= */
  (function () {
    var fig = document.getElementById('ms'); if (!fig) return;
    var G = 0.95;
    // Illustrative steps; segment ends and milestone names follow the paper's Figure 1
    var STEPS = [['go to desk 1', 'desk'], ['open drawer 1', 'desk'], ['close drawer 1', 'desk'], ['go to cabinet 2', 'cab2'],
      ['open cabinet 2', 'cab2'], ['go to cabinet 1', 'cab1'], ['go to cabinet 2', 'cab2'], ['take blue key from cabinet 2', 'cab2'],
      ['go to storage room door', 'door'], ['unlock door with blue key', 'door'], ['open door', 'door']];
    var SEG = [[0, 3], [4, 7], [8, 10]];
    var FL = ZH ? ['M1 · 到达柜子', 'M2 · 拿到钥匙', '门打开，猫出来了 · R = 1', '门始终没打开 · R = 0']
      : ['M1 · go to the cabinet', 'M2 · pick up the key', 'door opens, the cat is out · R = 1', 'the door never opens · R = 0'];
    var GL = ['γ³r', 'γ²r', 'γr', 'r'];
    var LG = ZH ? { say: '第 2 段只和同样到达了 M1 的 rollout（τ1–τ3）比较。τ4 根本没找到柜子，它的失败不会拉低它们的信用。', k: '同一任务的 4 条 rollout · 圆点 = 里程碑' }
      : { say: 'Segment 2 is scored only against runs that also reached M1 (τ1–τ3). τ4 never found the cabinet, so its failure does not drag their credit down.', k: 'Four rollouts of the same task · dots = milestones' };
    var svg, f, bot, key, cat, beacons = [], rows = [], flags = [], strips = [], say;
    var START = [70, 210], T0 = 500, STEP = 650;
    var shaped = STEPS.map(function (s, i) { for (var k = 0; k < SEG.length; k++) if (i >= SEG[k][0] && i <= SEG[k][1]) return { seg: k, g: Math.pow(G, SEG[k][1] - i), e: SEG[k][1] - i }; });
    player(fig, {
      PH: [0, 8500, 15500], END: 23000, q: 'f2t',
      build: function () {
        svg = document.getElementById('ms-room');
        f = room(svg, 400, 260, [
          { id: 'desk', x: 26, y: 26, w: 80, h: 40, l: 'desk 1', p: [66, 86] },
          { id: 'cab1', x: 124, y: 24, w: 70, h: 38, l: 'cabinet 1', p: [159, 82] },
          { id: 'cab2', x: 204, y: 24, w: 70, h: 38, l: 'cabinet 2', p: [239, 82] },
          { id: 'sofa', x: 30, y: 186, w: 110, h: 44, l: 'sofa 1', p: [85, 170] },
          { id: 'door', x: 290, y: 112, w: 12, h: 44, l: '', p: [268, 134] }],
          ['M296 8 L296 112', 'M296 156 L296 252']);
        f.door.r.setAttribute('fill', '#c4553f'); f.door.r.setAttribute('stroke', '#a33a26');
        S('text', { x: 344, y: 40, 'text-anchor': 'middle', class: 'fl' }, svg, 'storage room');
        cat = S('g', {}, svg);
        S('path', { d: 'M-10 6 Q-10 -6 0 -6 Q10 -6 10 6 Z', fill: '#20252d' }, cat);
        S('circle', { cx: 0, cy: -10, r: 7, fill: '#20252d' }, cat);
        S('path', { d: 'M-6 -14 L-5 -21 L-1 -16 Z M6 -14 L5 -21 L1 -16 Z', fill: '#20252d' }, cat);
        S('path', { d: 'M10 4 Q18 2 16 -8', stroke: '#20252d', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round' }, cat);
        key = S('g', { opacity: 0 }, svg);
        S('circle', { cx: 0, cy: 0, r: 5, fill: 'none', stroke: '#2f6fb0', 'stroke-width': 3 }, key);
        S('path', { d: 'M5 0 L16 0 M12 0 L12 5 M15 0 L15 4', stroke: '#2f6fb0', 'stroke-width': 3, 'stroke-linecap': 'round' }, key);
        [[f.cab2.p[0] - 22, f.cab2.p[1] + 4], [f.cab2.p[0] + 24, f.cab2.p[1] + 4], [f.door.p[0] - 4, f.door.p[1] + 34]].forEach(function (p) { beacons.push({ c: S('circle', { cx: p[0], cy: p[1], r: 6, class: 'beacon' }, svg), r: S('circle', { cx: p[0], cy: p[1], r: 6, class: 'ring' }, svg) }); });
        bot = robot(svg);
        var tape = document.getElementById('ms-tape'), side = document.getElementById('ms-grp');
        SEG.forEach(function (sg, k) {
          var box = el('div', 'seg-box s' + k, '', tape);
          for (var i = sg[0]; i <= sg[1]; i++) {
            var r = el('div', 'mrow', '<span class="i">' + (i + 1) + '</span><span class="act">' + STEPS[i][0] + '</span><span class="bar"><b></b></span><span class="g">' + GL[4 - 1 - shaped[i].e] + '</span>', box);
            rows.push({ e: r, b: r.querySelector('.bar b'), g: r.querySelector('.g') });
          }
          flags.push(el('div', 'mflag' + (k === 2 ? ' out' : ''), '<i class="fi"></i><span>' + FL[k] + '</span>', box));
        });
        el('p', 'k', LG.k, side);
        var D = [[[4, 8], 11, 1], [[3, 9], 14, 0], [[6], 14, 0], [[], 12, 0]], TOT = 16;
        D.forEach(function (d, i) {
          var st = el('div', 'strip', '<span>τ' + (i + 1) + '</span><span class="bar"></span><span class="o ' + (d[2] ? 'y' : 'n') + '">' + (d[2] ? '✓' : '✗') + '</span>', side);
          var bar = st.querySelector('.bar'), cuts = [0].concat(d[0]).concat([d[1]]), spans = [];
          for (var j = 1; j < cuts.length; j++) { var s = el('span', 's' + j, '', bar); s.style.left = cuts[j - 1] / TOT * 100 + '%'; s.style.width = (cuts[j] - cuts[j - 1]) / TOT * 100 + '%'; spans.push(s); }
          d[0].forEach(function (m) { el('em', '', '', bar).style.left = m / TOT * 100 + '%'; });
          strips.push({ e: st, spans: spans, reached: d[0].length >= 1 });
        });
        say = el('p', 'grp-say', LG.say, side);
      },
      hook: function (t, ph) {
        var pts = [START].concat(STEPS.map(function (s) { return f[s[1]].p; })), pos = START;
        for (var i = 0; i < STEPS.length; i++) {
          var a = T0 + i * STEP;
          if (t >= a) { var k = ease(win(t, a, a + 450)); pos = [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k)]; }
          rows[i].e.classList.toggle('on', ph > 0 || t >= a);
        }
        put(bot, pos[0], pos[1]);
        var tKey = T0 + 4 * STEP + 300, tTake = T0 + 7 * STEP + 300, tOpen = T0 + 10 * STEP + 400;
        key.setAttribute('opacity', t >= tKey ? 1 : 0);
        var kp = t >= tTake ? [pos[0] + 8, pos[1] - 4] : [280, 44];
        put(key, kp[0], kp[1], .8);
        var failMap = ph === 1 && t >= 12000;
        var catX = failMap ? 340 : lerp(340, 250, ease(win(t, tOpen + 200, tOpen + 1400)));
        put(cat, catX, 150);
        f.door.r.setAttribute('fill', t >= tOpen && !failMap ? '#e7f3e8' : '#c4553f');
        var mT = [T0 + 3 * STEP + 450, T0 + 7 * STEP + 450, T0 + 10 * STEP + 450];
        beacons.forEach(function (b, j) {
          var on = t >= mT[j] && (ph < 2);
          b.c.style.opacity = on ? 1 : 0;
          var p = on ? ((t - mT[j]) % 1400) / 1400 : 0;
          b.r.setAttribute('r', (6 + p * 14).toFixed(1)); b.r.style.opacity = on ? (1 - p).toFixed(2) : 0;
        });
        // flags and shaping bars
        var fail = ph === 1 && t >= 12000;
        flags.forEach(function (fl, j) { fl.classList.toggle('on', ph > 0 || t >= mT[j]); });
        flags[2].classList.toggle('fail', fail);
        flags[2].querySelector('span').textContent = fail ? FL[3] : FL[2];
        rows.forEach(function (r, i) {
          var s = shaped[i], kk = ph === 0 ? 0 : ph === 1 ? ease(win(t, 9000 + i * 160, 9700 + i * 160)) : 1;
          var v = s.g * kk;
          if (s.seg === 2 && ph === 1) v *= 1 - ease(win(t, 12000, 12800));
          if (ph === 2) v = s.g;
          r.b.style.width = (v * 100).toFixed(1) + '%';
          r.g.style.opacity = ph === 0 ? 0 : soft(win(t, 9400 + i * 160, 9800 + i * 160));
          r.g.textContent = (s.seg === 2 && fail && t >= 12400) ? '0' : GL[3 - s.e];
        });
        strips.forEach(function (s, i) {
          var a = soft(win(t, 15800 + i * 250, 16200 + i * 250));
          s.e.style.opacity = (a * (t >= 17600 && !s.reached ? .3 : 1)).toFixed(2);
          if (s.spans[1]) s.spans[1].classList.toggle('glow', t >= 17600 && s.reached);
        });
        say.classList.toggle('on', t >= 17900);
      }
    });
  })();

  /* ================= Figure 3: credit on two real trajectories ================= */
  (function () {
    var fig = document.getElementById('cs'); if (!fig) return;
    // Paper Figure 8: [state, action, milestone, [GRPO, GiGPO, BEACON]]
    var A = [['S0', 'go to toilet', 0, [-2.50, -2.48, -0.92]], ['S3', 'put soapbar', 1, [-2.50, -4.00, 0.51]], ['S4', 'go to counter', 1, [-2.50, -1.28, 0.32]], ['S5', 'go to counter', 0, [-2.50, -1.28, -2.20]], ['S7', 'go to holder', 0, [-2.50, -0.68, -2.20]]];
    var B = [['S1', 'go to sink', 1, [7.50, 5.69, 0.51]], ['S3', 'take soapbar', 1, [7.50, 0.00, 7.80]], ['S4', 'go to holder', 0, [7.50, 8.10, -1.10]], ['S7', 'go to toilet', 1, [7.50, 6.56, 0.32]], ['S11', 'go to counter', 0, [7.50, 8.13, -0.85]]];
    var FLAG = [[], [[0, 1], [1, 2]], [[0, 1], [0, 2], [1, 2]]];
    var SAY = ZH ? ['GRPO 给轨迹中的每一步相同的优势：失败轨迹处处是 −2.50，成功轨迹处处是 +7.50，绕路也不例外。',
      'GiGPO 比较在其他 rollout 中重访同一状态的步骤。失败轨迹里，S3 处的里程碑得到最低信用（−4.00）；成功轨迹里，S4 处的绕路得到最高信用（+8.10）。',
      'BEACON 为失败轨迹的两个里程碑记功（+0.51、+0.32）并惩罚之后的步骤；在成功轨迹中，它给绕路负信用（−1.10）。']
      : ['GRPO gives every step of a trajectory the same advantage: −2.50 throughout the failed run, +7.50 throughout the successful one, detour included.',
      'GiGPO compares steps that revisit the same state in other rollouts. The milestone at S3 gets the lowest credit in the failed run (−4.00), and the detour at S4 the highest in the successful one (+8.10).',
      'BEACON credits the two milestones of the failed run (+0.51 and +0.32) and penalizes the steps after them; in the successful run it is the only method that gives the detour negative credit (−1.10).'];
    var cells = [], sayEl, MAX = 8.6, PH = [0, 6000, 12000];
    player(fig, {
      PH: PH, END: 18000, q: 'f3t',
      build: function () {
        [['cs-a', A], ['cs-b', B]].forEach(function (pair, ri) {
          var box = document.getElementById(pair[0]).querySelector('.cs-steps');
          pair[1].forEach(function (s, ci) {
            var c = el('div', 'cs-c', '<span class="chip' + (s[2] ? ' m' : '') + '">' + s[0] + (s[2] ? ' ✓' : '') + '</span><span class="act">' + s[1] + '</span><div class="cs-plot"><i class="z"></i><b></b><em></em></div>', box);
            cells.push({ c: c, b: c.querySelector('b'), v: c.querySelector('em'), vals: s[3], r: ri, i: ci });
          });
        });
        sayEl = document.getElementById('cs-say');
      },
      hook: function (t, ph) {
        sayEl.textContent = SAY[ph];
        cells.forEach(function (o, j) {
          var prev = ph === 0 ? 0 : o.vals[ph - 1], k = ease(win(t, PH[ph] + 200 + j * 60, PH[ph] + 1000 + j * 60));
          var v = lerp(prev, o.vals[ph], k), h = Math.abs(v) / MAX * 50;
          o.b.className = v >= 0 ? 'pos' : 'neg';
          o.b.style.height = h + '%'; o.b.style.top = (v >= 0 ? 50 - h : 50) + '%';
          o.v.textContent = sgn(v);
          var inside = v >= 0 ? 50 - h - 15 < 0 : 50 + h + 15 > 100;
          o.v.style.top = (v >= 0 ? (inside ? 50 - h + 2 : 50 - h - 15) : (inside ? 50 + h - 15 : 50 + h + 2)) + '%';
          o.v.style.color = inside ? '#fff' : v >= 0 ? '#2f6b39' : '#a33a26';
          o.c.classList.toggle('flag', FLAG[ph].some(function (p) { return p[0] === o.r && p[1] === o.i; }) && t >= PH[ph] + 1400);
        });
      }
    });
  })();

  /* ================= Figure 4: how far to carry the agent ================= */
  (function () {
    var fig = document.getElementById('hd'); if (!fig) return;
    var XP = ['go to countertop 1', 'take soapbar 1 from countertop 1', 'go to garbagecan 1', 'put soapbar 1 in/on garbagecan 1', 'go to sinkbasin 1', 'take soapbar 2 from sinkbasin 1', 'go to garbagecan 1', 'put soapbar 2 in/on garbagecan 1'];
    var STAGE = [{ r: .125, out: [0, 0, 0, 0, 0, 0, 0, 0] }, { r: .875, out: [1, 1, 1, 1, 1, 1, 1, 1] }, { r: .5, out: [1, 0, 1, 1, 0, 0, 1, 0] }];
    var L = ZH ? { p: '成功率 p', inf: '信息量 p(1−p)', d: '引导深度 r = ', n: '回放的专家步数 n = ', v: ['8 条全部失败：所有优势为零。', '8 条全部成功：所有优势为零。', '8 条中 4 条成功：p = 0.5，处于有效区间。'],
      prof: '训练信号随相对深度 Δd 的变化（按各任务的最佳深度对齐）', rel: '相对深度 Δd', fit: '高斯拟合 σ = 0.22，R² = 0.92', win: '训练阶段', tasks: '每个任务有自己的区间（示意）', early: '早期（检查点 0–50）', mid: '中期（50–100）', late: '后期（100–150）' }
      : { p: 'success rate p', inf: 'informativeness p(1−p)', d: 'guidance depth r = ', n: 'expert steps replayed n = ', v: ['All eight fail: every advantage is zero.', 'All eight succeed: every advantage is zero.', 'Four of eight succeed: p = 0.5, in range.'],
      prof: 'Training signal vs. relative depth Δd, aligned at each task’s best depth', rel: 'relative depth Δd', fit: 'Gaussian fit σ = 0.22, R² = 0.92', win: 'training window', tasks: 'Each task has its own band (illustrative)', early: 'early (ckpts 0–50)', mid: 'mid (50–100)', late: 'late (100–150)' };
    var svg, f, bot, done, trails = [], ends = [], xpLis = [], pips = [], gP, gI, ep, ei, verd, dLab, curS = -1, band;
    var START = [200, 140];
    player(fig, {
      PH: [0, 7000, 14000, 21000], END: 29000, q: 'f4t',
      build: function () {
        svg = document.getElementById('hd-room');
        f = room(svg, 400, 270, [
          { id: 'sink', x: 26, y: 26, w: 98, h: 42, l: 'sinkbasin 1', p: [75, 90] },
          { id: 'counter', x: 262, y: 26, w: 112, h: 46, l: 'countertop 1', p: [318, 94] },
          { id: 'garbage', x: 150, y: 212, w: 100, h: 40, l: 'garbagecan 1', p: [200, 194] },
          { id: 'toilet', x: 26, y: 196, w: 76, h: 52, l: 'toilet 1', p: [112, 220] },
          { id: 'cabinet', x: 292, y: 198, w: 82, h: 48, l: 'cabinet 1', p: [282, 184] }]);
        var P = [START, f.counter.p, f.counter.p, f.garbage.p, f.garbage.p, f.sink.p, f.sink.p, f.garbage.p, f.garbage.p];
        this.P = P;
        S('path', { d: polyD([START, f.counter.p, f.garbage.p, f.sink.p, f.garbage.p]), class: 'route xp' }, svg);
        done = S('path', { d: '', class: 'done' }, svg);
        for (var i = 0; i < 8; i++) { trails.push(S('path', { d: '', class: 'trail', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, svg)); ends.push(S('text', { class: 'end', opacity: 0 }, svg)); }
        bot = robot(svg);
        var xp = document.getElementById('hd-xp');
        XP.forEach(function (s) { xpLis.push(el('li', '', s, xp)); });
        var m = document.getElementById('hd-meter');
        dLab = el('p', 'k', '', m);
        var pp = el('div', 'pips', '', m);
        for (i = 0; i < 8; i++) pips.push(el('i', '', '', pp));
        var g1 = el('div', 'gauge', '<span>' + L.p + '</span><i><u style="left:40%;width:20%"></u><b></b></i><em></em>', m);
        var g2 = el('div', 'gauge', '<span>' + L.inf + '</span><i><b></b></i><em></em>', m);
        gP = g1.querySelector('b'); ep = g1.querySelector('em'); gI = g2.querySelector('b'); ei = g2.querySelector('em');
        verd = el('p', 'hd-verdict', '', m);
        // stage 4: the band
        band = document.getElementById('hd-band');
        var grid = el('div', 'hb-grid', '', band), left = el('div', '', '<p class="k">' + L.prof + '</p>', grid), right = el('div', '', '', grid);
        var W = 360, H = 170, ps = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'gs-plot' }, left);
        function X(v) { return 20 + (v + .5) * (W - 40); } function Y(v) { return H - 26 - v * (H - 46); }
        S('line', { x1: 20, x2: W - 20, y1: Y(0), y2: Y(0), class: 'ax' }, ps);
        [-0.4, -0.2, 0, 0.2, 0.4].forEach(function (v) { S('text', { x: X(v), y: H - 10, 'text-anchor': 'middle' }, ps, (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1)); });
        S('rect', { x: X(-.22), y: Y(1.02), width: X(.22) - X(-.22), height: Y(0) - Y(1.02), fill: 'rgba(47,138,87,.08)' }, ps);
        function curve(sd) { var p = []; for (var x = -.5; x <= .5001; x += .01) p.push([X(x), Y(Math.exp(-x * x / (2 * sd * sd)))]); return polyD(p); }
        this.fits = [.198, .206, .231].map(function (sd) { return S('path', { d: curve(sd), fill: 'none', stroke: '#2f8a57', 'stroke-opacity': .35, 'stroke-width': 1.2, 'stroke-dasharray': '3 3' }, ps); });
        this.main = S('path', { d: curve(.22), fill: 'none', stroke: '#2f8a57', 'stroke-width': 3, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, ps);
        this.fitLab = S('text', { x: X(-.49), y: Y(1.0), fill: '#2f8a57', style: 'font-weight:700' }, ps, L.fit);
        S('text', { x: X(0), y: Y(0) - 6, 'text-anchor': 'middle' }, ps, '±σ');
        var tb = el('table', 'hb-tbl', '<tr><th>' + L.win + '</th><th>σ</th><th>R²</th></tr>', right);
        this.tr = [[L.early, '0.198', '0.906'], [L.mid, '0.206', '0.888'], [L.late, '0.231', '0.936']].map(function (r) { return el('tr', '', '<td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td>', tb); });
        var tk = el('div', 'hb-tasks', '<p class="k">' + L.tasks + '</p>', right);
        this.tb = [['Pick', .12], ['Clean', .38], ['Pick Two', .7]].map(function (r) { var row = el('div', 'hb-row', '<span>' + r[0] + '</span><i><b></b></i>', tk); var b = row.querySelector('b'); b.style.left = (r[1] - .12) * 100 + '%'; b.style.width = '24%'; return row; });
        el('div', 'hb-axis', '<span>0</span><span>0.5</span><span>1</span>', tk);
        var self = this; this.anim = function (t) {
          self.main.setAttribute('stroke-dashoffset', (1 - ease(win(t, 21500, 23300))).toFixed(3));
          self.fits.forEach(function (p, i) { p.style.opacity = soft(win(t, 23500 + i * 300, 23900 + i * 300)); });
          self.fitLab.style.opacity = soft(win(t, 23000, 23400));
          self.tr.forEach(function (r, i) { r.style.opacity = soft(win(t, 23500 + i * 300, 23900 + i * 300)); });
          self.tb.forEach(function (r, i) { r.style.opacity = soft(win(t, 25200 + i * 400, 25600 + i * 400)); });
        };
      },
      hook: function (t, ph) {
        var self = this;
        if (ph === 3) { this.anim(t); return; }
        var st = STAGE[ph], t0 = [0, 7000, 14000][ph], n = Math.min(Math.ceil(st.r * 8), 7), P = this.P;
        var grow = ease(win(t, t0 + 400, t0 + 400 + n * 280)), m = grow * n;
        var pre = P.slice(0, Math.floor(m) + 1), fr = m - Math.floor(m);
        if (Math.floor(m) < n) pre.push([lerp(P[Math.floor(m)][0], P[Math.floor(m) + 1][0], fr), lerp(P[Math.floor(m)][1], P[Math.floor(m) + 1][1], fr)]);
        done.setAttribute('d', polyD(pre));
        var bp = pre[pre.length - 1]; put(bot, bp[0], bp[1]);
        xpLis.forEach(function (li, i) { li.classList.toggle('pre', i < Math.round(m)); li.classList.toggle('cut', i === n - 1 && grow >= 1); });
        dLab.textContent = L.d + st.r.toFixed(3).replace(/0+$/, '') + ' · ' + L.n + n;
        if (curS !== ph) {
          curS = ph;
          var from = P[n], goal = f.garbage.p, others = [f.toilet.p, f.cabinet.p, f.sink.p, f.counter.p];
          trails.forEach(function (tr, i) {
            var r = rng(7 + i * 13 + ph * 97), y = st.out[i];
            var mid = [lerp(from[0], 200, .5) + (r() - .5) * 120, lerp(from[1], 140, .5) + (r() - .5) * 80];
            var end = y ? [goal[0] + (r() - .5) * 26, goal[1] - 8 + (r() - .5) * 10] : others[Math.floor(r() * others.length)].map(function (v) { return v + (r() - .5) * 22; });
            tr.setAttribute('d', polyD([from, mid, end]));
            tr.setAttribute('class', 'trail ' + (y ? 'y' : 'n'));
            ends[i].setAttribute('x', end[0].toFixed(1)); ends[i].setAttribute('y', (end[1] + 4).toFixed(1));
            ends[i].textContent = y ? '✓' : '✗'; ends[i].setAttribute('class', 'end ' + (y ? 'y' : 'n'));
            pips[i].textContent = y ? '✓' : '✗'; pips[i].className = y ? 'y' : 'n';
          });
        }
        var k8 = 0;
        trails.forEach(function (tr, i) {
          var a = t0 + 2600 + i * 260, k = ease(win(t, a, a + 900));
          tr.setAttribute('stroke-dashoffset', (1 - k).toFixed(3));
          ends[i].setAttribute('opacity', k >= 1 ? 1 : 0);
          pips[i].classList.toggle('on', k >= 1);
          if (k >= 1) k8++;
        });
        var succ = st.out.reduce(function (a, b) { return a + b; }, 0) / 8, kk = ease(win(t, t0 + 5300, t0 + 6000));
        var p = succ * kk;
        gP.style.width = (p * 100).toFixed(1) + '%'; ep.textContent = kk > 0 ? p.toFixed(2) : '';
        var inf = succ * (1 - succ) * kk; gI.style.width = (inf / .25 * 100).toFixed(1) + '%'; ei.textContent = kk > 0 ? inf.toFixed(2) : '';
        gI.style.background = succ > 0 && succ < 1 ? '#2f8a57' : '#20252d';
        verd.textContent = t >= t0 + 6000 ? L.v[ph] : '';
        verd.className = 'hd-verdict ' + (ph === 2 ? 'ok' : 'bad');
        void self; void k8;
      }
    });
  })();

  /* ================= Figure 6: the learned schedule ================= */
  (function () {
    var fig = document.getElementById('gs'); if (!fig) return;
    // Paper Appendix B / Figure 7 (step-30 spreads read from the plotted curves)
    var SNAP = [{ t: 5, mu: [.98, 1, 1], sd: [.11, .11, .11] }, { t: 30, mu: [.19, .35, .68], sd: [.12, .20, .20] }, { t: 75, mu: [0, 0, 0], sd: [.15, .21, .23] }, { t: 200, mu: [0, 0, 0], sd: [.10, .10, .16] }];
    var ROWS = ZH ? [['短', 'Pick、Look', 4], ['中', 'Clean、Heat、Cool', 7], ['长', 'Pick Two', 12]] : [['Short', 'Pick, Look', 4], ['Medium', 'Clean, Heat, Cool', 7], ['Long', 'Pick Two', 12]];
    var Z = [.35, -.8, 1.1, -.25, .9, -1.2, .55, -.45, 1.5, .15, -1.0, .7];
    var LB = ZH ? { step: '训练步 ', exp: '专家轨迹 · ', st: ' 步', rep: '回放 ' } : { step: 'step ', exp: 'expert trajectory · ', st: ' steps', rep: 'replay ' };
    var PH = [0, 6000, 12000, 18000], rows = [], tEl, ph_;
    var W = 300, H = 92;
    function X(v) { return 10 + v * (W - 20); } function Y(v) { return H - 18 - v / 4.2 * (H - 26); }
    function dens(x, m, s) { return Math.exp(-(x - m) * (x - m) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)); }
    player(fig, {
      PH: PH, END: 24000, q: 'f6t',
      build: function () {
        tEl = document.getElementById('gs-t');
        ph_ = document.getElementById('gs-ph');
        var track = ph_.parentNode;
        [5, 30, 75, 200].forEach(function (v) { var s = el('s', '', String(v), track); s.style.left = v / 200 * 100 + '%'; });
        var box = document.getElementById('gs-rows');
        ROWS.forEach(function (r) {
          var row = el('div', 'gs-row', '<div class="gs-lab"><b>' + r[0] + '</b><small>' + r[1] + '</small><em></em></div>', box);
          var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'gs-plot' }, row);
          S('line', { x1: X(0), x2: X(1), y1: Y(0), y2: Y(0), class: 'ax' }, svg);
          [0, .25, .5, .75, 1].forEach(function (v) { S('text', { x: X(v), y: H - 4, 'text-anchor': 'middle' }, svg, v.toFixed(v % .5 ? 2 : 1)); });
          var cv = S('path', { d: '', class: 'cv' }, svg), dr = S('circle', { r: 4.5, class: 'dr', opacity: 0 }, svg);
          var right = el('div', '', '', row), cells = [];
          var xb = el('div', 'gs-xp', '', right);
          for (var i = 0; i < r[2]; i++) cells.push(el('i', '', '', xb));
          var cap = el('p', 'gs-cap', '', right);
          rows.push({ em: row.querySelector('em'), cv: cv, dr: dr, cells: cells, cap: cap, L: r[2] });
        });
      },
      hook: function (t, ph) {
        var k = ease(win(t, PH[ph], PH[ph] + 1000)), A = SNAP[Math.max(0, ph - 1)], B = SNAP[ph];
        if (ph === 0) A = B;
        var step = Math.round(lerp(A.t, B.t, k));
        tEl.textContent = LB.step + step;
        ph_.style.left = (lerp(A.t, B.t, k) / 200 * 100).toFixed(2) + '%';
        rows.forEach(function (r, i) {
          var mu = lerp(A.mu[i], B.mu[i], k), sd = lerp(A.sd[i], B.sd[i], k);
          r.em.textContent = 'μ ' + mu.toFixed(2) + ' · σ ' + sd.toFixed(2);
          var p = [[X(0), Y(0)]];
          for (var x = 0; x <= 1.0001; x += .01) p.push([X(x), Y(Math.min(4.2, dens(x, mu, sd)))]);
          p.push([X(1), Y(0)]);
          r.cv.setAttribute('d', polyD(p) + ' Z');
          // draws: three per phase
          var j = -1;
          for (var q = 0; q < 3; q++) if (t >= PH[ph] + 1300 + q * 1500) j = q;
          if (j < 0) { r.dr.setAttribute('opacity', 0); r.cells.forEach(function (c) { c.className = ''; }); r.cap.textContent = LB.exp + r.L + LB.st; return; }
          var tz = PH[ph] + 1300 + j * 1500, z = Z[(ph * 3 + j + i * 5) % Z.length], rr = clamp(mu + sd * z);
          var fall = ease(win(t, tz, tz + 600));
          r.dr.setAttribute('cx', X(rr).toFixed(1)); r.dr.setAttribute('cy', lerp(Y(Math.min(4.2, dens(rr, mu, sd))), Y(0), fall).toFixed(1));
          r.dr.setAttribute('opacity', 1);
          var n = Math.min(Math.ceil(rr * r.L), r.L - 1), fillK = win(t, tz + 500, tz + 900);
          r.cells.forEach(function (c, ci) { c.className = ci < Math.round(n * fillK) ? 'pre' : (ci === n && fillK >= 1 ? 'go' : ''); });
          r.cap.textContent = 'r = ' + rr.toFixed(2) + ' → ' + LB.rep + n + ' / ' + r.L;
        });
      }
    });
  })();

  /* ================= Figure 7: VALVE, two ways to disagree ================= */
  (function () {
    var fig = document.getElementById('vv'); if (!fig) return;
    var BETA = 10;
    // Paper Figure 1: routes and next-action probabilities. Gate inputs: A_OPD from those probabilities, A_RL illustrative.
    var LANES = [
      { ttl: ZH ? '合理的替代' : 'A valid alternative', tag: ZH ? '仍然成功' : 'still succeeds', tc: 'alt', res: 1, dv: 0,
        tea: ['select black', 'select size 10', 'buy'], stu: ['select size 10', 'select black', 'buy'], clicks: [['s', '10'], ['c', 'black'], ['b']],
        dt: [['select black', .65], ['select size 10', .35]], ds: [['select black', .40], ['select size 10', .60]], tok: 'size 10', pT: .35, pS: .60, arl: .30 },
      { ttl: ZH ? '违反约束' : 'A constraint violation', tag: ZH ? '失败' : 'fails', tc: 'err', res: 0, dv: 1,
        tea: ['select black', 'select size 10', 'buy'], stu: ['select size 10', 'select size 9', 'buy'], clicks: [['s', '10'], ['s', '9'], ['b']],
        dt: [['select size 10', .90], ['select size 9', .10]], ds: [['select size 10', .55], ['select size 9', .45]], tok: 'size 9', pT: .10, pS: .45, arl: -.30 }];
    var L = ZH ? { tea: '教师', stu: '学生', nt: '分歧处的下一动作', color: '颜色', size: '尺码', buy: '立即购买', ts: '教师支持 A<sup>OPD</sup>', cr: '评论家 A<sup>RL</sup>', mm: '一致性 M', weak: '减弱 OPD：保留自己的路线', strong: '增强 OPD：拉回尺码 10', cap: '（截断到 |A<sup>RL</sup>|）',
      auc: '局部统计量区分不了两类分歧', ent: '学生熵', kl: '师生 KL', ms: '多解分歧', cf: '冲突分歧', sh: '占全部动作步的比例', ag: '一致', gp: '教师动作减学生动作的价值差（百分点）', sb: '学生更好', tb: '教师更好' }
      : { tea: 'Teacher', stu: 'Student', nt: 'next action at the disagreement', color: 'Color', size: 'Size', buy: 'Buy now', ts: 'teacher support A<sup>OPD</sup>', cr: 'critic A<sup>RL</sup>', mm: 'consistency M', weak: 'weaker OPD: keeps its own route', strong: 'stronger OPD: pulled back to size 10', cap: '(capped at |A<sup>RL</sup>|)',
      auc: 'Local statistics barely separate the two', ent: 'student entropy', kl: 'teacher–student KL', ms: 'multi-solution', cf: 'conflict', sh: 'Share of all action steps', ag: 'agreement', gp: 'Teacher − student action value (points)', sb: 'student better', tb: 'teacher better' };
    var lanes = [], stats = {};
    function shoe() { return '<svg viewBox="0 0 76 52" aria-hidden="true"><path d="M6 34 L10 18 Q14 14 20 18 L30 26 Q40 30 54 30 Q68 31 70 38 L70 42 L6 42 Z" fill="#20252d"/><path d="M6 42 L70 42 L70 46 Q38 48 6 46 Z" fill="#e8e4da"/><path d="M22 22 L28 26 M26 20 L32 25" stroke="#fff" stroke-width="1.6"/></svg>'; }
    function valveSVG() { return '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="2" y="40" width="60" height="12" rx="3" fill="#e6e4dc"/><rect class="flow" x="2" y="43" width="60" height="6" rx="3" fill="#7a4fb0" opacity=".2"/><rect x="29" y="26" width="6" height="16" fill="#9aa3ae"/><g class="vw"><circle cx="32" cy="18" r="13" fill="none" stroke="#20252d" stroke-width="3"/><path d="M32 5 L32 31 M19 18 L45 18 M23 9 L41 27 M41 9 L23 27" stroke="#20252d" stroke-width="2"/><circle cx="32" cy="18" r="3.5" fill="#20252d"/></g></svg>'; }
    player(fig, {
      PH: [0, 9000, 16000], END: 25000, q: 'f7t',
      build: function () {
        var box = document.getElementById('vv-lanes');
        LANES.forEach(function (d, li) {
          var v = el('div', 'vl', '', box);
          el('div', 'vl-h', '<b>' + d.ttl + '</b><span class="tag ' + d.tc + '">' + d.tag + '</span>', v);
          var shop = el('div', 'shop', shoe(), v), opts = el('div', '', '', shop);
          var oc = el('div', 'opt', '<span>' + L.color + '</span>', opts), os = el('div', 'opt', '<span>' + L.size + '</span>', opts), ob = el('div', 'opt', '<span></span>', opts);
          var sw = {}; [['black', '#20252d'], ['white', '#f4f4f4'], ['red', '#c4553f']].forEach(function (c) { var i = el('i', 'sw', '', oc); i.style.background = c[1]; sw[c[0]] = i; });
          var sz = {}; ['8', '9', '10', '11'].forEach(function (s) { sz[s] = el('i', '', s, os); });
          var buy = el('i', 'buy', L.buy, ob);
          function route(lab, acts, cls) { var r = el('div', 'route', '<span>' + lab + '</span>', v), cs = acts.map(function (a, i) { return el('code', i === d.dv && cls ? cls : '', a, r); }); return { r: r, cs: cs }; }
          var rt = route(L.tea, d.tea, ''), rs = route(L.stu, d.stu, d.res ? 'dv' : 'bad');
          var res = el('span', 'res ' + (d.res ? 'y' : 'n'), d.res ? '✓' : '✗', rs.r);
          var dist = el('div', 'dist', '', v);
          [[L.tea, d.dt, ''], [L.stu, d.ds, ' s']].forEach(function (g) {
            var c = el('div', '', '<p class="k">' + g[0] + ' · ' + L.nt + '</p>', dist);
            g[1].forEach(function (x) { el('div', 'dr' + g[2], '<span>' + x[0].replace('select ', '') + '</span><i><b style="width:' + x[1] * 100 + '%"></b></i><em>' + Math.round(x[1] * 100) + '%</em>', c); });
          });
          var gate = el('div', 'gate', '', v), gl = el('div', '', '', gate);
          var raw = Math.log(d.pT / d.pS), cap = Math.sign(raw) * Math.min(Math.abs(raw), Math.abs(d.arl)), M = d.arl * cap, g = 1 / (1 + Math.exp(-BETA * M));
          function grow(cls, lab) { var r = el('div', 'gr ' + cls, '<span>' + lab + '</span><i><b></b></i><em></em>', gl); return { r: r, b: r.querySelector('b'), e: r.querySelector('em') }; }
          var gt = grow('t', L.ts + ' · <code>' + d.tok + '</code>'), gc = grow('c', L.cr), gm = grow('m', L.mm);
          var vb = el('div', 'valve', valveSVG() + '<p></p><small>' + (g < .5 ? L.weak : L.strong) + '</small>', gate);
          lanes.push({ d: d, sw: sw, sz: sz, buy: buy, rt: rt, rs: rs, res: res, dist: dist, gate: gate, gt: gt, gc: gc, gm: gm, vb: vb, raw: raw, cap: cap, M: M, g: g, t0: li * 300 });
        });
        // stage 2 cards
        var st = document.getElementById('vv-stats');
        var c1 = el('div', 'vs-card auc', '<p class="k">' + L.auc + '</p>', st);
        [[L.ent, '0.63', .55], [L.kl, '0.69', .75]].forEach(function (r, i) {
          var W = 220, H = 70, sv = S('svg', { viewBox: '0 0 ' + W + ' ' + H }, c1);
          function cur(m) { var p = []; for (var x = 0; x <= 1.0001; x += .02) p.push([10 + x * (W - 20), H - 14 - 40 * Math.exp(-(x - m) * (x - m) / .03)]); return polyD(p); }
          S('line', { x1: 10, x2: W - 10, y1: H - 14, y2: H - 14, class: 'ax', stroke: '#c9ced6' }, sv);
          var a = S('path', { d: cur(.45), fill: 'none', stroke: '#2f8a57', 'stroke-width': 2, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, sv);
          var b = S('path', { d: cur(.45 + r[2] * .12), fill: 'none', stroke: '#c4553f', 'stroke-width': 2, pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': 1 }, sv);
          S('text', { x: 10, y: H - 2 }, sv, r[0]);
          var tx = S('text', { x: W - 10, y: 14, 'text-anchor': 'end', style: 'font-weight:700;fill:#20252d' }, sv, 'AUC ' + r[1]);
          stats['a' + i] = [a, b, tx];
        });
        el('p', 'skey', '<span><i style="background:#2f8a57"></i>' + L.ms + '</span> &nbsp; <span><i style="background:#c4553f"></i>' + L.cf + '</span>', c1);
        var c2 = el('div', 'vs-card', '<p class="k">' + L.sh + '</p>', st);
        var sh = el('div', 'share', '', c2);
        stats.sh = [['a', 64.73], ['m', 25.42], ['c', 9.85]].map(function (x) { var b = el('b', x[0], x[1] >= 20 ? x[1] + '%' : '', sh); b.dataset.v = x[1]; return b; });
        el('p', 'skey', '<i style="background:#b9c0ca"></i>' + L.ag + ' 64.73%<br><i style="background:#2f8a57"></i>' + L.ms + ' 25.42%<br><i style="background:#c4553f"></i>' + L.cf + ' 9.85%', c2);
        var c3 = el('div', 'vs-card gap', '<p class="k">' + L.gp + '</p>', st);
        stats.gp = [[L.ms, -7.65, '#2f8a57'], [L.cf, 7.01, '#c4553f']].map(function (x) {
          var r = el('div', 'gr2', '<span>' + x[0] + '</span><i><b></b><em></em></i>', c3), b = r.querySelector('b'), e = r.querySelector('em');
          b.style.background = x[2]; return { b: b, e: e, v: x[1] };
        });
        el('div', 'gap-ax', '<span>← ' + L.sb + '</span><span>' + L.tb + ' →</span>', c3);
      },
      hook: function (t, ph) {
        lanes.forEach(function (o) {
          var d = o.d, a0 = 700 + o.t0, step = 1000, tt = ph === 0 ? t : 99999;
          // reset and replay clicks
          for (var k in o.sw) o.sw[k].classList.remove('pick');
          for (k in o.sz) o.sz[k].classList.remove('pick', 'bad');
          o.buy.classList.remove('pick');
          d.clicks.forEach(function (c, i) {
            if (tt < a0 + i * step) return;
            if (c[0] === 'c') o.sw[c[1]].classList.add('pick');
            if (c[0] === 's') { for (var q in o.sz) o.sz[q].classList.remove('pick', 'bad'); o.sz[c[1]].classList.add('pick'); if (c[1] === '9') o.sz[c[1]].classList.add('bad'); }
            if (c[0] === 'b') o.buy.classList.add('pick');
          });
          o.rt.cs.forEach(function (c) { c.classList.toggle('on', tt >= 400); });
          o.rs.cs.forEach(function (c, i) { c.classList.toggle('on', tt >= a0 + i * step); });
          o.res.classList.toggle('on', tt >= a0 + 3 * step - 300);
          o.dist.classList.toggle('on', ph === 0 && t >= 4300);
          // gate (stage 3)
          var on = ph === 2, g0 = 16000;
          o.gate.classList.toggle('on', on && t >= g0 + 400);
          var kt = ease(win(t, g0 + 700, g0 + 1300)), kc = ease(win(t, g0 + 2300, g0 + 2900)), kcap = ease(win(t, g0 + 1700, g0 + 2200)), km = ease(win(t, g0 + 3300, g0 + 3900)), kg = ease(win(t, g0 + 4300, g0 + 5600));
          function setBar(r, v, sc, k) { var w = Math.min(1, Math.abs(v) / sc) * 50 * k; r.b.style.width = w + '%'; r.b.style.left = (v >= 0 ? 50 : 50 - w) + '%'; r.e.textContent = k > 0 ? sgn(v * (k >= 1 ? 1 : k)) : ''; }
          setBar(o.gt, lerp(o.raw, o.cap, kcap), 1.6, kt);
          setBar(o.gc, d.arl, 1.6, kc);
          setBar(o.gm, o.M, .12, km);
          var g = lerp(.5, o.g, kg);
          o.vb.querySelector('.vw').style.transform = 'rotate(' + ((g - .5) * 540).toFixed(1) + 'deg)';
          o.vb.querySelector('.flow').setAttribute('opacity', (.08 + .9 * g * (km > 0 ? 1 : .3)).toFixed(2));
          o.vb.querySelector('p').textContent = km > 0 ? 'g = ' + g.toFixed(2) : 'g';
          o.vb.querySelector('small').style.opacity = kg >= 1 ? 1 : 0;
        });
        if (ph === 1) {
          var t1 = 9000;
          [0, 1].forEach(function (i) { var s = stats['a' + i], k = ease(win(t, t1 + 300 + i * 500, t1 + 1300 + i * 500)); s[0].setAttribute('stroke-dashoffset', 1 - k); s[1].setAttribute('stroke-dashoffset', 1 - k); s[2].style.opacity = soft(win(t, t1 + 1400 + i * 500, t1 + 1800 + i * 500)); });
          stats.sh.forEach(function (b, i) { b.style.width = (+b.dataset.v * ease(win(t, t1 + 2200 + i * 300, t1 + 2900 + i * 300))).toFixed(2) + '%'; });
          stats.gp.forEach(function (g, i) {
            var k = ease(win(t, t1 + 3800 + i * 500, t1 + 4500 + i * 500)), w = Math.abs(g.v) / 10 * 50 * k;
            g.b.style.width = w + '%'; g.b.style.left = (g.v > 0 ? 50 : 50 - w) + '%';
            g.e.textContent = k > 0 ? sgn(g.v * k) : '';
            g.e.style.left = g.v > 0 ? (50 + w + 2) + '%' : ''; g.e.style.right = g.v > 0 ? '' : (50 + w + 2) + '%';
          });
        }
      }
    });
  })();

  /* ================= Figure 8: three WebShop routes ================= */
  (function () {
    var fig = document.getElementById('ws'); if (!fig) return;
    var LO = 0.004;
    // Paper Figure 6: [action, tag, page, target, [VALVE, GRPO, OPD]] (LO marks “<.01”)
    var R = [
      [['search[women’s tops …]', '', 'search', 'q0', [.97, .99, .99]], ['click[b097rk2b2q]', 'item', 'results', 'b097rk2b2q', [.80, .68, .63]], ['click[b3-black]', 'colour', 'item', 'b3-black', [.91, .92, .91]], ['click[small]', 'size', 'item', 'small', [.96, .97, .96]], ['click[buy now]', '', 'item', 'buy', [.95, .10, LO]]],
      [['search[…]', 'reformulated', 'search', 'q1', [.38, .03, .03]], ['click[b094q7b3ss]', 'alt item', 'results', 'b094q7b3ss', [.79, .64, .70]], ['click[a01#black]', 'alt colour', 'item2', 'a01#black', [.87, .09, .15]], ['click[small]', 'size', 'item2', 'small', [.95, .97, .96]], ['click[buy now]', '', 'item2', 'buy', [.94, .37, .59]]],
      [['search[women’s tops …]', '', 'search', 'q0', [.97, .99, .99]], ['click[b09s3bn15c]', '× wrong', 'results', 'b09s3bn15c', [LO, LO, LO]], ['click[back to search]', '↺', 'item3', 'back', [.05, .08, .07]], ['click[b097rk2b2q]', '✓ fixed', 'results', 'b097rk2b2q', [.69, .54, .59]], ['click[b3-black], click[small]', '', 'item', 'b3-black small', [.91, .92, .90]], ['click[buy now]', '', 'item', 'buy', [.95, .21, .01]]]];
    var LB = ZH ? { act: '动作', p: 'VALVE · GRPO · OPD', q1: '改写后的查询', back: '返回搜索', buy: '立即购买', size: '尺码', col: '颜色', res: '搜索结果', bought: '✓ 已购买' }
      : { act: 'Step / action', p: 'VALVE · GRPO · OPD', q1: 'reformulated query', back: '< Back to search', buy: 'Buy now', size: 'size', col: 'colour', res: 'Search results', bought: '✓ purchased' };
    var br, url, body, list, rowsByR = [], cur = '', PH = [0, 9000, 18000];
    function page(kind, target, hit, bad) {
      var h = '', H = function (id, txt, cls) { return '<span class="btn' + (cls ? ' ' + cls : '') + (hit && target.split(' ').indexOf(id) >= 0 ? ' hit' + (bad ? ' bad' : '') : '') + '">' + txt + '</span>'; };
      if (kind === 'search') h = '<div class="sbox">' + (target === 'q1' ? '<i>' + LB.q1 + ' …</i>' : 'women’s tops …') + '</div>' + H('q0 q1', 'Search');
      if (kind === 'results') {
        h = '<p class="lbl">' + LB.res + '</p>' + [['b097rk2b2q', 'Loose-fit top', ''], ['b094q7b3ss', 'Loose-fit top', 'alt'], ['b09s3bn15c', 'Fitted top', 'w']].map(function (r) {
          return '<div class="res ' + r[2] + (hit && target === r[0] ? ' hit' + (bad ? ' bad' : '') : '') + '"><i></i><span><b>' + r[0].toUpperCase() + '</b><small>' + r[1] + '</small></span></div>'; }).join('');
      }
      if (kind === 'item' || kind === 'item2') h = '<p class="lbl">' + (kind === 'item' ? 'B097RK2B2Q' : 'B094Q7B3SS') + ' · Loose-fit top</p><p class="lbl">' + LB.col + '</p>' + H(kind === 'item' ? 'b3-black' : 'a01#black', kind === 'item' ? 'b3-black' : 'a01#black') + '<span class="btn">white</span><p class="lbl">' + LB.size + '</p>' + H('small', 'small') + '<span class="btn">medium</span><span class="btn">large</span><p style="margin-top:8px">' + H('buy', LB.buy, 'buy') + '</p>';
      if (kind === 'item3') h = '<p class="lbl">B09S3BN15C · Fitted top</p>' + H('back', LB.back) + '<p class="lbl">' + LB.size + '</p><span class="btn">small</span><span class="btn">medium</span>';
      return h;
    }
    function pv(v) { return v === LO ? '<.01' : v.toFixed(2).replace(/^0/, ''); }
    player(fig, {
      PH: PH, END: 27000, q: 'f8t',
      build: function () {
        br = document.getElementById('ws-br');
        br.innerHTML = '<div class="br-bar"><i></i><i></i><i></i><span>webshop / </span></div><div class="br-body"></div>';
        url = br.querySelector('.br-bar span'); body = br.querySelector('.br-body');
        list = document.getElementById('ws-steps');
        el('div', 'ws-head', '<span>' + LB.act + '</span><span><span>VALVE</span><span>GRPO</span><span>OPD</span></span>', list);
        R.forEach(function (route, ri) {
          var rs = [];
          route.forEach(function (s) {
            var tagCls = /wrong/.test(s[1]) ? 'bad' : /fixed/.test(s[1]) ? 'fix' : '';
            var row = el('div', 'ws-row', '<div class="a"><code>' + s[0] + '</code>' + (s[1] ? '<small class="' + tagCls + '">' + s[1] + '</small>' : '') + '</div><div class="pb3"></div>', list);
            var pb = row.querySelector('.pb3'), bars = [];
            ['v', 'g', 'o'].forEach(function (c, j) { var d = el('div', c + (s[4][j] < .05 ? ' low' : ''), '<span>' + ['VALVE', 'GRPO', 'OPD'][j] + '</span><i><b></b></i><em>' + pv(s[4][j]) + '</em>', pb); bars.push(d.querySelector('b')); });
            row.style.display = 'none';
            rs.push({ row: row, bars: bars, s: s });
          });
          rowsByR.push(rs);
        });
      },
      hook: function (t, ph) {
        var t0 = PH[ph], STEP = 1300, curI = -1;
        rowsByR.forEach(function (rs, ri) {
          rs.forEach(function (o, i) {
            o.row.style.display = ri === ph ? '' : 'none';
            if (ri !== ph) return;
            var a = t0 + 500 + i * STEP;
            o.row.classList.toggle('on', t >= a);
            if (t >= a) curI = i;
            o.bars.forEach(function (b, j) { b.style.width = (o.s[4][j] * 100 * ease(win(t, a + 200 + j * 120, a + 900 + j * 120))).toFixed(1) + '%'; });
          });
        });
        var rs = rowsByR[ph];
        rs.forEach(function (o, i) { o.row.classList.toggle('cur', i === curI); });
        var key, last = rs.length - 1;
        if (curI < 0) key = 'blank';
        else if (curI === last && t >= t0 + 500 + last * STEP + 900) key = 'done';
        else { var s = rs[curI].s, hit = t >= t0 + 500 + curI * STEP + 450; key = s[2] + '|' + s[3] + '|' + hit + '|' + (/wrong/.test(s[1])); }
        if (key !== cur) {
          cur = key;
          if (key === 'blank') { body.innerHTML = page('search', 'q' + (ph === 1 ? 1 : 0), false); url.textContent = 'webshop / search'; }
          else if (key === 'done') { body.innerHTML = '<p class="done">' + LB.bought + '</p>'; url.textContent = 'webshop / done'; }
          else { var p = key.split('|'); body.innerHTML = page(p[0], p[1], p[2] === 'true', p[3] === 'true'); url.textContent = 'webshop / ' + (p[0] === 'search' ? 'search' : p[0] === 'results' ? 'results' : 'item'); }
        }
      }
    });
  })();

  /* ================= Charts (Figures 5, 9, 10) ================= */
  function chartFig(rootId, ctlId, views, q) {
    var root = document.getElementById(rootId); if (!root || !window.Blog) return;
    var btns = $$(document.getElementById(ctlId), 'button'), cur = 0;
    function show(i) {
      cur = i; root.innerHTML = '';
      var narrow = root.clientWidth < 560;
      root.appendChild(views[i](narrow));
      window.Blog.stagger(root, '.rb, .rbx', 45);
      btns.forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.v === i ? 'true' : 'false'); });
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(+b.dataset.v); window.Blog.replay(root); }); });
    show(Q.has(q) ? +Q.get(q) : 0);
    window.Blog.rise(root);
    var lastN = root.clientWidth < 560;
    window.addEventListener('resize', function () { var n = root.clientWidth < 560; if (n !== lastN) { lastN = n; show(cur); root.classList.add('in'); } });
  }
  var INK = '#20252d', MUTE = '#6b7382';
  var COL = { GRPO: '#9aa3ae', GiGPO: '#6f7f99', RLVMR: '#8fa3b8', BEACON: '#d0801f', 'Target acc': '#a3c4ad', Enumeration: '#5c8f6c', 'Agent-G²': '#2f8a57', OPD: '#3b6fb0', 'Fixed OPD': '#7fa3c6', VALVE: '#b44a4f', best: '#c9a37a', 'RG-OPD': '#9aa3ae' };
  function legend(svg, items, x, y, W) {
    var cx = x, cy = y;
    items.forEach(function (it) {
      var w = 22 + it[0].replace(/[\u3000-\u9fff\uff00-\uffef]/g, 'xx').length * 6.6;
      if (cx + w > W - 4) { cx = x; cy += 18; }
      S('rect', { x: cx, y: cy - 9, width: 11, height: 11, rx: 3, fill: it[1] }, svg);
      S('text', { x: cx + 16, y: cy, class: 'lbl' }, svg, it[0]);
      cx += w + 8;
    });
    return cy;
  }
  // vertical grouped bars: groups = [[label, [values]]], series = [[name, color]]
  function vbars(narrow, groups, series, o) {
    o = o || {};
    var W = narrow ? 460 : 760, H = o.H || 330, m = { l: 44, r: 10, t: 44, b: 40 }, y0 = o.y0 || 0, y1 = o.y1 || 100;
    var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
    var ly = legend(svg, series.map(function (s) { return [s[0], s[1]]; }), m.l, 14, W);
    m.t = ly + 22;
    function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
    (o.ticks || [0, 25, 50, 75, 100]).forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, svg); S('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'val' }, svg, v + (o.unit || '')); });
    var gw = (W - m.l - m.r) / groups.length, bw = Math.min(narrow ? 26 : 34, (gw - 18) / series.length);
    groups.forEach(function (g, gi) {
      var gx = m.l + gi * gw + (gw - bw * series.length) / 2;
      S('text', { x: m.l + gi * gw + gw / 2, y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl-b' }, svg, g[0]);
      if (g[2]) S('text', { x: m.l + gi * gw + gw / 2, y: H - m.b + 33, 'text-anchor': 'middle', class: 'val' }, svg, g[2]);
      g[1].forEach(function (v, si) {
        if (v == null) return;
        var x = gx + si * bw, col = (g[3] && g[3][si]) || series[si][1];
        S('rect', { x: x + 2, y: Y(v), width: bw - 4, height: Y(y0) - Y(v), rx: 3, fill: col, class: 'rb', 'data-tv': v + (o.unit || ''), 'data-tl': (g[4] && g[4][si]) || series[si][0], 'data-tc': col, tabindex: 0 }, svg);
        if (!o.nolab) S('text', { x: x + bw / 2, y: Y(v) - 5, 'text-anchor': 'middle', class: 'val rf', style: narrow ? 'font-size:10px' : null }, svg, (o.fmt || function (z) { return z.toFixed(1); })(v));
      });
    });
    return svg;
  }
  // horizontal grouped bars: rows = [[label, [values]]]
  function hbars(narrow, rows, series, o) {
    o = o || {};
    var W = narrow ? 460 : 760, rh = o.rh || (series.length > 1 ? 34 : 26), m = { l: o.ml ? o.ml[narrow ? 0 : 1] : narrow ? 104 : 150, r: o.mr || 56, t: 34, b: 26 }, x0 = o.x0 || 0, x1 = o.x1 || 100;
    var svg = S('svg', { class: 'chart', role: 'img' });
    var ly = series.length > 1 || o.leg ? legend(svg, o.leg || series, m.l, 14, W) : 0;
    m.t = series.length > 1 || o.leg ? ly + 18 : 10;
    var H = m.t + rows.length * rh + m.b; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    function X(v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); }
    (o.ticks || [0, 25, 50, 75, 100]).forEach(function (v) { S('line', { x1: X(v), x2: X(v), y1: m.t - 4, y2: H - m.b, class: 'grid' }, svg); S('text', { x: X(v), y: H - 8, 'text-anchor': 'middle', class: 'val' }, svg, v + (o.unit || '')); });
    var bh = Math.min(14, (rh - 8) / series.length);
    rows.forEach(function (r, i) {
      var y = m.t + i * rh + (rh - bh * series.length) / 2;
      S('text', { x: m.l - 8, y: m.t + i * rh + rh / 2 + 4, 'text-anchor': 'end', class: r[2] ? 'lbl-b' : 'lbl', fill: r[2] || null }, svg, r[0]);
      r[1].forEach(function (v, si) {
        if (v == null) return;
        var col = (r[3] && r[3][si]) || series[si][1];
        S('rect', { x: X(x0), y: y + si * bh, width: X(v) - X(x0), height: bh - 2, rx: 2.5, fill: col, class: 'rbx', 'data-tv': (o.fmt ? o.fmt(v) : v) + (o.unit || ''), 'data-tl': series[si][0], 'data-tc': col, tabindex: 0 }, svg);
        S('text', { x: X(v) + 5, y: y + si * bh + bh / 2 + 2, class: 'val rf', fill: r[2] && si === r[1].length - 1 ? r[2] : null, style: 'font-size:' + (bh < 12 ? 10 : 11.5) + 'px' }, svg, (o.fmt || function (z) { return z.toFixed(1); })(v) + (o.unitLab || '') + (r[4] ? ' · ' + r[4] : ''));
      });
    });
    return svg;
  }
  function stacked(narrow, rows, cats, o) {
    o = o || {};
    var W = narrow ? 460 : 760, rh = 34, m = { l: narrow ? 108 : 120, r: 14, t: 34, b: 24 };
    var svg = S('svg', { class: 'chart', role: 'img' });
    var ly = legend(svg, cats, m.l, 14, W); m.t = ly + 18;
    var H = m.t + rows.length * rh + m.b; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    function X(v) { return m.l + v / 100 * (W - m.l - m.r); }
    [0, 25, 50, 75, 100].forEach(function (v) { S('text', { x: X(v), y: H - 6, 'text-anchor': 'middle', class: 'val' }, svg, v + '%'); });
    rows.forEach(function (r, i) {
      var y = m.t + i * rh + 5, acc = 0;
      S('text', { x: m.l - 8, y: y + 16, 'text-anchor': 'end', class: r[2] ? 'lbl-b' : 'lbl' }, svg, r[0]);
      r[1].forEach(function (v, j) {
        var x = X(acc); acc += v;
        S('rect', { x: x, y: y, width: X(acc) - x - 1, height: 22, fill: cats[j][1], class: 'rbx', 'data-tv': v + '%', 'data-tl': cats[j][0], 'data-tc': cats[j][1], tabindex: 0 }, svg);
        if (v >= 6 && (!r[3] || r[3][j])) S('text', { x: (x + X(acc)) / 2, y: y + 15, 'text-anchor': 'middle', class: 'val rf', fill: '#fff', style: 'font-weight:700' }, svg, v + '%');
      });
    });
    return svg;
  }

  /* Figure 5: shared depths and cost */
  chartFig('sd', 'sd-v', [
    function (nw) {
      var c = ZH ? [['引导不足', '#b9c0ca'], ['有效区间', '#2f8a57'], ['引导过度', '#e07a5f']] : [['Under-guided', '#b9c0ca'], ['In range', '#2f8a57'], ['Over-guided', '#e07a5f']];
      return stacked(nw, [['Fix-step', [15, 23, 62]], ['Linear', [8, 15, 77]], ['Step-dec', [8, 23, 69]], ['Target-acc', [23, 62, 15]]], c);
    },
    function (nw) {
      var s = ZH ? [['每步秒数（中位数）', '#9aa3ae']] : [['Seconds per gradient step (median)', '#9aa3ae']];
      var lab = ZH ? '成功率 ' : 'success ';
      return hbars(nw, [['Agent-G²', [88], '#2f8a57', ['#2f8a57'], lab + '95.3%'], ['Step decay', [57], null, null, lab + '89.8%'], ['Cosine decay', [60], null, null, lab + '83.6%'], ['Linear decay', [61], null, null, lab + '83.6%'], ['Target acc', [80], null, null, lab + '93.8%'], ['Enumeration', [425], null, ['#5c6573'], lab + '86.0%'], ['Binary Search', [285], null, ['#5c6573'], lab + '85.2%']],
        s, { x1: nw ? 720 : 600, ticks: nw ? [0, 200, 400, 600] : [0, 100, 200, 300, 400, 500, 600], unit: '', unitLab: ' s', mr: 10, fmt: function (v) { return v.toFixed(0); }, leg: s, rh: 28 });
    }], 'f5');

  /* Figure 9: BEACON and Agent-G² results */
  chartFig('rs', 'rs-v', [
    function (nw) {
      var s = [['GRPO', COL.GRPO], ['GiGPO', COL.GiGPO], ['BEACON', COL.BEACON]];
      var g = ZH ? [['短', [76.7, 90.7, 96.8], 'L* ≤ 4'], ['中', [73.9, 84.3, 87.0], '5–7'], ['长', [53.5, 79.5, 92.9], 'L* > 7']] : [['Short', [76.7, 90.7, 96.8], 'L* ≤ 4'], ['Medium', [73.9, 84.3, 87.0], '5–7'], ['Long', [53.5, 79.5, 92.9], 'L* > 7']];
      return vbars(nw, g, s, { y0: 0, y1: 100 });
    },
    function (nw) {
      var s = [['Qwen2.5-1.5B', '#c9ced6'], ['Qwen2.5-7B', '#7f8a99']];
      var R = [['GRPO', [72.8, 77.6]], ['GiGPO', [86.1, 90.2]], ['RLVMR', [87.9, 91.8]], ['BEACON', [91.4, 94.5], '#b0630f', ['#f0c48a', '#d0801f']], ['Target acc', [93.8, 92.9]], ['Enumeration', [86.0, 96.1]], ['Agent-G²', [95.3, 98.4], '#2f8a57', ['#9fd0b2', '#2f8a57']]];
      return hbars(nw, R, s, { x0: 50, x1: 100, ticks: [50, 60, 70, 80, 90, 100], unit: '%' });
    },
    function (nw) {
      var s = [['Qwen2.5-1.5B', '#c9ced6'], ['Qwen2.5-7B', '#7f8a99']];
      var R = [['GRPO', [56.8, 66.1]], ['GiGPO', [65.0, 72.8]], ['BEACON', [75.6, 79.7], '#b0630f', ['#f0c48a', '#d0801f']], ['Target acc', [75.0, 79.7]], ['Enumeration', [78.1, 89.8]], ['Agent-G²', [78.9, 84.4], '#2f8a57', ['#9fd0b2', '#2f8a57']]];
      return hbars(nw, R, s, { x0: 40, x1: 100, ticks: [40, 55, 70, 85, 100], unit: '%' });
    },
    function (nw) {
      var c = ZH ? [['完全成功', '#3f8a4c'], ['部分成功', '#e39a2b'], ['完全失败', '#b9c0ca']] : [['Full success', '#3f8a4c'], ['Partial success', '#e39a2b'], ['Complete failure', '#b9c0ca']];
      var st = ZH ? ' · 第 ' : ' · step ';
      var R = [['GRPO' + st + '50', [4, 47, 49], 0, [0, 1, 1]], ['GRPO' + st + '100', [27, 39, 34]], ['GRPO' + st + '150', [23, 39, 38]],
        ['GiGPO' + st + '50', [8, 61, 31], 0, [0, 1, 1]], ['GiGPO' + st + '100', [46, 38, 16]], ['GiGPO' + st + '150', [50, 28, 22]],
        ['BEACON' + st + '50', [21, 46, 33], 1], ['BEACON' + st + '100', [46, 36, 18], 1], ['BEACON' + st + '150', [77, 13, 10], 1, [1, 1, 0]]];
      if (ZH) R.forEach(function (r) { r[0] = r[0] + ' 步'; });
      return stacked(nw, R, c);
    }], 'f9');

  /* Figure 10: VALVE results */
  chartFig('vr', 'vr-v', [
    function (nw) {
      var s = [['GRPO', COL.GRPO], ['Fixed OPD', COL['Fixed OPD']], [ZH ? '最强其他方法' : 'Strongest other', COL.best], ['VALVE', COL.VALVE]];
      return vbars(nw, [['Qwen2.5-3B', [73.4, 74.2, 84.4, 91.4], 'SDAR / AgentOPSD 84.4', null, [null, null, 'SDAR / AgentOPSD']], ['Qwen2.5-7B', [80.5, 77.3, 90.0, 95.3], 'SERL 90.0', null, [null, null, 'SERL']], ['Qwen3-1.7B', [50.0, 75.8, 80.5, 92.2], 'ATOD 80.5', null, [null, null, 'ATOD']]], s, { y0: 0, y1: 100, H: 340 });
    },
    function (nw) {
      var s = [['GRPO', COL.GRPO], ['Fixed OPD', COL['Fixed OPD']], [ZH ? '最强其他方法' : 'Strongest other', COL.best], ['VALVE', COL.VALVE]];
      return vbars(nw, [['Qwen2.5-3B', [53.9, 57.8, 69.5, 71.1], 'AgentOPSD 69.5', null, [null, null, 'AgentOPSD']], ['Qwen2.5-7B', [61.7, 76.6, 82.8, 82.8], 'SDAR 82.8', null, [null, null, 'SDAR']], ['Qwen3-1.7B', [54.7, 50.0, 58.6, 64.1], 'SDAR 58.6', null, [null, null, 'SDAR']]], s, { y0: 0, y1: 100, H: 340 });
    },
    function (nw) {
      var s = [['OPD', COL.OPD], ['VALVE', COL.VALVE], ['GRPO', COL.GRPO]];
      var tg = ZH ? ' · 教师水平的 ' : ' · ', tq = ZH ? '' : ' of teacher';
      return hbars(nw, [['WebShop' + tg + '25%' + tq, [2.36, 5.61, 6.37]], ['WebShop · 50%', [2.36, 6.73, 9.45]], ['WebShop · 100%', [4.84, 7.54, 22.05], INK], ['ALFWorld' + tg + '25%' + tq, [.49, .60, .73]], ['ALFWorld · 50%', [2.11, 4.57, 15.00]], ['ALFWorld · 100%', [10.07, 14.60, 45.31], INK]], s,
        { x0: 0, x1: 50, ticks: [0, 10, 20, 30, 40, 50], unit: '', unitLab: ' h', rh: 40, mr: 44, ml: [136, 170], fmt: function (v) { return v.toFixed(2); } });
    },
    function (nw) {
      var s = [['pass@8', '#c9ced6'], [ZH ? '≥ 2 种不同解' : '≥ 2 distinct solutions', '#7f8a99']];
      return hbars(nw, [['VALVE', [94.6, 42], '#b44a4f', ['#e2a6a8', '#b44a4f']], ['OPD', [64.0, 17]], ['GRPO', [63.1, 13]], ['RG-OPD', [65.8, 18]]], s, { x0: 0, x1: 100, unit: '%' });
    }], 'f10');
})();
