/* Figures for "KnowU-Bench and MemU-Bench". Numbers come from arXiv:2611.00191 (MemU-Bench) and arXiv:2604.08455 (KnowU-Bench);
   tables are cited in each caption. Figure 1 uses task User0Short_CalendarAddEvent; Figure 4 uses BuyColaPreferenceTask and WeekendSleeperTask. */
(function () {
  'use strict';
  var B = window.Blog, S = B.svg, reduce = B.reduce;
  var C = { mu: '#2b6cb0', ku: '#b4572e', ok: '#3f8a4c', bad: '#c4553f', ink: '#151a22', mute: '#6b7382', line: '#e2e6ec', ghost: '#b5bcc6',
    van: '#c3c9d2', sum: '#e0b98a', app: '#2b6cb0', easy: '#e8b49c', hard: '#b4572e' };
  var APPC = { home: '#b5bcc6', phone: '#3f8a4c', osmand: '#2a8a99', '2048': '#d9902b', clock: '#7a5bb0' };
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
  function axis(s, ticks, x0, vw, mx, y1, y2, fmt) {
    ticks.forEach(function (g) {
      var x = x0 + vw * g / mx;
      S('line', { x1: x, x2: x, y1: y1, y2: y2, class: 'grid' }, s);
      S('text', { x: x, y: y2 + 14, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, fmt ? fmt(g) : g);
    });
  }

  /* ---------- labels (translated in the Chinese copy) ---------- */
  var L = {
    play: 'Play', pause: 'Pause',
    memHd: ['App', 'Event', 'Details', 'Status'], ongoing: 'ongoing', finished: 'finished', win1: 'window 1 · W = 10', win2: 'window 2 · last 8 pairs',
    ev: { call: 'Answered an incoming call', search: 'Searched for Barstow', game: 'Started a game', game2: 'Played a game, then left it', marker: 'Searched for Barstow and saved it as a map marker', alarm: 'Set an alarm' },
    det: { call: 'number 138…', search: 'query “Barstow”', game: '—', marker: 'marker “Barstow”', alarm: '14:00' },
    settings: ['Vanilla', 'w/ Summary', 'w/ AppMem'], metrics: ['SPL', 'SR', 'IE', 'L1 − L2'],
    gui: 'End-to-end GUI agents',
    abl: ['Ablation', 'Alternatives', 'Retrieval tokens'],
    ablRows: ['Full AppMem', 'w/o intent continuation', 'w/o app inference', 'w/o information filtering', 'w/o sufficiency check'],
    ablCols: ['SPL (%)', 'Memory size', 'Retrieval tokens', 'Added context'],
    alt: ['No history', 'Ask the user for a clue', 'Summary', 'AppMem with dense retrieval', 'AppMem'], altM: ['SR', 'SPL'], ie: 'IE',
    tok: ['w/ Summary', 'w/ AppMem'], tokT: 'Retrieval tokens per successful task',
    split: ['Overall', 'General', 'Personalized', 'Proactive'], easy: 'easy', hard: 'hard', score: 'average score',
    k6: ['Failures', 'How logs are surfaced'], fam: ['Personalized', 'Proactive'],
    fail: [['Insufficient clarification', 'Partial preference match', 'GUI navigation', 'Preference misidentified'], ['Unwarranted intervention', 'False passivity', 'GUI navigation', 'Acted after rejection']],
    logs: ['Full log · clean', 'Full log · noisy', 'Retrieved · clean', 'Retrieved · noisy'],
    card: [['Vanilla', 'w/ Summary', 'w/ AppMem'], ['Precise instruction', 'Vague · w/ Summary', 'Vague · w/ AppMem'], ['General', 'Personalized', 'Proactive'], ['Didn’t ask enough · personalized', 'Acted unprompted · proactive', 'Missed a cue · proactive']]
  };

  /* ---------- data ---------- */
  // MemU-Bench Table 2: per model, per setting [L1 SR, L1 SPL, L2 SR, L2 SPL, IE, SR, SPL]
  var MU = [
    ['Gemini-3.1-Pro', [[26.8, 18.1, 23.4, 14.0, .65, 25.4, 16.4], [43.7, 34.7, 36.2, 27.2, .78, 40.7, 31.7], [64.8, 55.2, 63.8, 53.5, .85, 64.4, 54.5]]],
    ['GPT-5.5', [[28.1, 18.1, 17.0, 11.9, .66, 23.7, 15.7], [73.2, 63.7, 57.5, 48.2, .86, 67.0, 57.6], [74.7, 68.1, 72.3, 64.9, .91, 73.7, 66.9]]],
    ['Claude-Opus-4.8', [[16.9, 14.7, 19.2, 13.4, .80, 17.8, 14.2], [57.8, 50.3, 44.7, 37.6, .86, 52.5, 45.3], [56.3, 49.7, 53.2, 47.8, .89, 55.1, 49.0]]],
    ['Qwen3.5-397B-A17B', [[18.3, 13.3, 6.4, 4.3, .72, 13.6, 9.7], [40.9, 35.1, 27.7, 20.4, .82, 35.6, 29.3], [56.3, 50.5, 46.8, 41.9, .90, 52.5, 47.1]]],
    ['Qwen3-VL-32B', [[2.8, 1.5, 2.1, 0.6, .45, 2.5, 1.2], [9.9, 7.6, 8.5, 5.8, .74, 9.3, 6.9], [18.3, 15.5, 14.9, 12.7, .85, 17.0, 14.4]]],
    ['Qwen3-VL-8B', [[4.2, 3.1, 4.3, 2.2, .64, 4.2, 2.7], [15.5, 11.7, 2.1, 1.1, .73, 10.2, 7.5], [18.3, 13.9, 8.5, 6.3, .76, 14.4, 10.9]]],
    ['UI-Venus-1.5-8B', [[1.4, 1.4, 2.1, 0.7, .67, 1.7, 1.1], [2.8, 0.9, 0, 0, .30, 1.7, 0.5], [11.3, 8.6, 12.8, 8.7, .72, 11.9, 8.6]]],
    ['MAI-UI-8B', [[5.6, 4.2, 4.3, 2.2, .67, 5.1, 3.4], [7.0, 5.3, 6.4, 3.2, .65, 6.8, 4.4], [21.1, 15.8, 23.4, 16.9, .74, 22.0, 16.2]]],
    ['GUI-Owl-1.5-8B', [[2.8, 2.5, 2.1, 0.5, .67, 2.5, 1.7], [4.2, 1.4, 4.3, 1.0, .30, 4.2, 1.3], [5.6, 3.8, 10.6, 5.0, .56, 7.6, 4.3]]]
  ];
  var ABL = [[47.1, 8.8, 6.1, 0.10], [42.4, 15.3, 10.7, 0.11], [48.5, 8.8, 17.8, 0.15], [41.8, 8.8, 9.7, 2.89], [45.3, 8.8, 4.9, 0.09]]; // Table 3; tokens in K
  var ALT = [[.72, 13.6, 9.7], [.62, 39.0, 24.1], [.82, 35.6, 29.3], [.87, 43.2, 37.5], [.90, 52.5, 47.1]]; // Qwen3.5-397B-A17B, Tables 4 and 6: [IE, SR, SPL]
  var ALT5 = [[.89, 56.8, 50.5], [.91, 73.7, 66.9]]; // GPT-5.5: dense retrieval, app-guided
  var TOK = [['Gemini-3.1-Pro', 8.5, 4.2], ['Claude-Opus-4.8', 12.0, 9.9]]; // Table 5
  // KnowU-Bench Table 2: [overall, general easy, general hard, pers easy SR, pers easy score, pers hard SR, pers hard score, pro easy, pro hard], closed?
  var KU = [
    ['Claude Sonnet 4.6', [60.4, 94.4, 70.8, 44.2, .78, 44.2, .80, 84.4, 53.1], 1], ['Seed 2.0 Pro', [51.6, 100, 62.5, 32.6, .65, 27.9, .57, 62.5, 62.5], 1],
    ['Gemini 3.1 Pro Preview', [44.3, 94.4, 66.7, 34.9, .78, 20.9, .75, 50.0, 38.9], 1], ['Qwen3.5-397B-A17B', [37.5, 83.3, 20.8, 25.6, .59, 2.3, .48, 68.8, 56.3]],
    ['Qwen3.5-9B', [33.3, 83.3, 12.5, 9.3, .17, 0.0, .18, 65.6, 65.6]], ['Qwen3-VL-32B', [29.2, 77.8, 25.0, 18.6, .44, 2.4, .26, 50.0, 34.4]],
    ['Qwen3.5-122B-A10B', [27.1, 94.4, 25.0, 30.2, .69, 9.5, .60, 25.0, 12.5]], ['UI-Venus-1.5-8B', [26.0, 72.2, 25.0, 18.6, .48, 7.0, .40, 34.4, 31.3]],
    ['MAI-UI-8B', [26.0, 100, 29.2, 16.3, .40, 11.9, .31, 17.9, 22.2]], ['GUI-Owl-1.5-8B', [22.4, 77.8, 33.3, 9.3, .42, 2.4, .34, 28.1, 21.9]],
    ['Qwen3-VL-8B', [21.9, 72.2, 4.2, 7.0, .27, 7.0, .25, 46.9, 21.9]]
  ];
  var FAIL = [[66.7, 27.1, 4.2, 2.1], [60.0, 20.0, 15.0, 5.0]]; // Figure 5
  var LOGS = [['MAI-UI-8B', [11.1, 13.6, 12.3, 9.3]], ['Qwen3-VL-8B', [13.6, 17.2, 20.4, 19.8]], ['UI-Venus-1.5-8B', [15.6, 20.3, 13.7, 19.6]]]; // Table 3

  /* ================= Result cards ================= */
  var CARDS = [
    { max: 80, d: 1, u: '', rows: [[L.card[0][0], 15.7, C.van], [L.card[0][1], 57.6, C.sum], [L.card[0][2], 66.9, C.app]] },
    { max: 80, d: 1, u: '%', rows: [[L.card[1][0], 61.9, C.ghost], [L.card[1][1], 6.8, C.sum], [L.card[1][2], 22.0, C.app]] },
    { max: 100, d: 1, u: '%', rows: [[L.card[2][0], 70.8, C.ghost], [L.card[2][1], 44.2, C.ku], [L.card[2][2], 53.1, C.easy]] },
    { max: 80, d: 1, u: '%', rows: [[L.card[3][0], 66.7, C.ku], [L.card[3][1], 60.0, C.bad], [L.card[3][2], 20.0, C.ghost]] }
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

  /* ================= Timeline engine for Figures 1 and 4 ================= */
  function timeline(fig, cfg) {
    var PH = cfg.PH, END = cfg.END, CYCLE = cfg.CYCLE, HOLD = cfg.HOLD, n = PH.length;
    var tabs = fig.querySelectorAll('.k1-tab'), pp = fig.querySelector('.k1-pp'), main = fig.querySelector('.k1-main');
    var types = [];
    Array.prototype.forEach.call(fig.querySelectorAll('.fx-type'), function (el) {
      var txt = el.textContent; el.textContent = '';
      var on = document.createElement('span'), off = document.createElement('span');
      on.className = 'on'; off.className = 'off'; off.textContent = txt;
      el.appendChild(on); el.appendChild(off);
      types.push({ el: el, on: on, off: off, txt: txt, a: +el.dataset.a, b: +el.dataset.b, n: -1 });
    });
    if (cfg.build) cfg.build();
    var fx = fig.querySelectorAll('.fx'), ons = fig.querySelectorAll('[data-on]');
    function render(t) {
      var ph = 0; for (var i = 1; i < n; i++) if (t >= PH[i]) ph = i;
      if (fig.getAttribute('data-phase') !== String(ph)) fig.setAttribute('data-phase', ph);
      Array.prototype.forEach.call(tabs, function (tb, i) { tb.querySelector('.k1-prog').style.setProperty('--p', win(t, PH[i], i < n - 1 ? PH[i + 1] : END).toFixed(3)); });
      Array.prototype.forEach.call(fx, function (el) {
        var k = soft(win(t, +el.dataset.a, +el.dataset.b));
        el.style.opacity = k.toFixed(3); el.style.transform = k < 1 ? 'translateY(' + ((1 - k) * 5).toFixed(1) + 'px)' : '';
      });
      Array.prototype.forEach.call(ons, function (el) { el.classList.toggle('hit', t >= +el.dataset.on); });
      types.forEach(function (ty) {
        var k = win(t, ty.a, ty.b), m = Math.round(k * ty.txt.length);
        if (m !== ty.n) { ty.n = m; ty.on.textContent = ty.txt.slice(0, m); ty.off.textContent = ty.txt.slice(m); }
        ty.el.classList.toggle('caret', k > 0 && k < 1);
      });
      if (cfg.hook) cfg.hook(t);
      main.style.opacity = (1 - win(t, END, CYCLE)).toFixed(3);
    }
    var freeze = Q.has(cfg.q) ? +Q.get(cfg.q) : null;
    if (reduce && freeze === null) {
      render(HOLD);
      // reduced motion: each tab shows the finished state of its own stage
      Array.prototype.forEach.call(tabs, function (tb, i) { tb.addEventListener('click', function () { render(i < n - 1 ? PH[i + 1] - 1 : HOLD); }); });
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
  }

  /* ================= Figure 1: MemU-Bench task with AppMem ================= */
  (function () {
    var fig = document.getElementById('k1'); if (!fig) return;
    // 18 illustrative screenshot–action pairs; the call, the marker and the alarm are the events this history's three tasks depend on
    var FR = ['home', 'phone', 'phone', 'phone', 'home', 'osmand', 'osmand', 'osmand', '2048', '2048', '2048', '2048', 'osmand', 'osmand', 'clock', 'clock', 'clock', 'home'];
    var strips = [], winEl, rows = {};
    function strip(host) {
      var d = document.createElement('div'); d.className = 'k1-frames';
      d.innerHTML = FR.map(function (a) { return '<div class="k1-fr" style="--c:' + APPC[a] + '"><span>' + (a === 'home' ? '⌂' : a) + '</span><i></i><i></i><i></i></div>'; }).join('');
      host.appendChild(d); strips.push(d.children); return d;
    }
    function row(app, cls) {
      var r = document.createElement('div'); r.className = 'k1-row ' + (cls || '');
      r.style.setProperty('--c', APPC[app] || C.mute);
      r.innerHTML = '<span class="app">' + app + '</span><span class="ev"></span><span class="det"></span><span><b class="k1-st"></b></span>';
      return r;
    }
    var T = { // [appear, fetch, merge]
      call: [10600], search: [11000, 14000, 14500], game: [11400, 12900, 13400], alarm: [15300]
    };
    cfg = {
      PH: [0, 9000, 17000, 25000], END: 32000, CYCLE: 33200, HOLD: 31800, q: 'f1t',
      build: function () {
        var f0 = document.getElementById('k1-frames');
        var s0 = strip(f0); f0.parentNode.replaceChild(s0, f0);
        var key = document.createElement('div'); key.className = 'k1-apps-key';
        key.innerHTML = ['phone', 'osmand', '2048', 'clock', 'home'].map(function (a) { return '<span style="--c:' + APPC[a] + '"><i></i>' + a + '</span>'; }).join('');
        s0.parentNode.appendChild(key);
        var mem = document.getElementById('k1-mem'); mem.classList.add('k1-memwrap');
        var s1 = strip(mem); s1.classList.add('fx'); s1.dataset.a = 9400; s1.dataset.b = 9800;
        winEl = document.createElement('div'); winEl.className = 'k1-win'; winEl.innerHTML = '<b></b>'; s1.appendChild(winEl);
        var tbl = document.createElement('div'); tbl.className = 'k1-tbl fx'; tbl.dataset.a = 10200; tbl.dataset.b = 10600;
        var hd = document.createElement('div'); hd.className = 'k1-row hd'; hd.innerHTML = L.memHd.map(function (h) { return '<span>' + h + '</span>'; }).join(''); tbl.appendChild(hd);
        rows.call = row('phone'); rows.search = row('osmand'); rows.game = row('2048'); rows.alarm = row('clock');
        ['call', 'search', 'game', 'alarm'].forEach(function (k) { tbl.appendChild(rows[k]); });
        mem.appendChild(tbl);
      },
      hook: function (t) {
        // pane 0: frames light up in order
        Array.prototype.forEach.call(strips[0], function (el, i) { var k = soft(win(t, 4900 + i * 150, 5200 + i * 150)); el.style.opacity = (.15 + .85 * k).toFixed(2); el.classList.toggle('lit', t >= 7900 && FR[i] === 'osmand'); });
        // pane 1: a W = 10 window slides over the strip
        var kw = ease(win(t, 12000, 12600)), first = 0, last = 9;
        var start = kw * 10, n = 18, wpx = 100 / n;
        winEl.style.left = 'calc(' + (start * wpx) + '% - 3px)'; winEl.style.width = 'calc(' + ((kw > .5 ? 8 : 10) * wpx) + '% + 2px)';
        winEl.style.opacity = soft(win(t, 9800, 10300)).toFixed(2);
        winEl.querySelector('b').textContent = kw > .5 ? L.win2 : L.win1;
        Array.prototype.forEach.call(strips[1], function (el, i) { el.classList.toggle('lit', t >= 9800 && (kw > .5 ? i >= 10 : i <= 9)); });
        function set(k, app, ev, det, st, a) {
          var r = rows[k]; r.style.opacity = soft(win(t, a, a + 400)).toFixed(2);
          r.querySelector('.ev').textContent = ev; r.querySelector('.det').textContent = det;
          var b = r.querySelector('.k1-st'); b.textContent = st ? L.finished : L.ongoing; b.className = 'k1-st ' + (st ? 'done' : 'on');
        }
        set('call', 'phone', L.ev.call, L.det.call, 1, T.call[0]);
        var gm = t >= T.game[2], sm = t >= T.search[2];
        set('game', '2048', gm ? L.ev.game2 : L.ev.game, L.det.game, gm, T.game[0]);
        set('search', 'osmand', sm ? L.ev.marker : L.ev.search, sm ? L.det.marker : L.det.search, sm, T.search[0]);
        set('alarm', 'clock', L.ev.alarm, L.det.alarm, 1, T.alarm[0]);
        rows.game.classList.toggle('fetch', t >= T.game[1] && t < T.game[2]); rows.game.classList.toggle('merged', t >= T.game[2] && t < T.game[2] + 1200);
        rows.search.classList.toggle('fetch', t >= T.search[1] && t < T.search[2]); rows.search.classList.toggle('merged', t >= T.search[2] && t < T.search[2] + 1200);
        // pane 4: agent step counter
        var ag = document.getElementById('k1-agent'); if (ag) ag.textContent = Math.round(18 * soft(win(t, 25200, 28200)));
      }
    };
    var cfg;
    timeline(fig, cfg);
  })();

  /* ================= Figure 4: KnowU-Bench scenarios ================= */
  (function () {
    var fig = document.getElementById('k4'); if (!fig) return;
    timeline(fig, { PH: [0, 8500, 17000, 25500], END: 32300, CYCLE: 33500, HOLD: 32100, q: 'f4t' });
  })();

  /* ================= Figure 2: MemU-Bench main results ================= */
  (function () {
    var host = document.getElementById('k2'); if (!host) return;
    var m = qv('k2', 4), api, COLS = [C.van, C.sum, C.app];
    legend(document.getElementById('k2-legend'), L.settings.map(function (n, i) { return [n, COLS[i]]; }));
    seg(document.getElementById('k2-m'), L.metrics, m, function (i) { m = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var narrow = W < 560, lw = narrow ? 118 : 150, bh = narrow ? 7 : 8, gh = bh * 3 + 12, top = 6, sep = 26;
      var H = top + MU.length * gh + sep + 22;
      var v = function (r) { return m === 0 ? r[6] : m === 1 ? r[5] : m === 2 ? r[4] : r[1] - r[3]; };
      var MN = m === 3 ? -5 : 0, MX = m === 2 ? 1 : m === 3 ? 20 : 80, vw = W - lw - 46;
      var X = function (x) { return lw + vw * (x - MN) / (MX - MN); };
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.metrics[m] }, el);
      var ticks = m === 2 ? [0, .25, .5, .75, 1] : m === 3 ? [-5, 0, 5, 10, 15, 20] : [0, 20, 40, 60, 80];
      ticks.forEach(function (g) { S('line', { x1: X(g), x2: X(g), y1: 0, y2: H - 22, class: 'grid', style: g === 0 && m === 3 ? 'stroke:#9aa3ae' : '' }, s); S('text', { x: X(g), y: H - 6, 'text-anchor': 'middle', class: 'lbl', style: 'font-size:11px' }, s, String(g).replace('-', '−')); });
      MU.forEach(function (row, i) {
        var y = top + i * gh + (i >= 6 ? sep : 0), dd = (i * 50) + 'ms';
        if (i === 6) { S('line', { x1: 0, x2: W, y1: y - sep / 2 - 2, y2: y - sep / 2 - 2, stroke: C.line, 'stroke-dasharray': '3 4' }, s); S('text', { x: 0, y: y - 6, class: 'lbl', style: 'font-size:11px;font-style:italic' }, s, L.gui); }
        S('text', { x: lw - 10, y: y + gh / 2 + 2, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, s, row[0]);
        row[1].forEach(function (r, k) {
          var val = v(r), x0 = X(Math.min(0, val)), w = Math.abs(X(val) - X(0)), yy = y + k * bh;
          S('rect', { x: x0, y: yy, width: Math.max(1, w), height: bh - 1, rx: 1.5, fill: COLS[k], class: 'rbx', style: '--d:' + dd, 'data-tl': row[0] + ' · ' + L.settings[k], 'data-tc': COLS[k], 'data-tv': (m === 2 ? val.toFixed(2) : val.toFixed(1)).replace('-', '−') }, s);
          if (k === 2) S('text', { x: X(Math.max(0, val)) + 5, y: yy + bh - 1, class: 'val-b rf', style: '--d:' + dd + ';font-size:11px' }, s, (m === 2 ? val.toFixed(2) : val.toFixed(1)).replace('-', '−'));
        });
      });
      B.rise(s); B.replay(s);
    });
  })();

  /* ================= Figure 3: AppMem ablation and alternatives ================= */
  (function () {
    var host = document.getElementById('k3'); if (!host) return;
    var view = qv('k3', 3), api, lg = document.getElementById('k3-legend');
    seg(document.getElementById('k3-v'), L.abl, view, function (i) { view = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var narrow = W < 560, s;
      if (view === 0) {
        legend(lg, []);
        var lw = narrow ? 128 : 176, cols = 4, cw = (W - lw) / cols, rh = 30, top = 22, H = top + ABL.length * rh + 6;
        var MXS = [60, 20, 20, 3];
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.abl[0] }, el);
        L.ablCols.forEach(function (c, j) { S('text', { x: lw + j * cw + 4, y: 12, class: 'lbl-b', style: 'font-size:' + (narrow ? 10 : 11.5) + 'px' }, s, c); });
        ABL.forEach(function (r, i) {
          var y = top + i * rh, dd = (i * 70) + 'ms';
          if (i === 1) S('line', { x1: 0, x2: W, y1: y - 2, y2: y - 2, stroke: C.line, 'stroke-dasharray': '3 4' }, s);
          S('text', { x: lw - 10, y: y + 17, 'text-anchor': 'end', class: i === 0 ? 'lbl-b' : 'lbl', style: 'font-size:' + (narrow ? 11 : 12.5) + 'px' }, s, L.ablRows[i]);
          r.forEach(function (v, j) {
            var worse = j === 0 ? v < ABL[0][0] - 1 : v > ABL[0][j] * 1.3, c = i === 0 ? C.mu : worse ? C.bad : C.ghost;
            var bw = (cw - 52) * v / MXS[j];
            S('rect', { x: lw + j * cw + 4, y: y + 6, width: Math.max(1.5, bw), height: 14, rx: 3, fill: c, class: 'rbx', style: '--d:' + dd, 'data-tl': L.ablRows[i] + ' · ' + L.ablCols[j], 'data-tc': c, 'data-tv': j === 0 ? v.toFixed(1) : v.toFixed(2).replace(/0$/, '') + 'K' }, s);
            S('text', { x: lw + j * cw + 4 + Math.max(1.5, bw) + 4, y: y + 17, class: (worse ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:11px' + (worse ? ';fill:' + C.bad : '') }, s, j === 0 ? v.toFixed(1) : (j === 3 ? v.toFixed(2) : v.toFixed(1)) + 'K');
          });
        });
      } else if (view === 1) {
        legend(lg, [[L.altM[0], '#9fb9d8'], [L.altM[1], C.mu]]);
        var lw1 = narrow ? 150 : 210, rh1 = 34, top1 = 18, rows = ALT.map(function (r, i) { return ['Qwen3.5-397B', L.alt[i], r]; }).concat([['GPT-5.5', L.alt[3], ALT5[0]], ['GPT-5.5', L.alt[4], ALT5[1]]]);
        var H1 = top1 + rows.length * rh1 + 30, vw1 = W - lw1 - 80, MX1 = 80;
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H1, width: W, height: H1, role: 'img', 'aria-label': L.abl[1] }, el);
        S('text', { x: W - 4, y: 11, 'text-anchor': 'end', class: 'lbl-b', style: 'font-size:11.5px' }, s, L.ie);
        axis(s, [0, 20, 40, 60, 80], lw1, vw1, MX1, top1 - 4, H1 - 20);
        rows.forEach(function (r, i) {
          var y = top1 + i * rh1 + (i >= 5 ? 12 : 0), dd = (i * 60) + 'ms', me = r[1] === L.alt[4];
          if (i === 5) S('line', { x1: 0, x2: W, y1: y - 8, y2: y - 8, stroke: C.line, 'stroke-dasharray': '3 4' }, s);
          if (i === 0 || i === 5) S('text', { x: 0, y: y + 4, class: 'lbl', style: 'font-size:10.5px;font-style:italic' }, s, r[0]);
          S('text', { x: lw1 - 10, y: y + 19, 'text-anchor': 'end', class: me ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, r[1]);
          [[r[2][1], '#9fb9d8', L.altM[0]], [r[2][2], C.mu, L.altM[1]]].forEach(function (q, k) {
            var w = vw1 * q[0] / MX1, yy = y + 6 + k * 11;
            S('rect', { x: lw1, y: yy, width: w, height: 10, rx: 2, fill: q[1], class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + r[1] + ' · ' + q[2], 'data-tc': q[1], 'data-tv': q[0].toFixed(1) + '%' }, s);
            S('text', { x: lw1 + w + 4, y: yy + 9, class: 'val rf', style: '--d:' + dd + ';font-size:10.5px' }, s, q[0].toFixed(1));
          });
          S('text', { x: W - 4, y: y + 19, 'text-anchor': 'end', class: (me ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:12px' }, s, r[2][0].toFixed(2));
        });
      } else {
        legend(lg, [[L.tok[0], C.sum], [L.tok[1], C.app]]);
        var lw2 = narrow ? 120 : 150, rh2 = 46, H2 = 22 + TOK.length * rh2 + 24, vw2 = W - lw2 - 70, MX2 = 14;
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H2, width: W, height: H2, role: 'img', 'aria-label': L.tokT }, el);
        S('text', { x: 0, y: 12, class: 'lbl-b', style: 'font-size:12px' }, s, L.tokT);
        axis(s, [0, 4, 8, 12], lw2, vw2, MX2, 18, H2 - 20, function (g) { return g + 'K'; });
        TOK.forEach(function (r, i) {
          var y = 24 + i * rh2, dd = (i * 80) + 'ms';
          S('text', { x: lw2 - 10, y: y + 20, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, s, r[0]);
          [[r[1], C.sum, L.tok[0]], [r[2], C.app, L.tok[1]]].forEach(function (q, k) {
            var w = vw2 * q[0] / MX2, yy = y + 4 + k * 17;
            S('rect', { x: lw2, y: yy, width: w, height: 14, rx: 3, fill: q[1], class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + q[2], 'data-tc': q[1], 'data-tv': q[0].toFixed(1) + 'K' }, s);
            S('text', { x: lw2 + w + 5, y: yy + 11, class: (k ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:11.5px' }, s, q[0].toFixed(1) + 'K' + (k ? '  (−' + Math.round(100 * (1 - r[2] / r[1])) + '%)' : ''));
          });
        });
      }
      B.rise(s); B.replay(s);
    });
  })();

  /* ================= Figure 5: KnowU-Bench main results ================= */
  (function () {
    var host = document.getElementById('k5'); if (!host) return;
    var sp = qv('k5', 4), api, lg = document.getElementById('k5-legend');
    seg(document.getElementById('k5-s'), L.split, sp, function (i) { sp = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var narrow = W < 560, pers = sp === 2, lw = narrow ? 132 : 170, right = pers ? (narrow ? 70 : 96) : 10;
      var idx = sp === 1 ? [1, 2] : sp === 2 ? [3, 5] : sp === 3 ? [7, 8] : [0];
      var rows = KU.slice().sort(function (a, b) { var f = function (r) { return idx.reduce(function (s, j) { return s + r[1][j]; }, 0); }; return f(b) - f(a); });
      var two = idx.length === 2, bh = two ? 9 : 15, rh = two ? 24 : 22, H = rows.length * rh + 26 + (two ? 6 : 0) + (pers ? 8 : 0), vw = W - lw - right - 40, MX = 100;
      legend(lg, two ? [[L.easy, C.easy], [L.hard, C.hard]] : [[L.split[0], C.ku]]);
      var s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.split[sp] }, el);
      axis(s, [0, 25, 50, 75, 100], lw, vw, MX, 0, H - 22, function (g) { return g + '%'; });
      if (pers) S('text', { x: W - 2, y: 10, 'text-anchor': 'end', class: 'lbl', style: 'font-size:10.5px' }, s, L.score);
      rows.forEach(function (r, i) {
        var y = i * rh + 3 + (pers ? 8 : 0), dd = (i * 45) + 'ms';
        S('text', { x: lw - 10, y: y + (two ? 15 : 13), 'text-anchor': 'end', class: r[2] ? 'lbl-b' : 'lbl', style: 'font-size:12.5px' }, s, r[0]);
        idx.forEach(function (j, k) {
          var v = r[1][j], c = two ? (k ? C.hard : C.easy) : C.ku, w = Math.max(1.5, vw * v / MX), yy = y + 2 + k * (bh + 1);
          S('rect', { x: lw, y: yy, width: w, height: bh, rx: 2, fill: c, class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + L.split[sp] + (two ? ' · ' + (k ? L.hard : L.easy) : ''), 'data-tc': c, 'data-tv': v.toFixed(1) + '%' + (pers ? ' · ' + L.score + ' ' + r[1][j + 1].toFixed(2) : '') }, s);
          S('text', { x: lw + w + 4, y: yy + bh - 1, class: 'val rf', style: '--d:' + dd + ';font-size:' + (two ? 10.5 : 11.5) + 'px' }, s, v.toFixed(1));
        });
        if (pers) S('text', { x: W - 2, y: y + 15, 'text-anchor': 'end', class: 'val rf', style: '--d:' + dd + ';font-size:11.5px' }, s, r[1][4].toFixed(2) + ' / ' + r[1][6].toFixed(2));
      });
      B.rise(s); B.replay(s);
    });
  })();

  /* ================= Figure 6: failure modes and log access ================= */
  (function () {
    var host = document.getElementById('k6'); if (!host) return;
    var view = qv('k6', 2), api, lg = document.getElementById('k6-legend');
    seg(document.getElementById('k6-v'), L.k6, view, function (i) { view = i; api.redraw(); });
    api = mount(host, function (el, W) {
      var narrow = W < 560, s;
      if (view === 0) {
        legend(lg, []);
        var PAL = [[C.ku, '#e39a76', '#9aa3ae', '#d3d8df'], [C.bad, '#7a5bb0', '#9aa3ae', '#d3d8df']];
        var bh = 34, gap = 70, top = 20, H = top + 2 * (bh + gap) - 10, x0 = 0, vw = W;
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': L.k6[0] }, el);
        FAIL.forEach(function (r, i) {
          var y = top + i * (bh + gap), x = x0, small = [];
          S('text', { x: 0, y: y - 7, class: 'lbl-b', style: 'font-size:12.5px' }, s, L.fam[i]);
          r.forEach(function (v, k) {
            var w = vw * v / 100, c = PAL[i][k], dd = (i * 120 + k * 60) + 'ms';
            S('rect', { x: x, y: y, width: Math.max(0, w - 2), height: bh, rx: 3, fill: c, class: 'rbx', style: '--d:' + dd, 'data-tl': L.fam[i] + ' · ' + L.fail[i][k], 'data-tc': c, 'data-tv': v.toFixed(1) + '%' }, s);
            if (w > 44) S('text', { x: x + 8, y: y + 22, class: 'rf', style: '--d:' + dd + ';font-size:13px;font-weight:700;pointer-events:none', fill: k < 2 ? '#fff' : '#2a303a' }, s, v.toFixed(1) + '%');
            if (w > (narrow ? 150 : 110)) S('text', { x: x + 2, y: y + bh + 15, class: 'lbl rf', style: '--d:' + dd + ';font-size:' + (narrow ? 10.5 : 11.5) + 'px' }, s, L.fail[i][k]);
            else small.push(L.fail[i][k] + ' ' + v.toFixed(1) + '%');
            x += w;
          });
          S('text', { x: W, y: y + bh + 32, 'text-anchor': 'end', class: 'lbl', style: 'font-size:' + (narrow ? 10.5 : 11.5) + 'px' }, s, small.join(' · '));
        });
      } else {
        var COLS = ['#9fb9d8', C.mu, '#e8b49c', C.ku];
        legend(lg, L.logs.map(function (n, i) { return [n, COLS[i]]; }));
        var lw = narrow ? 112 : 140, bh2 = 9, gh = bh2 * 4 + 16, H2 = LOGS.length * gh + 26, vw2 = W - lw - 40, MX = 25;
        s = S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H2, width: W, height: H2, role: 'img', 'aria-label': L.k6[1] }, el);
        axis(s, [0, 5, 10, 15, 20, 25], lw, vw2, MX, 0, H2 - 22, function (g) { return g + '%'; });
        LOGS.forEach(function (r, i) {
          var y = i * gh + 4, best = Math.max.apply(null, r[1]);
          S('text', { x: lw - 10, y: y + gh / 2 - 2, 'text-anchor': 'end', class: 'lbl', style: 'font-size:12.5px' }, s, r[0]);
          r[1].forEach(function (v, k) {
            var w = vw2 * v / MX, yy = y + k * (bh2 + 1), dd = (i * 90 + k * 30) + 'ms';
            S('rect', { x: lw, y: yy, width: w, height: bh2, rx: 2, fill: COLS[k], class: 'rbx', style: '--d:' + dd, 'data-tl': r[0] + ' · ' + L.logs[k], 'data-tc': COLS[k], 'data-tv': v.toFixed(1) + '%' }, s);
            S('text', { x: lw + w + 4, y: yy + bh2 - 1, class: (v === best ? 'val-b' : 'val') + ' rf', style: '--d:' + dd + ';font-size:10.5px' }, s, v.toFixed(1));
          });
        });
      }
      B.rise(s); B.replay(s);
    });
  })();
})();
