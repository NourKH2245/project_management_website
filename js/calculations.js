/* calculations.js - PERT three-point estimates and the Critical Path Method. */
var PP = window.PP || {};

PP.Calc = (function () {
  'use strict';
  var EPS = 1e-6;
  var MAX_PATHS = 50;

  function expected(a) { return (a.o + 4 * a.m + a.p) / 6; }
  function stdDev(a) { return (a.p - a.o) / 6; }
  function variance(a) { return Math.pow(stdDev(a), 2); }
  function same(x, y) { return Math.abs(x - y) < EPS; }

  /* Kahn's algorithm. Throws on circular or unknown dependencies. */
  function topologicalSort(items, succ) {
    var degree = new Map(items.map(function (a) { return [a.id, a.predecessors.length]; }));
    var queue = items.filter(function (a) { return !a.predecessors.length; }).map(function (a) { return a.id; });
    for (var i = 0; i < queue.length; i++) {
      succ.get(queue[i]).forEach(function (s) {
        degree.set(s, degree.get(s) - 1);
        if (degree.get(s) === 0) queue.push(s);
      });
    }
    if (queue.length !== items.length) throw new Error('Circular or invalid dependency detected.');
    return queue;
  }

  function schedule(items) {
    var succ = PP.Activities.successors(items);
    var order = topologicalSort(items, succ);
    var rows = new Map(items.map(function (a) {
      return [a.id, { id: a.id, name: a.name, duration: expected(a), variance: variance(a),
        stdDev: stdDev(a), predecessors: a.predecessors, successors: succ.get(a.id) }];
    }));

    order.forEach(function (id) {                     /* forward pass */
      var r = rows.get(id);
      r.es = r.predecessors.reduce(function (max, p) { return Math.max(max, rows.get(p).ef); }, 0);
      r.ef = r.es + r.duration;
    });
    var total = order.reduce(function (max, id) { return Math.max(max, rows.get(id).ef); }, 0);

    order.slice().reverse().forEach(function (id) {   /* backward pass */
      var r = rows.get(id);
      r.lf = r.successors.reduce(function (min, s) { return Math.min(min, rows.get(s).ls); }, total);
      r.ls = r.lf - r.duration;
      r.slack = r.ls - r.es;
      if (Math.abs(r.slack) < EPS) r.slack = 0;
      r.critical = r.slack === 0;
    });

    /* A dependency is critical when it joins two critical activities with no gap. */
    function criticalEdge(from, to) {
      var a = rows.get(from), b = rows.get(to);
      return a.critical && b.critical && same(a.ef, b.es);
    }

    var paths = [], truncated = false;
    function walk(id, path) {
      if (truncated) return;
      var r = rows.get(id);
      if (same(r.ef, total)) {
        if (paths.length >= MAX_PATHS) truncated = true; else paths.push(path);
        return;
      }
      r.successors.forEach(function (s) { if (criticalEdge(id, s)) walk(s, path.concat(s)); });
    }
    order.forEach(function (id) {
      var r = rows.get(id);
      if (r.critical && same(r.es, 0)) walk(id, [id]);
    });

    /* Variance of the critical path; with several, the largest is reported. */
    var pathVariance = paths.reduce(function (max, path) {
      return Math.max(max, path.reduce(function (sum, id) { return sum + rows.get(id).variance; }, 0));
    }, 0);

    return { rows: rows, order: order, total: total, paths: paths, truncated: truncated,
      pathVariance: pathVariance, criticalEdge: criticalEdge,
      criticalCount: order.filter(function (id) { return rows.get(id).critical; }).length };
  }

  function format(n) { return String(Math.round(n * 100) / 100); }

  return { EPS: EPS, expected: expected, variance: variance, stdDev: stdDev, schedule: schedule, format: format };
})();
