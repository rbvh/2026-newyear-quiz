const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Clock, formatTime, dialPosition } = require('../features/countdown.js');

function fixture(duration = 60) {
  let time = 0;
  let callback;
  let runningIntervals = 0;
  const cues = [];
  const changes = [];
  const clock = new Clock({
    duration, now: () => time,
    schedule(fn) { callback = fn; runningIntervals++; return runningIntervals; },
    cancel() { callback = null; runningIntervals--; },
    onCue: (...cue) => cues.push(cue),
    onChange: snapshot => changes.push(snapshot)
  });
  return { clock, cues, changes, advance(ms) { time += ms; callback?.(); }, get intervals() { return runningIntervals; } };
}

test('one-minute timer is idle until started, expands, and follows elapsed time', () => {
  const f = fixture();
  assert.equal(f.clock.snapshot().state, 'idle');
  assert.equal(f.clock.snapshot().seconds, 60);
  assert.equal(f.clock.snapshot().expanded, false);
  f.clock.start();
  assert.equal(f.clock.snapshot().state, 'running');
  assert.equal(f.clock.snapshot().expanded, true);
  f.advance(12345);
  assert.equal(f.clock.snapshot().seconds, 48);
  assert.equal(f.clock.snapshot().remainingMs, 47655);
  assert.deepEqual(f.cues, []);
});

test('pausing preserves fractional seconds, and resuming cannot create extra intervals', () => {
  const f = fixture();
  f.clock.start();
  f.advance(1250);
  f.clock.pause();
  assert.equal(f.clock.snapshot().remainingMs, 58750);
  assert.equal(f.clock.snapshot().state, 'paused');
  f.advance(90000);
  assert.equal(f.clock.snapshot().remainingMs, 58750);
  f.clock.start();
  f.clock.start();
  assert.equal(f.intervals, 1);
  f.advance(750);
  assert.equal(f.clock.snapshot().seconds, 58);
});

test('five distinct warning ticks precede one time-up cue, with no repeat at zero', () => {
  const f = fixture();
  f.clock.start();
  f.advance(55000);
  for (let second = 4; second >= 0; second--) {
    f.advance(1000);
    f.clock.tick();
  }
  assert.deepEqual(f.cues, [['warning', 5], ['warning', 4], ['warning', 3], ['warning', 2], ['warning', 1], ['finished', 0]]);
  assert.equal(f.clock.snapshot().state, 'expired');
  assert.equal(f.clock.snapshot().seconds, 0);
  assert.equal(f.intervals, 0);
  f.advance(50000);
  assert.equal(f.cues.length, 6);
});

test('resume in the same warning second does not repeat its sound', () => {
  const f = fixture();
  f.clock.start();
  f.advance(55100);
  f.clock.pause();
  f.clock.start();
  assert.deepEqual(f.cues, [['warning', 5]]);
  f.advance(1000);
  assert.deepEqual(f.cues, [['warning', 5], ['warning', 4]]);
});

test('lag skips missed warning sounds and still finishes at the original deadline', () => {
  const f = fixture();
  f.clock.start();
  f.advance(57500);
  assert.deepEqual(f.cues, [['warning', 3]]);
  f.advance(10000);
  assert.deepEqual(f.cues, [['warning', 3], ['finished', 0]]);
  assert.equal(f.clock.snapshot().remainingMs, 0);
});

test('reset collapses the display and re-arms all final-five cues; expired timers restart', () => {
  const f = fixture(5);
  f.clock.start();
  f.advance(5000);
  f.clock.start();
  assert.equal(f.clock.snapshot().seconds, 5);
  assert.equal(f.clock.snapshot().state, 'running');
  assert.deepEqual(f.cues, [['warning', 5], ['finished', 0], ['warning', 5]]);
  f.clock.reset();
  assert.equal(f.clock.snapshot().state, 'idle');
  assert.equal(f.clock.snapshot().expanded, false);
  assert.equal(f.intervals, 0);
});

test('disabled and destroyed clocks cannot run or emit delayed cues', () => {
  const disabled = fixture(0);
  disabled.clock.start();
  assert.equal(disabled.clock.snapshot().state, 'disabled');
  assert.equal(disabled.intervals, 0);
  const f = fixture();
  f.clock.start();
  f.advance(55000);
  f.clock.destroy();
  f.advance(5000);
  f.clock.tick();
  f.clock.start();
  assert.deepEqual(f.cues, [['warning', 5]]);
  assert.equal(f.intervals, 0);
});

test('pausing on tab leave after a delayed deadline emits no surprise alert', () => {
  let time = 0;
  const cues = [];
  const clock = new Clock({ duration: 60, now: () => time, schedule: () => 1, cancel() {}, onCue: kind => cues.push(kind) });
  clock.start();
  time = 65000;
  clock.pause();
  assert.equal(clock.snapshot().state, 'expired');
  assert.deepEqual(cues, []);
});

test('formats timers and rejects invalid durations', () => {
  assert.equal(formatTime(60), '01:00');
  assert.equal(formatTime(5), '00:05');
  assert.equal(formatTime(0), '00:00');
  for (const duration of [-1, 0.5, 3601, NaN]) assert.throws(() => new Clock({ duration }), /duration/);
});

test('switching live duration cancels the old countdown and re-arms its cues', () => {
  const f = fixture(60);
  f.clock.start();
  f.advance(55000);
  assert.deepEqual(f.cues, [['warning', 5]]);
  f.clock.setDuration(30);
  assert.equal(f.intervals, 0);
  assert.equal(f.clock.snapshot().state, 'idle');
  assert.equal(f.clock.snapshot().seconds, 30);
  f.clock.start();
  f.advance(25000);
  assert.deepEqual(f.cues, [['warning', 5], ['warning', 5]]);
  f.clock.setDuration(60);
  f.clock.start();
  f.advance(5000);
  assert.equal(f.clock.snapshot().seconds, 55);
  assert.equal(f.intervals, 1);
  assert.equal(f.cues.some(([kind]) => kind === 'finished'), false);
  f.clock.pause();
  f.clock.setDuration(30);
  assert.equal(f.clock.snapshot().remainingMs, 30000);
  assert.equal(f.clock.snapshot().expanded, false);
  for (const duration of [-1, 0.5, 3601, NaN]) assert.throws(() => f.clock.setDuration(duration), /duration/);
  assert.equal(f.clock.snapshot().duration, 30);
});

test('analogue clock tracks elapsed seconds and lights a full minute at zero', () => {
  assert.deepEqual(dialPosition(60000, 60), { angle: 0, lit: 0 });
  assert.deepEqual(dialPosition(30000, 60), { angle: 180, lit: 30 });
  assert.deepEqual(dialPosition(2500, 60), { angle: 345, lit: 57 });
  assert.deepEqual(dialPosition(0, 60), { angle: 360, lit: 60 });
  assert.deepEqual(dialPosition(0, 30), { angle: 180, lit: 30 });
  assert.deepEqual(dialPosition(0, 90), { angle: 540, lit: 30 });
});
