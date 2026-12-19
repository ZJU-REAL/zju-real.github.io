/* ageval post, Figures 6-9. All numbers are from arXiv 2612.28044 (Tables 3, 6, 7, 9, 10, 11). */
(function () {
  'use strict';
  if (!window.Blog) return;
  var S = Blog.svg, ZH = /^zh/.test(document.documentElement.lang);
  var Q = new URLSearchParams(location.search);
  var INK = '#20252d', MUTE = '#6b7382', GRID = '#e6e8ec';
  var cA = '#3b5bdb', cB = '#7c8595', cC = '#a57f3c', cPi = '#2b6cb0', cOc = '#d9772b', cOk = '#3f8a4c';
  function $(id) { return document.getElementById(id); }
  function mount(el, draw) {
    var w = 0;
    function go() { var nw = el.clientWidth; if (nw && Math.abs(nw - w) > 2) { w = nw; el.innerHTML = ''; draw(el, w); } }
    go(); window.addEventListener('resize', go);
    return function () { w = 0; go(); };
  }
  function views(segId, legId, host, names, draws, legends, q) {
    var seg = $(segId), leg = $(legId), cur = Q.has(q) ? +Q.get(q) : 0, redraw;
    names.forEach(function (n, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === cur ? 'true' : 'false');
      b.addEventListener('click', function () { cur = i; Array.prototype.forEach.call(seg.children, function (c, j) { c.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); paint(); });
      seg.appendChild(b);
    });
    function paint() {
      if (leg) leg.innerHTML = (legends[cur] || []).map(function (l) { return '<span><i style="background:' + l[1] + '"></i>' + l[0] + '</span>'; }).join('');
      redraw();
    }
    redraw = mount(host, function (el, W) { draws[cur](el, W); });
    paint();
  }
  function svgEl(el, W, H, label) { return S('svg', { class: 'chart', viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': label }, el); }

  /* ---------- horizontal stacked bars ---------- */
  function stacked(el, W, rows, cols, opt) {
    var lw = W < 560 ? 132 : 210, rh = 30, top = 6, H = top + rows.length * rh + 26, x0 = lw, x1 = W - (opt.tail || 56);
    var max = opt.max || Math.max.apply(null, rows.map(function (r) { return r[1].reduce(function (a, b) { return a + b; }, 0); }));
    var s = svgEl(el, W, H, opt.label);
    for (var g = 0; g <= 4; g++) { var gx = x0 + (x1 - x0) * g / 4; S('line', { x1: gx, x2: gx, y1: top, y2: H - 22, stroke: GRID }, s); S('text', { x: gx, y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, opt.tick(max * g / 4)); }
    rows.forEach(function (r, i) {
      var y = top + i * rh + 5, x = x0;
      S('text', { x: lw - 10, y: y + 14, 'text-anchor': 'end', class: 'lbl', fill: INK }, s, r[0]);
      r[1].forEach(function (v, j) {
        if (!v) return;
        var w = (x1 - x0) * v / max;
        S('rect', { x: x, y: y, width: Math.max(w - 1, 1), height: 20, rx: 3, fill: cols[j] }, s);
        if (w > 24) S('text', { x: x + w / 2, y: y + 14, 'text-anchor': 'middle', class: 'val', fill: j === cols.length - 1 && opt.lightLast ? INK : '#fff' }, s, v);
        x += w;
      });
      if (r[2]) S('text', { x: x + 8, y: y + 14, class: 'lbl', fill: MUTE }, s, r[2]);
    });
  }

  /* ================= Figure 6: recovery ================= */
  (function () {
    var host = $('rv'); if (!host) return;
    var P = ['0', '2%', '3%', '6%', '10%'];
    var COMP = [['A', cA, [100, 97.8, 100, 95.6, 75.6]], ['B', cB, [100, 97.8, 97.8, 60.0, 33.3]], ['C', cC, [97.8, 97.8, 97.8, 66.7, 37.8]]];
    var SAV = [['p = 2%', 25.3, 21.7, 4.2, 41.2], ['p = 3%', 35.8, 34.4, 21.1, 47.4], ['p = 6%', 40.0, 42.8, 28.8, 48.8], ['p = 10%', 19.4, 38.7, 2.9, 32.5],
      ['d = 20%', 14.6, 12.4, 0.3, 27.6], ['d = 50%', 27.0, 27.4, 8.5, 41.3], ['d = 80%', 42.8, 32.0, 32.9, 51.3]];
    var L = ZH ? { a: 'A · ageval --resume', b: 'B · ageval 从头重跑', c: 'C · Harbor 从头重跑', x: '每个请求的故障概率 p', y: '完成率（%）', tok: 'token 节省', wall: '墙钟时间节省', rnd: '随机故障', one: '单次崩溃', v: ['完成率', '节省'] }
      : { a: 'A · ageval --resume', b: 'B · ageval from scratch', c: 'C · Harbor from scratch', x: 'Fault probability per request, p', y: 'Completion (%)', tok: 'tokens saved', wall: 'wall-clock saved', rnd: 'random faults', one: 'one crash', v: ['Completion', 'Savings'] };
    function comp(el, W) {
      var H = 290, m = { l: 46, r: W < 560 ? 60 : 150, t: 14, b: 44 }, s = svgEl(el, W, H, 'Completion against fault probability');
      function X(i) { return m.l + (W - m.l - m.r) * i / (P.length - 1); } function Y(v) { return m.t + (H - m.t - m.b) * (1 - v / 100); }
      [0, 25, 50, 75, 100].forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: GRID }, s); S('text', { x: m.l - 8, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, s, v); });
      P.forEach(function (p, i) { S('text', { x: X(i), y: H - 24, 'text-anchor': 'middle', class: 'lbl' }, s, p); });
      S('text', { x: (m.l + W - m.r) / 2, y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, L.x);
      COMP.forEach(function (c, k) {
        S('path', { d: c[2].map(function (v, i) { return (i ? 'L' : 'M') + X(i) + ' ' + Y(v); }).join(''), fill: 'none', stroke: c[1], 'stroke-width': k ? 2 : 3 }, s);
        c[2].forEach(function (v, i) { S('circle', { cx: X(i), cy: Y(v), r: k ? 3.5 : 4.5, fill: c[1] }, s); });
        var last = c[2][c[2].length - 1], dy = k === 0 ? 4 : k === 1 ? 12 : -4;
        S('text', { x: X(P.length - 1) + 10, y: Y(last) + dy, class: 'val', fill: c[1] }, s, last.toFixed(1) + '%' + (W < 560 ? '' : '  ' + [L.a, L.b, L.c][k].split(' · ')[1]));
      });
    }
    function sav(el, W) {
      var H = 300, m = { l: 40, r: 10, t: 16, b: 48 }, s = svgEl(el, W, H, 'Token and wall-clock savings of A over B');
      var n = SAV.length, gap = 18, cw = (W - m.l - m.r - gap) / n, Y = function (v) { return m.t + (H - m.t - m.b) * (1 - v / 55); };
      [0, 10, 20, 30, 40, 50].forEach(function (v) { S('line', { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), stroke: GRID }, s); S('text', { x: m.l - 6, y: Y(v) + 4, 'text-anchor': 'end', class: 'lbl' }, s, v + '%'); });
      SAV.forEach(function (r, i) {
        var x = m.l + i * cw + (i > 3 ? gap : 0), bw = Math.min(26, cw * .34), cx = x + cw / 2;
        S('rect', { x: cx - bw - 1, y: Y(r[1]), width: bw, height: Y(0) - Y(r[1]), rx: 2, fill: cA }, s);
        S('rect', { x: cx + 1, y: Y(r[2]), width: bw, height: Y(0) - Y(r[2]), rx: 2, fill: '#9fb0ee' }, s);
        var wx = cx - bw / 2 - 1; S('line', { x1: wx, x2: wx, y1: Y(r[3]), y2: Y(r[4]), stroke: INK, 'stroke-width': 1.2 }, s);
        [r[3], r[4]].forEach(function (v) { S('line', { x1: wx - 3, x2: wx + 3, y1: Y(v), y2: Y(v), stroke: INK, 'stroke-width': 1.2 }, s); });
        if (W >= 560) { S('text', { x: cx - bw / 2 - 1, y: Y(Math.max(r[1], r[4])) - 5, 'text-anchor': 'middle', class: 'val', fill: cA }, s, r[1].toFixed(1)); S('text', { x: cx + bw / 2 + 1, y: Y(r[2]) - 5, 'text-anchor': 'middle', class: 'lbl', fill: MUTE }, s, r[2].toFixed(1)); }
        S('text', { x: cx, y: H - 28, 'text-anchor': 'middle', class: 'lbl' }, s, W < 560 ? r[0].replace(' = ', '=') : r[0]);
      });
      var mid = m.l + 4 * cw + gap / 2; S('line', { x1: mid, x2: mid, y1: m.t, y2: H - m.b + 6, stroke: '#c9ccd3', 'stroke-dasharray': '3 3' }, s);
      S('text', { x: m.l + 2 * cw, y: H - 8, 'text-anchor': 'middle', class: 'lbl-b', fill: INK }, s, L.rnd);
      S('text', { x: m.l + 4 * cw + gap + 1.5 * cw, y: H - 8, 'text-anchor': 'middle', class: 'lbl-b', fill: INK }, s, L.one);
    }
    views('rv-v', 'rv-legend', host, L.v, [comp, sav], [[[L.a, cA], [L.b, cB], [L.c, cC]], [[L.tok, cA], [L.wall, '#9fb0ee']]], 'f6');
  })();

  /* ================= Figure 7: pass-rate table ================= */
  (function () {
    var host = $('pr'); if (!host) return;
    var COLS = [['Deep-SWE', 'miniswe'], ['τ³-bench', 'airline'], ['τ³-bench', 'retail'], ['τ³-bench', 'telecom'], ['TB2', 'pi'], ['TB2', 'opencode'], ['HLE', ''], ['AutomationBench', '']];
    var M = [['Claude Opus 5.5', [76.1, null, null, null, 71.9, null, 64.7, 45.0]], ['GPT-6.1 Sol', [52.2, null, null, null, 68.5, null, 78.5, 48.3]],
      ['Qwen4 Max', [67.3, 90.0, 90.4, 99.1, 50.6, 44.9, 79.2, 62.5]], ['Qwen3.8 Max', [61.1, 90.0, 84.2, 86.0, 38.2, 37.1, 70.5, 49.3]],
      ['DeepSeek V4 Pro', [32.7, 88.0, 82.5, 95.6, 25.8, 30.3, 69.1, 17.7]], ['DeepSeek V4.1 Flash', [69.9, 86.0, 86.0, 92.1, 69.7, 65.2, 62.1, 44.5]],
      ['GLM-5.3', [57.5, 84.0, 90.4, 93.9, 24.7, 36.0, 55.0, 46.5]]];
    var best = COLS.map(function (c, j) { return Math.max.apply(null, M.map(function (r) { return r[1][j] == null ? -1 : r[1][j]; })); });
    var sortBy = -1, seg = $('pr-s');
    [ZH ? '论文顺序' : 'Paper order'].concat(COLS.map(function (c) { return c[1] ? c[0] + ' · ' + c[1] : c[0]; })).forEach(function (n, i) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = n; b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
      b.addEventListener('click', function () { sortBy = i - 1; Array.prototype.forEach.call(seg.children, function (c, j) { c.setAttribute('aria-pressed', j === i ? 'true' : 'false'); }); paint(); });
      seg.appendChild(b);
    });
    function bg(v) { var a = Math.max(0, (v - 15) / 85); return 'rgba(59,91,219,' + (0.08 + 0.82 * a * a).toFixed(3) + ')'; }
    function paint() {
      var rows = M.slice();
      if (sortBy >= 0) rows.sort(function (a, b) { return (b[1][sortBy] == null ? -1 : b[1][sortBy]) - (a[1][sortBy] == null ? -1 : a[1][sortBy]); });
      var h = '<table class="pr"><thead><tr><th class="mdl"></th><th class="grp">' + (ZH ? '软件工程' : 'Software') + '</th><th class="grp" colspan="3">' + (ZH ? '工具对话' : 'Tool dialogue') + '</th><th class="grp" colspan="2">' + (ZH ? '终端' : 'Terminal') + '</th><th class="grp">' + (ZH ? '知识' : 'Knowledge') + '</th><th class="grp">' + (ZH ? '办公自动化' : 'Productivity') + '</th></tr><tr><th class="mdl">' + (ZH ? '模型' : 'Model') + '</th>' +
        COLS.map(function (c, j) { return '<th' + (j === sortBy ? ' class="sorted"' : '') + '>' + c[0] + (c[1] ? '<br>' + c[1] : '') + '</th>'; }).join('') + '</tr></thead><tbody>';
      rows.forEach(function (r) {
        h += '<tr><td class="mdl">' + r[0] + '</td>' + r[1].map(function (v, j) {
          if (v == null) return '<td class="v na">—</td>';
          return '<td class="v' + (v === best[j] ? ' best' : '') + (v >= 72 ? ' hi' : '') + '" style="background:' + bg(v) + '">' + v.toFixed(1) + '</td>';
        }).join('') + '</tr>';
      });
      host.innerHTML = h + '</tbody></table>';
    }
    paint();
  })();

  /* ================= Figure 8: harness swap ================= */
  (function () {
    var host = $('hn'); if (!host) return;
    // model, effort, both, only pi, only opencode, neither, p, pi calls, oc calls, pi median s, oc median s
    var D = [['DeepSeek V4.1 Flash', 50, 12, 8, 19, '0.503', 26.5, 24.5, 361, 282], ['Qwen3.8 Max', 17, 17, 16, 39, '1.000', 23.1, 12.0, 784, 1760],
      ['DeepSeek V4 Pro', 13, 10, 14, 52, '0.541', 18.0, 10.9, 453, 1793], ['GLM-5.3', 15, 7, 17, 50, '0.064', 20.0, 12.2, 392, 1364], ['Qwen4 Max', 31, 14, 9, 35, '0.405', 20.6, 12.9, 1069, 2236]];
    var L = ZH ? { v: ['任务结果', '工具调用', '运行时间'], both: '两者都通过', pi: '仅 pi 通过', oc: '仅 opencode 通过', no: '都未通过' } : { v: ['Task outcomes', 'Tool calls', 'Run time'], both: 'passed with both', pi: 'only pi', oc: 'only opencode', no: 'neither' };
    function outcomes(el, W) {
      stacked(el, W, D.map(function (d) { return [d[0], [d[1], d[2], d[3], d[4]], 'p = ' + d[5]]; }), [cOk, cPi, cOc, '#e3e5ea'],
        { max: 89, tail: 70, lightLast: true, tick: function (v) { return Math.round(v); }, label: 'Terminal-Bench 2 task outcomes under pi and opencode' });
    }
    function dumbbell(i, j, unit, max) {
      return function (el, W) {
        var lw = W < 560 ? 132 : 210, rh = 34, H = 10 + D.length * rh + 26, x0 = lw, x1 = W - 30, s = svgEl(el, W, H, 'pi against opencode');
        function X(v) { return x0 + (x1 - x0) * v / max; }
        for (var g = 0; g <= 4; g++) { var v = max * g / 4; S('line', { x1: X(v), x2: X(v), y1: 6, y2: H - 22, stroke: GRID }, s); S('text', { x: X(v), y: H - 6, 'text-anchor': 'middle', class: 'lbl' }, s, Math.round(v) + unit); }
        D.forEach(function (d, k) {
          var y = 12 + k * rh + 8, a = d[i], b = d[j];
          S('text', { x: lw - 10, y: y + 4, 'text-anchor': 'end', class: 'lbl', fill: INK }, s, d[0]);
          S('line', { x1: X(a), x2: X(b), y1: y, y2: y, stroke: '#c9ccd3', 'stroke-width': 3 }, s);
          S('circle', { cx: X(a), cy: y, r: 6, fill: cPi }, s); S('circle', { cx: X(b), cy: y, r: 6, fill: cOc }, s);
          var lo = a < b, fa = String(a).replace(/(\d)(?=(\d{3})+$)/, '$1,'), fb = String(b).replace(/(\d)(?=(\d{3})+$)/, '$1,');
          S('text', { x: X(a) + (lo ? -10 : 10), y: y - 9, 'text-anchor': lo ? 'end' : 'start', class: 'val', fill: cPi }, s, fa);
          S('text', { x: X(b) + (lo ? 10 : -10), y: y - 9, 'text-anchor': lo ? 'start' : 'end', class: 'val', fill: cOc }, s, fb);
        });
      };
    }
    var leg = [['pi', cPi], ['opencode', cOc]];
    views('hn-v', 'hn-legend', host, L.v, [outcomes, dumbbell(6, 7, '', 32), dumbbell(8, 9, ' s', 2400)],
      [[[L.both, cOk], [L.pi, cPi], [L.oc, cOc], [L.no, '#e3e5ea']], leg, leg], 'f8');
  })();

  /* ================= Figure 9: failures ================= */
  (function () {
    var host = $('fl'); if (!host) return;
    var SWE = [['Claude Opus 5.5', [15, 0, 4, 8]], ['GPT-6.1 Sol', [36, 10, 8, 0]], ['Qwen4 Max', [20, 9, 8, 0]], ['Qwen3.8 Max', [31, 5, 7, 1]],
      ['DeepSeek V4 Pro', [59, 9, 7, 1]], ['DeepSeek V4.1 Flash', [18, 7, 9, 0]], ['GLM-5.3', [31, 8, 8, 1]]];
    var TB = [['Claude Opus 5.5 · pi', [18, 7, 0, 0]], ['GPT-6.1 Sol · pi', [28, 0, 0, 0]], ['DeepSeek V4.1 Flash · pi', [26, 0, 1, 0]], ['Qwen4 Max · pi', [36, 4, 4, 0]],
      ['Qwen3.8 Max · opencode', [11, 30, 11, 4]], ['DeepSeek V4 Pro · opencode', [20, 21, 19, 2]]];
    var L = ZH ? { v: ['Deep-SWE', 'Terminal-Bench 2'], part: '部分目标测试通过', none: '目标测试全部失败', reg: '目标通过但引入回归', other: '其他', vf: '正常结束后验证失败', to: 'ACP 超时', cc: '调用被取消', n: '个失败' }
      : { v: ['Deep-SWE', 'Terminal-Bench 2'], part: 'partial target pass', none: 'all targets failed', reg: 'targets pass, regression', other: 'other', vf: 'ended normally, failed verification', to: 'ACP time-out', cc: 'call cancelled', n: 'failures' };
    var C1 = ['#e0a42a', '#c4553f', '#7a5bb0', '#cfd3da'], C2 = ['#7a5bb0', '#c4553f', '#e0a42a', '#cfd3da'];
    function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }
    function swe(el, W) { stacked(el, W, SWE.map(function (r) { return [r[0], r[1], sum(r[1]) + ' ' + L.n]; }), C1, { max: 80, tail: 92, lightLast: true, tick: function (v) { return Math.round(v); }, label: 'Deep-SWE failures by grading outcome' }); }
    function tb(el, W) { stacked(el, W, TB.map(function (r) { return [r[0], r[1], sum(r[1]) + ' ' + L.n]; }), C2, { max: 64, tail: 92, lightLast: true, tick: function (v) { return Math.round(v); }, label: 'Terminal-Bench 2 failures by how the run ended' }); }
    views('fl-v', 'fl-legend', host, L.v, [swe, tb], [[[L.part, C1[0]], [L.none, C1[1]], [L.reg, C1[2]], [L.other, C1[3]]], [[L.vf, C2[0]], [L.to, C2[1]], [L.cc, C2[2]], [L.other, C2[3]]]], 'f9');
  })();
})();
