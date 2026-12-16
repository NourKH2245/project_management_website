/* activities.js - data model, CRUD, validation, predecessors and successors. */
var PP = window.PP || {};

PP.Activities = (function () {
  'use strict';
  var list = [];
  var ID_PATTERN = /^[A-Z0-9][A-Z0-9_-]{0,9}$/;

  function normalizeId(id) { return String(id || '').trim().toUpperCase(); }
  function find(id) { return list.find(function (a) { return a.id === id; }); }

  /* True if the predecessor graph of `items` contains a cycle (depth-first search). */
  function hasCycle(items) {
    var preds = new Map(items.map(function (a) { return [a.id, a.predecessors]; }));
    var state = new Map();
    function visit(id) {
      if (state.get(id) === 1) return true;
      if (state.get(id) === 2) return false;
      state.set(id, 1);
      if ((preds.get(id) || []).some(visit)) return true;
      state.set(id, 2);
      return false;
    }
    return items.some(function (a) { return visit(a.id); });
  }

  function clean(input) {
    function num(v) { return String(v).trim() === '' ? NaN : Number(v); }
    return {
      id: normalizeId(input.id),
      name: String(input.name || '').trim(),
      o: num(input.o), m: num(input.m), p: num(input.p),
      predecessors: Array.from(new Set((input.predecessors || []).map(normalizeId))),
      raci: Object.assign({}, input.raci)
    };
  }

  /* Returns a list of error messages. `originalId` is set when editing. */
  function validate(a, originalId, items) {
    var errors = [];
    if (!ID_PATTERN.test(a.id)) errors.push('Activity ID is required: up to 10 letters, digits, "-" or "_", starting with a letter or digit.');
    if (items.some(function (x) { return x.id === a.id && x.id !== originalId; })) errors.push('Activity ID "' + a.id + '" already exists.');
    if (!a.name) errors.push('Activity name is required.');
    if (![a.o, a.m, a.p].every(function (v) { return Number.isFinite(v) && v > 0; })) {
      errors.push('All durations must be positive numbers.');
    } else {
      if (a.o > a.m) errors.push('Optimistic duration must be less than or equal to most likely duration.');
      if (a.m > a.p) errors.push('Most likely duration must be less than or equal to pessimistic duration.');
    }
    if (a.predecessors.indexOf(a.id) !== -1 || (originalId && a.predecessors.indexOf(originalId) !== -1)) {
      errors.push('An activity cannot depend on itself.');
    }
    a.predecessors.forEach(function (p) {
      if (p !== a.id && p !== originalId && !items.some(function (x) { return x.id === p; })) errors.push('Unknown predecessor "' + p + '".');
    });
    return errors;
  }

  /* Adds a new activity, or replaces `originalId`. Nothing changes if invalid. */
  function save(input, originalId) {
    var a = clean(input);
    var old = originalId ? find(originalId) : null;
    if (originalId && !old) return { ok: false, errors: ['The activity being edited no longer exists.'] };
    if (old) a.raci = Object.assign({}, old.raci);
    var errors = validate(a, originalId, list);
    if (errors.length) return { ok: false, errors: errors };
    var next = list.map(function (x) {
      if (x.id === originalId) return a;
      return Object.assign({}, x, {
        predecessors: x.predecessors.map(function (p) { return p === originalId ? a.id : p; })
      });
    });
    if (!old) next.push(a);
    if (hasCycle(next)) return { ok: false, errors: ['Circular dependency rejected: a selected predecessor already depends on this activity.'] };
    list = next;
    return { ok: true, activity: a };
  }

  /* Deletes an activity and removes it from every predecessor list. */
  function remove(id) {
    list = list.filter(function (a) { return a.id !== id; });
    list.forEach(function (a) {
      a.predecessors = a.predecessors.filter(function (p) { return p !== id; });
    });
  }

  /* Map of activity ID -> successor IDs, derived from predecessors. */
  function successors(items) {
    var map = new Map((items || list).map(function (a) { return [a.id, []]; }));
    (items || list).forEach(function (a) {
      a.predecessors.forEach(function (p) { if (map.has(p)) map.get(p).push(a.id); });
    });
    return map;
  }

  /* Replaces all data (example or saved project). Rejects invalid sets as a whole. */
  function replaceAll(items) {
    if (!Array.isArray(items)) return false;
    var next = items.map(function (x) { return clean(x || {}); });
    var valid = next.every(function (a, i) {
      return validate(a, a.id, next).length === 0 &&
        next.findIndex(function (x) { return x.id === a.id; }) === i;
    });
    if (!valid || hasCycle(next)) return false;
    list = next;
    return true;
  }

  return { all: function () { return list; }, find: find, save: save, remove: remove,
    successors: successors, replaceAll: replaceAll, hasCycle: hasCycle };
})();
