/* Remedy-RAG post. Figures 1-7 are timeline scenes; Figure 8 is a chart with three views.
   Numbers marked "paper" come from arXiv 2612.11788 (Figure 8 and Tables 2, 6, 10, 11, 35, 36). */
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
  function sgn(v, d) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d === undefined ? 3 : d); }
  var T = ZH ? { play: '播放', pause: '暂停' } : { play: 'Play', pause: 'Pause' };

  /* ---------- shared data (paper) ---------- */
  var REG = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'];
  var RDESC = ZH ? ['覆盖充分 · 无冲突 · 有把握', '覆盖不足 · 相关性低 · 有冲突', '覆盖不足 · 相关性低 · 无冲突', '覆盖不足 · 相关性高 · 有把握', '覆盖不足 · 相关性高 · 没把握', '覆盖充分 · 有冲突 · 噪声多', '覆盖充分 · 有冲突 · 相关性高', '覆盖充分 · 无冲突 · 没把握']
    : ['covered · consistent · sure', 'thin · off-topic · conflicting', 'thin · off-topic · consistent', 'thin · on-topic · sure', 'thin · on-topic · unsure', 'covered · conflicting · noisy', 'covered · conflicting · on-topic', 'covered · consistent · unsure'];
  var WF = [
    { id: 'qr', name: ZH ? '查询修复' : 'Query repair', ops: ['rewrite', 'retrieve', 'verify', 'answer', 'abstain'],
      g: ZH ? '只改写缺失或被遮蔽的关系，保留已解析的实体；检索这一缺口，在获得支持或缺口无法补全时停止。' : 'Rewrite only a missing or obscured relation, keep resolved entities, retrieve the gap, and stop at support or an unrecoverable gap.' },
    { id: 'mh', name: ZH ? '多跳补全' : 'Multi-hop completion', ops: ['decompose', 'retrieve', 'verify', 'answer', 'abstain'],
      g: ZH ? '最多分解三个未解决的跳；以已验证的桥接实体为条件检索每个缺失关系。' : 'Decompose at most three unresolved hops and retrieve each missing relation from its verified bridge entity.' },
    { id: 'dn', name: ZH ? '证据去噪' : 'Evidence denoising', ops: ['rerank', 'compress', 'verify', 'answer', 'abstain'],
      g: ZH ? '直接的关系支持优先于话题重合；只保留承载答案的陈述，不再引回已丢弃的内容。' : 'Prefer direct relational support to topical overlap; keep only answer-bearing claims and do not bring discarded ones back.' },
    { id: 'cr', name: ZH ? '冲突消解' : 'Contradiction resolution', ops: ['verify', 'rerank', 'retrieve', 'answer', 'abstain'],
      g: ZH ? '定位有争议的命题，按直接性、权威性和时间排序证据，只检索缺失的判别信息。' : 'Localize the disputed claim, rank evidence by directness, authority and time, and retrieve only a missing discriminator.' },
    { id: 'lc', name: ZH ? '轻量确认' : 'Lightweight confirmation', ops: ['retrieve', 'verify', 'answer', 'abstain'],
      g: ZH ? '针对薄弱的关键事实最多做一次窄检索；确认后立即作答，否则放弃。' : 'Issue at most one narrow lookup for the weak answer-critical fact; answer on confirmation, otherwise abstain.' }];
  var OPS = ['retrieve', 'rewrite', 'rerank', 'compress', 'decompose', 'verify', 'answer', 'abstain'];
  // Paper Figure 8: growing-fold paired utility gain, rows = WF order, cols = R1..R8
  var GAIN = [[-0.0297, 0.0825, 0.2414, 0.0281, 0.1807, 0.0745, 0.0537, 0.0866],
    [-0.3096, 0.1692, 0.1952, -0.0255, 0.2720, 0.1352, 0.2050, 0.1830],
    [-0.0561, 0.0440, 0.0660, -0.0031, 0.0703, 0.1741, 0.1513, 0.0420],
    [-0.0395, 0.2133, 0.0487, -0.0126, 0.0586, 0.1432, 0.2693, 0.0554],
    [0.0396, 0.0685, 0.1005, 0.0103, 0.1855, 0.0533, 0.0843, 0.2210]];
  // Paper Table 11: provisional workflow (index into WF), certification estimate, S.E., simultaneous LCB
  var CERT = [[4, 0.010, 0.015, -0.027], [3, 0.139, 0.025, 0.077], [0, 0.161, 0.020, 0.111], [0, 0.045, 0.027, -0.022],
    [1, 0.205, 0.017, 0.163], [2, 0.176, 0.020, 0.126], [3, 0.191, 0.021, 0.139], [4, 0.153, 0.026, 0.088]];
  var SHARE = [16.1, 7.6, 12.4, 8.2, 18.9, 15.8, 11.7, 9.3]; // Table 6 test shares
  var NONE = ZH ? '不干预' : 'No intervention';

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

  /* ================= Figure 1: one workflow, two questions ================= */
  (function () {
    var fig = document.getElementById('rv'); if (!fig) return;
    var MH = GAIN[1], bars = [], LO = -0.34, HI = 0.3;
    player(fig, {
      PH: [0, 9000, 18500], END: 25500, q: 'f1t',
      build: function () {
        var box = document.getElementById('rv-bars');
        REG.forEach(function (r, i) {
          var c = el('div', 'rb-col' + (i === 4 ? ' a' : i === 0 ? ' b' : ''), '', box);
          var plot = el('div', 'rb-plot', '', c);
          el('i', 'rb-zero', '', plot).style.top = (HI / (HI - LO) * 100) + '%';
          var b = el('b', 'rb-bar ' + (MH[i] < 0 ? 'neg' : 'pos'), '', plot);
          var v = el('em', 'rb-v ' + (MH[i] < 0 ? 'neg' : 'pos'), sgn(MH[i]), plot);
          if (i === 4 || i === 0) el('span', 'rb-q fx', i === 4 ? 'A' : 'B', plot).dataset.a = 21800, plot.lastChild.dataset.b = 22200;
          el('p', 'rb-r', '<b>' + r + '</b><small>' + RDESC[i] + '</small>', c);
          bars.push({ b: b, v: v, val: MH[i] });
        });
      },
      hook: function (t) {
        var z = HI / (HI - LO);
        bars.forEach(function (o, i) {
          var k = ease(win(t, 19000 + i * 220, 19800 + i * 220)), h = Math.abs(o.val) * k / (HI - LO) * 100;
          o.b.style.height = h + '%';
          o.b.style.top = (o.val >= 0 ? z * 100 - h : z * 100) + '%';
          o.v.style.top = (o.val >= 0 ? z * 100 - h : z * 100 + h) + '%';
          o.v.style.opacity = win(t, 19500 + i * 220, 19900 + i * 220);
        });
      }
    });
  })();

  /* ================= Figure 2: the noise amplification loop ================= */
  (function () {
    var fig = document.getElementById('lp'); if (!fig) return;
    var rows = [
      { id: 'a', s0: { snr: .60, cov: .27, con: .09 }, ev: [{ t: 1500, d: { snr: .04, cov: .59, con: .01 },
        slip: '<span class="sl-t">Dean Parisot</span>… born to Ellen James and Aldo Parisot …', cls: 'new' }] },
      { id: 'b', s0: { snr: .41, cov: .66, con: .38 }, ev: [
        { t: 7300, d: { snr: -.08, cov: .01, con: .06 }, slip: '<span class="sl-t">Michael B. Jordan</span>… American actor, known for Creed …', cls: 'junk' },
        { t: 9900, d: { snr: -.08, cov: .01, con: .06 }, slip: '<span class="sl-t">Jordan Brand</span>… a Nike brand named after the player …', cls: 'junk' },
        { t: 12500, d: { snr: -.08, cov: .01, con: .06 }, slip: '<span class="sl-t">Michael Jordan</span>… starred in Space Jam (1996) …', cls: 'junk' }] }];
    var SAY = ZH ? { a: '一次检索取回缺失的关系；覆盖度上升，离开 R5。', b0: '又一篇同模式、不同人物的段落；相关性下降，冲突上升。', b1: '预算耗尽，仍在 R6；伯克利那段已被挤到第 6 位。', left: '离开 R5', again: '仍在 R6 ×' }
      : { a: 'One retrieval fetches the missing relation; coverage jumps and the state leaves R5.', b0: 'Another passage of the same pattern about another Jordan: relevance falls, contradiction rises.', b1: 'Budget spent, still in R6; the Berkeley passage now ranks 6th.', left: 'left R5', again: 'R6 again ×' };
    player(fig, {
      PH: [0, 7000, 16000], END: 22500, q: 'f2t',
      build: function () {
        rows.forEach(function (r) {
          var root = document.getElementById('lp-' + r.id), tray = root.querySelector('.tray');
          r.g = {}; $$(root, '.gz').forEach(function (g) { r.g[g.dataset.g] = { b: g.querySelector('b'), em: g.querySelector('em') }; });
          r.coins = $$(root, '.coins i'); r.badge = root.querySelector('.badge-r'); r.say = root.querySelector('.lp-say');
          r.ev.forEach(function (e) { e.el = el('div', 'slip sm ' + e.cls, e.slip); tray.insertBefore(e.el, tray.firstChild); });
        });
      },
      hook: function (t) {
        rows.forEach(function (r) {
          var s = { snr: r.s0.snr, cov: r.s0.cov, con: r.s0.con };
          r.ev.forEach(function (e, i) {
            var k = ease(win(t, e.t + 300, e.t + 1200));
            for (var key in e.d) s[key] += e.d[key] * k;
            var a = soft(win(t, e.t + 100, e.t + 700));
            e.el.style.maxHeight = (a * 64).toFixed(1) + 'px'; e.el.style.opacity = a.toFixed(2);
            e.el.style.marginBottom = (a * 6).toFixed(1) + 'px'; e.el.style.paddingTop = e.el.style.paddingBottom = (a * 6).toFixed(1) + 'px';
            e.el.style.borderWidth = a > 0 ? '' : '0';
          });
          for (var key in r.g) { var v = clamp(s[key]); r.g[key].b.style.width = (v * 100).toFixed(1) + '%'; r.g[key].em.textContent = v.toFixed(2); }
          r.coins.forEach(function (c, i) { c.classList.toggle('spent', !!(r.ev[i] && t >= r.ev[i].t)); });
        });
        var A = rows[0], B = rows[1];
        var leftA = t >= 2900; A.badge.textContent = leftA ? SAY.left : 'R5'; A.badge.classList.toggle('ok', leftA);
        A.say.textContent = t >= 3000 ? SAY.a : '';
        var again = 0; B.ev.forEach(function (e) { if (t >= e.t + 1300) again++; });
        B.badge.textContent = again ? SAY.again + again : 'R6'; B.badge.classList.toggle('bad', again > 0);
        B.badge.classList.toggle('flash', B.ev.some(function (e) { return t >= e.t + 1300 && t < e.t + 2000; }));
        B.say.textContent = t >= 14200 ? SAY.b1 : t >= 8600 ? SAY.b0 : '';
      }
    });
  })();

  /* ================= Figure 3: success is not credit ================= */
  (function () {
    var fig = document.getElementById('cr'); if (!fig) return;
    var runs = [];
    player(fig, {
      PH: [0, 6500, 13000], END: 19500, q: 'f3t',
      build: function () {
        $$(fig, '.runs').forEach(function (r) {
          var t0 = +r.dataset.t;
          r.dataset.runs.split('').forEach(function (c, j) { runs.push({ e: el('i', 'run ' + (c === '1' ? 'y' : 'n'), c === '1' ? '✓' : '✗', r), t: t0 + j * 420 }); });
        });
      },
      hook: function (t) { runs.forEach(function (r) { r.e.classList.toggle('on', t >= r.t); }); }
    });
  })();

  /* ================= Figure 4: discover ================= */
  (function () {
    var fig = document.getElementById('ds'); if (!fig) return;
    var SL = ZH ? [['只改写段落中从未提到的那个关系，保留实体。', '若段落命中了词的另一种含义，改写后再检索一次。'],
      ['对已解析的实体检索下一个关系，而不是整个问题。', '每一跳先验证，再把它当作桥接实体。'],
      ['段落模式相同但实体不同时，按直接支持重排。', '只保留承载答案的陈述，不再引回已丢弃的。'],
      ['两段落矛盾时，去找能裁决二者的那一个事实。', '只回答一个裁决后的陈述，不合并互斥的说法。'],
      ['段落几乎能回答时，只做一次窄检索来确认。', '关键事实一经确认立即作答；检索失败则放弃。']]
      : [['Rewrite only the relation the passages never mention; keep the entities.', 'If passages match the wrong sense of a term, rephrase and retrieve once.'],
      ['Retrieve the next relation for the resolved entity, not the full question.', 'Verify each hop before using it as a bridge.'],
      ['Rerank by direct support when passages share a pattern but not the entity.', 'Keep only answer-bearing claims; do not bring discarded ones back.'],
      ['When two passages disagree, fetch the one fact that decides between them.', 'Answer one adjudicated claim; never merge incompatible ones.'],
      ['If the passages almost answer it, make one narrow lookup to confirm.', 'Answer as soon as the key fact is confirmed; abstain if the lookup fails.']];
    // scattered start positions as fractions of the bottom area (x, y), one per slip in pile order
    var SC = [[.42, .02], [.05, .30], [.70, .05], [.22, .10], [.55, .32], [.01, .04], [.30, .36], [.78, .28], [.12, .55], [.62, .58]];
    var slips = [], cards = [], bot;
    player(fig, {
      PH: [0, 6000, 11000, 16000], END: 23000, q: 'f4t',
      build: function () {
        bot = document.getElementById('ds-bot');
        
        WF.forEach(function (w, c) {
          var pile = el('div', 'pile ' + w.id, '', bot);
          SL[c].forEach(function (s, j) { var e = el('div', 'rs-slip' + (c === 1 && j === 0 ? ' mine' : ''), s, pile); slips.push({ e: e, i: slips.length }); });
          var card = el('div', 'wcard ' + w.id, '<p class="wf ' + w.id + '">' + w.name + '</p><p class="ops">' + OPS.map(function (o) { return '<code' + (w.ops.indexOf(o) >= 0 ? ' class="sel"' : '') + '>' + o + '</code>'; }).join('') + '</p><p class="wg">' + w.g + '</p>', pile);
          cards.push(card);
        });
      },
      hook: function (t) {
        var W = bot.clientWidth, H = bot.clientHeight, narrow = W < 600;
        slips.forEach(function (s) {
          var i = s.i, a = soft(win(t, 11200 + i * 150, 11600 + i * 150));
          s.e.style.opacity = a.toFixed(2);
          var k = narrow ? 1 : ease(win(t, 12900 + i * 110, 14100 + i * 110));
          if (k < 1) {
            s.e.style.transform = '';
            var r = rel(s.e, bot), dx = SC[i][0] * W - r.x, dy = SC[i][1] * H - r.y;
            s.e.style.transform = 'translate(' + (dx * (1 - k)).toFixed(1) + 'px,' + (dy * (1 - k)).toFixed(1) + 'px) rotate(' + ((i % 2 ? 3 : -3) * (1 - k)).toFixed(1) + 'deg)';
          } else s.e.style.transform = '';
        });
        cards.forEach(function (c, i) { var k = soft(win(t, 16300 + i * 650, 16800 + i * 650)); c.style.opacity = k.toFixed(2); c.classList.toggle('lit', t >= 16900 + i * 650); });
      }
    });
  })();

  /* ================= Figure 5: probe and tree ================= */
  (function () {
    var fig = document.getElementById('pr'); if (!fig) return;
    var NAME = ZH ? { cov: '覆盖度', snr: '相关性', con: '冲突度', conf: '置信度' } : { cov: 'coverage', snr: 'relevance', con: 'contradiction', conf: 'confidence' };
    // nodes: [x, y, label] in a 1000 x 300 box; leaves in tree order R3 R2 R5 R4 R8 R1 R6 R7
    var N = [[500, 34, 'cov', .587], [250, 118, 'snr', .422], [750, 118, 'con', .194], [125, 202, 'con', .239], [375, 202, 'conf', .618], [625, 202, 'conf', .546], [875, 202, 'snr', .563]];
    var KIDS = [[1, 2], [3, 4], [5, 6], ['R3', 'R2'], ['R5', 'R4'], ['R8', 'R1'], ['R6', 'R7']];
    var LEAF = ['R3', 'R2', 'R5', 'R4', 'R8', 'R1', 'R6', 'R7'];
    var PATH = [[0, 10600, '0.27 ≤ 0.587'], [1, 11900, '0.60 > 0.422'], [4, 13200, '0.33 ≤ 0.618']];
    var gs = [], nodes = [], edges = {}, leaves = {}, pops = [];
    player(fig, {
      PH: [0, 4500, 10000], END: 17500, q: 'f5t',
      build: function () {
        $$(fig, '.pg').forEach(function (p) { gs.push({ v: p.querySelector('.pg-v'), b: p.querySelector('i b'), val: +p.querySelector('.pg-v').dataset.v, t: +p.querySelector('.pg-v').dataset.t }); });
        var tree = document.getElementById('tree'), svg = document.getElementById('tree-e'), NS = 'http://www.w3.org/2000/svg';
        function line(x1, y1, x2, y2, key) { var l = document.createElementNS(NS, 'path'); l.setAttribute('d', 'M' + x1 + ' ' + (y1 + 14) + ' L' + x2 + ' ' + (y2 - 14)); l.setAttribute('vector-effect', 'non-scaling-stroke'); svg.appendChild(l); edges[key] = l; }
        N.forEach(function (nd, i) {
          KIDS[i].forEach(function (k, j) {
            if (typeof k === 'number') line(nd[0], nd[1], N[k][0], N[k][1], i + '-' + k);
            else { var li = LEAF.indexOf(k); line(nd[0], nd[1], 62.5 + 125 * li, 270, i + '-' + k); }
          });
          var e = el('div', 'tn', '<span>' + NAME[nd[2]] + ' ≤ ' + nd[3].toFixed(3) + '</span>', tree);
          e.style.left = nd[0] / 10 + '%'; e.style.top = nd[1] / 3 + '%'; nodes.push(e);
        });
        LEAF.forEach(function (r, i) {
          var e = el('div', 'tl', '<b>' + r + '</b><small>' + RDESC[REG.indexOf(r)] + '</small>', tree);
          e.style.left = (62.5 + 125 * i) / 10 + '%'; e.style.top = 270 / 3 + '%'; leaves[r] = e;
        });
        PATH.forEach(function (p) { var e = el('em', 'tp', p[2], tree); e.style.left = N[p[0]][0] / 10 + '%'; e.style.top = N[p[0]][1] / 3 + '%'; pops.push(e); });
        el('p', 'tlegend', ZH ? '≤ 走左，> 走右' : '≤ goes left, > goes right', tree);
      },
      hook: function (t) {
        gs.forEach(function (g) { var k = ease(win(t, g.t, g.t + 900)); g.v.textContent = (g.val * k).toFixed(2); g.b.style.width = (g.val * k * 100).toFixed(1) + '%'; });
        nodes.forEach(function (n) { n.classList.remove('on'); });
        for (var key in edges) edges[key].classList.remove('on');
        PATH.forEach(function (p, i) {
          if (t >= p[1]) nodes[p[0]].classList.add('on');
          pops[i].classList.toggle('on', t >= p[1] + 200);
        });
        if (t >= 11300) edges['0-1'].classList.add('on');
        if (t >= 12600) edges['1-4'].classList.add('on');
        if (t >= 13900) edges['4-R5'].classList.add('on');
        leaves.R5.classList.toggle('on', t >= 14300);
      }
    });
  })();

  /* ================= Figure 6: the verification ledger ================= */
  (function () {
    var fig = document.getElementById('vf'); if (!fig) return;
    var cells = [], best = [], certs = [];
    var LO = -0.06, HI = 0.24;
    function col(v) { var a = Math.min(1, Math.abs(v) / 0.28); return v >= 0 ? 'rgba(42,111,151,' + (0.10 + 0.72 * a).toFixed(2) + ')' : 'rgba(196,85,63,' + (0.14 + 0.72 * a).toFixed(2) + ')'; }
    player(fig, {
      PH: [0, 7000, 10500], END: 19000, q: 'f6t',
      build: function () {
        var g = document.getElementById('vf-grid');
        el('span', 'h0', '', g);
        REG.forEach(function (r, i) { el('span', 'hr', '<b>' + r + '</b><small>' + SHARE[i] + '%</small>', g); });
        WF.forEach(function (w, ri) {
          el('span', 'rl', '<i class="dot ' + w.id + '"></i>' + w.name, g);
          GAIN[ri].forEach(function (v, ci) {
            var c = el('span', 'cell' + (v >= 0.2 ? ' hi' : ''), sgn(v, 2), g); c.style.background = col(v);
            cells.push({ e: c, t: 500 + (ri * 8 + ci) * 120 });
            if (CERT[ci][0] === ri) best.push({ e: c, t: 7300 + ci * 330 });
          });
        });
        var ce = document.getElementById('vf-cert');
        el('span', 'rl', ZH ? '在 2,000 个新问题上认证' : 'Certified on 2,000 new questions', ce);
        var z = HI / (HI - LO) * 100;
        CERT.forEach(function (c, i) {
          var box = el('div', 'cc', '', ce), plot = el('div', 'cc-plot', '', box);
          el('i', 'cc-zero', '', plot).style.top = z + '%';
          var bar = el('b', 'cc-bar' + (c[3] <= 0 ? ' fail' : ''), '', plot), dot = el('em', 'cc-dot ' + WF[c[0]].id, '', plot);
          var lcb = el('small', 'cc-l' + (c[3] <= 0 ? ' fail' : ''), sgn(c[3]), plot);
          var v = el('p', 'cc-v ' + (c[3] > 0 ? WF[c[0]].id : 'none'), c[3] > 0 ? '✓ ' + WF[c[0]].name : '∅ ' + NONE, box);
          certs.push({ c: c, bar: bar, dot: dot, lcb: lcb, v: v, t: 11200 + i * 600 });
        });
      },
      hook: function (t) {
        cells.forEach(function (c) { c.e.classList.toggle('on', t >= c.t); });
        best.forEach(function (b) { b.e.classList.toggle('best', t >= b.t); });
        fig.classList.toggle('dimrest', t >= 7300);
        certs.forEach(function (o) {
          var c = o.c, a = soft(win(t, o.t, o.t + 300)), k = ease(win(t, o.t + 250, o.t + 900));
          var yEst = (HI - c[1]) / (HI - LO) * 100, yL = (HI - (c[1] + (c[3] - c[1]) * k)) / (HI - LO) * 100;
          o.dot.style.top = yEst + '%'; o.dot.style.opacity = a;
          o.bar.style.top = yEst + '%'; o.bar.style.height = Math.max(0, yL - yEst) + '%';
          o.lcb.style.top = yL + '%'; o.lcb.style.opacity = win(t, o.t + 800, o.t + 1000);
          o.v.style.opacity = soft(win(t, o.t + 1000, o.t + 1300));
        });
      }
    });
  })();

  /* ================= Figure 7: the deployed map ================= */
  (function () {
    var fig = document.getElementById('mp'); if (!fig) return;
    var TK = [
      ['Who is the father of the director of Red 2?', [.60, .27, .09, .33], 4],
      ['When was the Eiffel Tower completed?', [.72, .91, .05, .88], 0],
      ['Which university does Michael I. Jordan teach at?', [.31, .71, .46, .52], 5],
      ['How many seats does the Bundestag have?', [.74, .78, .52, .47], 6],
      ['Who wrote the theme song of Cheers?', [.66, .68, .08, .41], 7],
      ['what is the name of the dog in the sandlot', [.30, .22, .11, .29], 2],
      ['Are Coldplay and Keane both from England?', [.66, .45, .12, .81], 3],
      ['In what year did the composer of Carmen die?', [.35, .31, .44, .50], 1]];
    var PN = ZH ? ['相关性', '覆盖度', '冲突度', '置信度'] : ['Rel', 'Cov', 'Con', 'Conf'];
    var EX = [['Qwen3-8B', [24.3, 28.2, 47.5]], ['Qwen3-32B', [30.0, 22.5, 47.5]], ['GPT-5.4', [34.0, 18.5, 47.5]]];
    var EXN = ZH ? ['不干预', '按置信度分流（R5、R8）', '按证据分流（R2、R3、R6、R7）'] : ['no intervention', 'confidence-gated (R5, R8)', 'evidence-gated (R2, R3, R6, R7)'];
    var ASSIGN = [-1, 3, 0, -1, 1, 2, 3, 4];
    var slots = [], qEl, pbEl, goEl, tk, exRows = [], cur = -2;
    player(fig, {
      PH: [0, 6500, 13500], END: 21000, q: 'f7t',
      build: function () {
        qEl = document.getElementById('mp-q'); pbEl = document.getElementById('mp-pb'); goEl = document.getElementById('mp-go'); tk = document.getElementById('mp-tk');
        var map = document.getElementById('mp-map');
        el('p', 'k', ZH ? '工作流映射 · 8 个证据状态' : 'Workflow map · eight evidence states', map);
        REG.forEach(function (r, i) {
          var a = ASSIGN[i], s = el('div', 'slot ' + (a < 0 ? 'none' : WF[a].id), '', map);
          el('span', 'sl-r', '<b>' + r + '</b><small>' + RDESC[i] + '</small>', s);
          el('span', 'sl-w', a < 0 ? '∅ ' + NONE : WF[a].name, s);
          var bar = el('i', 'sl-bar', '<b></b>', s), pct = el('em', 'sl-p', '', s);
          slots.push({ e: s, b: bar.firstChild, p: pct, v: SHARE[i], gate: [0, 3].indexOf(i) >= 0 ? 0 : [4, 7].indexOf(i) >= 0 ? 1 : 2 });
        });
        var exb = document.getElementById('mp-exb');
        el('p', 'ex-key', EXN.map(function (n, i) { return '<span><i class="g' + i + '"></i>' + n + '</span>'; }).join(''), exb);
        EX.forEach(function (x) {
          var row = el('div', 'ex-row', '<span class="ex-n">' + x[0] + '</span>', exb), bar = el('div', 'ex-bar', '', row), segs = [];
          x[1].forEach(function (v, j) { segs.push(el('b', 'g' + j, '<span>' + v.toFixed(1) + '%</span>', bar)); });
          exRows.push({ segs: segs, v: x[1] });
        });
      },
      hook: function (t, ph) {
        var idx = t < 6700 ? 0 : t < 12400 ? Math.min(7, 1 + Math.floor((t - 6700) / 800)) : -1;
        if (idx !== cur) {
          cur = idx;
          if (idx >= 0) {
            qEl.textContent = TK[idx][0];
            pbEl.innerHTML = TK[idx][1].map(function (v, j) { return '<span><small>' + PN[j] + '</small>' + v.toFixed(2) + '</span>'; }).join('');
            goEl.innerHTML = '→ <b>' + REG[TK[idx][2]] + '</b> · ' + (ASSIGN[TK[idx][2]] < 0 ? '∅ ' + NONE : WF[ASSIGN[TK[idx][2]]].name);
          } else {
            qEl.textContent = ZH ? '3,000 个测试问题（NQ、HotpotQA、2Wiki）' : '3,000 test questions (NQ, HotpotQA, 2Wiki)';
            pbEl.innerHTML = ''; goEl.innerHTML = ZH ? '其中 <b>24.3%</b> 不附加任何工作流' : '<b>24.3%</b> get no workflow at all';
          }
        }
        var tIn = idx === 0 ? 300 : idx > 0 ? 6700 + (idx - 1) * 800 : 12400;
        tk.style.opacity = ph === 2 ? 0 : soft(win(t, tIn, tIn + 300)).toFixed(2);
        $$(pbEl, 'span').forEach(function (s, j) { s.style.opacity = idx === 0 ? win(t, 900 + j * 350, 1200 + j * 350) : 1; });
        goEl.style.opacity = idx === 0 ? win(t, 2500, 2800) : 1;
        slots.forEach(function (s, i) {
          var hitT = idx === 0 ? 2800 : tIn + 250;
          s.e.classList.toggle('hit', idx >= 0 && TK[idx][2] === i && t >= hitT);
          var k = ease(win(t, 12000 + i * 120, 12900 + i * 120));
          s.b.style.width = (s.v / 20 * 100 * k).toFixed(1) + '%'; s.p.textContent = k > 0 ? (s.v * k).toFixed(1) + '%' : '';
          s.e.classList.toggle('gate0', ph === 2 && s.gate === 0);
          s.e.classList.toggle('gate1', ph === 2 && s.gate === 1);
        });
        exRows.forEach(function (r, i) {
          var k = ease(win(t, 14000 + i * 1300, 15000 + i * 1300));
          r.segs.forEach(function (s, j) { s.style.width = (r.v[j] * k).toFixed(2) + '%'; s.firstChild.style.opacity = k > .9 ? 1 : 0; });
        });
      }
    });
  })();

  /* ================= Figure 8: results ================= */
  (function () {
    var root = document.getElementById('rs'); if (!root || !window.Blog) return;
    var S = Blog.svg, ACC = '#0a4d8c', GREY = '#9aa3ae', INK = '#20252d';
    var L = ZH ? { gpu: '一次性适配开销（GPU 小时）', f1: '宏平均 F1', bare: '基础协议', w: '无证据状态', s: '使用证据状态', cost: '归一化推理开销', f1s: 'F1' }
      : { gpu: 'One-time adaptation cost (GPU-hours)', f1: 'Macro F1', bare: 'bare protocol', w: 'Without the evidence state', s: 'With the evidence state', cost: 'Normalized inference cost', f1s: 'F1' };
    function scatter() {
      var W = 760, H = 380, m = { l: 56, r: 24, t: 18, b: 48 }, x0 = 0, x1 = 155, y0 = 0.25, y1 = 0.55;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
      function X(v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); } function Y(v) { return H - m.b - (v - y0) / (y1 - y0) * (H - m.t - m.b); }
      [0.25, 0.30, 0.35, 0.40, 0.45, 0.50, 0.55].forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: 'grid' }, svg); S('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, svg, (v * 100).toFixed(0)); });
      [0, 25, 50, 75, 100, 125, 150].forEach(function (v) { S('text', { x: X(v), y: H - m.b + 18, 'text-anchor': 'middle', class: 'lbl' }, svg, v); });
      S('text', { x: (W + m.l) / 2, y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, L.gpu);
      S('text', { x: 14, y: (H - m.b + m.t) / 2, 'text-anchor': 'middle', transform: 'rotate(-90 14 ' + (H - m.b + m.t) / 2 + ')', class: 'lbl' }, svg, L.f1);
      var P = [['Standard RAG', 0, .2744, 'r'], ['SeaKR', 0, .4023, 'r'], ['Search-R1', 67.8, .4328, 'r'], ['DeepRAG-RLon', 78.6, .4614, 'r'], ['HiPRAG', 146.3, .4941, 'b'], ['CW-GRPO', 139.8, .4970, 'tl'], ['Remedy-RAG', 27.8, .5083, 'tl', 1], ['Remedy-RAG+RL', 101.0, .5332, 't', 1]];
      S('path', { d: 'M' + X(139.8) + ' ' + Y(.497) + ' L' + (X(27.8) + 9) + ' ' + (Y(.5083) + 1), stroke: ACC, 'stroke-width': 1.4, 'stroke-dasharray': '4 4', fill: 'none' }, svg);
      S('text', { x: (X(139.8) + X(27.8)) / 2, y: Y(.503) + 18, 'text-anchor': 'middle', class: 'lbl', fill: ACC }, svg, ZH ? '算力 −80.1%，F1 +1.1' : '−80.1% compute, +1.1 F1');
      P.forEach(function (p) {
        S('circle', { cx: X(p[1]), cy: Y(p[2]), r: p[4] ? 7 : 5.5, fill: p[4] ? ACC : '#fff', stroke: p[4] ? ACC : GREY, 'stroke-width': 2 }, svg);
        var dx = p[3] === 'r' ? 10 : p[3] === 'tl' ? -10 : 0, dy = p[3] === 'r' ? 4 : p[3] === 'b' ? 20 : -12, an = p[3] === 'r' ? 'start' : p[3] === 'tl' ? 'end' : 'middle';
        S('text', { x: X(p[1]) + dx, y: Y(p[2]) + dy, 'text-anchor': an, class: p[4] ? 'val' : 'lbl', fill: p[4] ? ACC : INK }, svg, p[0] + ' ' + (p[2] * 100).toFixed(1));
      });
      return svg;
    }
    function ablation() {
      var R = ZH ? [[L.w, null], ['全局最优单一工作流', .470], ['按历史成功率复用', .470], ['按问题相似度复用', .478], ['仅按问题路由', .491], ['由执行器自选', .496], [L.s, null], ['单一工作流，按状态准入', .503], ['策略树，点估计', .512], ['策略树，经认证（Remedy-RAG）', .528, 1]]
        : [[L.w, null], ['Best single workflow everywhere', .470], ['Reuse by past success', .470], ['Reuse by question similarity', .478], ['Router on the question only', .491], ['Executor chooses', .496], [L.s, null], ['Single workflow, gated by state', .503], ['Policy tree, point estimates', .512], ['Policy tree, certified (Remedy-RAG)', .528, 1]];
      var W = 760, rh = 30, m = { l: 270, r: 60, t: 10 }, H = m.t + R.length * rh + 30, x0 = .44, x1 = .54;
      var svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
      function X(v) { return m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r); }
      [.44, .46, .48, .50, .52, .54].forEach(function (v) { S('line', { x1: X(v), x2: X(v), y1: m.t, y2: H - 26, class: 'grid' }, svg); S('text', { x: X(v), y: H - 8, 'text-anchor': 'middle', class: 'lbl' }, svg, v.toFixed(2)); });
      S('line', { x1: X(.448), x2: X(.448), y1: m.t, y2: H - 26, stroke: '#c4553f', 'stroke-dasharray': '3 3' }, svg);
      S('text', { x: X(.448) + 4, y: m.t + 10, class: 'lbl', fill: '#c4553f' }, svg, L.bare + ' 0.448');
      R.forEach(function (r, i) {
        var y = m.t + i * rh + rh / 2;
        if (r[1] === null) { S('text', { x: 8, y: y + 5, class: 'lbl-b', fill: INK }, svg, r[0]); return; }
        S('text', { x: m.l - 10, y: y + 4, 'text-anchor': 'end', class: r[2] ? 'val' : 'lbl', fill: r[2] ? ACC : INK }, svg, r[0]);
        S('rect', { x: X(x0), y: y - 8, width: X(r[1]) - X(x0), height: 16, rx: 3, fill: r[2] ? ACC : i > 6 ? '#7fa3c6' : '#c9ced6' }, svg);
        S('text', { x: X(r[1]) + 6, y: y + 4, class: 'val', fill: r[2] ? ACC : INK }, svg, r[1].toFixed(3));
      });
      return svg;
    }
    function executors() {
      var D = [['Qwen3-8B', .4481, .5284, .7740, .5890], ['Qwen3-32B', .5122, .5738, .8614, .6086], ['GPT-5.4', .5478, .6012, .8257, .5375]];
      var W = 760, H = 250, svg = S('svg', { viewBox: '0 0 ' + W + ' ' + H, class: 'chart', role: 'img' });
      function panel(ox, pw, title, lo, hi, a, b, better) {
        function X(v) { return ox + 100 + (v - lo) / (hi - lo) * (pw - 120); }
        S('text', { x: ox, y: 18, class: 'lbl-b', fill: INK }, svg, title);
        for (var v = lo; v <= hi + 1e-9; v += (hi - lo) / 4) { S('line', { x1: X(v), x2: X(v), y1: 34, y2: H - 30, class: 'grid' }, svg); S('text', { x: X(v), y: H - 12, 'text-anchor': 'middle', class: 'lbl' }, svg, v.toFixed(2)); }
        D.forEach(function (d, i) {
          var y = 64 + i * 56;
          S('text', { x: ox, y: y + 4, class: 'lbl', fill: INK }, svg, d[0]);
          S('line', { x1: X(d[a]), x2: X(d[b]), y1: y, y2: y, stroke: ACC, 'stroke-width': 3, opacity: .35 }, svg);
          S('circle', { cx: X(d[a]), cy: y, r: 6, fill: '#fff', stroke: GREY, 'stroke-width': 2 }, svg);
          S('circle', { cx: X(d[b]), cy: y, r: 7, fill: ACC }, svg);
          var delta = better === 'up' ? '+' + ((d[b] - d[a]) * 100).toFixed(1) : '−' + ((1 - d[b] / d[a]) * 100).toFixed(1) + '%';
          S('text', { x: (X(d[a]) + X(d[b])) / 2, y: y - 11, 'text-anchor': 'middle', class: 'val', fill: ACC }, svg, delta);
        });
      }
      panel(0, 380, L.f1s + (ZH ? '（基础协议 → 映射）' : ' (bare → map)'), .40, .64, 1, 2, 'up');
      panel(392, 368, L.cost + (ZH ? '（越低越好）' : ' (lower is better)'), .50, .90, 3, 4, 'down');
      return svg;
    }
    var views = [scatter, ablation, executors], btns = $$(document.getElementById('rs-v'), 'button');
    function show(i) { root.innerHTML = ''; root.appendChild(views[i]()); btns.forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.v === i ? 'true' : 'false'); }); }
    btns.forEach(function (b) { b.addEventListener('click', function () { show(+b.dataset.v); }); });
    show(Q.has('f8') ? +Q.get('f8') : 0);
  })();
})();
