import test from 'node:test';
import assert from 'node:assert/strict';
import { planFor, practiceModes } from '../src/session.js';

const modes = Object.keys(practiceModes);

test('the five instrument choices have stable keys and labels', () => {
  assert.deepEqual(practiceModes, {
    combo: 'All instruments',
    melody: 'Melody & voice',
    chords: 'Guitar & piano',
    bass: 'Bass',
    drums: 'Drums',
  });
});

test('each mode offers eight different three-stage sets that fit the timer', () => {
  const plans = new Set();
  for (const mode of modes) {
    for (let take = 0; take < 8; take++) {
      const plan = planFor(mode, 20231, take);
      assert.equal(plan.length, 3);
      assert.equal(new Set(plan.map(([title]) => title)).size, 3);
      for (const pair of plan) {
        assert.equal(pair.length, 2);
        for (const [i, text] of pair.entries()) {
          assert.equal(typeof text, 'string');
          assert.equal(text.trim(), text);
          assert.ok(text.length > 0 && text.length <= [24, 78][i], text);
        }
      }
      plans.add(JSON.stringify(plan));
    }
  }
  assert.equal(plans.size, 8 * modes.length);
});

test('the calendar and new takes each advance a complete set, even across day zero', () => {
  for (const mode of modes) {
    for (const day of [-17, -1, 0, 7, 42, 20810]) {
      const first = planFor(mode, day);
      assert.deepEqual(first, planFor(mode, day, 0));
      assert.notDeepEqual(first, planFor(mode, day + 1));
      assert.notDeepEqual(first, planFor(mode, day, 1));
      assert.deepEqual(first, planFor(mode, day, 8));
      assert.deepEqual(first, planFor(mode, day + 1, -1));
      assert.notDeepEqual(first, planFor(mode, day + 399));
    }
  }
});

test('stale preferences fall back safely and edits cannot leak between sessions', () => {
  const original = planFor('combo', 11);
  for (const mode of ['unrecognised', undefined, 'constructor', '__proto__']) {
    assert.deepEqual(planFor(mode, 11, NaN), original);
  }
  const changed = planFor('combo', 11);
  changed[0][0] = 'Temporary label';
  changed.pop();
  assert.deepEqual(planFor('combo', 11), original);
});
