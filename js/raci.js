/* raci.js - responsibility assignment matrix (activities x roles). */
var PP = window.PP || {};

PP.Raci = (function () {
  'use strict';
  var DEFAULT_ROLES = ['Project Manager', 'Business Analyst', 'System Architect', 'Database Designer', 'Developer', 'Client / Sponsor'];
  var OPTIONS = [['', '–'], ['R', 'R'], ['A', 'A'], ['AR', 'A/R'], ['C', 'C'], ['I', 'I']];
  var roles = [], nextId = 1;

  function defaults() { return DEFAULT_ROLES.map(function (n, i) { return { id: 'r' + (i + 1), name: n }; }); }
  function setRoles(list) {
    var ok = Array.isArray(list) && list.every(function (r) { return r && /^r\d+$/.test(r.id) && typeof r.name === 'string'; });
    roles = ok ? list.map(function (r) { return { id: r.id, name: r.name }; }) : defaults();
    nextId = roles.reduce(function (m, r) { return Math.max(m, Number(r.id.slice(1)) + 1); }, 1);
  }
  function nameError(name, selfId) {
    if (!name) return 'Role name is required.';
    var taken = roles.some(function (r) { return r.id !== selfId && r.name.toLowerCase() === name.toLowerCase(); });
    return taken ? 'Role "' + name + '" already exists.' : '';
  }
  function addRole(name) {
    name = String(name).trim();
    var error = nameError(name);
    if (!error) roles.push({ id: 'r' + nextId++, name: name });
    return error;
  }
  function renameRole(id, name) {
    name = String(name).trim();
    var error = nameError(name, id);
    if (!error) roles.find(function (r) { return r.id === id; }).name = name;
    return error;
  }
  function removeRole(id) {
    roles = roles.filter(function (r) { return r.id !== id; });
    PP.Activities.all().forEach(function (a) { delete a.raci[id]; });
  }
  /* Sets one cell. Only one role may be Accountable, so a new A demotes the old one. */
  function assign(activityId, roleId, value) {
    var a = PP.Activities.find(activityId);
    if (value.indexOf('A') !== -1) {
      Object.keys(a.raci).forEach(function (k) {
        if (k === roleId) return;
        if (a.raci[k] === 'A') delete a.raci[k];
        else if (a.raci[k] === 'AR') a.raci[k] = 'R';
      });
    }
    if (value) a.raci[roleId] = value; else delete a.raci[roleId];
  }
  function problems(a) {
    var values = roles.map(function (r) { return a.raci[r.id] || ''; });
    var list = [];
    var accountable = values.filter(function (v) { return v.indexOf('A') !== -1; }).length;
    if (accountable !== 1) list.push(accountable ? 'more than one Accountable' : 'no Accountable');
    if (!values.some(function (v) { return v.indexOf('R') !== -1; })) list.push('no Responsible');
    return list;
  }

  function render(container, checks, activities, result) {
    var esc = PP.escape;
    if (!activities.length || !roles.length) {
      container.innerHTML = '<p class="empty">' + (roles.length ? 'Add activities to fill in the matrix.' : 'Add a role to start the matrix.') + '</p>';
      if (!activities.length && roles.length) container.innerHTML += '<p>Roles: ' + roles.map(function (r) { return esc(r.name); }).join(', ') + '</p>';
      checks.innerHTML = '';
      return;
    }
    var html = '<table class="raci"><thead><tr><th>Activity</th>' + roles.map(function (r) {
      return '<th><input class="role-name" data-role="' + r.id + '" value="' + esc(r.name) + '" maxlength="40" aria-label="Role name">' +
        '<button type="button" class="link" data-remove-role="' + r.id + '">Remove</button></th>';
    }).join('') + '<th>Check</th></tr></thead><tbody>';
    var incomplete = [];
    activities.forEach(function (a) {
      var issues = problems(a);
      if (issues.length) incomplete.push('<li><b>' + esc(a.id) + '</b>: ' + issues.join(', ') + '</li>');
      html += '<tr' + (result.rows.get(a.id).critical ? ' class="is-critical"' : '') + '><th scope="row"><b>' + esc(a.id) + '</b> ' + esc(a.name) + '</th>' +
        roles.map(function (r) {
          var v = a.raci[r.id] || '';
          return '<td><select data-activity="' + esc(a.id) + '" data-role="' + r.id + '" class="v-' + v + '" aria-label="' + esc(a.id + ', ' + r.name) + '">' +
            OPTIONS.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></td>';
        }).join('') + '<td>' + (issues.length ? '<span class="badge warn">Incomplete</span>' : '<span class="badge ok">OK</span>') + '</td></tr>';
    });
    container.innerHTML = html + '</tbody></table>';
    checks.innerHTML = incomplete.length ? '<p>To complete:</p><ul>' + incomplete.join('') + '</ul>' : '<p>Every activity has one Accountable and at least one Responsible.</p>';
  }

  setRoles();
  return { roles: function () { return roles; }, setRoles: setRoles, addRole: addRole, renameRole: renameRole,
    removeRole: removeRole, assign: assign, problems: problems, render: render };
})();
