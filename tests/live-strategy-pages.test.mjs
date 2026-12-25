import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verifyLiveStrategies } from "../lib/live-pages.mjs";
const strategies = JSON.parse(readFileSync("public/data/live-strategies.json","utf8"));
const read = route => readFileSync(`out${route}index.html`, "utf8");
const root = "/crypto-research-portfolio";
const canonical = "https://vertico-defi.github.io" + root;

test("six stable arm IDs, names and unique slugs", () => {
  assert.deepEqual(verifyLiveStrategies(strategies).map(s => s.id), ["F","A","N","S","Nj","Aj"]);
  assert.deepEqual(strategies.map(s=>s.name), ["Core Blend","Context Linear","Context Neural","Direct Network","Joint Neural","Joint Linear"]);
  assert.throws(() => verifyLiveStrategies([...strategies].reverse()), /wire order/);
});

test("live dashboard exposes named cards with no fabricated metrics", () => {
  const page = read("/live/");
  assert.match(page, /Live strategy monitor/);
  assert.match(page, /Waiting for finalized Devnet data/);
  assert.match(page, /mean gross return/i);
  assert.equal((page.match(/data-strategy-card data-arm=/g)||[]).length, 6);
  for (const s of strategies) {
    assert.ok(page.includes(`data-arm="${s.id}"`));
    assert.ok(page.includes(`href="${root}/live/strategies/${s.slug}/"`));
    assert.ok(page.includes(s.name));
  }
  for(const field of ["position","return","drawdown","equity","seeds"]) assert.equal((page.match(new RegExp(`data-live-${field}(?=[ >])`,"g"))||[]).length,6);
  assert.match(page, /Current|reported|Reported/);
  assert.match(page, /Gross results exclude fees/);
  assert.match(page, /Awaiting finalized/);
  assert.match(page, /href="\/crypto-research-portfolio\/assets\/live-dashboard.css"/);
  assert.match(page, /src="\/crypto-research-portfolio\/assets\/live-research.js"/);
  assert.match(page, /Paid access, prices and extended datasets are not available yet/);
  assert.match(page, /Research Pro/);
  assert.doesNotMatch(page, /(?:href|action)="[^"]*(?:checkout\.stripe|buy\.stripe)/i);
});

test("strategy detail pages are indexable with exact names and unique canonical URLs", () => {
  const catalog = read("/live/strategies/");
  const sitemap = readFileSync("out/sitemap.xml", "utf8");
  const home = read("/");
  assert.ok(home.includes(`href="${root}/live/"`));
  assert.ok(sitemap.includes(`${canonical}/live/strategies/`));
  const descriptions = new Set();
  for (const s of strategies) {
    const route = `/live/strategies/${s.slug}/`, html = read(route);
    assert.ok(html.includes(`<h1>${s.name}</h1>`));
    assert.ok(html.includes(`<link rel="canonical" href="${canonical}${route}">`));
    assert.ok(html.includes("BreadcrumbList"));
    assert.ok(html.includes("Historical training"));
    assert.ok(html.includes("10,000 simulated USDT"));
    assert.ok(catalog.includes(`href="${root}${route}"`));
    assert.ok(sitemap.includes(`${canonical}${route}`));
    descriptions.add(html.match(/<meta name="description" content="([^"]+)"/)[1]);
  }
  assert.equal(descriptions.size, 6);
});
