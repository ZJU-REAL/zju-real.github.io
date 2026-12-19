/* Agent-skills post (Skill0, SkillRise, ViSkill, EvoSkill-GUI).
   Numbers marked as the papers' come from arXiv 2604.02268, 2607.26784, 2610.12403 and 2609.17653. */
(function () {
  'use strict';
  var ZH = /^zh/.test(document.documentElement.lang);
  var Q = new URLSearchParams(location.search);
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var B = window.Blog || {}, NS = 'http://www.w3.org/2000/svg';
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function win(t, a, b) { return clamp((t - a) / (b - a)); }
  function soft(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  function ease(k) { k = clamp(k); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function $$(r, s) { return Array.prototype.slice.call(r.querySelectorAll(s)); }
  function el(tag, cls, html, parent) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; if (parent) parent.appendChild(e); return e; }
  function sv(tag, at, par, txt) { var e = document.createElementNS(NS, tag); for (var k in at) if (at[k] != null) e.setAttribute(k, at[k]); if (txt != null) e.textContent = txt; if (par) par.appendChild(e); return e; }
  function keys(P, t) { if (t <= P[0][0]) return P[0][1]; for (var i = 1; i < P.length; i++) if (t <= P[i][0]) return lerp(P[i - 1][1], P[i][1], ease((t - P[i - 1][0]) / (P[i][0] - P[i - 1][0]))); return P[P.length - 1][1]; }
  function rnd(seed) { var s = seed; return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
  var T = ZH ? { play: '播放', pause: '暂停' } : { play: 'Play', pause: 'Pause' };

  /* ---- scene engine: tabs, auto-play in view, pause, freeze with ?<q>=ms, reduced motion holds each stage's end ---- */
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
        if (e.dataset.x) k *= 1 - soft(win(t, +e.dataset.x, +e.dataset.x + 300));
        e.style.opacity = k.toFixed(3); e.style.transform = k > 0 && k < 1 ? 'translateY(' + ((1 - k) * 6).toFixed(1) + 'px)' : '';
        e.style.visibility = k < .01 ? 'hidden' : '';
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

  /* ---- something flying from one element to another inside a positioned root ---- */
  function center(e, root) { var a = e.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, w: a.width, h: a.height }; }
  function fly(dot, root, from, to, k, jx, jy) {
    if (k <= 0 || k >= 1 || !from || !to || !from.offsetParent) { dot.style.opacity = 0; return; }
    var a = center(from, root), b = center(to, root), e = ease(k);
    var x = lerp(a.x + (jx || 0) * a.w * .35, b.x + (jx || 0) * b.w * .3, e), y = lerp(a.y + (jy || 0) * a.h * .3, b.y + (jy || 0) * b.h * .3, e) - Math.sin(Math.PI * e) * 26;
    dot.style.left = x.toFixed(1) + 'px'; dot.style.top = y.toFixed(1) + 'px'; dot.style.opacity = (Math.sin(Math.PI * k) * 1.4).toFixed(2);
  }

  /* ---- a small Sokoban board (also used for skill cards) ---- */
  var SOKO = { rows: 6, cols: 7, walls: [[2, 3], [2, 4]], target: [3, 4], P: [[1, 2], [2, 2], [2, 1], [3, 1], [3, 2], [3, 3]], Bx: [[2, 2], [3, 2], [3, 2], [3, 2], [3, 3], [3, 4]] };
  function isWall(L, r, c) { if (r === 0 || c === 0 || r === L.rows - 1 || c === L.cols - 1) return true; return L.walls.some(function (w) { return w[0] === r && w[1] === c; }); }
  function board(svg, L, s, opt) {
    opt = opt || {};
    for (var r = 0; r < L.rows; r++) for (var c = 0; c < L.cols; c++) {
      var w = isWall(L, r, c);
      sv('rect', { x: c * s, y: r * s, width: s, height: s, fill: w ? '#8b6d4b' : '#efe3c6', stroke: w ? '#6f5539' : '#e2d3ae', 'stroke-width': s > 20 ? 1 : .5 }, svg);
      if (w && s > 20) { sv('line', { x1: c * s, x2: c * s + s, y1: r * s + s / 2, y2: r * s + s / 2, stroke: '#6f5539', 'stroke-width': 1 }, svg); sv('line', { x1: c * s + s / 2, x2: c * s + s / 2, y1: r * s, y2: r * s + s / 2, stroke: '#6f5539', 'stroke-width': 1 }, svg); }
    }
    var t = L.target; sv('circle', { cx: t[1] * s + s / 2, cy: t[0] * s + s / 2, r: s * .3, fill: 'none', stroke: '#c4553f', 'stroke-width': Math.max(1.2, s * .07), 'stroke-dasharray': s > 20 ? '3 2' : null }, svg);
    if (opt.path) { var d = opt.path.map(function (p, i) { return (i ? 'L' : 'M') + (p[1] * s + s / 2) + ' ' + (p[0] * s + s / 2); }).join(''); sv('path', { d: d, fill: 'none', stroke: '#2b6cb0', 'stroke-width': Math.max(1.4, s * .09), 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .75, 'stroke-dasharray': (s * .25) + ' ' + (s * .18) }, svg); }
    var g = {};
    if (opt.box !== false) { var b = opt.box || L.Bx[0]; g.box = sv('g', { transform: 'translate(' + b[1] * s + ' ' + b[0] * s + ')' }, svg); sv('rect', { x: s * .14, y: s * .14, width: s * .72, height: s * .72, rx: s * .08, fill: '#c68a3a', stroke: '#8a5a1e', 'stroke-width': Math.max(.8, s * .05) }, g.box); sv('path', { d: 'M' + s * .14 + ' ' + s * .14 + 'L' + s * .86 + ' ' + s * .86 + 'M' + s * .86 + ' ' + s * .14 + 'L' + s * .14 + ' ' + s * .86, stroke: '#8a5a1e', 'stroke-width': Math.max(.6, s * .04) }, g.box); }
    if (opt.player !== false) { var p = opt.player || L.P[0]; g.pl = sv('g', { transform: 'translate(' + p[1] * s + ' ' + p[0] * s + ')' }, svg); sv('circle', { cx: s / 2, cy: s / 2, r: s * .3, fill: '#2b6cb0', stroke: '#fff', 'stroke-width': Math.max(.8, s * .06) }, g.pl); if (s > 20) { sv('circle', { cx: s * .42, cy: s * .44, r: s * .05, fill: '#fff' }, g.pl); sv('circle', { cx: s * .58, cy: s * .44, r: s * .05, fill: '#fff' }, g.pl); } }
    if (opt.label) sv('text', { x: L.cols * s / 2, y: L.rows * s + s * .95, 'text-anchor': 'middle', 'font-size': s * .8, 'font-weight': 700, fill: '#5a4a1a', 'font-family': 'ui-monospace, Menlo, monospace' }, svg, opt.label);
    return g;
  }
  function miniFrames(host, L, s) {
    var F = [{ player: L.P[0], box: L.Bx[0], path: [L.P[0], L.P[1]], label: 'Down' }, { player: L.P[3], box: L.Bx[3], path: [L.P[1], L.P[2], L.P[3]], label: 'Left, Down' }, { player: L.P[5], box: L.Bx[5], path: [L.P[3], L.P[4], L.P[5]], label: 'Right, Right' }];
    F.forEach(function (f) { var svg = sv('svg', { viewBox: '0 0 ' + L.cols * s + ' ' + (L.rows * s + s * 1.3), role: 'img', 'aria-label': f.label }, host); board(svg, L, s, f); });
  }

  /* ================= Figure 1: one skill, four answers ================= */
  (function () {
    var fig = document.getElementById('ov'); if (!fig) return;
    var stage = document.getElementById('ov-stage'), w = document.getElementById('ov-w'), md = document.getElementById('ov-md'), chip = fig.querySelector('.ov-chip');
    var ps = document.getElementById('ov-ps'), mark = document.getElementById('ov-mark'), flip = document.getElementById('ov-flip');
    var sts = $$(fig, '.ov-st'), cells = [], ink = [], order = [], src = [], gone = [];
    var PS = ZH ? ['强化学习训练中：策略吸收技能，技能文件逐步撤出提示', '强化学习训练中：同一个策略先解题，再改写技能文档', 'PPO 训练中：技能卡片库与策略一同成长', '权重冻结：只有技能文件在变']
      : ['RL training: skill files leave the prompt as the policy absorbs them', 'RL training: the same policy solves a task, then rewrites the document', 'PPO training: the card library grows along with the policy', 'Weights frozen: only the skill files change'];
    player(fig, {
      PH: [0, 9000, 18000, 27000], END: 36000, q: 'f1t',
      build: function () {
        for (var i = 0; i < 48; i++) cells.push(el('i', '', '', w));
        $$(fig, '[data-g]').forEach(function (e) { var g = +e.dataset.g, n = e === md ? 3 : 2; for (var d = 0; d < n; d++) { src.push({ e: e, at: (g === 1 ? 2900 : 5900) + src.filter(function (x) { return x.g === g; }).length * 110, g: g }); } gone.push(e); });
        for (var p = 0; p < 3; p++) { var r = rnd(7 + p * 13), o = cells.map(function (c, j) { return [r(), j]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; }); order.push(o); }
        src.forEach(function () { ink.push(el('i', 'ov-ink', '', stage)); }); for (var j = ink.length; j < 6; j++) ink.push(el('i', 'ov-ink', '', stage));
        miniFrames(document.getElementById('ov-frames'), SOKO, 12);
      },
      hook: function (t, ph) {
        // weights: each paper's own training lights the grid in its colour; the GUI agent's grid stays frozen
        var lit = ph === 0 ? Math.round(14 * win(t, 2900, 3800) + 20 * win(t, 5900, 7000)) : ph === 1 ? Math.round(24 * win(t, 9600, 17000)) : ph === 2 ? Math.round(26 * win(t, 18600, 26000)) : 0;
        cells.forEach(function (c, j) { c.className = ''; });
        if (ph < 3) for (var i = 0; i < lit; i++) cells[order[ph][i]].className = 'l' + (ph + 1);
        if (ps._p !== ph) { ps.textContent = PS[ph]; ps._p = ph; }
        mark.style.left = (12.5 + 25 * ph) + '%';
        sts.forEach(function (s, i) { s.classList.toggle('cur', i === ph); });
        // Skill0: the card fades in two steps as the budget falls, ink flies into the weights
        gone.forEach(function (e) { e.classList.toggle('gone', ph === 0 && t >= (+e.dataset.g === 1 ? 2900 : 5900)); });
        ink.forEach(function (d, j) {
          d.style.background = 'var(--p1)';
          if (ph === 0 && src[j]) fly(d, stage, src[j].e, chip, win(t, src[j].at, src[j].at + 800), ((j % 5) - 2) / 3, ((j * 3) % 5 - 2) / 3);
          else if (ph === 1 && j === 0) { d.style.background = 'var(--p2)'; fly(d, stage, document.getElementById('ov-doc'), $$(fig, '.ov-t')[1], win(t, 13800, 14500), 0, 0); }
          else if (ph === 1 && j < 6) { d.style.background = 'var(--p2)'; fly(d, stage, chip, document.getElementById('ov-doc'), win(t, 10900 + j * 120, 11700 + j * 120), (j - 3) / 3, 0); }
          else d.style.opacity = 0;
        });
        // ViSkill: the text skill flips into a card
        var fk = ease(win(t, 21000, 22200)), cs = flip.children;
        cs[0].style.transform = 'rotateY(' + (180 * fk).toFixed(1) + 'deg)'; cs[1].style.transform = 'rotateY(' + (-180 + 180 * fk).toFixed(1) + 'deg)';
        cs[0].style.opacity = fk < .5 ? 1 : 0; cs[1].style.opacity = fk >= .5 ? 1 : 0;
      }
    });
  })();

  /* ================= Figure 2: Skill0 ================= */
  (function () {
    var fig = document.getElementById('s0'); if (!fig) return;
    // file names and skill lines from the paper's SkillBank (Table 7, abridged); Δ and accuracies illustrative
    var F = [['general.md', 'Systematic Exploration: search every plausible surface or container exactly once before revisiting.', .04, .50],
      ['pick_and_place.md', 'Grab When Seen: whenever a needed object is visible and reachable, immediately take it.', .02, .62],
      ['look_at_obj_in_light.md', 'Switch Lamp On: issue the use desklamp command as soon as you reach it.', .11, .38],
      ['clean.md', 'Sink First for Cleaning: upon holding the target, go straight to the nearest sink.', .06, .55],
      ['heat.md', 'Open Then Heat: upon reaching the microwave with the target in hand, open the door, place the object inside, then heat.', .09, .47],
      ['cool.md', 'Prep Cooling Appliance: locate the fridge first and open it so it is ready.', -.01, .58]];
    // when each file leaves the prompt, and why
    var OUT = [16500, 16500, 21000, 21000, 21000, 13500];
    var WHY = ZH ? ['超出预算 3', '超出预算 3', '预算为 0', '预算为 0', '预算为 0', 'Δ ≤ 0：移除'] : ['over budget 3', 'over budget 3', 'budget 0', 'budget 0', 'budget 0', 'Δ ≤ 0: dropped'];
    var L = ZH ? { inp: '在提示中', w: '有该文件', o: '无该文件', sys: 'You are an expert agent operating in the ALFRED embodied Environment.', st: ['阶段 1 · 预算', '阶段 2 · 预算', '阶段 3 · 预算', '推理 · 技能'], none: '无', solved: '✓ 任务完成，上下文中没有任何技能' }
      : { inp: 'in prompt', w: 'with file', o: 'without', sys: 'You are an expert agent operating in the ALFRED embodied Environment.', st: ['Stage 1 · budget', 'Stage 2 · budget', 'Stage 3 · budget', 'Inference · skills'], none: 'none', solved: '✓ task solved with no skill in context' };
    var HIST = [['obs', 'You are in the middle of a room. Looking quickly around you, you see a cabinet 1, a countertop 1, a fridge 1, a microwave 1 …'], ['act', 'go to countertop 1'], ['obs', 'On the countertop 1, you see a egg 1, a mug 2.'], ['act', 'take egg 1 from countertop 1'], ['obs', 'You pick up the egg 1 from the countertop 1.'], ['act', 'go to microwave 1']];
    var A0 = ['<action>go to countertop 1</action>', '<action>take egg 1 from countertop 1</action>', '<action>go to microwave 1</action> <compression>1.2</compression>'];
    var A3 = ['go to countertop 1', 'take egg 1 from countertop 1', 'go to microwave 1', 'open microwave 1', 'heat egg 1 with microwave 1', 'go to countertop 1', 'move egg 1 to countertop 1'];
    var files = [], rows = [], hist = [], a0 = [], a3 = [], wc = [], sg = [], ink = [], done;
    var main = fig.querySelector('.s0-main'), tokb = document.getElementById('s0-tokb'), tokv = document.getElementById('s0-tokv'), wgrid = document.getElementById('s0-w');
    player(fig, {
      PH: [0, 7000, 15000, 26000], END: 33500, q: 'f2t',
      build: function () {
        var host = document.getElementById('s0-files'), img = document.getElementById('s0-img');
        F.forEach(function (f) {
          var e = el('div', 's0-file', '<span class="nm">' + f[0] + '</span><span class="st"></span><div class="dl"><span>' + L.w + '<br>' + L.o + '</span><span class="bars"><i class="w"></i><i class="o"></i></span><span class="dv ' + (f[2] > 0 ? 'pos' : 'neg') + '"></span></div>', host);
          files.push({ e: e, st: e.querySelector('.st'), bw: e.querySelector('.bars .w'), bo: e.querySelector('.bars .o'), dv: e.querySelector('.dv') });
        });
        el('div', 's0-ln hd on', L.sys, img);
        F.forEach(function (f) { var r = el('div', 's0-ln sk', '<b>[' + f[0] + ']</b> ', img); r.appendChild(document.createTextNode(f[1])); rows.push(r); });
        el('div', 's0-ln hd on', 'Your task is to: heat some egg and put it in countertop.', img);
        HIST.forEach(function (h) { var r = el('div', 's0-ln ' + h[0], '', img); r.textContent = h[1]; hist.push(r); });
        var acts = document.getElementById('s0-acts');
        A0.forEach(function (a) { var e = el('div', 's0-a', '', acts); e.textContent = a; a0.push(e); });
        A3.forEach(function (a) { var e = el('div', 's0-a', '', acts); e.textContent = a; a3.push(e); });
        done = el('div', 's0-a done', L.solved, acts);
        for (var i = 0; i < 48; i++) wc.push(el('i', '', '', wgrid));
        var so = document.getElementById('s0-stages');
        [6, 3, 0, null].forEach(function (b, i) { sg.push(el('div', 's0-sg', '<span>' + L.st[i] + '</span><b>' + (b === null ? L.none : b) + '</b>', so)); });
        main.style.position = 'relative';
        for (var j = 0; j < 5; j++) ink.push(el('i', 'ov-ink', '', main));
      },
      hook: function (t, ph) {
        var active = 0;
        files.forEach(function (f, i) {
          var inAt = 300 + i * 450, inn = t >= inAt, out = t >= OUT[i];
          if (inn && !out) active++;
          f.e.classList.toggle('out', out); f.e.classList.toggle('gone', out && OUT[i] > 15000);
          var lab = out ? WHY[i] : inn ? L.inp : '';
          if (f.st._l !== lab) { f.st.textContent = lab; f.st._l = lab; f.st.style.visibility = lab ? '' : 'hidden'; }
          var a = 7600 + i * 800, k = ease(win(t, a, a + 700)), acc = F[i][3];
          f.bw.style.width = ((acc + F[i][2]) * 100 * k) + '%'; f.bo.style.width = (acc * 100 * k) + '%';
          var dtxt = k > .95 ? (F[i][2] > 0 ? '+' : '−') + Math.abs(F[i][2]).toFixed(2) : '';
          if (f.dv._t !== dtxt) { f.dv.textContent = dtxt; f.dv._t = dtxt; }
          rows[i].classList.toggle('on', inn && t < 26000); rows[i].classList.toggle('out', out);
        });
        hist.forEach(function (h, i) { h.classList.toggle('on', ph === 3 ? t >= 26300 + i * 700 : t >= 2600 + i * 600); });
        a0.forEach(function (e, i) { e.style.display = ph === 3 ? 'none' : ''; e.classList.toggle('on', t >= 3200 + i * 1200); });
        a3.forEach(function (e, i) { e.style.display = ph === 3 ? '' : 'none'; e.classList.toggle('on', t >= 26600 + i * 750); });
        done.style.display = ph === 3 ? '' : 'none'; done.classList.toggle('on', t >= 32000);
        var tw = (1.6 + active * 1.4) / (1.6 + 6 * 1.4);
        tokb.style.width = (tw * 100).toFixed(1) + '%';
        var tv = ph === 3 && t > 26400 ? '0.38k' : '';
        if (tokv._t !== tv) { tokv.textContent = tv; tokv._t = tv; }
        var lit = Math.round(6 * win(t, 1000, 15000) + 14 * win(t, 16500, 18000) + 18 * win(t, 21000, 23000) + 4 * win(t, 26000, 30000));
        wc.forEach(function (c, i) { c.className = i < lit ? (i % 5 === 2 ? 'l2' : 'l') : ''; });
        var cur = ph < 2 ? 0 : ph === 3 ? 3 : t < 21000 ? 1 : 2;
        sg.forEach(function (s, i) { s.classList.toggle('cur', i === cur); });
        // dropped files fly into the weights
        ink.forEach(function (d, j) {
          var src = j < 2 ? j : j + 0, at = j < 2 ? 16500 : 21000, f = files[j < 2 ? j : j];
          var k = win(t, at + j * 120, at + 900 + j * 120);
          fly(d, main, files[src].e, wgrid, k, 0, 0);
        });
      }
    });
  })();

  /* ================= Figure 4: SkillRise ================= */
  (function () {
    var fig = document.getElementById('sr'); if (!fig) return;
    var t1 = document.getElementById('sr-t1'), t2 = document.getElementById('sr-t2'), t3 = document.getElementById('sr-t3'), nw = document.getElementById('sr-new');
    var L = ZH ? { solve: '解题', cur: '整理', t: '任务', s: ['解题 ← <span class="rw z">r₁ = 0</span>', '解题 ← <span class="rw p">r₂ = 1</span>', '解题 ← <span class="rw">r₃</span>'], c: ['整理 ← 0.6 · <span class="rw p">r₂</span> + 0.36 · <span class="rw">r₃</span>', '整理 ← 0.6 · <span class="rw">r₃</span>', '最后一个任务之后不再整理'], g: '同一序列采样 8 次试验。第 1 个任务之后的整理回报只与其他试验在同一位置、同一角色的回报比较：<span class="mi">A</span> = <span class="mi">G</span> − mean(<span class="mi">G</span>)。', mean: '均值' }
      : { solve: 'Solve', cur: 'Curate', t: 'Task', s: ['solve ← <span class="rw z">r₁ = 0</span>', 'solve ← <span class="rw p">r₂ = 1</span>', 'solve ← <span class="rw">r₃</span>'], c: ['curate ← 0.6 · <span class="rw p">r₂</span> + 0.36 · <span class="rw">r₃</span>', 'curate ← 0.6 · <span class="rw">r₃</span>', 'no curation after the last task'], g: 'Eight trials of the same sequence. The curation return after task 1 is compared only with the other trials’ returns at the same position and role: <span class="mi">A</span> = <span class="mi">G</span> − mean(<span class="mi">G</span>).', mean: 'mean' };
    var G = [.96, .36, .60, 1.0, .0, .60, .96, .36], cells = {}, bars = [], meanEl, coins = [], grid;
    player(fig, {
      PH: [0, 6800, 13500, 22000], END: 31000, q: 'f4t',
      build: function () {
        var host = document.getElementById('sr-credit');
        grid = el('div', 'cr-grid', '', host);
        el('span', '', '', grid); [1, 2, 3].forEach(function (i) { el('span', 'cr-lab', L.t + ' ' + i, grid); });
        el('span', 'cr-lab', L.solve, grid);
        L.s.forEach(function (h, i) { cells['s' + i] = el('div', 'cr-c s', h, grid); cells['s' + i].dataset.on = 22400 + i * 400; });
        el('span', 'cr-lab', L.cur, grid);
        L.c.forEach(function (h, i) { cells['c' + i] = el('div', 'cr-c c' + (i === 2 ? ' none' : ''), h, grid); cells['c' + i].dataset.on = i === 0 ? 24900 : i === 1 ? 26100 : 26300; });
        for (var j = 0; j < 3; j++) coins.push(el('i', 'cr-coin', '', grid));
        var gp = el('div', 'cr-grp', '', host);
        el('p', '', L.g, gp);
        var bw = el('div', 'cr-bars', '', gp);
        G.forEach(function (g, i) { var b = el('i', g > .7 ? 'hi' : '', '', bw); bars.push(b); });
        meanEl = el('div', 'cr-mean', '<span>' + L.mean + '</span>', bw);
        var m = G.reduce(function (a, b) { return a + b; }, 0) / G.length; meanEl.style.bottom = (m * 76) + 'px';
      },
      hook: function (t, ph) {
        t1.classList.toggle('cur', ph <= 1); t2.classList.toggle('cur', ph === 2); t3.classList.toggle('cur', false);
        nw.classList.toggle('glow', t >= 17100 && t < 18700);
        for (var k in cells) cells[k].classList.toggle('hit', t >= +cells[k].dataset.on);
        fly(coins[0], grid, cells.s1, cells.c0, win(t, 24000, 24900), 0, 0);
        fly(coins[1], grid, cells.s2, cells.c0, win(t, 24200, 25100), 0, 0);
        fly(coins[2], grid, cells.s2, cells.c1, win(t, 25300, 26200), 0, 0);
        bars.forEach(function (b, i) { b.style.height = (t >= 27000 + i * 150 ? G[i] * 76 : 0) + 'px'; });
        meanEl.style.opacity = t >= 28600 ? 1 : 0;
      }
    });
  })();

  /* ================= Figure 6: ViSkill ================= */
  (function () {
    var fig = document.getElementById('vs'); if (!fig) return;
    var S = 40, L = SOKO, g, trail, rel = [], lib = [], slotCard, newCard, shelf = [];
    // illustrative library: [layout, path, similarity, utility, uses]
    var LIB = [
      [{ rows: 6, cols: 7, walls: [[2, 4], [2, 5]], target: [3, 5], P: [[1, 3]], Bx: [[2, 3]] }, [[1, 3], [2, 3], [2, 2], [3, 2], [3, 3], [3, 4]], .88, .70, 13],
      [{ rows: 6, cols: 7, walls: [], target: [2, 5], P: [[2, 2]], Bx: [[2, 3]] }, [[2, 2], [2, 3], [2, 4]], .74, .90, 20],
      [{ rows: 6, cols: 7, walls: [[3, 2]], target: [1, 3], P: [[4, 3]], Bx: [[3, 3]] }, [[4, 3], [3, 3], [2, 3]], .52, .65, 2],
      [{ rows: 6, cols: 7, walls: [[2, 1], [2, 2]], target: [3, 1], P: [[1, 3]], Bx: [[2, 3]] }, [[1, 3], [2, 3], [2, 4], [3, 4], [3, 3], [3, 2]], .80, .45, 6]];
    var Lb = ZH ? { sim: '相似度', ut: '效用', got: '已检索', ev: '被淘汰', nw: '新卡片', cap: '技能库已满：效用 × log(使用次数 + 1) 最低的卡片被淘汰' } : { sim: 'similarity', ut: 'utility', got: 'retrieved', ev: 'evicted', nw: 'new card', cap: 'Library full: the card with the lowest utility × log(uses + 1) is evicted' };
    function libCard(host, d, i, small) {
      var c = el('div', 'vs-lc', '', host), svg = sv('svg', { viewBox: '0 0 ' + 7 * 12 + ' ' + 6 * 12, role: 'img', 'aria-label': 'skill card' }, c);
      board(svg, d[0], 12, { path: d[1], player: d[0].P[0], box: d[0].Bx[0] });
      if (!small) { var q = .9 * d[2] + .1 * d[3]; el('div', 'sc-l', '<span><em>' + Lb.sim + '</em>' + d[2].toFixed(2) + '</span><span><em>' + Lb.ut + '</em>' + d[3].toFixed(2) + '</span><span class="q"><em class="mi">q</em>' + q.toFixed(2) + '</span>', c); }
      el('span', 'tg', i === 0 ? Lb.got : i === 2 ? Lb.ev : '', c);
      return c;
    }
    function at(P, t) { return [keys(P.map(function (p) { return [p[0], p[1][0]]; }), t), keys(P.map(function (p) { return [p[0], p[1][1]]; }), t)]; }
    // the agent's moves: time → cell
    var MP = [[16800, L.P[0]], [17300, L.P[1]], [17800, L.P[1]], [18200, L.P[2]], [18500, L.P[2]], [18900, L.P[3]], [19800, L.P[3]], [20200, L.P[4]], [20500, L.P[4]], [20900, L.P[5]]];
    var MB = [[16800, L.Bx[0]], [17300, L.Bx[1]], [19800, L.Bx[3]], [20200, L.Bx[4]], [20500, L.Bx[4]], [20900, L.Bx[5]]];
    player(fig, {
      PH: [0, 7800, 15800, 23800], END: 31500, q: 'f6t',
      build: function () {
        var svg = sv('svg', { viewBox: '0 0 ' + L.cols * S + ' ' + L.rows * S, role: 'img', 'aria-label': 'Sokoban board' }, document.getElementById('vs-board'));
        trail = sv('path', { d: '', fill: 'none', stroke: '#2b6cb0', 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: .5, 'stroke-dasharray': '8 6' }, svg);
        var under = sv('g', {}, svg);
        g = board(svg, L, S, {});
        svg.insertBefore(trail, g.box);
        // relation arrows for the geometric descriptor
        var c = function (p) { return [p[1] * S + S / 2, p[0] * S + S / 2]; }, p0 = c(L.P[0]), b0 = c(L.Bx[0]), tg = c(L.target);
        sv('defs', {}, svg).innerHTML = '<marker id="vsa" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="#b7791f"/></marker>';
        rel.push(sv('line', { x1: p0[0] + 10, y1: p0[1] + 6, x2: b0[0] + 10, y2: b0[1] - 12, stroke: '#b7791f', 'stroke-width': 3, 'marker-end': 'url(#vsa)' }, svg));
        rel.push(sv('path', { d: 'M' + (b0[0] + 6) + ' ' + (b0[1] + 14) + 'Q' + (b0[0] + 20) + ' ' + (tg[1] + 4) + ' ' + (tg[0] - 14) + ' ' + (tg[1] + 4), fill: 'none', stroke: '#b7791f', 'stroke-width': 3, 'marker-end': 'url(#vsa)' }, svg));
        rel.push(sv('rect', { x: 3 * S + 2, y: 2 * S + 2, width: 2 * S - 4, height: S - 4, fill: 'none', stroke: '#b7791f', 'stroke-width': 3, rx: 4 }, svg));
        miniFrames(document.getElementById('vs-cardA'), L, 12);
        var lh = document.getElementById('vs-lib');
        LIB.forEach(function (d, i) { lib.push(libCard(lh, d, i)); lib[i].dataset.on = 9600 + i * 500; });
        slotCard = libCard(document.getElementById('vs-slot'), LIB[0], -1, true);
        var nh = document.getElementById('vs-new'), sh = el('div', 'vs-lib', '', nh);
        [0, 1, 2, 3].forEach(function (i) { shelf.push(libCard(sh, LIB[i], i === 2 ? 2 : -1, true)); });
        newCard = el('div', 'vs-lc nw', '', sh);
        var nf = el('div', 'vs-frames', '', newCard); miniFrames(nf, L, 6);
        el('span', 'tg', Lb.nw, newCard).style.opacity = 1;
        el('p', '', Lb.cap, nh);
      },
      hook: function (t, ph) {
        var p = ph === 2 ? at(MP, t) : ph === 3 ? L.P[5] : L.P[0], b = ph === 2 ? at(MB, t) : ph === 3 ? L.Bx[5] : L.Bx[0];
        g.pl.setAttribute('transform', 'translate(' + (p[1] * S).toFixed(1) + ' ' + (p[0] * S).toFixed(1) + ')');
        g.box.setAttribute('transform', 'translate(' + (b[1] * S).toFixed(1) + ' ' + (b[0] * S).toFixed(1) + ')');
        g.box.querySelector('rect').setAttribute('fill', (ph === 2 && t >= 20900) || ph === 3 ? '#3f8a4c' : '#c68a3a');
        // trail of visited cells
        var pts = [];
        if (ph >= 2) { MP.forEach(function (m) { if (t >= m[0] || ph === 3) pts.push(m[1]); }); pts.push(p); }
        trail.setAttribute('d', pts.length > 1 ? pts.map(function (q, i) { return (i ? 'L' : 'M') + (q[1] * S + S / 2) + ' ' + (q[0] * S + S / 2); }).join('') : '');
        rel.forEach(function (r, i) { r.style.opacity = ph === 1 ? win(t, 8200 + i * 500, 8600 + i * 500) : 0; });
        lib.forEach(function (c, i) { c.classList.toggle('best', i === 0 && t >= 12500); c.classList.toggle('dim', i > 0 && t >= 12500); });
        var sk = win(t, 16000, 16500); slotCard.style.opacity = sk; slotCard.style.transform = 'translateY(' + ((1 - sk) * 12).toFixed(1) + 'px)';
        newCard.style.opacity = win(t, 28800, 29300); newCard.style.transform = 'translateY(' + ((1 - win(t, 28800, 29300)) * -14).toFixed(1) + 'px)';
        shelf[2].classList.toggle('ev', t >= 29600); shelf[0].classList.toggle('best', false);
      }
    });
  })();

  /* ================= Figure 8: EvoSkill-GUI ================= */
  (function () {
    var fig = document.getElementById('eg'); if (!fig) return;
    // ¥8999 and ¥2888, the answers 2657 / 13186 and "about 13 of 20 items" are the paper's; other items illustrative
    var IT = [['Phone case', 39], ['USB-C cable', 29], ['Desk lamp', 159], ['Bluetooth speaker', 1299], ['Notebook set', 25], ['Water bottle', 89], ['Running shoes', 799], ['Coffee beans', 128], ['Backpack', 559], ['Mouse pad', 35],
      ['Tea set', 268], ['Umbrella', 49], ['Socks, 6 pairs', 59], ['Keyboard', 399], ['Plant pot', 45], ['Headphones', 499], ['Laptop', 8999], ['Towel set', 79], ['Robot vacuum', 2888], ['Pen set', 19]];
    var COL = ['#9bb7d4', '#c9d3a1', '#e8c27a', '#7d9bd1', '#e3a3a3', '#a3d3c9', '#d1a37d', '#8f7d6b', '#b6a3d9', '#c4c4c4'];
    var H = 38, VIEW = 266, MAX = IT.length * H + 30 - VIEW;
    var R1 = [[600, 0], [1600, 150], [2400, 112], [3500, 262], [4300, 228], [5600, 230]];
    var R2 = [[23400, 0], [24300, 182], [24900, 120], [25700, 246], [26300, 168], [26900, 230]];
    var R3 = [[32600, 0], [38200, MAX]];
    var L = ZH ? { tot: '前三名合计', gt: '真实值', st: '步', r1: '第 1 轮 · 滚动浏览中', seen: '看到 20 件中的 {n} 件', r3: 'SEEN_ITEMS {n} / TOTAL_ITEMS 20', end: '— 没有更多商品 —', endok: '已确认到达列表末尾' }
      : { tot: 'Top-3 total', gt: 'ground truth', st: 'steps', r1: 'Round 1 · scrolling', seen: '{n} of 20 items seen', r3: 'SEEN_ITEMS {n} / TOTAL_ITEMS 20', end: '— no more items —', endok: 'end of list verified' };
    var list = document.getElementById('eg-list'), ans = document.getElementById('eg-ans'), cnt = document.getElementById('eg-cnt'), hand = document.getElementById('eg-hand'), rows = [];
    function seenUpTo(y) { return Math.min(IT.length, Math.floor((y + VIEW) / H)); }
    player(fig, {
      PH: [0, 8000, 15000, 23000, 32000], END: 41000, q: 'f8t',
      build: function () {
        IT.forEach(function (it, i) { var r = el('div', 'eg-it', '<span class="sn">✓</span><span class="th" style="--c:' + COL[i % COL.length] + '"></span><span class="nm"></span><span class="pr">¥' + it[1] + '</span>', list); r.querySelector('.nm').textContent = it[0]; rows.push(r); });
        el('div', 'eg-it end', L.end, list);
      },
      hook: function (t, ph) {
        var y = 0, maxY = 0, round = 1, scrolling = false;
        if (ph === 0) { y = keys(R1, t); maxY = Math.max.apply(null, R1.filter(function (k) { return k[0] <= t; }).map(function (k) { return k[1]; }).concat([y])); scrolling = t > 600 && t < 5600; }
        else if (ph <= 2) { y = 230; maxY = 262; }
        else if (ph === 3) { round = 2; y = keys(R2, t); maxY = Math.max.apply(null, R2.filter(function (k) { return k[0] <= t; }).map(function (k) { return k[1]; }).concat([y])); scrolling = t > 23400 && t < 26900; }
        else { round = 3; y = keys(R3, t); maxY = y; scrolling = t > 32600 && t < 38200; }
        list.style.transform = 'translateY(' + (-y).toFixed(1) + 'px)';
        hand.style.opacity = scrolling ? 1 : 0;
        var n = seenUpTo(maxY), partial = round < 3;
        var answered = (ph === 0 && t >= 6500) || ph === 1 || ph === 2 || (ph === 3 && t >= 27000), done3 = ph === 4 && t >= 38800;
        rows.forEach(function (r, i) {
          r.classList.toggle('seen', i < n);
          var top3 = partial ? (i === 3 || i === 6 || i === 8) && answered : (i === 3 || i === 16 || i === 18) && i < n;
          r.classList.toggle('top', top3);
          r.classList.toggle('miss', partial && answered && (i === 16 || i === 18));
        });
        var a = '';
        if (answered && partial) a = '<span>' + L.tot + '</span><b class="no">2657</b><span class="no">✗</span><small>' + L.gt + ' 13186</small>';
        else if (done3) a = '<span>' + L.tot + '</span><b class="ok">13186</b><span class="ok">✓</span><small>11 ' + L.st + '</small>';
        if (ans._h !== a) { ans.innerHTML = a; ans._h = a; }
        var c = ph === 0 && !answered ? L.r1 : partial ? L.seen.replace('{n}', n) : (y >= MAX - 1 ? L.r3.replace('{n}', n) + ' · ' + L.endok : L.r3.replace('{n}', n));
        if (cnt._t !== c) { cnt.textContent = c; cnt._t = c; }
      }
    });
  })();

  /* ================= charts ================= */
  var C = { base: '#b4bbc6', base2: '#d5d9df', mute: '#6b7382', ink: '#20252d', p1: '#0a4d8c', p2: '#2f7d4f', p3: '#b7791f', p4: '#8a4fb0', ring: '#c9a46a' };
  function views(segId, legId, hostId, names, draws, legends, q) {
    var seg = document.getElementById(segId), leg = document.getElementById(legId), host = document.getElementById(hostId); if (!host) return;
    var cur = Q.has(q) ? +Q.get(q) : 0, w = 0;
    names.forEach(function (n, i) { var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === cur ? 'true' : 'false'); b.addEventListener('click', function () { cur = i; $$(seg, 'button').forEach(function (c, j) { c.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); w = 0; go(); }); seg.appendChild(b); });
    function go() { var nw = host.clientWidth; if (!nw || Math.abs(nw - w) < 2) return; w = nw; host.innerHTML = ''; leg.innerHTML = (legends[cur] || []).map(function (l) { return '<span><i style="' + (l[2] === 'ring' ? 'background:#fff;box-shadow:inset 0 0 0 2px ' + l[1] : 'background:' + l[1]) + '"></i>' + l[0] + '</span>'; }).join(''); var s = draws[cur](host, w); $$(host, 'svg.chart').forEach(function (x) { if (B.rise) B.rise(x); }); }
    go(); window.addEventListener('resize', go);
  }
  function svgc(host, W, H, label) { return sv('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img', 'aria-label': label }, host); }
  // grouped vertical bars
  function vbars(host, W, groups, series, opt) {
    var H = opt.h || 290, m = { l: 40, r: 10, t: 22, b: opt.sub ? 52 : 40 }, s = svgc(host, W, H, opt.label);
    var y0 = opt.min || 0, y1 = opt.max, Y = function (v) { return m.t + (H - m.t - m.b) * (1 - (v - y0) / (y1 - y0)); };
    for (var v = y0; v <= y1 + 1e-9; v += opt.step) { sv('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, s); sv('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, s, opt.fmt ? opt.fmt(v) : v); }
    var gw = (W - m.l - m.r) / groups.length, bw = Math.min(opt.bw || 30, (gw - 16) / series.length);
    groups.forEach(function (g, i) {
      var x0 = m.l + i * gw + (gw - bw * series.length) / 2;
      g.v.forEach(function (v, j) {
        if (v == null) return;
        var x = x0 + j * bw, hi = series[j][2];
        sv('rect', { x: x + 1.5, y: Y(v), width: bw - 3, height: Y(y0) - Y(v), rx: 2, fill: series[j][1], class: 'rb', style: '--d:' + (i * 120 + j * 50) + 'ms', 'data-tv': opt.fmt ? opt.fmt(v) : v, 'data-tl': series[j][0] + ' · ' + g.n, 'data-tc': series[j][1], tabindex: 0 }, s);
        if (hi || (opt.allVals && W > 520)) sv('text', { x: x + bw / 2, y: Y(v) - 5, 'text-anchor': 'middle', class: hi ? 'val-b rf' : 'val rf', fill: hi ? series[j][1] : '#4a5160', style: '--d:' + (i * 120 + j * 50) + 'ms' }, s, opt.fmt ? opt.fmt(v) : v);
      });
      sv('text', { x: m.l + i * gw + gw / 2, y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl-b' }, s, g.n);
      if (g.sub) sv('text', { x: m.l + i * gw + gw / 2, y: H - m.b + 34, 'text-anchor': 'middle', class: 'lbl' }, s, g.sub);
    });
    return s;
  }
  // horizontal bars, one row per item
  function hbars(host, W, rows, opt) {
    var narrow = W < 560, lw = narrow ? 128 : (opt.lw || 210), rh = opt.rh || 28, H = 14 + rows.length * rh + 26, x0 = lw, x1 = W - (narrow ? 40 : 56), s = svgc(host, W, H, opt.label);
    var X = function (v) { return x0 + (x1 - x0) * (v - opt.min) / (opt.max - opt.min); };
    for (var v = opt.min; v <= opt.max + 1e-9; v += opt.step) { sv('line', { x1: X(v), x2: X(v), y1: 8, y2: H - 22, class: 'grid' }, s); sv('text', { x: X(v), y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, opt.fmt ? opt.fmt(v) : v); }
    rows.forEach(function (r, i) {
      var y = 12 + i * rh;
      if (r.sep) { sv('text', { x: 0, y: y + rh * .62, class: 'lbl', fill: C.mute, 'font-style': 'italic' }, s, r.sep); return; }
      sv('text', { x: lw - 10, y: y + rh * .62, 'text-anchor': 'end', class: r.hi ? 'val-b' : 'lbl', fill: r.hi ? r.c : null, style: narrow ? 'font-size:11px' : null }, s, r.n);
      sv('rect', { x: X(opt.min), y: y + 4, width: Math.max(1, X(r.v) - X(opt.min)), height: rh - 10, rx: 3, fill: r.c, class: 'rbx', style: '--d:' + (i * 70) + 'ms', 'data-tv': opt.fmt ? opt.fmt(r.v) : r.v, 'data-tl': r.n, 'data-tc': r.c, tabindex: 0 }, s);
      sv('text', { x: X(r.v) + 6, y: y + rh * .62, class: (r.hi ? 'val-b' : 'val') + ' rf', fill: r.hi ? r.c : null, style: '--d:' + (i * 70) + 'ms' }, s, opt.fmt ? opt.fmt(r.v) : r.v);
    });
    return s;
  }

  /* ---- Figure 3: Skill0 ---- */
  (function () {
    var L = ZH ? { v: ['ALFWorld', 'Search-QA', '撤走技能'], x: '每步上下文 token（千）', y: '成功率（%）', me: 'Skill0（测试时无技能）', no: '测试时无技能', sk: '测试时技能在提示中', w: '测试时带技能', wo: '测试时不带技能', rows: ['Skill0：6 → 3 → 0', '六个文件一直保留：6, 6, 6', '不过滤（保留 Δ ≤ 0 的文件）', '随机选文件，不按 Δ 排序', '从不展示技能：0, 0, 0'], fs: 'Few-shot（技能在提示中）', zs: 'Zero-shot' }
      : { v: ['ALFWorld', 'Search-QA', 'Remove the skills'], x: 'context tokens per step (k)', y: 'success (%)', me: 'Skill0 (no skills at test)', no: 'no skills at test', sk: 'skills in prompt at test', w: 'tested with skills', wo: 'tested without skills', rows: ['Skill0: 6 → 3 → 0', 'keep all six: 6, 6, 6', 'no filter (keep Δ ≤ 0 files)', 'random files, not ranked by Δ', 'never show skills: 0, 0, 0'], fs: 'Few-shot (skills in prompt)', zs: 'Zero-shot' };
    // [name, tokens per step (k), success, kind, label dx, label dy, anchor]
    var ALF = [[L.zs, 1.21, 15.2, 'n', 8, 4, 'start'], [L.fs, 2.30, 29.3, 's', 0, -12, 'end'], ['GRPO', 1.02, 79.9, 'n', 8, 16, 'start'], ['AgentOCR', .38, 78.2, 'n', 9, 16, 'start'], ['EvolveR', 1.89, 44.1, 'n', 8, 4, 'start'], ['SkillRL', 2.21, 82.4, 's', -2, -12, 'end'], ['Skill0', .38, 87.9, 'me', 10, -8, 'start']];
    var SQA = [[L.zs, .48, 15.9, 'n', 8, 4, 'start'], [L.fs, .86, 17.9, 's', 0, -12, 'end'], ['GRPO', .61, 36.4, 'n', 8, 16, 'start'], ['AgentOCR', .26, 34.2, 'n', 9, 16, 'start'], ['SkillRL', .87, 38.9, 's', -2, -12, 'end'], ['Skill0', .18, 40.8, 'me', 10, -8, 'start']];
    function scat(D, xmax, xstep, ymax, ystep) {
      return function (host, W) {
        var H = 330, m = { l: 44, r: 16, t: 16, b: 44 }, s = svgc(host, W, H, 'Skill0 success against tokens');
        var X = function (v) { return m.l + (W - m.l - m.r) * v / xmax; }, Y = function (v) { return m.t + (H - m.t - m.b) * (1 - v / ymax); };
        for (var v = 0; v <= ymax + 1e-9; v += ystep) { sv('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, s); sv('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, s, v); }
        for (var x = 0; x <= xmax + 1e-9; x += xstep) sv('text', { x: X(x), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, s, +x.toFixed(2));
        sv('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle', class: 'lbl-b' }, s, L.x);
        sv('text', { x: m.l, y: m.t - 4, class: 'lbl-b' }, s, L.y);
        var narrow = W < 520;
        D.forEach(function (d, i) {
          var cx = X(d[1]), cy = Y(d[2]), me = d[3] === 'me', sk = d[3] === 's', col = me ? C.p1 : sk ? C.ring : C.base;
          sv('circle', { cx: cx, cy: cy, r: me ? 8 : 6, fill: sk ? '#fff' : col, stroke: col, 'stroke-width': sk ? 2.5 : 0, class: 'rf', style: '--d:' + (i * 90) + 'ms', 'data-tv': d[2] + '% · ' + d[1] + 'k', 'data-tl': d[0], 'data-tc': col, tabindex: 0 }, s);
          var lab = narrow && d[0].length > 12 ? d[0].split(' (')[0] : d[0];
          sv('text', { x: cx + d[4], y: cy + d[5], 'text-anchor': d[6], class: (me ? 'val-b' : 'lbl') + ' rf', fill: me ? C.p1 : C.ink, style: '--d:' + (i * 90 + 200) + 'ms' }, s, lab + ' ' + d[2]);
        });
        return s;
      };
    }
    function remove(host, W) {
      var R = [[L.rows[0], 86.3, 87.9, 1], [L.rows[1], 85.9, 72.6], [L.rows[2], 81.6, 78.9], [L.rows[3], 76.6, 62.9], [L.rows[4], null, 78.9]];
      var narrow = W < 560, lw = narrow ? 140 : 250, rh = 46, H = 16 + R.length * rh + 26, x0 = lw, x1 = W - 48, s = svgc(host, W, H, 'Skill0 with and without skills');
      var X = function (v) { return x0 + (x1 - x0) * (v - 50) / 50; };
      for (var v = 50; v <= 100; v += 10) { sv('line', { x1: X(v), x2: X(v), y1: 8, y2: H - 22, class: 'grid' }, s); sv('text', { x: X(v), y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, v); }
      R.forEach(function (r, i) {
        var y = 12 + i * rh, col = r[3] ? C.p1 : '#7d8592';
        sv('text', { x: lw - 10, y: y + 22, 'text-anchor': 'end', class: r[3] ? 'val-b' : 'lbl', fill: r[3] ? C.p1 : null, style: narrow ? 'font-size:11px' : null }, s, r[0]);
        if (r[1] != null) { sv('rect', { x: X(50), y: y + 4, width: X(r[1]) - X(50), height: 14, rx: 3, fill: '#fff', stroke: col, 'stroke-width': 1.5, class: 'rbx', style: '--d:' + (i * 90) + 'ms', 'data-tv': r[1] + '%', 'data-tl': r[0] + ' · ' + L.w, 'data-tc': col, tabindex: 0 }, s); sv('text', { x: X(r[1]) + 6, y: y + 15, class: 'val rf', style: '--d:' + (i * 90) + 'ms' }, s, r[1]); }
        sv('rect', { x: X(50), y: y + 20, width: X(r[2]) - X(50), height: 14, rx: 3, fill: col, class: 'rbx', style: '--d:' + (i * 90 + 60) + 'ms', 'data-tv': r[2] + '%', 'data-tl': r[0] + ' · ' + L.wo, 'data-tc': col, tabindex: 0 }, s);
        var dlt = r[1] != null ? (r[2] - r[1]) : null;
        sv('text', { x: X(r[2]) + 6, y: y + 31, class: 'val-b rf', fill: col, style: '--d:' + (i * 90 + 60) + 'ms' }, s, r[2] + (dlt != null ? '  (' + (dlt > 0 ? '+' : '−') + Math.abs(dlt).toFixed(1) + ')' : ''));
      });
      return s;
    }
    var LEG = [[L.me, C.p1], [L.no, C.base], [L.sk, C.ring, 'ring']];
    views('c1-v', 'c1-legend', 'c1', L.v, [scat(ALF, 2.5, .5, 100, 20), scat(SQA, 1.0, .2, 50, 10), remove], [LEG, LEG, [[L.w, '#7d8592', 'ring'], [L.wo, '#7d8592']]], 'f3');
  })();

  /* ---- Figure 5: SkillRise ---- */
  (function () {
    var L = ZH ? { v: ['一次尝试', '重试', '流水线开销'], sr: '成功率（%）', rt: '相对运行时间', k: '尝试次数' } : { v: ['One attempt', 'Retries', 'Pipeline cost'], sr: 'success (%)', rt: 'running time (× SkillRise)', k: 'attempts (Pass@k)' };
    var SER = [['PPO', '#cfd5dd'], ['GRPO', '#b4bbc6'], ['GiGPO', '#7fa3c6'], ['LaMer', '#c9a46a'], ['SkillRise', C.p2, 1]];
    var P1 = [['ALFWorld', [67.2, 79.7, 83.6, 76.7, 85.9]], ['WebShop', [74.2, 75.8, 77.3, 74.2, 84.4]], ['ScienceWorld', [39.1, 42.2, 46.1, 41.4, 54.6]]];
    var PK = { ALFWorld: [[83.6, 86.7, 89.1], [76.7, 86.7, 91.4], [85.9, 91.4, 92.2]], WebShop: [[77.3, 79.7, 80.5], [74.2, 87.5, 94.5], [84.4, 93.8, 96.1]], ScienceWorld: [[46.1, 50.8, 55.5], [41.4, 46.1, 46.8], [54.6, 58.5, 61.0]] };
    var PKS = [['GiGPO', '#7fa3c6'], ['LaMer', '#c9a46a'], ['SkillRise', C.p2, 1]];
    function one(host, W) { return vbars(host, W, P1.map(function (g) { return { n: g[0], v: g[1] }; }), SER, { h: 300, min: 0, max: 100, step: 20, label: 'SkillRise Pass@1', allVals: true, bw: 26 }); }
    function retries(host, W) {
      var wrap = el('div', 'c-panels', '', host), cols = W < 640 ? 1 : 3;
      Object.keys(PK).forEach(function (k, pi) {
        var box = el('div', 'c-panel', '<p class="c-t">' + k + '</p>', wrap); box.style.width = (100 / cols) + '%';
        var w = Math.floor(W / cols) - 8, H = 230, m = { l: 34, r: 34, t: 14, b: 34 }, s = svgc(box, w, H, k);
        var lo = k === 'ScienceWorld' ? 40 : 70, hi = k === 'ScienceWorld' ? 65 : 100, st = 5;
        var X = function (i) { return m.l + (w - m.l - m.r) * i / 2; }, Y = function (v) { return m.t + (H - m.t - m.b) * (1 - (v - lo) / (hi - lo)); };
        for (var v = lo; v <= hi; v += st * 2) { sv('line', { x1: m.l, x2: w - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, s); sv('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, s, v); }
        [1, 2, 3].forEach(function (n, i) { sv('text', { x: X(i), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, s, 'Pass@' + n); });
        PK[k].forEach(function (d, j) {
          var col = PKS[j][1], me = PKS[j][2];
          sv('path', { d: d.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join(''), fill: 'none', stroke: col, 'stroke-width': me ? 3 : 2, class: 'rl', pathLength: 1, style: '--d:' + (pi * 150 + j * 120) + 'ms' }, s);
          d.forEach(function (v, i) { sv('circle', { cx: X(i), cy: Y(v), r: me ? 4.5 : 3.5, fill: col, class: 'rf', style: '--d:' + (pi * 150 + j * 120 + i * 80) + 'ms', 'data-tv': v + '%', 'data-tl': PKS[j][0] + ' · Pass@' + (i + 1), 'data-tc': col, tabindex: 0 }, s); });
        });
        // end labels, nudged apart so they never overlap
        var labs = PK[k].map(function (d, j) { return { j: j, y: Y(d[2]) + 4, v: d[2] }; }).sort(function (a, b) { return a.y - b.y; });
        for (var i = 1; i < labs.length; i++) if (labs[i].y - labs[i - 1].y < 12) labs[i].y = labs[i - 1].y + 12;
        labs.forEach(function (l) { sv('text', { x: X(2) + 7, y: l.y, class: (PKS[l.j][2] ? 'val-b' : 'val') + ' rf', fill: PKS[l.j][1] }, s, l.v.toFixed(1)); });
      });
    }
    function cost(host, W) {
      var R = [['RetroAgent', 85.9, 6.0], ['SkillRL', 73.4, 4.3], ['SkillRise', 85.9, 1.0, 1]];
      var narrow = W < 560, lw = narrow ? 84 : 110, half = (W - lw - 20) / 2, rh = 44, H = 30 + R.length * rh + 26, s = svgc(host, W, H, 'Pipeline cost');
      var X1 = function (v) { return lw + (half - 46) * v / 100; }, X2 = function (v) { return lw + half + 20 + (half - 46) * v / 6; };
      sv('text', { x: lw, y: 14, class: 'lbl-b' }, s, L.sr); sv('text', { x: lw + half + 20, y: 14, class: 'lbl-b' }, s, L.rt);
      [0, 50, 100].forEach(function (v) { sv('line', { x1: X1(v), x2: X1(v), y1: 22, y2: H - 22, class: 'grid' }, s); sv('text', { x: X1(v), y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, v); });
      [0, 2, 4, 6].forEach(function (v) { sv('line', { x1: X2(v), x2: X2(v), y1: 22, y2: H - 22, class: 'grid' }, s); sv('text', { x: X2(v), y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, v + '×'); });
      R.forEach(function (r, i) {
        var y = 28 + i * rh, col = r[3] ? C.p2 : '#9aa3ae';
        sv('text', { x: lw - 10, y: y + 18, 'text-anchor': 'end', class: r[3] ? 'val-b' : 'lbl', fill: r[3] ? C.p2 : null }, s, r[0]);
        sv('rect', { x: X1(0), y: y + 4, width: X1(r[1]) - X1(0), height: 20, rx: 3, fill: col, class: 'rbx', style: '--d:' + (i * 100) + 'ms', 'data-tv': r[1] + '%', 'data-tl': r[0], 'data-tc': col, tabindex: 0 }, s);
        sv('text', { x: X1(r[1]) + 5, y: y + 18, class: 'val-b rf', fill: col }, s, r[1]);
        sv('rect', { x: X2(0), y: y + 4, width: X2(r[2]) - X2(0), height: 20, rx: 3, fill: r[3] ? C.p2 : '#c9a46a', class: 'rbx', style: '--d:' + (i * 100 + 200) + 'ms', 'data-tv': r[2].toFixed(1) + '×', 'data-tl': r[0], 'data-tc': col, tabindex: 0 }, s);
        sv('text', { x: X2(r[2]) + 5, y: y + 18, class: 'val-b rf', fill: r[3] ? C.p2 : '#8a6d12' }, s, r[2].toFixed(1) + '×');
      });
      return s;
    }
    views('c2-v', 'c2-legend', 'c2', L.v, [one, retries, cost], [SER, PKS, []], 'f5');
  })();

  /* ---- Figure 7: ViSkill ---- */
  (function () {
    var L = ZH ? { v: ['总体', '技能形式', '策略与技能库'], pro: '闭源模型', open: '开源模型', rl: '同一 3B 底座上的强化学习方法', ours: 'ViSkill', cold: 'ViSkill + 冷启动', form: ['文本技能', 'OCR 技能（文本渲染成图）', '视觉技能卡片'], pl: ['基础模型，无技能', '基础模型 + 未训练时收集的技能库', '基础模型 + 联合训练时收集的技能库', 'ViSkill（训练后的策略 + 技能库）'] }
      : { v: ['Overall', 'Skill form', 'Policy and library'], pro: 'proprietary', open: 'open-source', rl: 'RL on the same 3B backbone', ours: 'ViSkill', cold: 'ViSkill + cold start', form: ['Text-Skill', 'OCR-Skill (text rendered as image)', 'visual skill cards'], pl: ['base model, no skills', 'base + library built without training', 'base + library built with training', 'ViSkill (trained policy + library)'] };
    function overall(host, W) {
      var R = [[L.cold, .91, C.p3, 1], [L.ours, .89, C.p3, 1], ['AtlasVA', .87, '#7fa3c6'], ['VAGEN', .80, '#7fa3c6'], ['GPT-5', .70, '#9aa3ae'], ['o3', .69, '#9aa3ae'], ['o4-mini', .59, '#9aa3ae'], ['Gemini 2.5 Pro', .59, '#9aa3ae'], ['Claude 4.5 Sonnet', .58, '#9aa3ae'], ['GPT-4o', .52, '#9aa3ae'], ['Qwen2.5-VL-72B', .40, '#cfd5dd'], ['Qwen2.5-VL-3B', .09, '#cfd5dd']];
      return hbars(host, W, R.map(function (r) { return { n: r[0], v: r[1], c: r[2], hi: r[3] }; }), { min: 0, max: 1, step: .2, fmt: function (v) { return v.toFixed(2); }, label: 'ViSkill overall', lw: 170, rh: 26 });
    }
    var FS = [[L.form[0], '#c9ccd3'], [L.form[1], '#c9a46a'], [L.form[2], C.p3, 1]];
    var PS = [[L.pl[0], '#d5d9df'], [L.pl[1], '#c9a46a'], [L.pl[2], '#e0b36a'], [L.pl[3], C.p3, 1]];
    function form(host, W) { return vbars(host, W, [{ n: 'Sokoban', v: [.63, .68, .82] }, { n: 'FrozenLake', v: [.59, .62, .84] }], FS, { h: 280, min: 0, max: 1, step: .2, fmt: function (v) { return v.toFixed(2); }, allVals: true, bw: 46, label: 'skill form' }); }
    function pol(host, W) { return vbars(host, W, [{ n: 'Sokoban', v: [.14, .29, .41, .82] }, { n: 'FrozenLake', v: [.14, .33, .39, .84] }], PS, { h: 280, min: 0, max: 1, step: .2, fmt: function (v) { return v.toFixed(2); }, allVals: true, bw: 40, label: 'policy and library' }); }
    views('c3-v', 'c3-legend', 'c3', L.v, [overall, form, pol], [[[L.ours, C.p3], [L.rl, '#7fa3c6'], [L.pro, '#9aa3ae'], [L.open, '#cfd5dd']], FS, PS], 'f7');
  })();

  /* ---- Figure 9: EvoSkill-GUI ---- */
  (function () {
    var L = ZH ? { v: ['六个底座', '消融', '哪个文件修什么', '轮次'], base: '基础模型', ev: '+ EvoSkill-GUI', mw: 'MobileWorld（仅 GUI）', os: 'OSWorld-Verified', ab: ['完整 EvoSkill-GUI', '单文件技能', '去掉失败案例', '去掉规划文档', '去掉轨迹内即时修订', '基础模型尝试三次（pass@3）', '评审不做信息隔离', '基础模型'], fx: [['计划层面的错误', 'plan.md'], ['定位错误', 'backup.md'], ['缺少应急分支', 'recover.md']], rec: '修复成功', nrec: '未修复', rd: '轮次', sr: '成功率（%）' }
      : { v: ['Six backbones', 'Ablations', 'Which file fixes what', 'Rounds'], base: 'base model', ev: '+ EvoSkill-GUI', mw: 'MobileWorld (GUI-only)', os: 'OSWorld-Verified', ab: ['full EvoSkill-GUI', 'single-file skill', 'without failure examples', 'without planning docs', 'without in-rollout revision', 'base, three attempts (pass@3)', 'critic not isolated', 'base model'], fx: [['plan-level errors', 'plan.md'], ['grounding errors', 'backup.md'], ['missing contingencies', 'recover.md']], rec: 'recovered', nrec: 'not recovered', rd: 'evolution round', sr: 'success (%)' };
    function six(host, W) {
      var R = [{ sep: L.mw }, ['Qwen3.6-Plus', 53.3, 69.5], ['Claude-Sonnet-4.6', 57.1, 67.6], ['Qwen3.6-35B-A3B', 32.4, 44.8], ['MAI-UI-8B', 29.5, 37.1], { sep: L.os }, ['GUI-Owl-1.5-8B', 46.7, 54.8], ['Qwen3-VL-8B-Instruct', 23.8, 34.3]];
      var narrow = W < 560, lw = narrow ? 130 : 190, rh = 32, H = 10 + R.length * rh + 26, x0 = lw, x1 = W - (narrow ? 64 : 90), s = svgc(host, W, H, 'EvoSkill-GUI backbones');
      var X = function (v) { return x0 + (x1 - x0) * (v - 20) / 60; };
      for (var v = 20; v <= 80; v += 10) { sv('line', { x1: X(v), x2: X(v), y1: 6, y2: H - 22, class: 'grid' }, s); sv('text', { x: X(v), y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, v); }
      R.forEach(function (r, i) {
        var y = 10 + i * rh + rh / 2;
        if (r.sep) { sv('text', { x: 0, y: y + 4, class: 'lbl-b', fill: C.mute }, s, r.sep); return; }
        sv('text', { x: lw - 10, y: y + 4, 'text-anchor': 'end', class: 'lbl', style: narrow ? 'font-size:11px' : null }, s, r[0]);
        sv('line', { x1: X(r[1]), x2: X(r[2]), y1: y, y2: y, stroke: '#cdb6de', 'stroke-width': 4, 'stroke-linecap': 'round', class: 'rl', pathLength: 1, style: '--d:' + (i * 90) + 'ms' }, s);
        sv('circle', { cx: X(r[1]), cy: y, r: 5.5, fill: '#b4bbc6', class: 'rf', style: '--d:' + (i * 90) + 'ms', 'data-tv': r[1] + '%', 'data-tl': r[0] + ' · ' + L.base, 'data-tc': '#b4bbc6', tabindex: 0 }, s);
        sv('circle', { cx: X(r[2]), cy: y, r: 6.5, fill: C.p4, class: 'rf', style: '--d:' + (i * 90 + 300) + 'ms', 'data-tv': r[2] + '%', 'data-tl': r[0] + ' · ' + L.ev, 'data-tc': C.p4, tabindex: 0 }, s);
        sv('text', { x: X(r[1]) - 9, y: y + 4, 'text-anchor': 'end', class: 'val rf' }, s, r[1]);
        sv('text', { x: X(r[2]) + 10, y: y + 4, class: 'val-b rf', fill: C.p4, style: '--d:' + (i * 90 + 300) + 'ms' }, s, r[2] + '  +' + (r[2] - r[1]).toFixed(1));
      });
      return s;
    }
    function abl(host, W) {
      var V = [69.52, 66.67, 66.67, 65.71, 62.86, 62.8, 60.95, 53.3];
      return hbars(host, W, V.map(function (v, i) { return { n: L.ab[i], v: v, c: i === 0 ? C.p4 : i >= 5 ? '#c9ccd3' : '#bfa3d3', hi: i === 0 }; }), { min: 40, max: 75, step: 5, label: 'EvoSkill-GUI ablations', lw: 230 });
    }
    function fixes(host, W) {
      var R = [[L.fx[0], 23, 16], [L.fx[1], 12, 6], [L.fx[2], 4, 1]];
      var narrow = W < 560, lw = narrow ? 112 : 200, d = narrow ? 12 : 20, per = Math.max(6, Math.floor((W - lw - 110) / d)), rh = 0, s, H;
      var rowsH = R.map(function (r) { return Math.ceil(r[1] / per) * d + 22; }); H = rowsH.reduce(function (a, b) { return a + b; }, 0) + 10;
      s = svgc(host, W, H, 'repairability'); var y = 6;
      R.forEach(function (r, i) {
        sv('text', { x: lw - 12, y: y + 12, 'text-anchor': 'end', class: 'lbl-b', style: narrow ? 'font-size:11px' : null }, s, r[0][1]);
        sv('text', { x: lw - 12, y: y + 27, 'text-anchor': 'end', class: 'lbl', style: narrow ? 'font-size:10.5px' : null }, s, r[0][0]);
        for (var j = 0; j < r[1]; j++) { var cx = lw + (j % per) * d + d / 2, cy = y + Math.floor(j / per) * d + d / 2 + 2, ok = j < r[2]; sv('circle', { cx: cx, cy: cy, r: d * .36, fill: ok ? C.p4 : '#fff', stroke: ok ? C.p4 : '#c9ccd3', 'stroke-width': 1.6, class: 'rf', style: '--d:' + (i * 300 + j * 30) + 'ms' }, s); }
        var lx = lw + Math.min(r[1], per) * d + 8;
        sv('text', { x: lx, y: y + 13, class: 'val-b rf', fill: C.p4, style: '--d:' + (i * 300 + r[1] * 30) + 'ms' }, s, r[2] + '/' + r[1] + ' · ' + (100 * r[2] / r[1]).toFixed(1) + '%');
        y += rowsH[i];
      });
      return s;
    }
    function rounds(host, W) {
      var D = [56.2, 61.9, 68.6, 68.6, 69.5], H = 260, m = { l: 40, r: 30, t: 18, b: 40 }, s = svgc(host, W, H, 'evolution rounds');
      var X = function (i) { return m.l + (W - m.l - m.r) * i / 4; }, Y = function (v) { return m.t + (H - m.t - m.b) * (1 - (v - 50) / 25); };
      for (var v = 50; v <= 75; v += 5) { sv('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, s); sv('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, s, v); }
      D.forEach(function (v, i) { sv('text', { x: X(i), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, s, i + 1); });
      sv('text', { x: (m.l + W - m.r) / 2, y: H - 4, 'text-anchor': 'middle', class: 'lbl-b' }, s, L.rd);
      sv('line', { x1: m.l, x2: W - m.r, y1: Y(53.3), y2: Y(53.3), stroke: '#9aa3ae', 'stroke-dasharray': '4 4' }, s);
      sv('text', { x: W - m.r, y: Y(53.3) + 14, 'text-anchor': 'end', class: 'lbl', fill: C.mute }, s, L.base + ' 53.3');
      sv('path', { d: D.map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join(''), fill: 'none', stroke: C.p4, 'stroke-width': 3, class: 'rl', pathLength: 1 }, s);
      D.forEach(function (v, i) { sv('circle', { cx: X(i), cy: Y(v), r: 5, fill: C.p4, class: 'rf', style: '--d:' + (i * 150) + 'ms', 'data-tv': v + '%', 'data-tl': 'Qwen3.6-Plus · ' + L.rd + ' ' + (i + 1), 'data-tc': C.p4, tabindex: 0 }, s); sv('text', { x: X(i), y: Y(v) - 10, 'text-anchor': 'middle', class: 'val-b rf', fill: C.p4, style: '--d:' + (i * 150) + 'ms' }, s, v); });
      return s;
    }
    views('c4-v', 'c4-legend', 'c4', L.v, [six, abl, fixes, rounds], [[[L.base, '#b4bbc6'], [L.ev, C.p4]], [], [[L.rec, C.p4], [L.nrec, '#c9ccd3', 'ring']], [['Qwen3.6-Plus', C.p4]]], 'f9');
  })();
})();
