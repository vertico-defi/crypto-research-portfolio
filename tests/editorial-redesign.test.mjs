import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const read = route => readFileSync(`out${route}`, "utf8");
const base = "https://vertico-defi.github.io/crypto-research-portfolio";

test("editorial primary routes expose useful metadata and a visible H1", () => {
  const routes = [
    "/", "/start-here/", "/insights/", "/research/", "/resources/", "/products/", "/about/", "/download/", "/legal/",
    "/research/regimemoe/", "/research/methodology/", "/research/evidence/", "/architecture/",
    "/tools/transaction-cost-drag/", "/tools/backtest-readiness/",
  ];
  for (const route of routes) {
    const html = read(`${route}index.html`);
    assert.match(html, /<h1>/, route);
    assert.match(html, /<meta name="description" content="[^"]+">/, route);
    assert.match(html, new RegExp(`<link rel="canonical" href="${base}${route}">`), route);
    assert.match(html, /<meta property="og:title" content="[^"]+">/, route);
    assert.match(html, /<meta name="twitter:card" content="summary_large_image">/, route);
  }
});

test("cornerstone articles are substantive and preserve research boundaries", () => {
  const articles = [
    "/insights/what-is-a-regime-aware-mixture-of-experts/",
    "/insights/why-prediction-accuracy-is-not-trading-profitability/",
    "/insights/why-cash-is-an-expert/",
    "/insights/how-a-backtest-cheats/",
  ];
  for (const route of articles) {
    const html = read(`${route}index.html`);
    assert.ok((html.match(/<h2/g) || []).length >= 5, route);
    assert.match(html, /What this means for RegimeMoE/, route);
    assert.match(html, /Practical checklist/, route);
    assert.match(html, /References/, route);
    assert.doesNotMatch(html, /validated RegimeMoE profitability|guaranteed returns|live customer capital/i, route);
  }
});

test("educational tools are local-only and the product remains non-purchasable", () => {
  const calculator = read("/tools/transaction-cost-drag/index.html");
  const readiness = read("/tools/backtest-readiness/index.html");
  const toolkit = read("/products/audit-first-toolkit/index.html");
  const script = read("/assets/site.js");
  for (const html of [calculator, readiness, toolkit]) {
    const targetUrls = [...html.matchAll(/(?:href|action)="([^"]+)"/g)].map(match => match[1]);
    assert.equal(targetUrls.some(url => /stripe|checkout|btcpay|coinbase|wallet/i.test(url)), false);
    assert.doesNotMatch(html, /<form[^>]+action=/i);
  }
  assert.match(calculator, /No values leave the browser/);
  assert.match(readiness, /not a certification or guarantee/);
  assert.match(toolkit, /PRODUCT READY .* SALES NOT YET OPEN/);
  assert.match(toolkit, /There is no checkout, preorder, customer account, payment obligation/);
  assert.doesNotMatch(script, /fetch\(|localStorage|document\.cookie|analytics/i);
});

test("free sample, sitemap, RSS, and static social asset are published", () => {
  assert.equal(existsSync("out/assets/strategy-preregistration-starter.md"), true);
  assert.equal(existsSync("out/assets/regimemoe-social-card.svg"), true);
  assert.equal(existsSync("out/assets/regimemoe-social-card.png"), true);
  const home = read("/index.html");
  assert.match(home, new RegExp(`<meta property="og:image" content="${base}/assets/regimemoe-social-card\\.png">`));
  assert.match(home, new RegExp(`<meta name="twitter:image" content="${base}/assets/regimemoe-social-card\\.png">`));
  assert.match(read("/resources/strategy-preregistration-starter/index.html"), /Download Markdown/);
  const sitemap = read("/sitemap.xml");
  for (const route of ["/start-here/", "/tools/transaction-cost-drag/", "/tools/backtest-readiness/", "/research/regimemoe/"]) assert.match(sitemap, new RegExp(`${base}${route}`));
  const rss = read("/rss.xml");
  assert.match(rss, /<title>Vertico Research<\/title>/);
  assert.match(rss, /what-is-a-regime-aware-mixture-of-experts/);
});

test("mobile navigation remains available without JavaScript", () => {
  const home = read("/index.html");
  const css = read("/assets/site.css");
  assert.match(home, /id="mobile-navigation" class="mobile-nav" aria-label="Mobile navigation" data-open="false"/);
  assert.match(home, /<script>document\.documentElement\.classList\.add\('js'\)<\/script>/);
  assert.match(home, /<noscript><style>@media\(max-width:900px\)\{\.mobile-nav\{display:block!important\}\}<\/style>/);
  assert.match(css, /\.mobile-toggle\{display:none\}\.mobile-nav\{display:block\}/);
  assert.match(css, /\.js \.mobile-nav\{display:none\}/);
  assert.match(css, /@media\(min-width:901px\)\{\.mobile-nav\[data-open="true"\]\{display:none\}\}/);
  assert.match(read("/assets/site.js"), /document\.documentElement\.classList\.add\('js'\)/);
});
