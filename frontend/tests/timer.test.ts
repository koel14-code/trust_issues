import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCountdown,
  getCountdownProgress,
  isCountdownUrgent,
} from '../src/lib/timer.ts';

describe('formatCountdown', () => {
  it('formats 60 seconds as 01:00 (not 00:60)', () => {
    assert.equal(formatCountdown(60), '01:00');
  });

  it('formats 59 seconds as 00:59', () => {
    assert.equal(formatCountdown(59), '00:59');
  });

  it('zero-pads single-digit seconds', () => {
    assert.equal(formatCountdown(9), '00:09');
    assert.equal(formatCountdown(0), '00:00');
  });

  it('formats multi-minute durations cleanly', () => {
    assert.equal(formatCountdown(125), '02:05');
    assert.equal(formatCountdown(600), '10:00');
  });

  it('floors fractional seconds and clamps invalid values to 00:00', () => {
    assert.equal(formatCountdown(59.9), '00:59');
    assert.equal(formatCountdown(-12), '00:00');
    assert.equal(formatCountdown(Number.NaN), '00:00');
    assert.equal(formatCountdown(Number.POSITIVE_INFINITY), '00:00');
  });
});

describe('getCountdownProgress', () => {
  it('returns expected ratios across the countdown', () => {
    assert.equal(getCountdownProgress(60, 60), 1);
    assert.equal(getCountdownProgress(30, 60), 0.5);
    assert.equal(getCountdownProgress(0, 60), 0);
  });

  it('clamps out-of-range and invalid values safely', () => {
    assert.equal(getCountdownProgress(90, 60), 1);
    assert.equal(getCountdownProgress(-5, 60), 0);
    assert.equal(getCountdownProgress(10, 0), 0);
    assert.equal(getCountdownProgress(Number.NaN, 60), 0);
  });
});

describe('isCountdownUrgent', () => {
  it('flags times at or below the urgency threshold', () => {
    assert.equal(isCountdownUrgent(15), true);
    assert.equal(isCountdownUrgent(5), true);
    assert.equal(isCountdownUrgent(16), false);
    assert.equal(isCountdownUrgent(8, 10), true);
    assert.equal(isCountdownUrgent(11, 10), false);
    assert.equal(isCountdownUrgent(Number.NaN), true);
  });
});
