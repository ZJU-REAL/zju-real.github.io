/* PaperGym post, Figures 1, 2, 4 and 5. The instance is row 34 of PaperGym-20k (arXiv 2503.00034);
   criteria are quoted from its problem_rubrics / solution_rubrics / merged_rubrics / rubrics fields. */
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
  function rel(el, root) { var a = el.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }
  var T = ZH ? { play: '播放', pause: '暂停', plan: '计划', kept: '保留', merged: '已合并', rank: '第', mean: '组均值' } : { play: 'Play', pause: 'Pause', plan: 'Plan', kept: 'kept', merged: 'merged', rank: '#', mean: 'group mean' };

  function player(fig, cfg) {
    var PH = cfg.PH, END = cfg.END, CYCLE = END + 1200, n = PH.length;
    var tabs = $$(fig, '[data-go]'), pp = fig.querySelector('.sc-pp'), main = fig.querySelector('.sc-main');
    if (cfg.build) cfg.build();
    var types = $$(fig, '.fx-type').map(function (el) {
      var txt = el.textContent; el.textContent = '';
      var on = document.createElement('span'), off = document.createElement('span');
      on.className = 'on'; off.className = 'off'; off.textContent = txt; el.appendChild(on); el.appendChild(off);
      return { el: el, on: on, off: off, txt: txt, a: +el.dataset.a, b: +el.dataset.b, n: -1 };
    });
    var fx = $$(fig, '.fx'), ons = $$(fig, '[data-on]');
    function phaseOf(t) { var p = 0; for (var i = 1; i < n; i++) if (t >= PH[i]) p = i; return p; }
    function render(t) {
      var ph = phaseOf(t);
      if (fig.getAttribute('data-phase') !== String(ph)) fig.setAttribute('data-phase', ph);
      tabs.forEach(function (tb) { var i = +tb.dataset.go, bar = tb.querySelector('.sc-prog'); if (bar) bar.style.setProperty('--p', (i === ph ? win(t, PH[i], i < n - 1 ? PH[i + 1] : END) : 0).toFixed(3)); tb.classList.toggle('cur', i === ph); });
      fx.forEach(function (el) {
        var k = soft(win(t, +el.dataset.a, +el.dataset.b));
        if (el.dataset.x) k *= 1 - soft(win(t, +el.dataset.x, +el.dataset.x + 400));
        el.style.opacity = k.toFixed(3); el.style.transform = k > 0 && k < 1 ? 'translateY(' + ((1 - k) * 6).toFixed(1) + 'px)' : '';
      });
      ons.forEach(function (el) { el.classList.toggle('hit', t >= +el.dataset.on); });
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

  /* ================= Figure 1: the paper, cut in two ================= */
  (function () {
    var fig = document.getElementById('cut'); if (!fig) return;
    player(fig, { PH: [0, 7000, 11000], END: 18500, q: 'f1t' });
  })();

  /* ================= Figure 2: the rubric ================= */
  (function () {
    var fig = document.getElementById('rb'); if (!fig) return;
    var QR = ['Describes a method for dynamically assessing data quality without relying on fixed scoring thresholds.',
      'Includes a mechanism to preserve diversity across task variations (e.g., via clustering, coverage maximization, or adaptive sampling).',
      'Proposes a synthesis or augmentation step that generates new training examples to fill distributional gaps.',
      'Addresses computational feasibility by specifying a method that scales sub-linearly with dataset size …',
      'Explicitly mentions handling of inherent biases in curated data (e.g., via reweighting, debiasing, or adversarial methods).',
      'Compares the proposed method against at least two baseline approaches …',
      'Evaluates on at least two distinct instruction-tuning datasets to demonstrate generalizability.',
      'Reports evaluation metrics that separately measure both data quality … and diversity …',
      'Controls for confounding variables by keeping the base LLM fixed across all experimental conditions.',
      'Includes a reproducibility statement specifying random seeds, data splits, or hyperparameter configurations.'];
    var AR = ['Describes a two-stage framework that first selects representative instructions via clustering and optimization, then merges semantically similar instructions …',
      'Imposes a quality preservation constraint: the merged instruction’s quality score is at least a weighted sum of the originals’ …',
      'Incorporates a post-merging filtering step that uses perplexity or other fluency metrics to discard degraded outputs.',
      'Uses a similarity threshold (e.g., cosine similarity) to identify semantically close instruction pairs for merging.',
      'Employs topic-aware clustering to partition the training dataset into semantically coherent groups …',
      'Evaluates against established baselines such as Alpaca-52k, SuperFiltering, and LIMA on the same dataset.',
      'Uses multiple evaluation task groups (e.g., Translation, Language Analysis, Calculation) …',
      'Includes ablation studies that compare performance with and without the merging stage.',
      'Uses LLM-as-a-judge protocols (e.g., MT-Bench, AlpacaEval) combined with standard benchmark tasks …',
      'Includes qualitative analysis that demonstrates improvements in explanatory depth or knowledge integration.'];
    var ARANK = [1, 3, 5, 4, 2, 6, 8, 7, 9, 10];         // merged_rubrics order of solution_rubrics 1..10
    var QRANK = [16, 0, 0, 13, 17, 0, 14, 15, 11, 12];     // 0 = folded into an answer-grounded criterion
    var MERGE = [[1, 4, 8600], [2, 0, 9600], [5, 5, 10600]]; // question-only idx → answer-grounded idx, time
    var GEN = ZH ? ['满足细则的全部要求', '方案具体、可操作', '没有被忽视的缺陷', '理由充分', '成本与工作量合理', '没有伦理问题', '与整体方案一致']
      : ['Handles all criteria', 'Detailed, specific solution', 'No overlooked flaws or weaknesses', 'Well justified rationale', 'Cost and effort efficient', 'No ethical issues', 'Consistent with overall plan'];
    var qEl, aEl, qc = [], ac = [], count;
    function card(txt, i, side) { var d = document.createElement('div'); d.className = 'rcard ' + side; d.innerHTML = '<b class="rn">' + (i + 1) + '</b><span>' + txt + '</span><em class="badge"></em>'; return d; }
    player(fig, {
      PH: [0, 8000, 12800, 18000], END: 22500, q: 'f2t',
      build: function () {
        qEl = document.getElementById('rb-q'); aEl = document.getElementById('rb-a'); count = document.getElementById('rb-count');
        QR.forEach(function (t, i) { var c = card(t, i, 'q'); qEl.appendChild(c); qc.push(c); });
        AR.forEach(function (t, i) { var c = card(t, i, 'a'); aEl.appendChild(c); ac.push(c); });
        document.getElementById('rb-gen').innerHTML = GEN.map(function (g, i) { return '<span class="chip" data-on="' + (18600 + i * 220) + '">' + g + '</span>'; }).join('');
      },
      hook: function (t) {
        var shown = 0;
        qc.forEach(function (c, i) { var a = 400 + i * 280, k = soft(win(t, a, a + 350)); c.style.opacity = k; if (t >= a) shown++; });
        ac.forEach(function (c, i) { var a = 3400 + i * 280, k = soft(win(t, a, a + 350)); c.style.opacity = k; if (t >= a) shown++; });
        // merging: a question-only card slides onto its answer-grounded twin and fuses
        var merged = 0;
        MERGE.forEach(function (m) {
          var c = qc[m[0]], tw = ac[m[1]], k = ease(win(t, m[2], m[2] + 800));
          if (k > 0) {
            var r1 = rel(c, fig), r2 = rel(tw, fig);
            c.style.transform = 'translate(' + ((r2.x - r1.x) * k).toFixed(1) + 'px,' + ((r2.y - r1.y) * k).toFixed(1) + 'px) scale(' + (1 - .1 * k).toFixed(3) + ')';
            c.style.opacity = (1 - win(t, m[2] + 600, m[2] + 900)).toFixed(2);
            c.style.zIndex = 3;
          } else { c.style.transform = ''; c.style.zIndex = ''; }
          var done = t >= m[2] + 800; tw.classList.toggle('twin', done); if (done) merged++;
          tw.classList.toggle('flash', t >= m[2] + 700 && t < m[2] + 1500);
        });
        // ranking: every surviving card gets its rank; ranks 11-17 drop out
        var ranked = t >= 13300, out = 0;
        ac.forEach(function (c, i) { var b = c.querySelector('.badge'), on = t >= 13300 + ARANK[i] * 120; b.textContent = on ? T.rank + ARANK[i] : (c.classList.contains('twin') ? '×2 ' + T.merged : ''); c.classList.toggle('kept', t >= 16000); });
        qc.forEach(function (c, i) {
          if (!QRANK[i]) return; var b = c.querySelector('.badge'), on = t >= 13300 + QRANK[i] * 120;
          b.textContent = on ? T.rank + QRANK[i] : ''; var gone = t >= 15000 + (QRANK[i] - 11) * 150; c.classList.toggle('out', gone); if (gone) out++;
        });
        var total = shown - merged - out;
        if (t >= 18600) total = '10 + 7';
        count.textContent = total;
        fig.classList.toggle('ranked', ranked);
      }
    });
  })();

  /* ================= Figure 4: self-distillation ================= */
  (function () {
    var fig = document.getElementById('sd'); if (!fig) return;
    var CRIT = ZH ? ['两阶段：先聚类与优化选样，再合并相似指令', '按主题聚类，划分语义一致的组', '质量约束：合并结果不低于原指令的加权和', '用相似度阈值挑选要合并的指令对', '合并后用困惑度等指标过滤', '与 Alpaca-52k、SuperFiltering、LIMA 比较', '有无合并阶段的消融', '多个任务组（翻译、语言分析、计算）', 'LLM 评判加标准基准', '定性分析']
      : ['Two stages: select by clustering and optimization, then merge similar instructions', 'Topic-aware clustering into semantically coherent groups', 'Quality constraint: merged ≥ weighted sum of the originals', 'Similarity threshold to pick pairs to merge', 'Post-merge filter by perplexity or fluency', 'Baselines: Alpaca-52k, SuperFiltering, LIMA', 'Ablation with and without the merging stage', 'Several task groups (translation, analysis, calculation)', 'LLM-as-a-judge plus standard benchmarks', 'Qualitative analysis'];
    // [word, student p, teacher p, criterion (1-based) or 0]
    var W = [['First,', .62, .64, 0], ['cluster', .21, .78, 2], ['the', .9, .9, 0], ['instructions', .55, .6, 0], ['by', .7, .72, 0], ['topic', .18, .74, 2], ['and', .66, .66, 0], ['select', .3, .7, 1], ['representative', .22, .66, 1], ['examples;', .5, .55, 0],
      ['then', .6, .62, 0], ['merge', .12, .71, 1], ['pairs', .35, .5, 0], ['above', .4, .45, 0], ['a', .8, .8, 0], ['similarity', .2, .69, 4], ['threshold,', .33, .72, 4], ['keeping', .5, .52, 0], ['a', .8, .8, 0], ['merge', .45, .6, 0], ['only', .6, .6, 0], ['if', .7, .7, 0], ['its', .7, .7, 0], ['quality', .3, .62, 3], ['beats', .4, .45, 0], ['a', .8, .8, 0], ['weighted', .1, .64, 3], ['sum;', .3, .6, 3],
      ['filter', .35, .5, 0], ['by', .7, .7, 0], ['perplexity.', .09, .66, 5], ['Compare', .5, .52, 0], ['with', .7, .7, 0], ['Alpaca-52k,', .14, .7, 6], ['SuperFiltering,', .08, .63, 6], ['LIMA;', .1, .68, 6], ['ablate', .15, .58, 7], ['the', .8, .8, 0], ['merging', .4, .62, 7], ['step.', .5, .55, 0]];
    var plan, crit, toks = [], items = [];
    player(fig, {
      PH: [0, 7600, 14500], END: 20000, q: 'f4t',
      build: function () {
        plan = document.getElementById('sd-plan'); crit = document.getElementById('sd-crit');
        W.forEach(function (w) {
          var d = document.createElement('span'); d.className = 'tok';
          d.innerHTML = '<span class="bars"><i class="s"></i><i class="t"></i></span><span class="w">' + w[0] + '</span>';
          plan.appendChild(d); toks.push(d);
        });
        CRIT.forEach(function (c) { var li = document.createElement('li'); li.textContent = c; crit.appendChild(li); items.push(li); });
      },
      hook: function (t) {
        var lit = {};
        W.forEach(function (w, i) {
          var d = toks[i], a = 300 + i * 175, on = t >= a;
          d.style.visibility = on ? 'visible' : 'hidden';
          var kt = soft(win(t, 7900 + i * 140, 8300 + i * 140)), ku = ease(win(t, 15000 + i * 60, 17600 + i * 60));
          var s = w[1] + (w[2] - w[1]) * ku;
          var bars = d.querySelectorAll('i');
          bars[0].style.setProperty('--h', s.toFixed(3)); bars[1].style.setProperty('--h', (w[2] * kt).toFixed(3));
          var gap = (w[2] - s) * kt;
          d.classList.toggle('hot', gap > .28);
          d.classList.toggle('fixed', ku > .9 && w[2] - w[1] > .28);
          if (w[3] && kt > .5) lit[w[3]] = (lit[w[3]] || 0) + 1;
        });
        items.forEach(function (li, i) { li.classList.toggle('hit', !!lit[i + 1]); });
      }
    });
  })();

  /* ================= Figure 5: GRPO with the rubric as reward ================= */
  (function () {
    var fig = document.getElementById('gr'); if (!fig) return;
    // illustrative binary verdicts: 10 specialized criteria, 7 general criteria per plan
    var SP = ['1101110100', '1000110010', '1111111101', '0100010000', '1111011100', '1001100100', '1101111110', '0000110000'];
    var GN = ['1110111', '1010110', '1111111', '0010110', '1110111', '1010111', '1111111', '0010100'];
    var R = SP.map(function (s, i) { var a = s.split('').filter(function (c) { return c === '1'; }).length / 10, b = GN[i].split('').filter(function (c) { return c === '1'; }).length / 7; return .7 * a + .3 * b; });
    var mu = R.reduce(function (a, b) { return a + b; }, 0) / 8, sd = Math.sqrt(R.reduce(function (a, b) { return a + (b - mu) * (b - mu); }, 0) / 8) || 1;
    var ADV = R.map(function (r) { return (r - mu) / sd; });
    var order = R.map(function (_, i) { return i; }).sort(function (a, b) { return R[b] - R[a]; });
    var rankOf = []; order.forEach(function (p, k) { rankOf[p] = k; });
    var desk, sheets = [], slots = [];
    player(fig, {
      PH: [0, 2800, 11000], END: 18000, q: 'f5t',
      build: function () {
        desk = document.getElementById('gr-desk');
        for (var i = 0; i < 8; i++) {
          var slot = document.createElement('div'); slot.className = 'slot'; desk.appendChild(slot); slots.push(slot);
          var s = document.createElement('div'); s.className = 'sheet';
          s.innerHTML = '<p class="sh-h">' + T.plan + ' ' + (i + 1) + '</p><i class="ln"></i><i class="ln s"></i><i class="ln"></i><i class="ln m"></i>' +
            '<div class="sq">' + SP[i].split('').map(function () { return '<b></b>'; }).join('') + '</div>' +
            '<div class="dt">' + GN[i].split('').map(function () { return '<b></b>'; }).join('') + '</div>' +
            '<p class="sh-r"><span class="rv"></span><span class="adv"></span></p>';
          slot.appendChild(s); sheets.push(s);
        }
      },
      hook: function (t) {
        sheets.forEach(function (s, i) {
          var a = 200 + i * 230, k = soft(win(t, a, a + 500));
          var sq = s.querySelectorAll('.sq b'), dt = s.querySelectorAll('.dt b');
          SP[i].split('').forEach(function (v, j) { var on = t >= 3000 + j * 400 + i * 45; sq[j].className = on ? (v === '1' ? 'y' : 'n') : ''; });
          GN[i].split('').forEach(function (v, j) { var on = t >= 7200 + j * 420 + i * 40; dt[j].className = on ? (v === '1' ? 'y' : 'n') : ''; });
          var rv = s.querySelector('.rv'), av = s.querySelector('.adv');
          rv.textContent = t >= 11200 + i * 110 ? 'r = ' + R[i].toFixed(2) : '';
          var ka = ease(win(t, 14000, 15400));
          av.textContent = t >= 14000 ? (ADV[i] >= 0 ? '▲ +' : '▼ −') + Math.abs(ADV[i]).toFixed(2) : '';
          s.classList.toggle('up', t >= 14000 && ADV[i] >= 0); s.classList.toggle('down', t >= 14000 && ADV[i] < 0);
          // move to the slot of its rank
          var from = rel(slots[i], desk), to = rel(slots[rankOf[i]], desk);
          var dx = (to.x - from.x) * ka, dy = (to.y - from.y) * ka;
          s.style.opacity = k.toFixed(2);
          s.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + (dy + (1 - k) * -14).toFixed(1) + 'px)';
        });
      }
    });
  })();
})();
