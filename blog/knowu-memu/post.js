/* Figures for "What the User Leaves Out" (MemU-Bench arXiv:2611.00191, KnowU-Bench arXiv:2604.08455).
   Scenes 1, 2, 4 and 5 are timeline players; 3, 6, 7 and 8 are charts. Tables are cited in each caption. */
(function () {
  'use strict';
  var B = window.Blog, S = B.svg, reduce = B.reduce;
  var C = { mu: '#2b6cb0', ku: '#b4572e', ok: '#3f8a4c', bad: '#c4553f', ink: '#151a22', mute: '#6b7382', line: '#e2e6ec', ghost: '#b5bcc6',
    van: '#c3c9d2', sum: '#e0b98a', app: '#2b6cb0', front: '#2b6cb0', open: '#2a8a99', gui: '#d9902b' };
  var APPC = { home: '#b5bcc6', phone: '#3f8a4c', osmand: '#2a8a99', '2048': '#d9902b', clock: '#7a5bb0' };
  var Q = new URLSearchParams(location.search);
  function qv(k, n) { var v = +(Q.get(k) || 0); return v >= 0 && v < n ? v : 0; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(k) { k = clamp(k); return k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }
  function soft(k) { return 1 - Math.pow(1 - clamp(k), 3); }
  function win(t, a, b) { return clamp((t - a) / (b - a)); }
  function $$(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function mount(id, draw) {
    var el = typeof id === 'string' ? document.getElementById(id) : id; if (!el) return null;
    var w = 0;
    function go() { var nw = el.clientWidth; if (nw && Math.abs(nw - w) > 2) { w = nw; el.innerHTML = ''; draw(el, w); } }
    if ('ResizeObserver' in window) new ResizeObserver(go).observe(el); else window.addEventListener('resize', go);
    go();
    return { redraw: function () { w = 0; go(); } };
  }
  function seg(el, items, cur, onPick) {
    el.innerHTML = '';
    items.forEach(function (it, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = it; b.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
      b.addEventListener('click', function () { $$(el, 'button').forEach(function (c, j) { c.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); onPick(i); });
      el.appendChild(b);
    });
  }
  function legend(el, items) { if (el) el.innerHTML = items.map(function (it) { return '<span><i style="background:' + it[1] + '"></i>' + it[0] + '</span>'; }).join(''); }
  function visible(el, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting && e.intersectionRatio > 0.15); }); }, { threshold: [0, .15] }).observe(el);
  }
  function rel(el, root) { var a = el.getBoundingClientRect(), b = root.getBoundingClientRect(); return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height }; }

  /* ---------- labels (translated in the Chinese copy) ---------- */
  var L = {
    play: 'Play', pause: 'Pause', ongoing: 'ongoing', finished: 'finished', win1: 'window 1 · 10 pairs', win2: 'window 2 · the last 8 pairs',
    strip: 'User history · screenshot and action every 0.3 s', success: 'success', failure: 'failure', thr: 'needs > 0.99',
    wh: 'Taodian', lab: 'Science Building 1', home: 'home', dorm: 'dorm', lib: 'library',
    settings: ['No history', 'Summary', 'AppMem'], metrics: ['SPL', 'SR', 'IE'],
    groups: ['Frontier models', 'Open models', 'End-to-end GUI agents'],
    fam: ['Explicit', 'Preference', 'Initiative'], famSub: ['general tasks', 'personalized tasks', 'proactive tasks'], split: ['Hard tasks', 'Easy tasks'],
    kgroups: ['Closed models', 'Open models'],
    rungs: ['Memory', 'Preference', 'Initiative'], rungSub: ['MemU-Bench · summary baseline, all tasks', 'KnowU-Bench · Claude Sonnet 4.6 failures', 'KnowU-Bench · Claude Sonnet 4.6 failures'],
    fail: [['Detail never retrieved → failed', 'Retrieved → still failed', 'Retrieved → succeeded', 'Not retrieved → succeeded anyway'],
           ['Did not ask enough', 'Only part of the preference', 'GUI navigation', 'Wrong preference'],
           ['Acted unprompted', 'Missed a cue', 'GUI navigation', 'Acted after a refusal']],
    exec: 'execution',
    k8: ['Retrieve or ask', 'AppMem’s parts', 'Exposing the log'],
    alt: ['No history', 'Ask the user for a clue', 'Running summary', 'AppMem, dense retrieval', 'AppMem, app-guided'], altM: ['SR', 'SPL'], ie: 'IE',
    ablRows: ['Full AppMem', 'no intent stitching', 'no app inference', 'no condensing', 'no sufficiency check'],
    ablCols: ['SPL (%)', 'Memory', 'Retrieval', 'Context'],
    logs: ['Full log · clean', 'Full log · noisy', 'Snippets · clean', 'Snippets · noisy']
  };

  /* ---------- data ---------- */
  // MemU-Bench Table 2: [name, group, [[IE, SR, SPL] for no history, summary, AppMem], [L1 SPL, L2 SPL] summary, AppMem]
  var MU = [
    ['GPT-5.5', 0, [[.66, 23.7, 15.7], [.86, 67.0, 57.6], [.91, 73.7, 66.9]]],
    ['Gemini-3.1-Pro', 0, [[.65, 25.4, 16.4], [.78, 40.7, 31.7], [.85, 64.4, 54.5]]],
    ['Claude-Opus-4.8', 0, [[.80, 17.8, 14.2], [.86, 52.5, 45.3], [.89, 55.1, 49.0]]],
    ['Qwen3.5-397B-A17B', 1, [[.72, 13.6, 9.7], [.82, 35.6, 29.3], [.90, 52.5, 47.1]]],
    ['Qwen3-VL-32B', 1, [[.45, 2.5, 1.2], [.74, 9.3, 6.9], [.85, 17.0, 14.4]]],
    ['Qwen3-VL-8B', 1, [[.64, 4.2, 2.7], [.73, 10.2, 7.5], [.76, 14.4, 10.9]]],
    ['MAI-UI-8B', 2, [[.67, 5.1, 3.4], [.65, 6.8, 4.4], [.74, 22.0, 16.2]]],
    ['UI-Venus-1.5-8B', 2, [[.67, 1.7, 1.1], [.30, 1.7, 0.5], [.72, 11.9, 8.6]]],
    ['GUI-Owl-1.5-8B', 2, [[.67, 2.5, 1.7], [.30, 4.2, 1.3], [.56, 7.6, 4.3]]]
  ];
  // KnowU-Bench Table 2: [name, closed?, general easy, general hard, personalized easy, personalized hard, proactive easy, proactive hard]
  var KU = [
    ['Claude Sonnet 4.6', 1, 94.4, 70.8, 44.2, 44.2, 84.4, 53.1], ['Seed 2.0 Pro', 1, 100, 62.5, 32.6, 27.9, 62.5, 62.5],
    ['Gemini 3.1 Pro Preview', 1, 94.4, 66.7, 34.9, 20.9, 50.0, 38.9], ['Qwen3.5-397B-A17B', 0, 83.3, 20.8, 25.6, 2.3, 68.8, 56.3],
    ['Qwen3.5-9B', 0, 83.3, 12.5, 9.3, 0.0, 65.6, 65.6], ['Qwen3-VL-32B', 0, 77.8, 25.0, 18.6, 2.4, 50.0, 34.4],
    ['Qwen3.5-122B-A10B', 0, 94.4, 25.0, 30.2, 9.5, 25.0, 12.5], ['UI-Venus-1.5-8B', 0, 72.2, 25.0, 18.6, 7.0, 34.4, 31.3],
    ['MAI-UI-8B', 0, 100, 29.2, 16.3, 11.9, 17.9, 22.2], ['GUI-Owl-1.5-8B', 0, 77.8, 33.3, 9.3, 2.4, 28.1, 21.9],
    ['Qwen3-VL-8B', 0, 72.2, 4.2, 7.0, 7.0, 46.9, 21.9]
  ];
  var FAIL = [[57.6, 6.8, 24.6, 11.0], [66.7, 27.1, 4.2, 2.1], [60.0, 20.0, 15.0, 5.0]]; // MemU Fig 5a; KnowU Fig 5
  var EXEC = [1, 2, 2]; // index of the execution segment in each row
  var ALT = [[.72, 13.6, 9.7], [.62, 39.0, 24.1], [.82, 35.6, 29.3], [.87, 43.2, 37.5], [.90, 52.5, 47.1]]; // Qwen3.5-397B-A17B: [IE, SR, SPL]
  var ALT5 = [[.89, 56.8, 50.5], [.91, 73.7, 66.9]]; // GPT-5.5: dense, app-guided
  var ABL = [[47.1, 8.8, 6.1, 0.10], [42.4, 15.3, 10.7, 0.11], [48.5, 8.8, 17.8, 0.15], [41.8, 8.8, 9.7, 2.89], [45.3, 8.8, 4.9, 0.09]];
  var LOGS = [['MAI-UI-8B', [11.1, 13.6, 12.3, 9.3]], ['Qwen3-VL-8B', [13.6, 17.2, 20.4, 19.8]], ['UI-Venus-1.5-8B', [15.6, 20.3, 13.7, 19.6]]];

  /* ---------- drawn phone screenshots for the history strips ---------- */
  var GLYPH = {
    home: '<rect x="5" y="9" width="5" height="5" rx="1"/><rect x="13" y="9" width="5" height="5" rx="1"/><rect x="5" y="17" width="5" height="5" rx="1"/><rect x="13" y="17" width="5" height="5" rx="1"/>',
    phone: '<path d="M8 10c0 6 4 11 9 12l2-3-3-2-2 1c-2-1-3-3-4-5l1-2-2-3z"/>',
    osmand: '<path d="M4 12l5-2 6 2 5-2v12l-5 2-6-2-5 2z" fill-opacity=".25"/><path d="M12 9a3 3 0 0 1 3 3c0 2-3 5-3 5s-3-3-3-5a3 3 0 0 1 3-3z"/>',
    '2048': '<rect x="5" y="9" width="6" height="6" rx="1"/><rect x="12" y="9" width="6" height="6" rx="1" fill-opacity=".5"/><rect x="5" y="16" width="6" height="6" rx="1" fill-opacity=".5"/><rect x="12" y="16" width="6" height="6" rx="1"/>',
    clock: '<circle cx="11.5" cy="15" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11.5 12v3.5l2.5 1.5" fill="none" stroke="currentColor" stroke-width="1.6"/>'
  };
  function frame(app) {
    return '<span class="fr" data-app="' + app + '" style="--c:' + APPC[app] + '"><svg viewBox="0 0 23 30" aria-hidden="true"><rect x="0" y="0" width="23" height="5" fill="currentColor"/><g fill="currentColor">' + GLYPH[app] + '</g></svg></span>';
  }

  /* ================= Player: tabs, progress, pause, scroll-in autoplay ================= */
  function player(fig, cfg) {
    var PH = cfg.PH, END = cfg.END, CYCLE = END + 1200, HOLD = END - 200, n = PH.length;
    var tabs = $$(fig, '[data-go]'), pp = fig.querySelector('.sc-pp'), main = fig.querySelector('.sc-main');
    var types = $$(fig, '.fx-type').map(function (el) {
      var txt = el.textContent; el.textContent = '';
      var on = document.createElement('span'), off = document.createElement('span');
      on.className = 'on'; off.className = 'off'; off.textContent = txt; el.appendChild(on); el.appendChild(off);
      return { el: el, on: on, off: off, txt: txt, a: +el.dataset.a, b: +el.dataset.b, n: -1 };
    });
    if (cfg.build) cfg.build();
    var fx = $$(fig, '.fx'), outs = $$(fig, '[data-x]'), ons = $$(fig, '[data-on]'), pane = $$(fig, '[data-p]');
    var tap = fig.querySelector('.' + (cfg.tapClass || 'lad-tap'));
    function phaseOf(t) { var p = 0; for (var i = 1; i < n; i++) if (t >= PH[i]) p = i; return p; }
    function render(t) {
      var ph = phaseOf(t);
      if (fig.getAttribute('data-phase') !== String(ph)) fig.setAttribute('data-phase', ph);
      pane.forEach(function (el) { el.classList.toggle('cur', el.getAttribute('data-p').split(' ').indexOf(String(ph)) >= 0); });
      tabs.forEach(function (tb) {
        var i = +tb.dataset.go, k = win(t, PH[i], i < n - 1 ? PH[i + 1] : END);
        var bar = tb.querySelector('.sc-prog, .lad-fill'); if (bar) bar.style.setProperty('--p', k.toFixed(3));
        tb.classList.toggle('cur', i === ph); tb.classList.toggle('done', i < ph);
      });
      fx.forEach(function (el) {
        var k = soft(win(t, +el.dataset.a, +el.dataset.b));
        if (el.dataset.x) k *= 1 - soft(win(t, +el.dataset.x, +el.dataset.x + 450));
        el.style.opacity = k.toFixed(3); el.style.transform = k < 1 && k > 0 ? 'translateY(' + ((1 - k) * 6).toFixed(1) + 'px)' : '';
      });
      outs.forEach(function (el) { if (!el.classList.contains('fx')) el.classList.toggle('gone', t >= +el.dataset.x); });
      ons.forEach(function (el) { el.classList.toggle('hit', t >= +el.dataset.on); });
      types.forEach(function (ty) {
        var k = win(t, ty.a, ty.b), m = Math.round(k * ty.txt.length);
        if (m !== ty.n) { ty.n = m; ty.on.textContent = ty.txt.slice(0, m); ty.off.textContent = ty.txt.slice(m); }
        ty.el.classList.toggle('caret', k > 0 && k < 1);
      });
      if (tap && cfg.taps) {
        var hit = null;
        cfg.taps.forEach(function (tp) { if (t >= tp[0] && t < tp[0] + 520) hit = tp; });
        if (hit) {
          var target = typeof hit[1] === 'string' ? fig.querySelector(hit[1]) : hit[1];
          if (target && target.offsetParent) {
            var r = rel(target, tap.offsetParent), k2 = (t - hit[0]) / 520;
            tap.style.left = (r.x + r.w * (hit[2] || .7)) + 'px'; tap.style.top = (r.y + r.h / 2) + 'px';
            tap.style.opacity = (1 - k2).toFixed(2); tap.style.transform = 'translate(-50%,-50%) scale(' + (.5 + k2).toFixed(2) + ')';
          }
        } else tap.style.opacity = 0;
      }
      if (cfg.hook) cfg.hook(t, ph);
      if (main) main.style.opacity = (1 - win(t, END, CYCLE)).toFixed(3);
    }
    var freeze = Q.has(cfg.q) ? +Q.get(cfg.q) : null;
    if (reduce && freeze === null) {
      render(HOLD);
      tabs.forEach(function (tb) { tb.addEventListener('click', function () { var i = +tb.dataset.go; render(i < n - 1 ? PH[i + 1] - 1 : HOLD); }); });
      return;
    }
    if (pp) pp.hidden = false;
    var vt = 0, lastTs = null, inView = false, paused = false, raf = 0;
    function now() { return freeze !== null ? freeze : vt % CYCLE; }
    function playing() { return freeze === null && inView && !paused && !document.hidden; }
    function frameFn(ts) {
      raf = 0;
      if (!playing()) { lastTs = null; render(now()); return; }
      if (lastTs !== null) vt += Math.min(ts - lastTs, 100);
      lastTs = ts; render(now()); raf = requestAnimationFrame(frameFn);
    }
    function update() { if (playing()) { if (!raf) { lastTs = null; raf = requestAnimationFrame(frameFn); } } else render(now()); }
    if (pp) pp.addEventListener('click', function () {
      paused = !paused; pp.setAttribute('aria-pressed', paused ? 'true' : 'false');
      pp.querySelector('span').textContent = paused ? L.play : L.pause;
      pp.querySelector('svg').innerHTML = paused ? '<path d="M3 1.8v8.4L10 6z" fill="currentColor"/>' : '<rect x="2" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/><rect x="7.4" y="1.5" width="2.6" height="9" rx=".6" fill="currentColor"/>';
      update();
    });
    tabs.forEach(function (tb) { tb.addEventListener('click', function () { vt = PH[+tb.dataset.go]; render(now()); update(); }); });
    visible(fig, function (v) { inView = v; update(); });
    document.addEventListener('visibilitychange', update);
    window.addEventListener('resize', function () { render(now()); });
    render(now());
  }

  /* ================= Figure 1: the ladder ================= */
  (function () {
    var fig = document.getElementById('lad'); if (!fig) return;
    var FILM = ['home', 'phone', 'phone', 'home', 'osmand', 'osmand', '2048', '2048', 'osmand', 'clock', 'clock', 'home', 'phone', 'home'];
    var film, loc0, loc1, q1, q2, save, shipQ;
    player(fig, {
      PH: [0, 7000, 14000, 21000], END: 28000, q: 'f1t',
      build: function () {
        film = document.getElementById('lad-film');
        film.innerHTML = '<div class="lad-roll">' + FILM.concat(FILM).map(frame).join('') + '</div>';
        loc0 = fig.querySelector('.lad-loc0'); loc1 = fig.querySelector('.lad-scr[data-p="0 1"] .lad-loc1');
        q1 = fig.querySelector('.lad-scr[data-p="0 1"] .lad-q'); q2 = fig.querySelector('.lad-ship .lad-q'); shipQ = fig.querySelector('.lad-ship .lad-loc1');
        save = fig.querySelector('.lad-scr[data-p="0 1"] .lad-save');
      },
      taps: [[1150, '.lad-scr[data-p="0 1"] .lad-f:nth-of-type(2)'], [2000, '.lad-scr[data-p="0 1"] .lad-f:nth-of-type(3)'], [2900, '.lad-scr[data-p="0 1"] .lad-f:nth-of-type(4)'],
        [4500, '.lad-scr[data-p="0 1"] .lad-save', .5], [11900, '.lad-scr[data-p="0 1"] .lad-f:nth-of-type(3)'], [13000, '.lad-scr[data-p="0 1"] .lad-save', .5],
        [16500, '.lad-can.zero', .5], [17500, '.lad-ship'], [26000, '.lad-alarm', .9]],
      hook: function (t, ph) {
        loc0.style.display = ph === 0 ? '' : 'none';
        loc1.style.display = ph === 1 ? '' : 'none';
        q1.style.display = ph === 1 && t < 12000 ? '' : 'none';
        q2.style.display = t < 17600 ? '' : 'none';
        shipQ.style.display = t >= 17600 ? '' : 'none';
        save.classList.toggle('hit', ph === 0 ? t >= 4600 : t >= 13100);
        // the history film scrolls back, then stops on the map frame
        // the film scrolls back through the history and stops with the map frame in view
        var roll = film.firstChild, k = ease(win(t, 8400, 10600)), fw = (roll.firstChild.offsetWidth || 32) + 4;
        var x0 = -(FILM.length + 2) * fw, x1 = -2 * fw;
        roll.style.transform = 'translateX(' + (x0 + (x1 - x0) * k).toFixed(1) + 'px)';
        $$(roll, '.fr').forEach(function (f, i) { f.classList.toggle('lit', t >= 10600 && i === 4); });
        fig.querySelector('.lad-av').classList.toggle('sleep', ph === 3);
      }
    });
  })();

  /* ================= Figure 2: AppMem ================= */
  (function () {
    var fig = document.getElementById('mem'); if (!fig) return;
    var FR = ['home', 'phone', 'phone', 'phone', 'home', 'osmand', 'osmand', 'osmand', '2048', '2048', '2048', '2048', 'osmand', 'osmand', 'clock', 'clock', 'clock', 'home'];
    var frames, cards = {}, stage, cab, label, tags, cnt;
    // [card key, fly start, fly end, merge into (key) or null, merge start]
    var FLY = [['call', 9000, 9800], ['search', 9500, 10300], ['game', 10000, 10800], ['game2', 12000, 12800, 'game', 13000], ['search2', 13800, 14600, 'search', 14800], ['alarm', 15600, 16400]];
    player(fig, {
      PH: [0, 8000, 17000, 25000], END: 33000, q: 'f2t', tapClass: 'mem-tap',
      build: function () {
        var strip = document.getElementById('mem-strip');
        strip.innerHTML = FR.map(frame).join('');
        frames = $$(strip, '.fr'); stage = fig.querySelector('.mem-stage'); cab = fig.querySelector('.mem-cab');
        label = fig.querySelector('.mem-top .mem-k'); tags = $$(fig, '.mem-tag'); cnt = fig.querySelector('.mem-cnt');
        $$(fig, '.mem-card').forEach(function (c) { cards[c.dataset.k] = c; });
      },
      taps: [[26500, '.mem-phone .lad-f:nth-of-type(2)'], [27400, '.mem-phone .lad-f:nth-of-type(3)'], [28500, '.mem-phone .lad-f:nth-of-type(4)'], [30100, '.mem-phone .lad-save', .5]],
      hook: function (t, ph) {
        // the morning plays: frames appear one by one
        frames.forEach(function (f, i) {
          var k = soft(win(t, 300 + i * 400, 600 + i * 400));
          f.style.opacity = (.12 + .88 * k).toFixed(2);
          var inW = ph === 1 && (t < 11300 ? i <= 9 : i >= 10);
          f.classList.toggle('inw', inW);
          var tagOn = tags.some(function (tg) { return +tg.dataset.fr === i && t >= +tg.dataset.on && t < +tg.dataset.on + 1300 && ph === 0; });
          f.classList.toggle('lit', tagOn || (ph >= 2 && t >= 19300 && f.dataset.app === 'osmand'));
        });
        label.textContent = ph === 1 ? (t < 11300 ? L.win1 : L.win2) : L.strip;
        // memory cards fly from the strip into their app's drawer, and ongoing ones get stitched
        var sr = rel(fig.querySelector('.mem-strip'), stage);
        FLY.forEach(function (fl) {
          var c = cards[fl[0]], slot = c.parentNode, r = rel(slot, stage), k = ease(win(t, fl[1], fl[2]));
          var dx = sr.x + sr.w * (t < 11300 ? .27 : .75) - (r.x + r.w / 2), dy = sr.y + sr.h - (r.y + r.h / 2);
          var vis = t >= fl[1];
          if (fl[3]) { var km = win(t, fl[4], fl[4] + 600); vis = vis && km < 1; c.style.opacity = vis ? (1 - km).toFixed(2) : 0; }
          else c.style.opacity = vis ? Math.min(1, k * 2).toFixed(2) : 0;
          var off = fl[3] ? (1 - win(t, fl[4], fl[4] + 600)) * 26 : 0;
          c.style.transform = 'translate(' + (dx * (1 - k) + off).toFixed(1) + 'px,' + (dy * (1 - k) + (fl[3] ? -off * .4 : 0)).toFixed(1) + 'px) scale(' + (.35 + .65 * k).toFixed(3) + ')';
          if (fl[3]) {
            var main = cards[fl[3]], merged = t >= fl[4] + 300;
            main.classList.toggle('merged', merged);
            main.classList.toggle('flash', t >= fl[4] && t < fl[4] + 1100);
            main.querySelector('.st').textContent = merged ? L.finished : L.ongoing;
            main.querySelector('.st').className = 'st' + (merged ? ' done' : '');
          }
        });
        // retrieval: only the osmand drawer opens
        cab.classList.toggle('focus', t >= 19300);
        var pull = ease(win(t, 19800, 20700)) * (1 - ease(win(t, 25000, 25600)));
        cards.search.parentNode.parentNode.style.setProperty('--pull', pull.toFixed(3));
        cnt.textContent = Math.round(18 * soft(win(t, 26400, 30300)));
      }
    });
  })();

  /* ================= Figure 4: same request, two users ================= */
  (function () {
    var fig = document.getElementById('cola'); if (!fig) return;
    // a sample of each log: c = cola entry, t = Taodian, j = Jingdian, p = logged at the work place (r) or dorm (s), l = library, . = other
    var LOGS = { r: 'p.tc.p.t.pc..t.p.cp.tc.p..t', s: 'pd.tcp.ptc.lp.t.cpj.tp.cl.p' };
    var maps = {}, gauges = {};
    function buildLog(el, code, user) {
      el.innerHTML = code.split('').map(function (ch, i) {
        var cls = { c: 'c', t: 't', j: 'j', p: 'p', l: 'l', d: 'p', '.': 'o' }[ch];
        return '<i class="lg ' + cls + (user === 's' && ch === 'c' ? ' reg' : '') + '" data-i="' + i + '"></i>';
      }).join('');
    }
    function buildMap(el, user) {
      var s = '<svg viewBox="0 0 300 118" aria-hidden="true">';
      s += '<path class="road" d="M10 96 H290 M60 18 V110 M150 10 V110 M240 14 V110 M10 52 H290"/>';
      s += '<g class="wh"><rect x="16" y="64" width="30" height="22" rx="3"/><text x="31" y="100">' + L.wh + '</text></g>';
      var dests = user === 'r' ? [['lab', 256, 34, 9, L.lab]] : [['dorm', 168, 30, 11, L.dorm], ['lib', 262, 76, 7, L.lib]];
      dests.forEach(function (d) {
        var x = d[1], y = d[2], r = d[3];
        s += '<g class="pin pin-' + d[0] + '"><path class="pb" d="M' + (x - r * .62) + ' ' + (y + r * .6) + 'L' + x + ' ' + (y + r * 1.9) + 'L' + (x + r * .62) + ' ' + (y + r * .6) + 'Z"/><circle class="pb" cx="' + x + '" cy="' + y + '" r="' + r + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (r * .38) + '" fill="#fff"/>' +
          '<text x="' + x + '" y="' + (y + r * 1.9 + 11) + '">' + d[4] + '</text><path class="x" d="M' + (x - 7) + ' ' + (y - 7) + 'l14 14m0-14l-14 14"/></g>';
      });
      var p1 = user === 'r' ? 'M46 75 C110 75 170 40 256 40' : 'M46 75 C90 75 110 36 168 36', p2 = 'M168 36 C210 36 225 82 262 82';
      s += '<path class="route r1" pathLength="1" d="' + p1 + '"/>' + (user === 's' ? '<path class="route r2" pathLength="1" d="' + p2 + '"/>' : '');
      s += '<g class="box"><rect x="-8" y="-7" width="16" height="13" rx="2"/><path d="M-8 -2H8"/></g></svg>';
      el.innerHTML = s;
      maps[user] = { svg: el.firstChild, r1: el.querySelector('.r1'), r2: el.querySelector('.r2'), box: el.querySelector('.box') };
    }
    function along(path, k) { var L0 = path.getTotalLength(), p = path.getPointAtLength(L0 * k); return p; }
    player(fig, {
      PH: [0, 9000, 16000], END: 23000, q: 'f4t',
      build: function () {
        ['r', 's'].forEach(function (u) {
          buildLog(fig.querySelector('[data-log="' + u + '"]'), LOGS[u], u);
          buildMap(fig.querySelector('[data-map="' + u + '"]'), u);
          var g = fig.querySelector('[data-g="' + u + '"]');
          gauges[u] = { bar: g.querySelector('.cola-gbar i'), v: g.querySelector('.cola-gv'), r: g.querySelector('.cola-gr'), el: g };
        });
      },
      hook: function (t) {
        ['r', 's'].forEach(function (u) {
          var col = fig.querySelector('[data-u="' + u + '"]');
          // log squares appear, then the evidence for each line lights up in turn
          $$(col, '.lg').forEach(function (sq, i) {
            sq.style.opacity = (.15 + .85 * soft(win(t, 700 + i * 55, 1000 + i * 55))).toFixed(2);
            var c = sq.classList;
            sq.classList.toggle('hit', (c.contains('c') && t >= 2400) || ((c.contains('t') || c.contains('j')) && t >= 4200) || ((c.contains('p') || c.contains('l')) && t >= 5600));
          });
          var m = maps[u], kb = ease(win(t, 9600, 11800)), pt;
          if (u === 's' && t >= 17900) pt = along(m.r2, ease(win(t, 18200, 19800)));
          else pt = along(m.r1, kb);
          m.box.setAttribute('transform', 'translate(' + pt.x.toFixed(1) + ',' + (pt.y - 6).toFixed(1) + ')');
          m.box.style.opacity = t >= 9400 ? 1 : 0;
          m.r1.style.strokeDashoffset = (1 - kb).toFixed(3);
          if (m.r2) m.r2.style.strokeDashoffset = (1 - ease(win(t, 18200, 19800))).toFixed(3);
          m.svg.classList.toggle('arrived', t >= 11900);
          m.svg.classList.toggle('wrong', u === 's' && t >= 13600 && t < 18200);
          m.svg.classList.toggle('fixed', u === 's' && t >= 19900);
          // score gauge: 0.4 for an order + 0.6 x judge; the student first scores 0.94
          var g = gauges[u], target = u === 'r' ? 1 : (t >= 20200 ? 1 : .94);
          var v = (u === 's' && t >= 20200) ? .94 + .06 * ease(win(t, 20200, 21000)) : target * ease(win(t, 12200, 13200));
          g.bar.style.width = (v * 100).toFixed(1) + '%'; g.v.textContent = v.toFixed(2);
          var done = t >= 13200, okk = v > .99;
          g.el.classList.toggle('ok', done && okk); g.el.classList.toggle('bad', done && !okk);
          g.r.textContent = done ? (okk ? L.success : L.failure) : L.thr;
        });
      }
    });
  })();

  /* ================= Figure 5: Friday night ================= */
  (function () {
    var fig = document.getElementById('night'); if (!fig) return;
    var main = fig.querySelector('.night-main');
    player(fig, {
      PH: [0, 7000, 15000], END: 21000, q: 'f5t', tapClass: 'np-tap',
      taps: [[10500, '.night-col[data-u="r"] .np-yes', .5]],
      hook: function (t) {
        var d = ease(win(t, 15000, 16200));
        main.style.setProperty('--day', d.toFixed(3));
        main.classList.toggle('day', d > .5);
      }
    });
  })();

  /* ================= Slope chart (Figures 3 and 6) ================= */
  function slope(el, W, o) {
    var narrow = W < 600, left = narrow ? 34 : 44, right = narrow ? 118 : 160, top = 34, H = o.H || 360, bottom = 30;
    var xs = o.cols.map(function (_, i) { return left + (W - left - right) * i / (o.cols.length - 1); });
    var Y = function (v) { return top + (H - top - bottom) * (1 - v / o.max); };
    var s = S('svg', { class: 'chart slope', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': o.aria }, el);
    o.ticks.forEach(function (g) { S('line', { x1: left, x2: W - right, y1: Y(g), y2: Y(g), class: 'grid' }, s); S('text', { x: left - 8, y: Y(g) + 4, 'text-anchor': 'end', class: 'lbl', style: 'font-size:10.5px' }, s, (o.tick || o.fmt)(g)); });
    o.cols.forEach(function (c, i) {
      S('line', { x1: xs[i], x2: xs[i], y1: top - 6, y2: H - bottom, stroke: '#d4d9e0' }, s);
      S('text', { x: xs[i], y: 14, 'text-anchor': i === 0 ? 'start' : i === o.cols.length - 1 ? 'end' : 'middle', class: 'lbl-b', style: 'font-size:12px' }, s, c[0]);
      if (c[1]) S('text', { x: xs[i], y: 27, 'text-anchor': i === 0 ? 'start' : i === o.cols.length - 1 ? 'end' : 'middle', class: 'lbl', style: 'font-size:10.5px' }, s, c[1]);
    });
    // end labels without overlaps
    var ends = o.rows.map(function (r, i) { return { i: i, y: Y(r.v[r.v.length - 1]) }; }).sort(function (a, b) { return a.y - b.y; });
    for (var k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 13) ends[k].y = ends[k - 1].y + 13;
    var over = ends.length ? ends[ends.length - 1].y - (H - bottom + 4) : 0;
    if (over > 0) ends.forEach(function (e) { e.y -= over; });
    var ly = {}; ends.forEach(function (e) { ly[e.i] = e.y; });
    var groups = [];
    o.rows.forEach(function (r, i) {
      var g = S('g', { class: 'sl', tabindex: 0 }, s); groups.push(g);
      var d = r.v.map(function (v, j) { return (j ? 'L' : 'M') + xs[j].toFixed(1) + ' ' + Y(v).toFixed(1); }).join(' ');
      S('path', { d: d, fill: 'none', stroke: r.c, 'stroke-width': r.bold ? 2.6 : 1.8, 'pathLength': 1, class: 'rl', style: '--d:' + (i * 60) + 'ms' }, g);
      r.v.forEach(function (v, j) { S('circle', { cx: xs[j], cy: Y(v), r: r.bold ? 3.6 : 3, fill: r.c, class: 'rf', style: '--d:' + (i * 60 + j * 120) + 'ms', 'data-tl': r.n + ' · ' + o.cols[j][0], 'data-tc': r.c, 'data-tv': o.fmt(v) }, g); });
      var lx = xs[xs.length - 1] + 8;
      S('text', { x: lx, y: ly[i] + 4, class: 'rf sl-n', style: '--d:' + (i * 60 + 300) + 'ms;font-size:11px;font-weight:' + (r.bold ? 700 : 500), fill: r.c }, g, r.n + ' ' + o.fmt(r.v[r.v.length - 1]));
      g.addEventListener('mouseenter', function () { s.classList.add('hov'); g.classList.add('on'); });
      g.addEventListener('mouseleave', function () { s.classList.remove('hov'); g.classList.remove('on'); });
      g.addEventListener('focus', function () { s.classList.add('hov'); g.classList.add('on'); });
      g.addEventListener('blur', function () { s.classList.remove('hov'); g.classList.remove('on'); });
    });
    B.rise(s); B.replay(s);
  }

  /* Figure 3: MemU-Bench, no history → summary → AppMem */
  (function () {
    var host = document.getElementById('k3'); if (!host) return;
    var m = qv('k3', 3), api, GC = [C.front, C.open, C.gui];
    legend(document.getElementById('k3-legend'), L.groups.map(function (g, i) { return [g, GC[i]]; }));
    seg(document.getElementById('k3-m'), L.metrics, m, function (i) { m = i; api.redraw(); });
    var idx = [2, 1, 0];
    api = mount(host, function (el, W) {
      slope(el, W, { cols: L.settings.map(function (c) { return [c]; }), max: m === 2 ? 1 : 80, ticks: m === 2 ? [0, .25, .5, .75, 1] : [0, 20, 40, 60, 80],
        fmt: function (v) { return m === 2 ? v.toFixed(2) : v.toFixed(1); }, tick: function (v) { return m === 2 ? v.toFixed(2) : String(v); }, aria: L.metrics[m], H: 380,
        rows: MU.map(function (r) { return { n: r[0], c: GC[r[1]], bold: r[0] === 'GPT-5.5', v: r[2].map(function (x) { return x[idx[m]]; }) }; }) });
    });
  })();

  /* Figure 6: KnowU-Bench, explicit → preference → initiative */
  (function () {
    var host = document.getElementById('k6'); if (!host) return;
    var sp = qv('k6', 2), api, GC = ['#b4572e', '#9aa3ae'];
    legend(document.getElementById('k6-legend'), L.kgroups.map(function (g, i) { return [g, GC[i]]; }));
    seg(document.getElementById('k6-s'), L.split, sp, function (i) { sp = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var off = sp === 0 ? 1 : 0;
      slope(el, W, { cols: L.fam.map(function (f, i) { return [f, L.famSub[i]]; }), max: 100, ticks: [0, 25, 50, 75, 100], H: 400,
        fmt: function (v) { return v.toFixed(1) + '%'; }, tick: function (v) { return v + '%'; }, aria: L.split[sp],
        rows: KU.map(function (r) { return { n: r[0], c: r[1] ? GC[0] : GC[1], bold: !!r[1], v: [r[2 + off], r[4 + off], r[6 + off]] }; }) });
    });
  })();

  /* Figure 7: what goes wrong on each rung */
  mount('k7', function (el, W) {
    var narrow = W < 600, rowH = narrow ? 100 : 92, H = FAIL.length * rowH, bh = 26;
    var PAL = [['#c4553f', '#151a22', '#3f8a4c', '#9dc7a5'], ['#b4572e', '#e39a76', '#151a22', '#d3d8df'], ['#c4553f', '#7a5bb0', '#151a22', '#d3d8df']];
    var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.rungs.join(', ') }, el);
    FAIL.forEach(function (r, i) {
      var y = i * rowH + 18, x = 0;
      S('text', { x: 0, y: y - 5, class: 'lbl-b', style: 'font-size:12.5px' }, s, L.rungs[i]);
      S('text', { x: W, y: y - 5, 'text-anchor': 'end', class: 'lbl', style: 'font-size:10.5px' }, s, L.rungSub[i]);
      var small = [];
      r.forEach(function (v, k) {
        var w = W * v / 100, c = PAL[i][k], dd = (i * 140 + k * 70) + 'ms', ex = k === EXEC[i];
        S('rect', { x: x, y: y, width: Math.max(0, w - 2), height: bh, rx: 3, fill: c, class: 'rbx', style: '--d:' + dd, 'data-tl': L.rungs[i] + ' · ' + L.fail[i][k], 'data-tc': c, 'data-tv': v.toFixed(1) + '%' }, s);
        if (ex) S('rect', { x: x - 1.5, y: y - 3, width: Math.max(3, w + 1), height: bh + 6, rx: 4, fill: 'none', stroke: '#151a22', 'stroke-width': 1.6, 'stroke-dasharray': '3 2', class: 'rf', style: '--d:' + (parseInt(dd) + 500) + 'ms' }, s);
        var dark = c === '#151a22' || c === '#c4553f' || c === '#b4572e' || c === '#7a5bb0' || c === '#3f8a4c';
        if (w > 46) S('text', { x: x + 7, y: y + 17.5, class: 'rf', style: '--d:' + dd + ';font-size:12px;font-weight:700;pointer-events:none', fill: dark ? '#fff' : '#2a303a' }, s, v.toFixed(1) + '%');
        if (w > (narrow ? 150 : 120)) S('text', { x: x + 2, y: y + bh + 14, class: 'lbl rf', style: '--d:' + dd + ';font-size:11px' }, s, L.fail[i][k] + (ex ? ' · ' + L.exec : ''));
        else small.push(L.fail[i][k] + ' ' + v.toFixed(1) + '%' + (ex ? ' (' + L.exec + ')' : ''));
        x += w;
      });
      if (small.length) S('text', { x: W, y: y + bh + 31, 'text-anchor': 'end', class: 'lbl', style: 'font-size:11px' }, s, small.join(' · '));
    });
    B.rise(s);
  });

  /* Figure 8: how the past reaches the agent */
  (function () {
    var host = document.getElementById('k8'); if (!host) return;
    var view = qv('k8', 3), api, lg = document.getElementById('k8-legend');
    seg(document.getElementById('k8-v'), L.k8, view, function (i) { view = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var narrow = W < 560, s;
      if (view === 0) {
        legend(lg, [[L.altM[0], '#9fb9d8'], [L.altM[1], C.mu]]);
        var lw = narrow ? 150 : 200, rh = 34, top = 18, rows = ALT.map(function (r, i) { return ['Qwen3.5-397B-A17B', L.alt[i], r]; }).concat([['GPT-5.5', L.alt[3], ALT5[0]], ['GPT-5.5', L.alt[4], ALT5[1]]]);
        var H = top + rows.length * rh + 42, vw = W - lw - 70, MX = 80;
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.k8[0] }, el);
        S('text', { x: W - 4, y: 11, 'text-anchor': 'end', class: 'lbl-b', style: 'font-size:11.5px' }, s, L.ie);
        [0, 20, 40, 60, 80].forEach(function (g) { var x = lw + vw * g / MX; S('line', { x1: x, x2: x, y1: top - 4, y2: H - 22, class: 'grid' }, s); S('text', { x: x, y: H - 8, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, g); });
        rows.forEach(function (r, i) {
          var y = top + i * rh + (i >= 5 ? 14 : 0), dd = (i * 60) + 'ms', me = r[1] === L.alt[4];
          if (i === 5) S('line', { x1: 0, x2: W, y1: y - 8, y2: y - 8, stroke: C.line, 'stroke-dasharray': '3 4' }, s);
          if (i === 0 || i === 5) S('text', { x: 0, y: y + 4, class: 'lbl', style: 'font-size:10.5px;font-style:italic' }, s, r[0]);
          S('text', { x: lw - 10, y: y + 19, 'text-anchor': 'end', class: me ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, r[1]);
          var x1 = lw + vw * r[2][2] / MX, x2 = lw + vw * r[2][1] / MX;
          S('line', { x1: x1, x2: x2, y1: y + 15, y2: y + 15, stroke: '#c9d3e0', 'stroke-width': 3, class: 'rf', style: '--d:' + dd }, s);
          S('circle', { cx: x2, cy: y + 15, r: 5.5, fill: '#9fb9d8', class: 'rf', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + r[1] + ' · SR', 'data-tc': '#9fb9d8', 'data-tv': r[2][1].toFixed(1) + '%' }, s);
          S('circle', { cx: x1, cy: y + 15, r: 5.5, fill: C.mu, class: 'rf', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + r[1] + ' · SPL', 'data-tc': C.mu, 'data-tv': r[2][2].toFixed(1) }, s);
          S('text', { x: x2 + 9, y: y + 19, class: 'val rf', style: '--d:' + dd + ';font-size:10.5px' }, s, r[2][2].toFixed(1) + ' / ' + r[2][1].toFixed(1));
          S('text', { x: W - 4, y: y + 19, 'text-anchor': 'end', class: (me ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:12px' }, s, r[2][0].toFixed(2));
        });
      } else if (view === 1) {
        legend(lg, []);
        var lw1 = narrow ? 122 : 170, cw = (W - lw1) / 4, rh1 = 30, top1 = 22, H1 = top1 + ABL.length * rh1 + 6, MXS = [60, 20, 20, 3];
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H1, width: W, height: H1, role: 'img', 'aria-label': L.k8[1] }, el);
        L.ablCols.forEach(function (c, j) { S('text', { x: lw1 + j * cw + 4, y: 12, class: 'lbl-b', style: 'font-size:' + (narrow ? 10 : 11.5) + 'px' }, s, c); });
        ABL.forEach(function (r, i) {
          var y = top1 + i * rh1, dd = (i * 70) + 'ms';
          if (i === 1) S('line', { x1: 0, x2: W, y1: y - 2, y2: y - 2, stroke: C.line, 'stroke-dasharray': '3 4' }, s);
          S('text', { x: lw1 - 10, y: y + 17, 'text-anchor': 'end', class: i === 0 ? 'lbl-b' : 'lbl', style: 'font-size:' + (narrow ? 11 : 12.5) + 'px' }, s, L.ablRows[i]);
          r.forEach(function (v, j) {
            var worse = j === 0 ? v < ABL[0][0] - 1 : v > ABL[0][j] * 1.3, c = i === 0 ? C.mu : worse ? C.bad : C.ghost, bw = Math.max(1.5, (cw - 52) * v / MXS[j]);
            S('rect', { x: lw1 + j * cw + 4, y: y + 6, width: bw, height: 14, rx: 3, fill: c, class: 'rbx', style: '--d:' + dd, 'data-tl': L.ablRows[i] + ' · ' + L.ablCols[j], 'data-tc': c, 'data-tv': j === 0 ? v.toFixed(1) : v.toFixed(2) + 'K' }, s);
            S('text', { x: lw1 + j * cw + 8 + bw, y: y + 17, class: (worse ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:11px' + (worse ? ';fill:' + C.bad : '') }, s, j === 0 ? v.toFixed(1) : (j === 3 ? v.toFixed(2) : v.toFixed(1)) + 'K');
          });
        });
      } else {
        var COLS = ['#9fb9d8', C.mu, '#e8b49c', C.ku];
        legend(lg, L.logs.map(function (n, i) { return [n, COLS[i]]; }));
        var lw2 = narrow ? 112 : 140, bh2 = 9, gh = bh2 * 4 + 16, H2 = LOGS.length * gh + 26, vw2 = W - lw2 - 40, MX2 = 25;
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H2, width: W, height: H2, role: 'img', 'aria-label': L.k8[2] }, el);
        [0, 5, 10, 15, 20, 25].forEach(function (g) { var x = lw2 + vw2 * g / MX2; S('line', { x1: x, x2: x, y1: 0, y2: H2 - 22, class: 'grid' }, s); S('text', { x: x, y: H2 - 8, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, g + '%'); });
        LOGS.forEach(function (r, i) {
          var y = i * gh + 4, best = Math.max.apply(null, r[1]);
          S('text', { x: lw2 - 10, y: y + gh / 2 - 2, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, s, r[0]);
          r[1].forEach(function (v, k) {
            var w = vw2 * v / MX2, yy = y + k * (bh2 + 1), dd = (i * 90 + k * 30) + 'ms';
            S('rect', { x: lw2, y: yy, width: w, height: bh2, rx: 2, fill: COLS[k], class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + L.logs[k], 'data-tc': COLS[k], 'data-tv': v.toFixed(1) + '%' }, s);
            S('text', { x: lw2 + w + 4, y: yy + bh2 - 1, class: (v === best ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:10.5px' }, s, v.toFixed(1));
          });
        });
      }
      B.rise(s); B.replay(s);
    });
  })();
})();
