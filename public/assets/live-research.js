// The deployed public program is read-only from this browser. No signer or wallet is needed.
const PROGRAM = 'AMtYRDH44RBPXRFLnkx54x88cDXPDivPWt2GuDbZqWbk';
const ACCOUNT = 'DyMSYGD5N6q4ybLrVrEPyhyTi3qCwbCXCs3DfRkxTjnL';
const RPC = 'https://api.devnet.solana.com';
const arms = ['F', 'A', 'N', 'S', 'Nj', 'Aj'];
const seeds = [42, 43, 44];
const positions = { 1: 'Long', 0: 'Flat', '-1': 'Short' };
const status = document.getElementById('live-status');
const cards = [...document.querySelectorAll('[data-strategy-card][data-arm]')];
const names = new Map(arms.map(arm => {
  const card = cards.find(node => node.dataset.arm === arm);
  return [arm, card?.querySelector('h3')?.textContent.trim() || arm];
}));
let delay = 60000;

const text = (tag, content, className = '') => {
  const element = document.createElement(tag);
  element.textContent = content;
  if (className) element.className = className;
  return element;
};
const format = (number, decimals = 2) => number == null ? 'Unavailable'
  : new Intl.NumberFormat('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(number);
const percent = (number, signed = false) => number == null ? 'Unavailable'
  : (signed && number > 0.00005 ? '+' : '') + format(Math.abs(number) < 0.00005 ? 0 : number * 100) + '%';
const utc = timestamp => timestamp ? new Date(timestamp).toISOString().replace('T', ' ').replace('.000Z', ' UTC').replace(/Z$/, ' UTC') : 'Unavailable';
const rowStatus = row => ['Available', 'Stale', 'Unavailable'][row.state];
const available = rows => rows.filter(row => row.state === 0);
const seriesColors = ['#1d5eea', '#087d75', '#7746b8', '#a66400', '#b23b35', '#526b87'];
const seedDashes = [[], [6, 4], [2, 3]];

function decode(bytes) {
  if (bytes.length !== 1256) throw Error('Invalid snapshot length');
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (d.getUint8(0) !== 1 || d.getUint8(1) !== 18 || bytes.slice(2, 8).some(Boolean)) throw Error('Unknown schema');
  const i64 = n => Number(d.getBigInt64(n, true));
  const num = n => {
    const v = d.getBigInt64(n, true);
    return v === -(1n << 63n) ? null : Number(v) / 1e6;
  };
  const source = i64(8), captured = i64(16), inference = i64(24);
  if (source <= 0 || captured < source || inference > captured) throw Error('Invalid timestamps');
  const rows = [];
  for (let i = 0; i < 18; i++) {
    const o = 32 + i * 68, arm = d.getUint8(o), seed = d.getUint8(o + 1);
    const position = d.getInt8(o + 2), state = d.getUint8(o + 3);
    if (arm !== Math.floor(i / 3) || seed !== 42 + i % 3 || ![-1, 0, 1].includes(position) || state > 2) throw Error('Invalid portfolio identity');
    rows.push({
      id: `${arms[arm]}.${seed}`, arm, seed, position, state,
      equity: num(o + 4), initial: num(o + 12), realized: num(o + 20), unrealized: num(o + 28),
      ret: num(o + 36), drawdown: num(o + 44), trades: d.getUint32(o + 52, true)
    });
  }
  return { source, captured, inference, rows };
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');

// Resolve a commit only from a finalized transaction invoking the configured program
// for the research account with the displayed commit sequence.
function base58Bytes(value) {
  const alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
  let n = 0n;
  for (const c of value) {
    const i = alphabet.indexOf(c);
    if (i < 0) throw Error('Invalid base58');
    n = n * 58n + BigInt(i);
  }
  const bytes = [];
  while (n) {
    bytes.push(Number(n % 256n));
    n /= 256n;
  }
  for (const c of value) {
    if (c !== '1') break;
    bytes.push(0);
  }
  return Uint8Array.from(bytes.reverse());
}
async function rpcCall(method, params) {
  const response = await fetch(RPC, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
  });
  if (!response.ok) throw Error(`RPC HTTP ${response.status}`);
  const data = await response.json();
  if (data.error) throw Error('RPC error');
  return data.result;
}
async function findCommit(sequence) {
  const signatures = await rpcCall('getSignaturesForAddress', [ACCOUNT, { limit: 12, commitment: 'finalized' }]);
  for (const item of signatures) {
    if (item.err) continue;
    const tx = await rpcCall('getTransaction', [item.signature, { encoding: 'json', commitment: 'finalized', maxSupportedTransactionVersion: 0 }]);
    if (!tx || !tx.meta || tx.meta.err !== null) continue;
    const message = tx.transaction.message, keys = message.accountKeys;
    for (const ix of message.instructions) {
      if (keys[ix.programIdIndex] !== PROGRAM || !ix.accounts.some(i => keys[i] === ACCOUNT)) continue;
      const bytes = base58Bytes(ix.data);
      if (bytes.length !== 9 || bytes[0] !== 3) continue;
      const n = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getBigUint64(1, true);
      if (n === sequence) return { signature: item.signature, slot: tx.slot, blockTime: tx.blockTime };
    }
  }
  return null;
}

function availability(rows) {
  return `${available(rows).length}/${rows.length} available · ${rows.filter(row => row.state === 1).length} stale · ${rows.filter(row => row.state === 2).length} unavailable`;
}
function meanMetric(rows, field, formatter, denominator = rows.length, units = 'portfolios') {
  const values = available(rows).map(row => row[field]).filter(value => value != null);
  const average = values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  return `${formatter(average)} (${values.length}/${denominator} ${units})`;
}
function fillCard(card, field, value) {
  const element = card.querySelector(`[data-live-${field}]`);
  if (element) element.textContent = value;
}
function resetCards() {
  for (const card of cards) {
    card.dataset.status = 'unavailable';
    for (const field of ['position', 'return', 'drawdown', 'equity']) fillCard(card, field, 'Unavailable');
    fillCard(card, 'seeds', 'No verified snapshot');
    const positionBadge = card.querySelector('[data-live-position]');
    const returnValue = card.querySelector('[data-live-return]');
    if (positionBadge) positionBadge.dataset.position = 'mixed';
    if (returnValue) returnValue.dataset.sign = 'neutral';
  }
}
function updateCards(rows, freshness) {
  for (const card of cards) {
    const arm = arms.indexOf(card.dataset.arm);
    if (arm < 0) continue;
    const group = rows.filter(row => row.arm === arm), valid = available(group);
    const long = valid.filter(row => row.position === 1).length;
    const flat = valid.filter(row => row.position === 0).length;
    const short = valid.filter(row => row.position === -1).length;
    card.dataset.status = freshness === 'Fresh' ? (valid.length === group.length ? 'available' : valid.length ? 'partial' : 'unavailable') : freshness.toLowerCase();
    const prefix = freshness === 'Fresh' ? '' : `Last reported (${freshness.toLowerCase()}) · `;
    fillCard(card, 'position', valid.length ? `${prefix}Long ${long} · Flat ${flat} · Short ${short}` : 'No available positions');
    const positionBadge = card.querySelector('[data-live-position]');
    if (positionBadge) positionBadge.dataset.position = freshness === 'Fresh' && valid.length === 3 && long === 3 ? 'long' : freshness === 'Fresh' && valid.length === 3 && short === 3 ? 'short' : 'mixed';
    fillCard(card, 'return', meanMetric(group, 'ret', number => percent(number, true), 3, 'seeds'));
    const returnValue = card.querySelector('[data-live-return]');
    const returns = valid.map(row => row.ret).filter(value => value != null);
    if (returnValue) {
      const sum = returns.reduce((a, b) => a + b, 0);
      returnValue.dataset.sign = freshness === 'Fresh' && returns.length > 0 && Math.abs(sum / returns.length) >= .00005 ? (sum > 0 ? 'positive' : 'negative') : 'neutral';
    }
    fillCard(card, 'drawdown', meanMetric(group, 'drawdown', percent, 3, 'seeds'));
    fillCard(card, 'equity', meanMetric(group, 'equity', number => number == null ? 'Unavailable' : `${format(number)} USDT`, 3, 'seeds'));
    fillCard(card, 'seeds', `${availability(group)}${freshness === 'Fresh' ? '' : ' · last reported metrics'}`);
  }
}
function addStat(list, label, value) {
  const item = document.createElement('div');
  item.className = 'live-stat';
  item.append(text('dt', label), text('dd', value));
  list.append(item);
}
function showOverview(d, sequence, freshness) {
  const overview = document.getElementById('live-overview');
  const list = document.createElement('dl');
  list.className = 'live-stat-grid';
  addStat(list, 'Available portfolios', `${available(d.rows).length}/${d.rows.length}`);
  addStat(list, 'Source observation', utc(d.source));
  addStat(list, 'Last inference', utc(d.inference));
  addStat(list, 'Snapshot captured', utc(d.captured));
  addStat(list, 'Finalized sequence', String(sequence));
  overview.replaceChildren(list, text('p',
    `${freshness === 'Fresh' ? 'Verified paper-trading snapshot' : `${freshness} snapshot · metrics were last reported at the displayed source time`}. ${availability(d.rows)}.`,
    'live-availability'));
}
function showComparisons(rows, freshness) {
  const target = document.getElementById('live-comparisons');
  target.replaceChildren();
  if (freshness !== 'Fresh') target.append(text('p', `Last reported comparison (${freshness.toLowerCase()} snapshot).`));
  for (const [label, groups] of [
    ['Mean return by strategy', arms.map((arm, i) => [names.get(arm), rows.filter(row => row.arm === i)])],
    ['Mean return by seed', seeds.map(seed => [`Seed ${seed}`, rows.filter(row => row.seed === seed)])]
  ]) {
    const section = document.createElement('section');
    section.className = 'live-comparison-group';
    section.append(text('h3', label));
    const list = document.createElement('dl');
    list.className = 'live-comparison-list';
    for (const [name, group] of groups) {
      const row = document.createElement('div');
      row.className = 'live-comparison-item';
      row.append(text('dt', name), text('dd', meanMetric(group, 'ret', number => percent(number, true))));
      list.append(row);
    }
    section.append(list);
    target.append(section);
  }
}
function showTable(rows, freshness) {
  const table = document.getElementById('live-table');
  const head = document.createElement('thead');
  const heading = document.createElement('tr');
  for (const label of ['Strategy', 'Seed', 'Equity (USDT)', 'Return', 'Drawdown', 'Realized P&L', 'Unrealized P&L', 'Trades', 'Paper position', 'Status']) {
    const th = text('th', label);
    th.scope = 'col';
    heading.append(th);
  }
  head.append(heading);
  const tbody = document.createElement('tbody');
  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.dataset.status = rowStatus(row).toLowerCase();
    const label = text('th', names.get(arms[row.arm]));
    label.scope = 'row';
    tr.append(label);
    const metric = (value, formatter = format) => row.state === 2 ? 'Unavailable' : formatter(value);
    const position = row.state === 2 ? 'Unavailable' : row.state === 1 ? 'Stale · last reported ' + positions[row.position]
      : freshness === 'Fresh' ? positions[row.position] : 'Last reported ' + positions[row.position];
    for (const value of [
      row.seed, metric(row.equity), metric(row.ret, number => percent(number, true)), metric(row.drawdown, percent),
      metric(row.realized), metric(row.unrealized), metric(row.trades, number => format(number, 0)),
      position, row.state === 0 && freshness !== 'Fresh' ? `${rowStatus(row)} · ${freshness.toLowerCase()} snapshot` : rowStatus(row)
    ]) tr.append(text('td', value));
    tbody.append(tr);
  }
  const caption = text('caption', freshness === 'Fresh' ? 'Finalized gross paper portfolio values' : `Last reported gross paper portfolio values · ${freshness.toLowerCase()} snapshot`);
  table.replaceChildren(caption, head, tbody);
}
function updateStatus(freshness, message = freshness) {
  status.textContent = message;
  status.dataset.state = freshness.toLowerCase();
}
function resetLive(message) {
  updateStatus('Unavailable', message);
  resetCards();
  for (const id of ['live-overview', 'live-comparisons', 'live-table', 'live-chain']) document.getElementById(id).replaceChildren();
}
async function refresh() {
  if (!PROGRAM || !ACCOUNT) {
    resetLive('Unavailable: the verified Devnet program and research account have not been configured.');
    return;
  }
  try {
    const result = await rpcCall('getAccountInfo', [ACCOUNT, { encoding: 'base64', commitment: 'finalized' }]);
    if (!result?.value) throw Error('Account unavailable');
    const account = result.value;
    if (account.owner !== PROGRAM) throw Error('Unexpected account owner');
    const raw = Uint8Array.from(atob(account.data[0]), x => x.charCodeAt(0)), v = new DataView(raw.buffer);
    if (raw.length !== 2640 || new TextDecoder().decode(raw.slice(0, 8)) !== 'VRSNAP01' || v.getUint32(124, true) !== 1256) throw Error('Account layout invalid or no publication');
    const payload = raw.slice(128, 1384);
    const hash = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', payload)));
    if (hash !== hex(raw.slice(48, 80))) throw Error('Snapshot hash mismatch');
    const d = decode(payload), sequence = v.getBigUint64(40, true);
    const age = Math.max(Date.now() - d.source, d.inference ? Date.now() - d.inference : Infinity);
    const freshness = age < 180000 ? 'Fresh' : age < 600000 ? 'Delayed' : 'Stale';
    updateStatus(freshness);
    showOverview(d, sequence, freshness);
    updateCards(d.rows, freshness);
    showComparisons(d.rows, freshness);
    showTable(d.rows, freshness);

    const chain = document.getElementById('live-chain');
    chain.replaceChildren(text('p', `Devnet · Sequence ${sequence} · Finalized RPC context slot ${result.context.slot} · SHA-256 ${hash}`));
    for (const [label, address] of [['Program', PROGRAM], ['Research account', ACCOUNT]]) {
      const a = text('a', label);
      a.href = `https://explorer.solana.com/address/${encodeURIComponent(address)}?cluster=devnet`;
      a.rel = 'noopener noreferrer';
      chain.append(a, text('span', ' · '));
    }
    try {
      const commit = await findCommit(sequence);
      if (commit) {
        const a = text('a', `Verified publication transaction (slot ${commit.slot})`);
        a.href = `https://explorer.solana.com/tx/${encodeURIComponent(commit.signature)}?cluster=devnet`;
        a.rel = 'noopener noreferrer';
        chain.append(a);
        if (commit.blockTime) chain.append(text('span', ` · Published ${utc(commit.blockTime * 1000)}`));
      } else chain.append(text('span', 'Publication transaction unavailable'));
    } catch {
      chain.append(text('span', 'Publication transaction lookup unavailable'));
    }
    delay = 60000;
  } catch (e) {
    resetLive(`Unavailable: ${e.message}`);
    delay = Math.min(delay * 2, 600000);
  } finally {
    setTimeout(refresh, delay);
  }
}

function selectedSeries() {
  const arm = document.getElementById('history-arm').value;
  const seed = document.getElementById('history-seed').value;
  return arms.flatMap((name, i) => seeds.map((s, j) => ({
    arm: name, seed: s, index: i * 3 + j, color: seriesColors[i], dash: seedDashes[j],
    label: `${names.get(name)} · seed ${s}`
  }))).filter(series => (arm === 'all' || series.arm === arm) && (seed === 'all' || String(series.seed) === seed));
}
function historicalEquity(point, series) {
  const row = point.rows[series.index];
  const field = document.getElementById('history-metric')?.value || 'equity';
  const value = row.state === 0 ? row[field] : null;
  return value == null ? null : field === 'equity' ? value : value * 100;
}
function historyLegend(series, points) {
  const legend = document.getElementById('history-legend');
  if (!legend) return;
  legend.replaceChildren();
  for (const item of series) {
    const line = document.createElement('span');
    line.className = 'history-legend-item';
    const swatch = document.createElement('i');
    swatch.setAttribute('aria-hidden', 'true');
    swatch.style.borderTop = `3px ${item.dash.length ? item.dash[0] === 2 ? 'dotted' : 'dashed' : 'solid'} ${item.color}`;
    swatch.style.backgroundColor = 'transparent';
    const n = points.filter(point => historicalEquity(point, item) != null).length;
    line.append(swatch, text('span', `${item.label}${n ? '' : ' · unavailable'}`));
    legend.append(line);
  }
}
function drawHistory(points) {
  const canvas = document.getElementById('history-chart');
  const series = selectedSeries();
  const period = document.getElementById('history-period')?.value || 'all';
  const durations = {'1h':3600000, '24h':86400000, '7d':604800000, '30d':2592000000};
  if (durations[period]) points = points.filter(point => point.source >= Date.now() - durations[period]);
  const metric = document.getElementById('history-metric')?.value || 'equity';
  const metricLabel = ({equity:'Equity (USDT)', ret:'Cumulative gross return (%)', drawdown:'Maximum drawdown (%)'})[metric];
  historyLegend(series, points);
  const values = points.flatMap(point => series.map(item => historicalEquity(point, item)).filter(value => value != null));
  const width = Math.max(280, Math.round(canvas.getBoundingClientRect().width || 1000));
  const height = width < 500 ? 320 : 365;
  const density = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = width * density;
  canvas.height = height * density;
  canvas.style.height = `${height}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(density, 0, 0, density, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#526175';
  if (!values.length) {
    ctx.fillText('No available archived values for this selection.', 16, 40);
    canvas.setAttribute('aria-label', 'No available archived values for this selection.');
    return;
  }

  const lowValue = values.reduce((low, value) => Math.min(low, value), Infinity);
  const highValue = values.reduce((high, value) => Math.max(high, value), -Infinity);
  let lo = lowValue, hi = highValue;
  const padding = lo === hi ? Math.max(Math.abs(lo) * 0.0001, 0.01) : (hi - lo) * 0.06;
  lo -= padding;
  hi += padding;
  const t0 = points.reduce((earliest, point) => Math.min(earliest, point.source), Infinity);
  const t1 = points.reduce((latest, point) => Math.max(latest, point.source), -Infinity);
  const margin = { top: 24, left: width < 460 ? 72 : 93, right: 18, bottom: 56 };
  const plotWidth = width - margin.left - margin.right, plotHeight = height - margin.top - margin.bottom;
  const x = t => margin.left + (t0 === t1 ? 0.5 : (t - t0) / (t1 - t0)) * plotWidth;
  const y = n => margin.top + (hi - n) / (hi - lo) * plotHeight;
  const tickTime = timestamp => new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    ...(t1 - t0 >= 86400000 ? { month: 'short', day: 'numeric' } : {}),
    hour: '2-digit', minute: '2-digit', ...(t1 - t0 < 60000 ? { second: '2-digit' } : {}), hourCycle: 'h23'
  }).format(timestamp);

  ctx.textAlign = 'left';
  ctx.fillText(metricLabel, margin.left, 13);
  ctx.strokeStyle = '#d8dfe8';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const value = hi - (hi - lo) * i / 4, py = y(value);
    ctx.beginPath(); ctx.moveTo(margin.left, py); ctx.lineTo(width - margin.right, py); ctx.stroke();
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(format(value), margin.left - 10, py);
  }
  const ticks = t0 === t1 ? 0 : width < 500 ? 2 : 4;
  for (let i = 0; i <= ticks; i++) {
    const time = ticks ? t0 + (t1 - t0) * i / ticks : t0, px = x(time);
    ctx.beginPath(); ctx.moveTo(px, margin.top); ctx.lineTo(px, margin.top + plotHeight); ctx.stroke();
    ctx.textAlign = !ticks ? 'center' : i === 0 ? 'left' : i === ticks ? 'right' : 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(tickTime(time), px, margin.top + plotHeight + 10);
  }
  ctx.textAlign = 'center';
  ctx.fillText('UTC · source observation time', margin.left + plotWidth / 2, height - 19);

  for (const item of series) {
    ctx.strokeStyle = item.color;
    ctx.fillStyle = item.color;
    ctx.setLineDash(item.dash);
    ctx.lineWidth = 2;
    ctx.beginPath();
    let previous = null, previousSequence = null;
    const marks = [];
    for (const point of points) {
      const value = historicalEquity(point, item);
      if (value == null) { previous = null; previousSequence = null; continue; }
      const px = x(point.source), py = y(value);
      if (previous === null || point.source < previous || point.source - previous > 450000 || (previousSequence !== null && point.sequence !== previousSequence + 1n)) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      previous = point.source;
      previousSequence = point.sequence;
      marks.push([px, py]);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    if (marks.length <= 100) for (const [px, py] of marks) {
      ctx.beginPath(); ctx.arc(px, py, 2.3, 0, 2 * Math.PI); ctx.fill();
    }
  }
  canvas.setAttribute('aria-label', `Static archive, ${series.length} selected seed series, ${points.length} finalized observations from ${utc(t0)} to ${utc(t1)}. ${metricLabel} range ${format(lowValue)} to ${format(highValue)}. Lines break at missing or stale rows and gaps over 7.5 minutes.`);
}
async function loadHistory() {
  const info = document.getElementById('history-status');
  const periodControl = document.getElementById('history-period');
  const durations = {'1h':3600000, '24h':86400000, '7d':604800000, '30d':2592000000};
  const cache = new Map();
  let manifest = null, staticEntries = null, points = [], generation = 0;
  try {
    let partitioned = false;
    try {
      const manifestUrl = new URL('../data/history/manifest.json', import.meta.url), response = await fetch(manifestUrl);
      if (!response.ok) throw Error('No partitioned archive');
      partitioned = true;
      manifest = await response.json();
      if (manifest.schema !== 1 || manifest.experiment !== 'gate-moe-forward' || manifest.program !== PROGRAM || manifest.account !== ACCOUNT || !Array.isArray(manifest.partitions) || !Array.isArray(manifest.sequence_gaps)) throw Error('Invalid archive manifest');
      let total = 0, lastDate = '';
      for (const part of manifest.partitions) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(part.date) || part.file !== part.date + '.json' || part.date <= lastDate || !/^[0-9a-f]{64}$/.test(part.sha256) || !Number.isSafeInteger(part.count) || part.count < 1) throw Error('Invalid archive partition');
        lastDate = part.date; total += part.count;
      }
      if (total !== manifest.observations) throw Error('Archive coverage mismatch');
    } catch (e) {
      if (partitioned) throw e;
      const response = await fetch(new URL('../data/live-history.json', import.meta.url));
      if (!response.ok) throw Error('No public archive');
      const doc = await response.json();
      if (doc.schema !== 1 || doc.experiment !== 'gate-moe-forward' || !Array.isArray(doc.observations)) throw Error('Invalid archive');
      staticEntries = doc.observations;
    }
    const draw = () => drawHistory(points);
    async function updatePeriod() {
      const request = ++generation;
      try {
        const period = periodControl?.value || 'all', cutoff = durations[period] ? Date.now() - durations[period] : null;
        let entries = staticEntries;
        if (manifest) {
          const manifestUrl = new URL('../data/history/manifest.json', import.meta.url);
          const firstDay = cutoff === null ? '' : new Date(cutoff).toISOString().slice(0, 10);
          entries = [];
          for (const part of manifest.partitions.filter(part => part.date >= firstDay)) {
            let observation = cache.get(part.file + part.sha256);
            if (!observation) {
              const response = await fetch(new URL(part.file, manifestUrl));
              if (!response.ok) throw Error('Archive partition unavailable');
              const bytes = new Uint8Array(await response.arrayBuffer());
              if (hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))) !== part.sha256) throw Error('Archive partition hash mismatch');
              const data = JSON.parse(new TextDecoder().decode(bytes));
              if (data.schema !== 1 || data.experiment !== 'gate-moe-forward' || data.epoch !== manifest.genesis || !Array.isArray(data.observations) || data.observations.length !== part.count) throw Error('Invalid archive partition');
              observation = data.observations; cache.set(part.file + part.sha256, observation);
            }
            entries.push(...observation);
          }
        }
        const decoded = [];
        let lastSeq = 0n, lastSource = 0;
        for (const entry of entries) {
          const seq = BigInt(entry.sequence);
          if (seq <= lastSeq || !/^[0-9a-f]{2512}$/.test(entry.payload)) throw Error('Invalid archive sequence or payload');
          const bytes = Uint8Array.from(entry.payload.match(/../g), x => parseInt(x, 16));
          const h = hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
          if (h !== entry.hash) throw Error('Archive hash mismatch');
          const point = decode(bytes); point.sequence = seq;
          if (point.source <= lastSource) throw Error('Archive source timestamp regression');
          lastSeq = seq; lastSource = point.source;
          if (cutoff === null || point.source >= cutoff) decoded.push(point);
        }
        if (request !== generation) return;
        points = decoded;
        const total = manifest ? manifest.observations : staticEntries.length;
        const coverage = manifest ? `${utc(manifest.first_source_ms)} to ${utc(manifest.last_source_ms)}` : decoded.length ? `${utc(decoded[0].source)} to ${utc(decoded.at(-1).source)}` : 'Unavailable for selected period';
        info.textContent = `${total} archived finalized observations · ${points.length} in selected period · coverage ${coverage} · ${manifest ? `archive last generated ${manifest.archive_generated_at || 'Unavailable'} · ${manifest.sequence_gaps.length} missing sequence ranges · ${manifest.temporal_gaps ?? 0} observation gaps over 7.5 minutes` : 'static archive'}. The live table updates separately. Requested periods may contain less history than their full duration. Lines break at stale or missing rows and gaps over 7.5 minutes. Hashes verify archive consistency, not research correctness.`;
        draw();
      } catch (e) {
        if (request !== generation) return;
        points = []; info.textContent = `History unavailable: ${e.message}`;
        document.getElementById('history-legend')?.replaceChildren();
      }
    }
    document.getElementById('history-arm').addEventListener('change', draw);
    document.getElementById('history-seed').addEventListener('change', draw);
    periodControl?.addEventListener('change', updatePeriod);
    document.getElementById('history-metric')?.addEventListener('change', draw);
    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(draw, 120); });
    await updatePeriod();
  } catch (e) {
    info.textContent = `History unavailable: ${e.message}`;
    document.getElementById('history-legend')?.replaceChildren();
  }
}
refresh();
loadHistory();
