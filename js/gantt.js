/* gantt.js - HTML/CSS GANTT chart positioned from the CPM results. */
var PP = window.PP || {};

PP.Gantt = (function () {
  'use strict';

  /* Tick spacing (1, 2, 5, 10, ...) giving at most about 30 labels. */
  function tickStep(total) {
    var base = 1;
    for (;;) {
      var found = [1, 2, 5].find(function (m) { return total / (m * base) <= 30; });
      if (found) return found * base;
      base *= 10;
    }
  }

  function render(container, result) {
    if (!result.order.length) { container.innerHTML = '<p class="empty">Add activities to generate the chart.</p>'; return; }
    var f = PP.Calc.format, esc = PP.escape;
    var days = Math.max(1, Math.ceil(result.total - PP.Calc.EPS));
    var step = tickStep(days);
    var end = Math.ceil(days / step) * step;
    var count = end / step;
    var width = Math.max(560, count * 36);
    function pct(v) { return (v / end * 100) + '%'; }

    var ticks = '';
    for (var d = 0; d <= end; d += step) ticks += '<span style="left:' + pct(d) + '">' + d + '</span>';
    var html = '<div class="gantt" style="min-width:' + (width + 270) + 'px">' +
      '<div class="g-row g-head"><div class="g-label">Activity / timeline (days)</div><div class="g-track">' + ticks + '</div></div>';

    var ids = result.order.slice().sort(function (a, b) { return result.rows.get(a).es - result.rows.get(b).es; });
    ids.forEach(function (id) {
      var r = result.rows.get(id);
      var info = id + ' – ' + r.name + ': start ' + f(r.es) + ', finish ' + f(r.ef) + ', duration ' + f(r.duration) + ', slack ' + f(r.slack);
      html += '<div class="g-row" data-id="' + esc(id) + '"><div class="g-label"><b>' + esc(id) + '</b> ' + esc(r.name) +
        '<small>Start ' + f(r.es) + ' · Finish ' + f(r.ef) + ' · ' + f(r.duration) + ' d' + (r.critical ? ' · Critical' : ' · Slack ' + f(r.slack)) + '</small></div>' +
        '<div class="g-track" style="background-size:' + pct(step) + ' 100%">' +
        (r.critical ? '' : '<div class="g-slack" style="left:' + pct(r.ef) + ';width:' + pct(r.slack) + '"></div>') +
        '<div class="g-bar ' + (r.critical ? 'critical' : 'normal') + '" title="' + esc(info) + '" style="left:' + pct(r.es) + ';width:' + pct(r.duration) + '">' +
        '<span>' + f(r.duration) + ' d</span></div></div></div>';
    });
    container.innerHTML = html + '</div>';
  }

  return { render: render };
})();
