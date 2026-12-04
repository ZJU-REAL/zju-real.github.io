/* Figures for "PaperGym". Numbers come from arXiv:2608.31119 (tables cited in each caption); the Figure 1 instance is row 34
   of PaperGym-20k (huggingface.co/datasets/CabbageWyh/PaperGym-Data). */
(function () {
  'use strict';
  var B = window.Blog, S = B.svg, reduce = B.reduce;
  var C = { q: '#2b6cb0', a: '#b7791f', t: '#7a5bb0', ok: '#3f8a4c', bad: '#c4553f', ink: '#151a22', mute: '#6b7382', line: '#e2e6ec', ghost: '#b5bcc6',
    base: '#b5bcc6', sft: '#8a93a2', opsd: '#7a5bb0', grpo: '#d9772b', rev: '#e0b98a', ours: '#2b6cb0', prop: '#9aa3ae', sci: '#6aa59a' };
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
      b.addEventListener('click', function () { press(el, i); onPick(i); });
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

  /* ---------- labels (translated in the Chinese copy) ---------- */
  var L = {
    play: 'Play', pause: 'Pause', plan: 'Plan', spec: 'specialized · 10', gen: 'general · 7', reward: 'reward', adv: 'advantage',
    strat: ['Untrained', 'SFT', 'OPSD only', 'GRPO only', 'GRPO→OPSD', 'OPSD→GRPO'], avg: 'Average of five benchmarks', delta: 'Change from the untrained model',
    bench: ['RubricHub Science', 'ResearchPlanGen-ML', 'ResearchQA', 'PaperGym-Innov', 'PaperGym-Design', 'Average'],
    trained: 'Qwen3-8B, trained on PaperGym', baseM: 'Qwen3-8B, untrained', groups: ['Trained on PaperGym', 'General-purpose', 'Scientific-task', 'Untrained base'],
    three: ['Trained on PaperGym-20k', 'Trained on RubricHub Science', 'Untrained Qwen3-1.7B'],
    crit: ['Overall', 'Goal alignment', 'Novel insight', 'Scientific soundness', 'Execution quality', 'Expected impact'],
    pw: ['Three-way', 'OPSD vs RubricHub OPSD', 'OPSD vs base', 'OPSD→GRPO vs base'], wins: 'trained model wins', loses: 'opponent wins', tie: 'tie',
    abl: ['Rubric', 'Teacher context', 'Reward mix'], innov: 'PaperGym-Innov', design: 'PaperGym-Design',
    t4: ['Full pipeline', 'Question-only criteria', 'Answer-grounded criteria only', 'Innovation dimension only', 'Qwen3-8B extracts', 'Qwen3-8B writes the rubric'],
    t5: ['Rubric (ours)', 'Reference answer', 'Rubric + reference answer'], t6: ['8 : 2', '7 : 3 (ours)', '6 : 4'],
    leak: 'criteria inferable from the question'
  };

  /* ---------- data ---------- */
  var T1 = { // [RubricHub Science, ResearchPlanGen-ML, ResearchQA, Innov, Design, Avg]  (paper Tables 1 and 7)
    '1.7B': [[31.84, 4.89, 55.14, 10.76, 8.58, 22.24], [31.95, 5.85, 57.36, 11.88, 8.50, 23.11], [34.31, 6.75, 60.61, 14.16, 10.45, 25.26], [31.62, 5.34, 55.67, 11.47, 8.60, 22.54], [34.09, 7.16, 61.86, 14.41, 11.35, 25.77], [34.90, 8.37, 65.93, 17.38, 12.45, 27.81]],
    '4B': [[41.97, 13.48, 63.15, 16.12, 13.89, 29.72], [41.57, 12.14, 64.87, 17.90, 15.04, 30.30], [44.03, 15.71, 66.93, 18.98, 15.06, 32.14], [43.64, 13.60, 66.97, 18.57, 15.95, 31.75], [44.34, 16.30, 70.03, 20.54, 17.64, 33.77], [45.15, 16.93, 70.74, 22.81, 18.19, 34.76]],
    '8B': [[46.07, 20.28, 66.65, 18.69, 17.03, 33.74], [45.29, 17.91, 67.53, 17.52, 15.68, 32.79], [47.41, 23.17, 69.17, 21.42, 18.04, 35.84], [48.09, 20.76, 71.02, 20.26, 19.17, 35.86], [48.36, 22.27, 72.53, 22.55, 20.53, 37.25], [49.41, 23.53, 73.48, 24.47, 21.88, 38.55]]
  };
  var OTHERS = [ // [name, group, values]
    ['Qwen3.5-Plus', 1, [63.74, 47.32, 75.12, 27.28, 27.07, 48.11]], ['GLM-5.1', 1, [63.93, 51.89, 78.69, 30.44, 28.73, 50.74]], ['Kimi K2.6', 1, [63.31, 54.49, 73.19, 31.12, 36.07, 51.64]],
    ['Claude-Sonnet-5', 1, [60.10, 60.03, 66.04, 36.17, 39.63, 52.39]], ['DeepSeek-V4-Flash', 1, [62.04, 52.97, 79.59, 29.82, 37.74, 52.43]], ['GPT-5.1', 1, [63.75, 61.66, 76.52, 36.59, 34.11, 54.53]],
    ['Intern-S1-Mini', 2, [42.69, 18.43, 68.60, 7.48, 4.48, 28.34]], ['Rebicon-Preview', 2, [56.83, 25.40, 76.59, 20.88, 20.42, 40.02]], ['S1-VL-RL', 2, [57.77, 29.23, 72.09, 22.31, 23.68, 41.02]]
  ];
  var LEAK = [['ResearchPlanGen-ArXiv', 34.10], ['ResearchPlanGen-ML', 31.29], ['ResearchQA', 19.22], ['RubricHub Science', 17.39], ['HealthBench', 11.90], ['PaperGym-Design', 4.97, 1], ['PaperGym-Innov', 4.71, 1], ['PaperGym-20k', 3.73, 1]];
  var WIN3 = [[58.1, 28.2, 13.7], [55.6, 28.9, 15.5], [58.4, 29.2, 12.4], [57.2, 28.9, 13.9], [54.6, 31.1, 14.3], [57.1, 29.3, 13.6]];
  var PW = [ // per comparison: rows in L.crit order, [trained wins, opponent wins, tie]
    [[68.0, 31.9, .2], [62.3, 27.0, 10.7], [54.6, 20.3, 25.0], [66.9, 31.7, 1.4], [68.1, 31.6, .3], [66.1, 29.5, 4.5]],
    [[73.6, 26.2, .2], [66.0, 23.8, 10.2], [63.2, 13.6, 23.2], [72.0, 26.8, 1.2], [71.9, 27.1, 1.1], [73.5, 23.0, 3.5]],
    [[68.2, 31.5, .3], [71.1, 23.9, 5.0], [80.0, 8.7, 11.3], [62.1, 37.3, .6], [66.3, 33.5, .2], [71.6, 24.2, 4.2]]
  ];
  var ABL = [
    [[14.16, 10.45], [13.19, 10.24], [12.29, 9.34], [14.13, 9.93], [13.19, 9.78], [12.16, 9.27]],
    [[14.16, 10.45], [13.08, 9.57], [13.81, 9.17]],
    [[14.63, 10.86], [17.17, 12.35], [16.40, 11.54]]
  ];

  /* ================= Result cards ================= */
  var CARDS = [
    { max: 40, d: 2, u: '%', rows: [['PaperGym-20k', 3.73, C.q], ['RubricHub Science', 17.39, C.ghost], ['ResearchPlanGen-ArXiv', 34.10, C.ghost]] },
    { max: 45, d: 2, u: '', rows: [[L.strat[0], 33.74, C.base], [L.strat[1], 32.79, C.sft], [L.strat[2], 35.84, C.opsd], [L.strat[3], 35.86, C.grpo], [L.strat[5], 38.55, C.ours]] },
    { max: 85, d: 2, u: '', rows: [[L.trained, 73.48, C.ours], ['Kimi K2.6', 73.19, C.prop], ['S1-VL-RL', 72.09, C.sci], [L.baseM, 66.65, C.base]] },
    { max: 70, d: 1, u: '%', rows: [[L.three[0], 58.1, C.q], [L.three[1], 28.2, C.ghost], [L.three[2], 13.7, C.base]] }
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

  /* ================= Figure 1: paper → environment → training ================= */
  (function () {
    var fig = document.querySelector('#fig-1 .p1'); if (!fig) return;
    var PH = [0, 8000, 17000, 25000], END = 33000, CYCLE = 34200, HOLD = 32800, RANK = 12900;
    var tabs = fig.querySelectorAll('.p1-tab'), pp = fig.querySelector('.p1-pp'), main = fig.querySelector('.p1-main');
    var types = [];
    Array.prototype.forEach.call(fig.querySelectorAll('.fx-type'), function (el) {
      var txt = el.textContent; el.textContent = '';
      var on = document.createElement('span'), off = document.createElement('span');
      on.className = 'on'; off.className = 'off'; off.textContent = txt;
      el.appendChild(on); el.appendChild(off);
      types.push({ el: el, on: on, off: off, txt: txt, a: +el.dataset.a, b: +el.dataset.b, n: -1 });
    });
    // Stage 3 (schematic): student and teacher next-token probabilities on a plan prefix
    var TOK = [['We', .55, .6], ['cluster', .18, .74, 1], ['instructions', .5, .62], ['by', .7, .72], ['topic', .22, .7, 1], [',', .6, .6], ['then', .45, .5], ['merge', .12, .68, 1], ['similar', .3, .64, 1], ['pairs', .4, .58], ['and', .66, .64], ['filter', .2, .6, 1], ['by', .7, .7], ['perplexity', .1, .55, 1]];
    var tokHost = document.getElementById('p1-toks'), tokEls = [];
    TOK.forEach(function (t) {
      var d = document.createElement('div'); d.className = 'p1-tok' + (t[3] ? ' hl' : '');
      d.innerHTML = '<div class="p1-bars"><i class="s"></i><i class="t"></i></div><span>' + t[0] + '</span>';
      tokHost.appendChild(d); tokEls.push(d);
    });
    // Stage 4 (schematic): four of eight rollouts with binary verdicts
    var ROLL = [[1, 1, 1, 0, 1, 1, 1, 0, 1, 0], [1, 0, 0, 0, 1, 1, 0, 0, 1, 0], [1, 1, 1, 1, 1, 1, 1, 1, 1, 0], [0, 1, 0, 0, 0, 1, 0, 0, 1, 0]];
    var GEN = [[1, 1, 1, 0, 1, 1, 1], [1, 0, 1, 0, 1, 1, 0], [1, 1, 1, 1, 1, 1, 1], [0, 0, 1, 0, 1, 1, 0]];
    var R = ROLL.map(function (v, i) { var s = v.reduce(function (a, b) { return a + b; }, 0) / 10, g = GEN[i].reduce(function (a, b) { return a + b; }, 0) / 7; return .7 * s + .3 * g; });
    var mu = R.reduce(function (a, b) { return a + b; }, 0) / R.length, sd = Math.sqrt(R.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / R.length) || 1;
    var ADV = R.map(function (r) { return (r - mu) / sd; });
    var rollHost = document.getElementById('p1-rolls');
    rollHost.innerHTML = '<div class="p1-head"><span>' + L.plan + '</span><span>' + L.spec + '</span><span class="gh">' + L.gen + '</span><span>' + L.reward + '</span><span>' + L.adv + '</span></div>' +
      ROLL.map(function (v, i) {
        return '<div class="p1-roll"><span class="nm">' + L.plan + ' ' + (i + 1) + '</span><span class="p1-dots">' + v.map(function () { return '<b></b>'; }).join('') + '</span><span class="p1-dots gen">' + GEN[i].map(function () { return '<b></b>'; }).join('') + '</span><span class="p1-r"></span><span class="p1-adv"><i></i></span></div>';
      }).join('');
    var rolls = rollHost.querySelectorAll('.p1-roll');
    var fx = fig.querySelectorAll('.fx');
    function render(t) {
      var ph = t < PH[1] ? 0 : t < PH[2] ? 1 : t < PH[3] ? 2 : 3;
      if (fig.getAttribute('data-phase') !== String(ph)) fig.setAttribute('data-phase', ph);
      Array.prototype.forEach.call(tabs, function (tb, i) { tb.querySelector('.p1-prog').style.setProperty('--p', win(t, PH[i], i < 3 ? PH[i + 1] : END).toFixed(3)); });
      Array.prototype.forEach.call(fx, function (el) {
        var k = soft(win(t, +el.dataset.a, +el.dataset.b));
        el.style.opacity = k.toFixed(3); el.style.transform = k < 1 ? 'translateY(' + ((1 - k) * 5).toFixed(1) + 'px)' : '';
      });
      types.forEach(function (ty) {
        var k = win(t, ty.a, ty.b), n = Math.round(k * ty.txt.length);
        if (n !== ty.n) { ty.n = n; ty.on.textContent = ty.txt.slice(0, n); ty.off.textContent = ty.txt.slice(n); }
        ty.el.classList.toggle('caret', k > 0 && k < 1);
      });
      fig.classList.toggle('ranked', t >= RANK);
      // distillation: teacher bars appear, then the student bars move toward them
      var kt = ease(win(t, 18300, 19800)), kd = ease(win(t, 20200, 23500));
      tokEls.forEach(function (el, i) {
        var tk = TOK[i], ks = soft(win(t, 18000 + i * 60, 18600 + i * 60));
        var bars = el.querySelectorAll('i');
        bars[0].style.setProperty('--h', (ks * (tk[1] + (tk[2] - tk[1]) * kd)).toFixed(3));
        bars[1].style.setProperty('--h', (kt * tk[2]).toFixed(3));
      });
      // GRPO: verdicts appear criterion by criterion, then rewards and advantages
      Array.prototype.forEach.call(rolls, function (row, i) {
        var dots = row.querySelectorAll('.p1-dots:not(.gen) b'), gd = row.querySelectorAll('.p1-dots.gen b');
        Array.prototype.forEach.call(dots, function (d, j) { var on = t >= 25800 + i * 250 + j * 220; d.className = on ? (ROLL[i][j] ? 'y' : 'n') : ''; });
        Array.prototype.forEach.call(gd, function (d, j) { var on = t >= 28000 + i * 200 + j * 160; d.className = on ? (GEN[i][j] ? 'y' : 'n') : ''; });
        var rr = row.querySelector('.p1-r'), showR = t >= 29700 + i * 150;
        rr.textContent = showR ? R[i].toFixed(2) : '';
        var bar = row.querySelector('.p1-adv i'), ka = ease(win(t, 30300, 31000)), a = ADV[i] * ka, w = Math.min(50, Math.abs(a) * 26);
        bar.style.width = w + '%'; bar.style.left = (a >= 0 ? 50 : 50 - w) + '%'; bar.style.background = a >= 0 ? C.ok : C.bad;
      });
      main.style.opacity = (1 - win(t, END, CYCLE)).toFixed(3);
    }
    var freeze = Q.has('f1t') ? +Q.get('f1t') : null;
    if (reduce && freeze === null) {
      render(HOLD);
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
    pp.addEventListener('click', function () {
      paused = !paused; pp.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pp.querySelector('span').textContent = paused ? L.play : L.pause;
      pp.querySelector('svg').innerHTML = paused ? '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>' : '<rect x="2" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/>';
      update();
    });
    Array.prototype.forEach.call(tabs, function (tb, i) { tb.addEventListener('click', function () { vt = PH[i]; render(now()); update(); }); });
    visible(fig, function (v) { inView = v; update(); });
    document.addEventListener('visibilitychange', update);
    render(now());
  })();

  /* ================= Figure 2: criterion leakage ================= */
  mount('p2', function (el, W) {
    var narrow = W < 560, lw = narrow ? 150 : 190, rh = 32, H = LEAK.length * rh + 28, vw = W - lw - 70, MX = 40;
    var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.leak }, el);
    [0, 10, 20, 30, 40].forEach(function (g) { S('line', { x1: lw + vw * g / MX, x2: lw + vw * g / MX, y1: 0, y2: H - 22, class: 'grid' }, s); S('text', { x: lw + vw * g / MX, y: H - 6, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, g + '%'); });
    LEAK.forEach(function (r, i) {
      var y = i * rh + 4, c = r[2] ? C.q : C.ghost, w = vw * r[1] / MX, dd = (i * 70) + 'ms';
      if (i === 5) S('line', { x1: 0, x2: W, y1: y - 3, y2: y - 3, stroke: C.line, 'stroke-dasharray': '3 4' }, s);
      S('text', { x: lw - 10, y: y + 16, 'text-anchor': 'end', class: r[2] ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, r[0]);
      S('rect', { x: lw, y: y + 5, width: w, height: 17, rx: 3, fill: c, class: 'rbx', style: '--d:' + dd, 'data-tl': r[0], 'data-tc': c, 'data-tv': r[1].toFixed(2) + '% ' + L.leak }, s);
      S('text', { x: lw + w + 6, y: y + 18, class: 'val-b rf', style: '--d:' + dd }, s, r[1].toFixed(2) + '%');
    });
    B.rise(s);
  });

  /* ================= Figure 3: training strategies ================= */
  (function () {
    var host = document.getElementById('p3'); if (!host) return;
    var SC = ['1.7B', '4B', '8B'], sc = qv('p3', 3) || 2, api;
    var COLS = [C.base, C.sft, C.opsd, C.grpo, C.rev, C.ours];
    legend(document.getElementById('p3-legend'), L.strat.map(function (n, i) { return [n, COLS[i]]; }));
    seg(document.getElementById('p3-s'), SC.map(function (x) { return 'Qwen3-' + x; }), sc, function (i) { sc = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var rows = T1[SC[sc]], narrow = W < 560, lw = narrow ? 92 : 120, rh = 26, top = 18, H1 = top + rows.length * rh + 8, vw = W - lw - 60, MX = 40;
      var gw = narrow ? 0 : 0, cw = (W - lw) / 5, top2 = H1 + 40, rh2 = 28, H = top2 + rows.length * rh2 + 6;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.avg }, el);
      S('text', { x: 0, y: 12, class: 'lbl-b', style: 'font-size:12.5px' }, s, L.avg);
      rows.forEach(function (r, i) {
        var y = top + i * rh, w = vw * r[5] / MX, dd = (i * 80) + 'ms';
        S('text', { x: lw - 10, y: y + 16, 'text-anchor': 'end', class: i === 5 ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, L.strat[i]);
        S('rect', { x: lw, y: y + 5, width: w, height: 16, rx: 3, fill: COLS[i], class: 'rbx', style: '--d:' + dd, 'data-tl': 'Qwen3-' + SC[sc] + ' · ' + L.strat[i], 'data-tc': COLS[i], 'data-tv': r[5].toFixed(2) }, s);
        S('text', { x: lw + w + 6, y: y + 17, class: (i === 5 ? 'val-b' : 'val') + ' rf', style: '--d:' + dd }, s, r[5].toFixed(2));
      });
      S('text', { x: 0, y: top2 - 22, class: 'lbl-b', style: 'font-size:12.5px' }, s, L.delta);
      for (var j = 0; j < 5; j++) S('text', { x: lw + j * cw + cw / 2, y: top2 - 6, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:' + (narrow ? 9.5 : 11) + 'px' }, s, narrow ? L.bench[j].replace('ResearchPlanGen-', 'RPG-').replace('PaperGym-', 'PG-').replace('RubricHub Science', 'RubricHub') : L.bench[j]);
      rows.forEach(function (r, i) {
        if (i === 0) return;
        var y = top2 + (i - 1) * rh2;
        S('text', { x: lw - 10, y: y + 17, 'text-anchor': 'end', class: i === 5 ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, L.strat[i]);
        for (var j = 0; j < 5; j++) {
          var dlt = r[j] - rows[0][j], k = Math.min(1, Math.abs(dlt) / 8), fill = dlt >= 0 ? 'rgba(43,108,176,' + (.12 + .7 * k).toFixed(2) + ')' : 'rgba(196,85,63,' + (.12 + .7 * k).toFixed(2) + ')';
          S('rect', { x: lw + j * cw + 2, y: y + 2, width: cw - 4, height: rh2 - 4, rx: 4, fill: fill, class: 'rf', style: '--d:' + (400 + i * 60 + j * 30) + 'ms', tabindex: 0, 'data-tl': L.strat[i] + ' · ' + L.bench[j], 'data-tv': r[j].toFixed(2) + ' (' + (dlt >= 0 ? '+' : '−') + Math.abs(dlt).toFixed(2) + ')' }, s);
          S('text', { x: lw + j * cw + cw / 2, y: y + 18, 'text-anchor': 'middle', class: 'rf', style: '--d:' + (400 + i * 60 + j * 30) + 'ms;font-size:12px;font-weight:600;pointer-events:none', fill: k > .6 ? '#fff' : '#2a303a' }, s, (dlt >= 0 ? '+' : '−') + Math.abs(dlt).toFixed(2));
        }
      });
      B.rise(s); B.replay(s);
    });
  })();

  /* ================= Figure 4: against other models ================= */
  (function () {
    var host = document.getElementById('p4'); if (!host) return;
    var bi = qv('p4', 6) === 0 ? 2 : qv('p4', 6), order = [2, 3, 4, 0, 1, 5], api;
    var GC = [C.ours, C.prop, C.sci, C.base];
    legend(document.getElementById('p4-legend'), L.groups.map(function (g, i) { return [g, GC[i]]; }));
    seg(document.getElementById('p4-b'), order.map(function (j) { return L.bench[j]; }), order.indexOf(bi), function (i) { bi = order[i]; api.redraw(); });
    api = mount(host, function (el, W) {
      var rows = [[L.trained, 0, T1['8B'][5]], [L.baseM, 3, T1['8B'][0]]].concat(OTHERS.map(function (o) { return [o[0], o[1], o[2]]; }));
      rows.sort(function (a, b) { return b[2][bi] - a[2][bi]; });
      var narrow = W < 560, lw = narrow ? 150 : 200, rh = 28, H = rows.length * rh + 26, MX = bi === 2 ? 90 : 70, vw = W - lw - 56;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.bench[bi] }, el);
      var ticks = bi === 2 ? [0, 30, 60, 90] : [0, 20, 40, 60];
      ticks.forEach(function (g) { S('line', { x1: lw + vw * g / MX, x2: lw + vw * g / MX, y1: 0, y2: H - 22, class: 'grid' }, s); S('text', { x: lw + vw * g / MX, y: H - 6, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, g); });
      rows.forEach(function (r, i) {
        var y = i * rh + 2, v = r[2][bi], w = vw * v / MX, c = GC[r[1]], dd = (i * 50) + 'ms', me = r[1] === 0;
        S('text', { x: lw - 10, y: y + 16, 'text-anchor': 'end', class: me ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, r[0]);
        S('rect', { x: lw, y: y + 5, width: w, height: 16, rx: 3, fill: c, class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + L.bench[bi], 'data-tc': c, 'data-tv': v.toFixed(2) }, s);
        S('text', { x: lw + w + 6, y: y + 17, class: (me ? 'val-b' : 'val') + ' rf', style: '--d:' + dd }, s, v.toFixed(2));
      });
      B.rise(s); B.replay(s);
    });
  })();

  /* ================= Figure 5: judge preferences ================= */
  (function () {
    var host = document.getElementById('p5'); if (!host) return;
    var lg = document.getElementById('p5-legend'), view = qv('p5', 4), api;
    seg(document.getElementById('p5-v'), L.pw, view, function (i) { view = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var three = view === 0, K = three ? [[L.three[0], C.q], [L.three[1], '#9fc7cf'], [L.three[2], '#2b3a67']] : [[L.wins, C.q], [L.loses, '#e0a48f'], [L.tie, '#d3d8df']];
      legend(lg, K);
      var data = three ? WIN3 : PW[view - 1];
      var narrow = W < 560, lw = narrow ? 118 : 150, rh = 34, H = data.length * rh + 26, vw = W - lw - 10;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.pw[view] }, el);
      [0, 25, 50, 75, 100].forEach(function (g) { S('line', { x1: lw + vw * g / 100, x2: lw + vw * g / 100, y1: 0, y2: H - 22, class: 'grid' }, s); S('text', { x: lw + vw * g / 100, y: H - 6, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, g + '%'); });
      data.forEach(function (r, i) {
        var y = i * rh + 2, x = lw, tot = r[0] + r[1] + r[2], dd = (i * 70) + 'ms';
        if (i === 1) S('line', { x1: 0, x2: W, y1: y - 2, y2: y - 2, stroke: C.line, 'stroke-dasharray': '3 4' }, s);
        S('text', { x: lw - 10, y: y + 19, 'text-anchor': 'end', class: i === 0 ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, L.crit[i]);
        r.forEach(function (v, k) {
          var w = vw * v / tot;
          S('rect', { x: x, y: y + 6, width: Math.max(0, w - 1), height: 20, fill: K[k][1], class: 'rbx', style: '--d:' + dd, 'data-tl': L.crit[i] + ' · ' + K[k][0], 'data-tc': K[k][1], 'data-tv': v.toFixed(1) + '%' }, s);
          if (w > 34) S('text', { x: x + w / 2, y: y + 20, 'text-anchor': 'middle', class: 'rf', style: '--d:' + dd + ';font-size:11px;font-weight:700;pointer-events:none', fill: k === 2 && !three ? '#4a5160' : k === 1 && !three ? '#5a2a1e' : '#fff' }, s, v.toFixed(1));
          x += w;
        });
      });
      B.rise(s); B.replay(s);
    });
  })();

  /* ================= Figure 6: ablations ================= */
  (function () {
    var host = document.getElementById('p6'); if (!host) return;
    var view = qv('p6', 3), api;
    legend(document.getElementById('p6-legend'), [[L.innov, C.q], [L.design, C.a]]);
    seg(document.getElementById('p6-v'), L.abl, view, function (i) { view = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var names = [L.t4, L.t5, L.t6][view], data = ABL[view], narrow = W < 560, lw = narrow ? 150 : 220, rh = 44, H = data.length * rh + 24, vw = W - lw - 56, MX = 20;
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.abl[view] }, el);
      [0, 5, 10, 15, 20].forEach(function (g) { S('line', { x1: lw + vw * g / MX, x2: lw + vw * g / MX, y1: 0, y2: H - 20, class: 'grid' }, s); S('text', { x: lw + vw * g / MX, y: H - 5, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, g); });
      var best = [0, 1].map(function (k) { return Math.max.apply(null, data.map(function (r) { return r[k]; })); });
      data.forEach(function (r, i) {
        var y = i * rh + 4, dd = (i * 80) + 'ms';
        S('text', { x: lw - 10, y: y + 22, 'text-anchor': 'end', class: r[0] === best[0] ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, names[i]);
        [[r[0], C.q, L.innov, best[0]], [r[1], C.a, L.design, best[1]]].forEach(function (q, k) {
          var w = vw * q[0] / MX, yy = y + 3 + k * 17;
          S('rect', { x: lw, y: yy, width: w, height: 14, rx: 3, fill: q[1], class: 'rbx', style: '--d:' + dd, 'data-tl': names[i] + ' · ' + q[2], 'data-tc': q[1], 'data-tv': q[0].toFixed(2) }, s);
          S('text', { x: lw + w + 6, y: yy + 11, class: (q[0] === q[3] ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:11.5px' }, s, q[0].toFixed(2));
        });
      });
      B.rise(s); B.replay(s);
    });
  })();
})();
