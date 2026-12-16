/* pert.js - layered left-to-right SVG network diagram. */
var PP = window.PP || {};

PP.Pert = (function () {
  'use strict';
  var W = 160, H = 92, GAP_X = 64, GAP_Y = 30, PAD = 30;

  function render(container, result) {
    if (!result.order.length) { container.innerHTML = '<p class="empty">Add activities to generate the network.</p>'; return; }
    var f = PP.Calc.format, esc = PP.escape;

    /* 1. Column of each activity = longest chain of predecessors. */
    var level = new Map();
    result.order.forEach(function (id) {
      level.set(id, result.rows.get(id).predecessors.reduce(function (m, p) { return Math.max(m, level.get(p) + 1); }, 1));
    });
    var last = Math.max.apply(null, Array.from(level.values())) + 1;
    var columns = [];
    for (var i = 0; i <= last; i++) columns.push([]);
    function node(col, props) {
      var n = Object.assign({ col: col, left: [], right: [] }, props);
      columns[col].push(n);
      return n;
    }
    var start = node(0, { type: 'start' });
    var nodes = new Map();
    result.order.forEach(function (id) { nodes.set(id, node(level.get(id), { type: 'activity', id: id })); });
    var finish = node(last, { type: 'finish' });

    /* 2. Edges. Long edges get invisible waypoints so they pass between nodes. */
    var edges = [];
    function connect(a, b, critical, from, to) {
      var chain = [a];
      for (var c = a.col + 1; c < b.col; c++) chain.push(node(c, { type: 'way' }));
      chain.push(b);
      for (var k = 1; k < chain.length; k++) { chain[k - 1].right.push(chain[k]); chain[k].left.push(chain[k - 1]); }
      edges.push({ chain: chain, critical: critical, from: from, to: to });
    }
    result.order.forEach(function (id) {
      var r = result.rows.get(id);
      if (!r.predecessors.length) connect(start, nodes.get(id), r.critical, 'START', id);
      r.predecessors.forEach(function (p) { connect(nodes.get(p), nodes.get(id), result.criticalEdge(p, id), p, id); });
      if (!r.successors.length) connect(nodes.get(id), finish, r.critical && Math.abs(r.ef - result.total) < PP.Calc.EPS, id, 'FINISH');
    });

    /* 3. Order each column by neighbour positions to reduce crossings. */
    function index() { columns.forEach(function (col) { col.forEach(function (n, k) { n.pos = k - (col.length - 1) / 2; }); }); }
    function mean(n, side) {
      return n[side].length ? n[side].reduce(function (s, x) { return s + x.pos; }, 0) / n[side].length : n.pos;
    }
    index();
    for (var sweep = 0; sweep < 6; sweep++) {
      var side = sweep % 2 ? 'right' : 'left';
      (sweep % 2 ? columns.slice().reverse() : columns).forEach(function (col) {
        col.forEach(function (n) { n.key = mean(n, side); });
        col.sort(function (a, b) { return a.key - b.key; });
        index();
      });
    }

    /* 4. Coordinates. */
    function size(n) { return n.type === 'way' ? 16 : H; }
    var heights = columns.map(function (col) { return col.reduce(function (s, n) { return s + size(n) + GAP_Y; }, -GAP_Y); });
    var height = Math.max.apply(null, heights) + 2 * PAD;
    columns.forEach(function (col, c) {
      var y = (height - heights[c]) / 2;
      col.forEach(function (n) {
        n.x = PAD + c * (W + GAP_X);
        n.y = y + size(n) / 2;
        y += size(n) + GAP_Y;
      });
    });
    var width = 2 * PAD + (last + 1) * W + last * GAP_X;
    function leftX(n) { return n.type === 'start' ? n.x + W / 2 - 40 : n.x; }
    function rightX(n) { return n.type === 'finish' ? n.x + W / 2 + 40 : n.type === 'start' ? n.x + W / 2 + 40 : n.x + W; }
    function leftEdge(n) { return n.type === 'finish' ? n.x + W / 2 - 40 : leftX(n); }

    /* 5. SVG. Critical edges are drawn last so they stay on top. */
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="PERT network diagram"><defs>' +
      ['arrow', 'arrow-critical'].map(function (m) {
        return '<marker id="' + m + '" class="' + m + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M0 0L10 5L0 10z"/></marker>';
      }).join('') + '</defs>';
    edges.sort(function (a, b) { return a.critical - b.critical; }).forEach(function (e) {
      var d = '';
      for (var k = 1; k < e.chain.length; k++) {
        var a = e.chain[k - 1], b = e.chain[k];
        var x1 = a.type === 'way' ? a.x + W : rightX(a), x2 = b.type === 'way' ? b.x : leftEdge(b);
        var mid = (x1 + x2) / 2;
        if (k === 1) d += 'M' + x1 + ' ' + a.y;
        d += ' C' + mid + ' ' + a.y + ' ' + mid + ' ' + b.y + ' ' + x2 + ' ' + b.y;
        if (b.type === 'way') d += ' L' + (b.x + W) + ' ' + b.y;
      }
      var cls = e.critical ? 'edge critical' : 'edge';
      svg += '<path class="' + cls + '" data-from="' + esc(e.from) + '" data-to="' + esc(e.to) + '" d="' + d + '" marker-end="url(#' + (e.critical ? 'arrow-critical' : 'arrow') + ')"/>';
    });

    function text(x, y, value, cls) { return '<text x="' + x + '" y="' + y + '" class="' + (cls || '') + '">' + esc(value) + '</text>'; }
    [[start, 'START', 'Day 0'], [finish, 'FINISH', 'Day ' + f(result.total)]].forEach(function (t) {
      var cx = t[0].x + W / 2;
      svg += '<g class="terminal ' + t[0].type + '" data-id="' + t[1] + '"><circle cx="' + cx + '" cy="' + t[0].y + '" r="40"/>' +
        text(cx, t[0].y - 3, t[1], 'bold') + text(cx, t[0].y + 15, t[2]) + '</g>';
    });
    nodes.forEach(function (n, id) {
      var r = result.rows.get(id), x = n.x, y = n.y - H / 2;
      svg += '<g class="node' + (r.critical ? ' critical' : '') + '" tabindex="0" data-id="' + esc(id) + '">' +
        '<title>' + esc(id + ' – ' + r.name + ' | duration ' + f(r.duration) + ' | slack ' + f(r.slack)) + '</title>' +
        '<rect x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '" rx="8"/>' +
        '<path class="rule" d="M' + x + ' ' + (y + 26) + 'h' + W + 'M' + x + ' ' + (y + 66) + 'h' + W + '"/>';
      [['ES ' + f(r.es), 'D ' + f(r.duration), 'EF ' + f(r.ef)], ['LS ' + f(r.ls), 'S ' + f(r.slack), 'LF ' + f(r.lf)]].forEach(function (line, row) {
        line.forEach(function (v, k) { svg += text(x + W / 6 + k * W / 3, y + (row ? 83 : 17), v, 'small'); });
      });
      var label = r.name.length > 24 ? r.name.slice(0, 23) + '…' : r.name;
      svg += text(x + W / 2, y + 43, id, 'bold') + text(x + W / 2, y + 59, label, 'small') + '</g>';
    });
    container.innerHTML = svg + '</svg>';

    /* 6. Interaction: trace the direct links of a node. */
    function trace(id) {
      container.querySelectorAll('.edge').forEach(function (p) {
        var linked = p.dataset.from === id || p.dataset.to === id;
        p.classList.toggle('dim', id !== null && !linked);
      });
    }
    container.querySelectorAll('g[data-id]').forEach(function (g) {
      ['mouseenter', 'focus'].forEach(function (ev) { g.addEventListener(ev, function () { trace(g.dataset.id); }); });
      ['mouseleave', 'blur'].forEach(function (ev) { g.addEventListener(ev, function () { trace(null); }); });
    });
  }

  return { render: render };
})();
