'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { guardPreventDefault } = require('./google-no-drop-zone.user.js');

// A stand-in for the page's native preventDefault: records which events it was called on.
function recorder() {
  const calls = [];
  const original = function () { calls.push(this.type); };
  return { calls, original };
}

const event = (type) => ({ type });

test('during an in-page drag, the page cannot cancel drop or dragover', () => {
  const { calls, original } = recorder();
  const guarded = guardPreventDefault(original, () => true);
  guarded.call(event('drop'));
  guarded.call(event('dragover'));
  assert.deepEqual(calls, []);
});

test('during an in-page drag, other events still reach the original', () => {
  const { calls, original } = recorder();
  const guarded = guardPreventDefault(original, () => true);
  for (const type of ['dragstart', 'dragenter', 'dragend', 'click', 'keydown', 'submit']) {
    guarded.call(event(type));
  }
  assert.deepEqual(calls, ['dragstart', 'dragenter', 'dragend', 'click', 'keydown', 'submit']);
});

test('outside an in-page drag (e.g. a file dragged in for Lens), drop and dragover are untouched', () => {
  const { calls, original } = recorder();
  const guarded = guardPreventDefault(original, () => false);
  guarded.call(event('dragover'));
  guarded.call(event('drop'));
  assert.deepEqual(calls, ['dragover', 'drop']);
});

test('the drag state is read at call time, not when the guard is built', () => {
  const { calls, original } = recorder();
  let dragging = false;
  const guarded = guardPreventDefault(original, () => dragging);
  guarded.call(event('drop'));
  dragging = true;
  guarded.call(event('drop'));
  dragging = false;
  guarded.call(event('drop'));
  assert.deepEqual(calls, ['drop', 'drop']);
});

test('the original return value is passed through', () => {
  const guarded = guardPreventDefault(function () { return 'native'; }, () => false);
  assert.equal(guarded.call(event('click')), 'native');
});
