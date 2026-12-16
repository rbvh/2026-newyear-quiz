const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Soundtrack } = require('../features/countdown-audio.js');

function fixture() {
  const starts = [];
  const errors = [];
  const sources = [];
  const context = {
    currentTime: 0,
    destination: {},
    async decodeAudioData() { return { duration: 30 }; },
    createBufferSource() {
      const source = {
        stopped: false, connect() {}, disconnect() {},
        start(...args) { starts.push(args); },
        stop() { this.stopped = true; }
      };
      sources.push(source);
      return source;
    }
  };
  const soundtrack = new Soundtrack({
    getContext: () => context, src: 'test-recording.mp3',
    fetchFile: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }),
    onError: message => errors.push(message)
  });
  const snapshot = (remainingMs, state = 'running') => ({ remainingMs, state });
  return { soundtrack, starts, errors, sources, context, snapshot };
}

test('recording stays silent in first half, starts at 30, and does not overlap itself', async () => {
  const f = fixture();
  await f.soundtrack.load();
  f.soundtrack.sync(f.snapshot(60000));
  f.soundtrack.sync(f.snapshot(30001));
  assert.equal(f.starts.length, 0);
  f.soundtrack.sync(f.snapshot(30000));
  assert.deepEqual(f.starts, [[0, 0, 30]]);
  f.context.currentTime = 0.1;
  f.soundtrack.sync(f.snapshot(29900));
  assert.equal(f.starts.length, 1);
});

test('pause and resume keep the music at the correct point, rather than restarting', async () => {
  const f = fixture();
  await f.soundtrack.load();
  f.soundtrack.sync(f.snapshot(30000));
  f.soundtrack.sync(f.snapshot(25000, 'paused'));
  assert.equal(f.sources[0].stopped, true);
  f.soundtrack.sync(f.snapshot(25000));
  assert.deepEqual(f.starts[1], [0, 5, 25]);
  f.soundtrack.sync(f.snapshot(0, 'expired'));
  assert.equal(f.sources[1].stopped, false);
  assert.equal(f.starts.length, 2);
});

test('a recording longer than thirty seconds plays its closing note past zero without restarting', async () => {
  const f = fixture();
  f.context.decodeAudioData = async () => ({ duration: 30.912 });
  await f.soundtrack.load();
  f.soundtrack.sync(f.snapshot(30000));
  assert.deepEqual(f.starts, [[0, 0, 30.912]]);
  f.context.currentTime = 30;
  f.soundtrack.sync(f.snapshot(0, 'expired'));
  assert.equal(f.sources[0].stopped, false);
  assert.equal(f.starts.length, 1);
  f.context.currentTime = 30.912;
  f.sources[0].onended();
  f.soundtrack.sync(f.snapshot(0, 'expired'));
  f.soundtrack.setMuted(false);
  assert.equal(f.soundtrack.source, null);
  assert.equal(f.starts.length, 1);
});

test('pause/resume preserves the entire remaining recording, including the tail', async () => {
  const f = fixture();
  f.context.decodeAudioData = async () => ({ duration: 30.912 });
  await f.soundtrack.load();
  f.soundtrack.sync(f.snapshot(25000));
  assert.deepEqual(f.starts, [[0, 5, 25.912]]);
  f.soundtrack.sync(f.snapshot(1000, 'paused'));
  assert.equal(f.sources[0].stopped, true);
  f.soundtrack.sync(f.snapshot(1000));
  assert.ok(Math.abs(f.starts[1][2] - 1.912) < 0.000001);
  f.soundtrack.sync(f.snapshot(0, 'expired'));
  assert.equal(f.sources[1].stopped, false);
});

test('mute, reset, and navigation still stop the closing note immediately', async () => {
  for (const action of ['mute', 'reset', 'navigation']) {
    const f = fixture();
    f.context.decodeAudioData = async () => ({ duration: 30.912 });
    await f.soundtrack.load();
    f.soundtrack.sync(f.snapshot(30000));
    f.soundtrack.sync(f.snapshot(0, 'expired'));
    if (action === 'mute') f.soundtrack.setMuted(true);
    if (action === 'reset') f.soundtrack.sync(f.snapshot(60000, 'idle'));
    if (action === 'navigation') f.soundtrack.detach();
    assert.equal(f.sources[0].stopped, true, action);
  }
});

test('a recording loaded after expiry does not start late', async () => {
  const f = fixture();
  f.soundtrack.sync(f.snapshot(0, 'expired'));
  await f.soundtrack.load();
  assert.equal(f.starts.length, 0);
});

test('unmuting and delayed load join the correct position in the final 30 seconds', async () => {
  const f = fixture();
  f.soundtrack.sync(f.snapshot(21000));
  await f.soundtrack.load();
  assert.deepEqual(f.starts, [[0, 9, 21]]);
  f.soundtrack.setMuted(true);
  assert.equal(f.sources[0].stopped, true);
  f.soundtrack.sync(f.snapshot(17000), true);
  assert.equal(f.starts.length, 1);
  f.soundtrack.setMuted(false);
  assert.deepEqual(f.starts[1], [0, 13, 17]);
});

test('late clock updates correct audio drift, and reset/navigation stop playback', async () => {
  const f = fixture();
  await f.soundtrack.load();
  f.soundtrack.sync(f.snapshot(30000));
  f.soundtrack.sync(f.snapshot(14000));
  assert.equal(f.sources[0].stopped, true);
  assert.deepEqual(f.starts[1], [0, 16, 14]);
  f.soundtrack.sync(f.snapshot(60000, 'idle'));
  assert.equal(f.sources[1].stopped, true);
  f.soundtrack.sync(f.snapshot(30000));
  f.soundtrack.detach();
  assert.equal(f.sources[2].stopped, true);
  assert.equal(f.soundtrack.last, null);
});

test('missing recording reports a useful error once and can be retried', async () => {
  const f = fixture();
  f.soundtrack.fetchFile = async () => ({ ok: false });
  assert.equal(await f.soundtrack.load(), null);
  assert.equal(await f.soundtrack.load(), null);
  assert.equal(f.errors.length, 1);
  assert.match(f.errors[0], /Clock music/);
  f.soundtrack.fetchFile = async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) });
  await f.soundtrack.load();
  f.soundtrack.sync(f.snapshot(30000));
  assert.equal(f.starts.length, 1);
});

test('a saved recording works without fetching a project audio file', async () => {
  const f = fixture();
  f.soundtrack.readStored = async () => ({ arrayBuffer: async () => new ArrayBuffer(8) });
  f.soundtrack.fetchFile = () => { throw new Error('Should use the saved recording.'); };
  await f.soundtrack.load();
  f.soundtrack.sync(f.snapshot(30000));
  assert.equal(f.starts.length, 1);
  assert.deepEqual(f.errors, []);
});

test('changing recording rejects short clips and cancels pending older loads', async () => {
  const f = fixture();
  f.context.decodeAudioData = async () => ({ duration: 8 });
  await assert.rejects(() => f.soundtrack.setFile({ arrayBuffer: async () => new ArrayBuffer(8) }), /30 seconds/);
  f.context.decodeAudioData = async () => ({ duration: 30 });
  await f.soundtrack.setFile({ arrayBuffer: async () => new ArrayBuffer(8) });
  f.soundtrack.sync(f.snapshot(10000));
  assert.deepEqual(f.starts, [[0, 20, 10]]);
});
