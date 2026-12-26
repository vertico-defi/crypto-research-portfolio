/** Public, read-only strategy pages. Live statistics are populated only by the verified RPC reader. */
const escape = value => String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
const expectedIds = ["F", "A", "N", "S", "Nj", "Aj"];
export function verifyLiveStrategies(strategies) {
  if (!Array.isArray(strategies) || strategies.length !== expectedIds.length || strategies.some((s, i) => s.id !== expectedIds[i])) throw new Error("Live strategy IDs must match the published wire order");
  if (new Set(strategies.map(s => s.slug)).size !== expectedIds.length || strategies.some(s => !/^[a-z0-9-]+$/.test(s.slug) || !s.name || !s.family || !s.short || !s.architecture || !s.layers || !s.training || !s.parameters || !s.distinction || !s.limitations || !Array.isArray(s.sources) || s.sources.some(x => !x.url.startsWith("https://github.com/vertico-defi/btc-regime-moe/blob/") || !x.label))) throw new Error("Invalid live strategy registry");
  return strategies;
}
const strategyRoute = s => `/live/strategies/${s.slug}`;
const strategyCard = (s, href) => `<article class="live-card" data-strategy-card data-arm="${escape(s.id)}">
  <header class="live-card-header"><div><p class="live-card-family">${escape(s.family)}</p><h3><a href="${href(strategyRoute(s))}">${escape(s.name)}</a></h3></div><span class="live-code" title="Research arm">${escape(s.id)}</span></header>
  <p class="live-card-description">${escape(s.short)}</p>
  <div class="live-position"><span class="live-muted">Paper positions</span><strong data-live-position>Waiting for data</strong></div>
  <div class="live-metrics">
    <div class="live-metric"><span>Mean gross return</span><strong data-live-return>—</strong></div>
    <div class="live-metric"><span>Mean equity</span><strong data-live-equity>—</strong></div>
    <div class="live-metric"><span>Mean max drawdown</span><strong data-live-drawdown>—</strong></div>
  </div>
  <div class="live-card-footer"><span class="live-muted" data-live-seeds>3 configured seeds · awaiting data</span><a class="live-link" href="${href(strategyRoute(s))}">Strategy details</a></div>
</article>`;

export function renderLiveDashboard(strategies, href, asset) {
  const options = strategies.map(s => `<option value="${escape(s.id)}">${escape(s.name)}</option>`).join("");
  return `<div class="live-dashboard">
    <header class="live-head"><div class="live-title-row"><div><p class="live-kicker">VERTICO · QUANTITATIVE RESEARCH</p><h1>Live strategy monitor</h1><p>Track six AI trading architectures against the same live BTC/USDT market in a transparent paper-trading experiment.</p></div><div class="live-status" id="live-status" role="status" aria-live="polite" data-state="waiting">Waiting for finalized Devnet data</div></div>
      <div class="live-meta"><span>Gate spot · BTC/USDT</span><span>6 strategies · 18 portfolios</span><span>Simulated capital only</span><span>Solana Devnet</span></div>
      <div id="live-overview" class="live-overview"><p>Connecting to the verified research account. Live values require JavaScript.</p></div>
    </header>
    <section class="live-panel" aria-labelledby="live-strategies-heading"><div class="live-panel-head"><div><h2 id="live-strategies-heading">Strategy monitor</h2><p>Reported simulated exposure across three seed variants. Means use available values, and all variants share one market path.</p></div><a class="live-link" href="${href("/live/strategies")}">Compare architectures</a></div>
      <div class="live-strategy-grid">${strategies.map(s => strategyCard(s, href)).join("")}</div>
      <p class="live-note">Positions describe simulated holdings at the reported observation time. They are not forecasts or recommendations to place a trade. Gross results exclude fees, spread, slippage, borrow and funding.</p>
    </section>
    <section class="live-panel" aria-labelledby="history-heading"><div class="live-panel-head"><div><h2 id="history-heading">Published performance history</h2><p>Gross paper-trading values exclude fees, spread, slippage, borrow and funding. Verified archive updates separately from the live snapshot.</p></div><p class="live-muted" id="history-status" role="status">Checking archive…</p></div>
      <div class="live-filters"><label for="history-period">Period</label><select id="history-period"><option value="1h">Last hour</option><option value="24h" selected>Last 24 hours</option><option value="7d">Last 7 days</option><option value="30d">Last 30 days</option><option value="all">All available history</option></select><label for="history-metric">Metric</label><select id="history-metric"><option value="equity">Portfolio equity</option><option value="ret">Cumulative gross return</option><option value="drawdown">Maximum drawdown</option></select><label for="history-arm">Strategy</label><select id="history-arm"><option value="all">All strategies</option>${options}</select><label for="history-seed">Seed</label><select id="history-seed"><option value="all">All seeds</option><option>42</option><option>43</option><option>44</option></select></div>
      <canvas id="history-chart" width="1000" height="350" aria-label="Published gross paper equity in simulated USDT over time" role="img">Historical observations require JavaScript.</canvas><div id="history-legend" class="live-legend" aria-label="Chart series"></div>
      <p class="live-note">A missing publication is a gap in evidence. No historical or live values are substituted when unavailable.</p>
    </section>
    <section class="live-panel" aria-labelledby="comparison-heading"><div class="live-panel-head"><div><h2 id="comparison-heading">Architecture and seed comparisons</h2><p>Mean cumulative returns describe the same prospective market path and do not provide independent performance estimates.</p></div></div>
      <div id="live-comparisons" class="live-comparisons">Awaiting finalized snapshot.</div>
      <details class="live-details"><summary>Inspect all 18 individual portfolios</summary><div class="live-table-wrap"><table id="live-table" aria-label="Individual paper portfolios"><caption>Awaiting finalized portfolio data.</caption></table></div></details>
    </section>
    <section class="live-panel" aria-labelledby="access-heading"><div class="live-panel-head"><div><h2 id="access-heading">Research access</h2><p>Explore the public experiment today. Deeper analysis and extended history are planned for a separate member service.</p></div></div>
      <div class="live-strategy-grid live-access-grid">
        <article class="live-card"><p class="live-card-family">Available now · Free</p><h3>Explorer</h3><p>Current public paper positions, headline performance, published history and all six strategy profiles.</p><a class="live-link" href="${href("/live/strategies")}">Explore strategies</a></article>
        <article class="live-card"><p class="live-card-family">Planned · Membership</p><h3>Research</h3><p>Longer historical windows, comparative performance, drawdown analytics and research exports.</p></article>
        <article class="live-card"><p class="live-card-family">Planned · Advanced membership</p><h3>Research Pro</h3><p>Extended datasets, additional verified model families and detailed expert and gate diagnostics when available.</p></article>
      </div><p class="live-note">Paid access, prices and extended datasets are not available yet. Public Devnet records remain public.</p>
    </section>
    <section class="live-panel" aria-labelledby="verification-heading"><div class="live-panel-head"><div><h2 id="verification-heading">Data and verification</h2><p>Finalized Devnet snapshots are decoded in the browser and checked for the expected program, structure and SHA-256 digest.</p></div></div><details class="live-details"><summary>View blockchain evidence</summary><div id="live-chain">Awaiting finalized data.</div></details>
    <p class="live-note">Blockchain publication supports verification of the bytes submitted. It cannot independently establish the accuracy of the model, market source or paper-account calculations. No capital is traded.</p></section>
  </div><script type="module" src="${asset("/assets/live-research.js")}"></script>`;
}

const sharedPolicy = `<div class="live-technical-grid">
  <article class="live-tech"><h3>Market data and timing</h3><p>Gate spot BTC/USDT, five-level order book on a 100 ms receive-time grid. Models score once per UTC minute using a 30-minute input window with 31 midpoint endpoints. Three frozen seeds per architecture start with 10,000 simulated USDT each.</p></article>
  <article class="live-tech"><h3>Conditional forecasting</h3><p>A shared calibrated breakout model estimates probability <em>b</em> of either barrier being hit. The directional model estimates probability <em>p</em> of an upper barrier hit first, conditional on a hit. The upper, lower and neither probabilities are bp, b(1−p) and 1−b.</p></article>
  <article class="live-tech"><h3>Entry and exit policy</h3><p>When flat, the stored breakout cutoff must be met. A directional probability of at least 0.55 qualifies a paper long, at most 0.45 qualifies a paper short; otherwise the model abstains. Entry uses the next valid grid midpoint. A position exits after the first inclusive ±0.5% barrier hit or ten-minute expiry, with next-grid fill rules.</p></article>
  <article class="live-tech"><h3>Research boundary</h3><p>Gross midpoint paper accounting with synthetic shorts excludes fees, spread, slippage, funding and borrow. Current exposure is not a forecast. Model parameters remain frozen during inference. The current public payload does not include live expert probabilities or gate weights.</p></article>
</div>`;

export function renderLiveStrategyCatalog(strategies, href) {
  return `<div class="live-dashboard live-strategy-page"><header class="live-head"><p class="live-kicker">VERTICO · RESEARCH STRATEGIES</p><h1>AI trading strategy architectures</h1><p>Six model configurations use one shared live paper-trading protocol. Compare how they form conditional directional probabilities.</p><div class="live-meta"><a class="live-link" href="${href("/live")}">Open live strategy monitor</a><span>6 strategies · 3 seeds each</span></div></header>
    <section class="live-panel"><div class="live-panel-head"><div><h2>Strategy catalog</h2><p>Each name maps to a stable experimental arm. Architecture and training differences are documented on its strategy page.</p></div></div>
      <div class="live-strategy-grid">${strategies.map(s => `<article class="live-card"><p class="live-card-family">${escape(s.family)} · Arm ${escape(s.id)}</p><h3><a href="${href(strategyRoute(s))}">${escape(s.name)}</a></h3><p>${escape(s.short)}</p><p class="live-muted">${escape(s.distinction)}</p><a class="live-link" href="${href(strategyRoute(s))}">Model architecture</a></article>`).join("")}</div></section>
    <section class="live-panel"><h2>Shared trading protocol</h2>${sharedPolicy}</section></div>`;
}

export function renderLiveStrategy(s, href) {
  const rows = [["Architecture", s.architecture], ["Network layers", s.layers], ["Directional parameters", s.parameters], ["Historical training", s.training], ["Research comparison", s.distinction], ["Limitations", s.limitations]];
  return `<div class="live-dashboard live-strategy-page"><header class="live-head"><p class="live-kicker">VERTICO · STRATEGY PROFILE</p><h1>${escape(s.name)}</h1><p>${escape(s.family)} on BTC/USDT</p><p>${escape(s.short)}</p><div class="live-meta"><span>Research arm ${escape(s.id)}</span><span>Seeds 42, 43, 44</span><a class="live-link" href="${href("/live")}">Open live monitor</a><a class="live-link" href="${href("/live/strategies")}">All strategies</a></div></header>
    <section class="live-panel"><div class="live-panel-head"><div><h2>Model architecture</h2><p>The public name links to the original experiment. More flexible model structures do not establish economic superiority.</p></div></div><div class="live-technical-grid">${rows.map(([label, text]) => `<article class="live-tech"><h3>${escape(label)}</h3><p>${escape(text)}</p></article>`).join("")}</div></section>
    <section class="live-panel"><h2>Shared entry and exit policy</h2>${sharedPolicy}</section>
    <section class="live-panel"><h2>Research references</h2><ul class="live-sources">${s.sources.map(source => `<li><a href="${escape(source.url)}">${escape(source.label)}</a></li>`).join("")}</ul><p class="live-note">This strategy profile describes paper-trading methodology. No live orders, customer capital, or investment recommendations are provided. See the <a href="${href("/legal/risk-disclosure")}">risk disclosure</a>.</p></section></div>`;
}
