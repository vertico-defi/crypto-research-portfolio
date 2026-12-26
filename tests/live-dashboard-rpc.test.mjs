import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash, webcrypto } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import vm from 'node:vm';

const archive = JSON.parse(readFileSync(new URL('../public/data/live-history.json', import.meta.url), 'utf8'));
const program = 'AMtYRDH44RBPXRFLnkx54x88cDXPDivPWt2GuDbZqWbk';
const account = 'DyMSYGD5N6q4ybLrVrEPyhyTi3qCwbCXCs3DfRkxTjnL';
const arms = ['F', 'A', 'N', 'S', 'Nj', 'Aj'];
const ids = [
  'live-status', 'live-overview', 'live-comparisons', 'live-table', 'live-chain',
  'history-status', 'history-arm', 'history-seed', 'history-period', 'history-metric', 'history-chart', 'history-legend'
];
const fields = ['position', 'return', 'drawdown', 'equity', 'seeds'];
const sourceFile = readFileSync(new URL('../public/assets/live-research.js', import.meta.url), 'utf8');
// The production script uses import.meta.url to resolve a static archive. Evaluate its
// otherwise unchanged body in a dependency-free VM with a synthetic browser origin.
assert.equal(sourceFile.match(/import\.meta\.url/g)?.length, 3);
const script = sourceFile.replaceAll('import.meta.url', JSON.stringify('https://example.test/assets/live-research.js'));

class SyntheticNode {
  constructor(tag = 'div') {
    this.tag = tag;
    this.dataset = {};
    this.style = {};
    this.children = [];
    this.attributes = {};
    this.listeners = {};
    this.value = 'all';
    this._text = '';
    this.fields = {};
    this.scope = '';
  }
  set textContent(value) { this._text = String(value); this.children = []; }
  get textContent() { return this._text + this.children.map(node => typeof node === 'string' ? node : node.textContent).join(''); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this._text = ''; this.children = children; }
  setAttribute(key, value) { this.attributes[key] = value; }
  addEventListener(name, callback) { this.listeners[name] = callback; }
  querySelector(selector) { return this.fields[selector] ?? null; }
  getBoundingClientRect() { return { width: 700 }; }
  getContext() {
    return new Proxy({}, {
      get(object, key) {
        if (!(key in object)) object[key] = () => {};
        return object[key];
      }
    });
  }
}

function snapshotResult(mode) {
  // Start with a real, publicly archived wire-format payload. Mark its timestamps
  // synthetic and use a controlled mix of directions and row statuses for this test.
  const payload = Buffer.from(archive.observations.at(-1).payload, 'hex');
  const now = Date.now();
  const age = mode === 'stale' ? 700000 : mode === 'delayed' ? 250000 : 30000;
  payload.writeBigInt64LE(BigInt(now - age), 8);
  payload.writeBigInt64LE(BigInt(now - 10000), 16);
  payload.writeBigInt64LE(BigInt(now - age - 10000), 24);
  for (let i = 0; i < 18; i++) {
    payload[32 + i * 68 + 3] = 0;
    payload.writeInt8(i % 3 === 0 ? 1 : i % 3 === 1 ? 0 : -1, 32 + i * 68 + 2);
  }
  payload[32 + 68 + 3] = 1; // F seed 43 is stale.
  const raw = Buffer.alloc(2640);
  raw.write('VRSNAP01');
  raw.writeBigUInt64LE(7n, 40);
  raw.writeUInt32LE(1256, 124);
  createHash('sha256').update(payload).digest().copy(raw, 48);
  payload.copy(raw, 128);
  if (mode === 'bad-hash') raw[128] ^= 1;
  return {
    context: { slot: 123 },
    value: { owner: mode === 'bad-owner' ? 'unexpected owner' : program, data: [raw.toString('base64'), 'base64'] }
  };
}

function fixture(initialMode, { invalidArchive = false, partitioned = false, invalidPartition = false, initialPeriod = 'all' } = {}) {
  const nodes = Object.fromEntries(ids.map(id => [id, new SyntheticNode()]));
  nodes['history-metric'].value = 'equity';
  nodes['history-period'].value = initialPeriod;
  const cards = arms.map(arm => {
    const card = new SyntheticNode('article');
    card.dataset.arm = arm;
    card.fields.h3 = new SyntheticNode('h3');
    card.fields.h3.textContent = 'Strategy ' + arm;
    for (const field of fields) card.fields[`[data-live-${field}]`] = new SyntheticNode('span');
    return card;
  });
  const doc = structuredClone(archive);
  if (invalidArchive) doc.observations[0].hash = '0'.repeat(64);
  const partition = Buffer.from(JSON.stringify({schema:1, experiment:'gate-moe-forward', epoch:'test-epoch', observations:doc.observations}));
  const partitionHash = createHash('sha256').update(partition).digest('hex');
  const manifest = {schema:1, experiment:'gate-moe-forward', genesis:'test-epoch', program, account, observations:doc.observations.length, archive_generated_at:'2026-12-26T00:00:00Z', sequence_gaps:[], partitions:[{date:'2026-12-25',file:'2026-12-25.json',sha256:invalidPartition ? '0'.repeat(64) : partitionHash,count:doc.observations.length}]};
  let mode = initialMode;
  const requests = []; const archiveRequests = [];
  const context = vm.createContext({
    document: {
      getElementById: id => nodes[id],
      querySelectorAll: () => cards,
      createElement: tag => new SyntheticNode(tag)
    },
    window: { devicePixelRatio: 1, addEventListener() {} },
    fetch: async (url, options) => {
      if (String(url).includes('/history/manifest.json')) return partitioned ? {ok:true,json:async()=>manifest} : {ok:false};
      if (String(url).includes('/history/2026-12-25.json')) { archiveRequests.push(String(url)); return {ok:true,arrayBuffer:async()=>Uint8Array.from(partition).buffer}; }
      if (String(url).includes('live-history.json')) return { ok: true, json: async () => doc };
      const request = JSON.parse(options.body);
      requests.push(request);
      const result = request.method === 'getAccountInfo'
        ? mode === 'error' ? { context: { slot: 123 }, value: null } : snapshotResult(mode)
        : [];
      return { ok: true, json: async () => ({ jsonrpc: '2.0', id: 1, result }) };
    },
    crypto: webcrypto, TextDecoder, URL, atob,
    // No real timer or network resources are created by this synthetic test.
    setTimeout: () => 0, clearTimeout() {}
  });
  return { context, nodes, cards, requests, archiveRequests, setMode(value) { mode = value; } };
}

async function start(fixture) {
  vm.runInContext(script, fixture.context, { filename: 'live-research.js' });
  for (let i = 0; i < 100; i++) {
    if (fixture.nodes['history-status'].textContent !== '' && fixture.nodes['live-status'].textContent !== '') return;
    await sleep(10);
  }
  throw Error('Synthetic dashboard did not finish its initial refresh');
}

for (const mode of ['fresh', 'delayed', 'stale', 'error', 'bad-hash', 'bad-owner']) {
  test(`live dashboard handles ${mode} snapshots and verifies the historical archive`, async () => {
    const f = fixture(mode);
    await start(f);
    const actual = f.nodes['live-status'].textContent;
    const valid = ['fresh', 'delayed', 'stale'].includes(mode);
    const expected = valid ? mode[0].toUpperCase() + mode.slice(1) : 'Unavailable';
    assert.ok(actual.startsWith(expected));
    if (mode === 'bad-hash') assert.match(actual, /Snapshot hash mismatch/);
    if (mode === 'bad-owner') assert.match(actual, /Unexpected account owner/);
    assert.deepEqual(f.requests.find(request => request.method === 'getAccountInfo').params, [account, { encoding: 'base64', commitment: 'finalized' }]);
    assert.match(f.nodes['history-status'].textContent, new RegExp(`^${archive.observations.length} archived finalized observations`));
    assert.equal(f.nodes['history-legend'].children.length, 18);

    const card = f.cards[0];
    const position = card.fields['[data-live-position]'].textContent;
    if (valid) {
      assert.equal(f.nodes['live-table'].children[2].children.length, 18);
      assert.match(position, /Long 1 · Flat 0 · Short 1/);
      if (mode !== 'fresh') assert.match(position, new RegExp(`Last reported \\\(${mode}\\\)`));
      assert.match(card.fields['[data-live-seeds]'].textContent, /2\/3 available · 1 stale/);
      assert.match(card.fields['[data-live-return]'].textContent, /\(2\/3 seeds\)/);
    } else {
      assert.equal(position, 'Unavailable');
      assert.equal(card.fields['[data-live-equity]'].textContent, 'Unavailable');
      assert.equal(f.nodes['live-table'].children.length, 0);
    }
    f.nodes['history-arm'].value = 'F';
    f.nodes['history-arm'].listeners.change();
    assert.equal(f.nodes['history-legend'].children.length, 3);
    f.nodes['history-seed'].value = '42';
    f.nodes['history-seed'].listeners.change();
    assert.equal(f.nodes['history-legend'].children.length, 1);
  });
}

test('a later RPC failure clears previously displayed live values', async () => {
  const f = fixture('fresh');
  await start(f);
  assert.equal(f.nodes['live-status'].textContent, 'Fresh');
  f.setMode('error');
  await f.context.refresh();
  assert.match(f.nodes['live-status'].textContent, /^Unavailable/);
  assert.equal(f.nodes['live-table'].children.length, 0);
  for (const card of f.cards) {
    assert.equal(card.dataset.status, 'unavailable');
    assert.equal(card.fields['[data-live-position]'].textContent, 'Unavailable');
  }
  assert.equal(f.nodes['history-legend'].children.length, 18);
});

test('tampered history is rejected independently of a valid live snapshot', async () => {
  const f = fixture('fresh', { invalidArchive: true });
  await start(f);
  assert.equal(f.nodes['live-status'].textContent, 'Fresh');
  assert.match(f.nodes['history-status'].textContent, /Archive hash mismatch/);
  assert.equal(f.nodes['history-legend'].children.length, 0);
});

test('partitioned archive verifies data and supports periods and metrics', async () => {
  const f = fixture('fresh', { partitioned:true }); await start(f);
  assert.match(f.nodes['history-status'].textContent, /archive last generated/);
  f.nodes['history-metric'].value='ret'; f.nodes['history-metric'].listeners.change();
  assert.match(f.nodes['history-chart'].attributes['aria-label'], /Cumulative gross return/);
  f.nodes['history-period'].value='1h'; await f.nodes['history-period'].listeners.change();
  assert.match(f.nodes['history-chart'].attributes['aria-label'], /No available archived values/);
});
test('tampered partition is rejected without hiding live data', async () => {
  const f = fixture('fresh', { partitioned:true, invalidPartition:true }); await start(f);
  assert.equal(f.nodes['live-status'].textContent,'Fresh');
  assert.match(f.nodes['history-status'].textContent,/Archive partition hash mismatch/);
});

test('short periods do not fetch older daily partitions', async () => {
  const f = fixture('fresh', { partitioned:true, initialPeriod:'1h' }); await start(f);
  assert.equal(f.archiveRequests.length,0);
  assert.match(f.nodes['history-status'].textContent,/0 in selected period/);
  f.nodes['history-period'].value='all'; await f.nodes['history-period'].listeners.change();
  assert.equal(f.archiveRequests.length,1);
});
