/* app.js - initialisation, navigation, tables, statistics, persistence. */
var PP = window.PP || {};

PP.escape = function (s) {
  return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
};

(function () {
  'use strict';
  var KEY = 'project-planner-v1';
  var editing = null;
  var $ = function (id) { return document.getElementById(id); };
  var esc = PP.escape;

  /* Example from the specification, with a suggested RACI (roles r1..r6). */
  var EXAMPLE = [
    { id: 'A', name: 'Requirements Analysis', o: 2, m: 4, p: 6, predecessors: [], raci: { r1: 'A', r2: 'R', r3: 'C', r6: 'C' } },
    { id: 'B', name: 'System Design', o: 3, m: 5, p: 7, predecessors: ['A'], raci: { r1: 'A', r2: 'C', r3: 'R', r4: 'C', r5: 'C', r6: 'I' } },
    { id: 'C', name: 'Database Design', o: 2, m: 3, p: 4, predecessors: ['A'], raci: { r1: 'I', r2: 'C', r3: 'A', r4: 'R', r5: 'C' } },
    { id: 'D', name: 'Development', o: 5, m: 8, p: 11, predecessors: ['B', 'C'], raci: { r1: 'A', r3: 'C', r4: 'C', r5: 'R', r6: 'I' } }
  ];

  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify({ activities: PP.Activities.all(), roles: PP.Raci.roles() })); } catch (e) { /* storage unavailable */ }
  }
  function restore() {
    try {
      var data = JSON.parse(localStorage.getItem(KEY));
      if (data) { PP.Raci.setRoles(data.roles); PP.Activities.replaceAll(data.activities); }
    } catch (e) { /* ignore unreadable data */ }
  }
  function message(text) {
    $('message').textContent = text || '';
    $('message').hidden = !text;
  }
  function empty(cols, text) { return '<tr><td colspan="' + cols + '" class="empty">' + text + '</td></tr>'; }

  function renderForm(selected) {
    var others = PP.Activities.all().filter(function (a) { return a.id !== editing; });
    $('f-preds').innerHTML = others.length ? others.map(function (a) {
      return '<label class="chip" title="' + esc(a.name) + '"><input type="checkbox" value="' + esc(a.id) + '"' +
        (selected.indexOf(a.id) !== -1 ? ' checked' : '') + '><span>' + esc(a.id) + ' · ' + esc(a.name) + '</span></label>';
    }).join('') : '<span class="hint">No other activities yet.</span>';
    $('form-title').textContent = editing ? 'Edit activity ' + editing : 'Add activity';
    $('btn-save').textContent = editing ? 'Save changes' : 'Add activity';
    $('btn-cancel').hidden = !editing;
  }
  function selectedPreds() {
    return Array.from($('f-preds').querySelectorAll('input:checked')).map(function (i) { return i.value; });
  }
  function resetForm() {
    editing = null;
    $('activity-form').reset();
    $('form-error').textContent = '';
    renderForm([]);
  }

  /* Single refresh point: every view is regenerated from the current data. */
  function refresh() {
    var items = PP.Activities.all(), f = PP.Calc.format;
    var result = PP.Calc.schedule(items), succ = PP.Activities.successors();

    $('stat-activities').textContent = items.length;
    $('stat-dependencies').textContent = items.reduce(function (n, a) { return n + a.predecessors.length; }, 0);
    $('stat-duration').textContent = f(result.total);
    $('stat-critical').textContent = result.criticalCount;

    $('activity-rows').innerHTML = items.length ? items.map(function (a) {
      return '<tr><td><b>' + esc(a.id) + '</b></td><td>' + esc(a.name) + '</td><td>' + f(a.o) + '</td><td>' + f(a.m) + '</td><td>' + f(a.p) + '</td><td>' +
        esc(a.predecessors.join(', ') || '–') + '</td><td>' + esc(succ.get(a.id).join(', ') || '–') + '</td><td class="nowrap">' +
        '<button type="button" class="btn btn-small" data-edit="' + esc(a.id) + '">Edit</button> ' +
        '<button type="button" class="btn btn-small btn-danger" data-delete="' + esc(a.id) + '">Delete</button></td></tr>';
    }).join('') : empty(8, 'No activities yet. Add one above or use “Load example”.');

    $('pert-rows').innerHTML = items.length ? items.map(function (a) {
      var r = result.rows.get(a.id);
      return '<tr><td><b>' + esc(a.id) + '</b> ' + esc(a.name) + '</td><td>' + f(a.o) + '</td><td>' + f(a.m) + '</td><td>' + f(a.p) + '</td><td>' +
        f(r.duration) + '</td><td>' + r.stdDev.toFixed(3) + '</td><td>' + r.variance.toFixed(3) + '</td></tr>';
    }).join('') : empty(7, 'Nothing to calculate yet.');

    $('cpm-rows').innerHTML = items.length ? items.map(function (a) {
      var r = result.rows.get(a.id);
      return '<tr' + (r.critical ? ' class="is-critical"' : '') + '><td><b>' + esc(a.id) + '</b></td>' +
        [r.duration, r.es, r.ef, r.ls, r.lf, r.slack].map(function (v) { return '<td>' + f(v) + '</td>'; }).join('') +
        '<td>' + (r.critical ? '<span class="badge crit">Yes</span>' : 'No') + '</td></tr>';
    }).join('') : empty(8, 'Nothing to schedule yet.');

    $('cpm-summary').innerHTML = items.length ?
      '<p><b>Critical path' + (result.paths.length > 1 ? 's' : '') + ':</b></p><ul>' +
      result.paths.map(function (p) { return '<li class="path">' + esc(p.join(' → ')) + '</li>'; }).join('') + '</ul>' +
      (result.truncated ? '<p>Only the first ' + result.paths.length + ' critical paths are listed.</p>' : '') +
      '<p><b>Total project duration:</b> ' + f(result.total) + ' days</p>' +
      '<p><b>Critical path standard deviation:</b> ' + Math.sqrt(result.pathVariance).toFixed(3) + ' days (variance ' + result.pathVariance.toFixed(3) +
      (result.paths.length > 1 ? ', largest among the critical paths' : '') + ')</p>' : '';

    PP.Pert.render($('pert-container'), result);
    PP.Gantt.render($('gantt-container'), result);
    PP.Raci.render($('raci-container'), $('raci-checks'), items, result);
  }
  function commit() { persist(); refresh(); }

  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
      document.querySelectorAll('.section').forEach(function (s) { s.classList.toggle('active', s.id === 'section-' + tab.dataset.section); });
      message('');
    });
  });

  $('activity-form').addEventListener('submit', function (e) {
    e.preventDefault();
    /* A number input reports "" for unreadable text, which validation rejects. */
    var out = PP.Activities.save({ id: $('f-id').value, name: $('f-name').value, o: $('f-o').value,
      m: $('f-m').value, p: $('f-p').value, predecessors: selectedPreds() }, editing);
    if (!out.ok) { $('form-error').textContent = out.errors.join(' '); return; }
    var verb = editing ? 'updated' : 'added';
    resetForm();
    commit();
    renderForm([]);
    message('Activity ' + out.activity.id + ' ' + verb + '.');
  });
  $('btn-cancel').addEventListener('click', resetForm);

  $('activity-rows').addEventListener('click', function (e) {
    var id = e.target.dataset.edit || e.target.dataset.delete;
    if (!id) return;
    if (e.target.dataset.edit) {
      var a = PP.Activities.find(id);
      editing = id;
      ['id', 'name', 'o', 'm', 'p'].forEach(function (k) { $('f-' + k).value = a[k]; });
      $('form-error').textContent = '';
      renderForm(a.predecessors);
      $('activity-form').scrollIntoView({ behavior: 'smooth' });
      $('f-name').focus();
    } else if (confirm('Delete activity ' + id + '? It will also be removed from other predecessor lists.')) {
      PP.Activities.remove(id);
      resetForm();
      commit();
      message('Activity ' + id + ' deleted.');
    }
  });

  $('btn-example').addEventListener('click', function () {
    if (PP.Activities.all().length && !confirm('Replace the current project with the example?')) return;
    PP.Raci.setRoles();
    PP.Activities.replaceAll(EXAMPLE);
    resetForm();
    commit();
    message('Example project loaded.');
  });
  $('btn-clear').addEventListener('click', function () {
    if (!confirm('Delete all activities and reset the roles?')) return;
    PP.Activities.replaceAll([]);
    PP.Raci.setRoles();
    resetForm();
    commit();
    message('Project cleared.');
  });

  $('role-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var error = PP.Raci.addRole($('f-role').value);
    message(error);
    if (!error) { $('f-role').value = ''; commit(); }
  });
  $('raci-container').addEventListener('change', function (e) {
    var t = e.target;
    if (t.tagName === 'SELECT') {
      PP.Raci.assign(t.dataset.activity, t.dataset.role, t.value);
      message('');
    } else {
      message(PP.Raci.renameRole(t.dataset.role, t.value));
    }
    commit();
  });
  $('raci-container').addEventListener('click', function (e) {
    var id = e.target.dataset.removeRole;
    if (id && confirm('Remove this role and its assignments?')) { PP.Raci.removeRole(id); commit(); }
  });

  restore();
  resetForm();
  refresh();
})();
