import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = route => readFileSync(`out${route}`, "utf8");
const canonicalBase = "https://vertico-defi.github.io/crypto-research-portfolio";

test("prelaunch starter resource and interest CTA remain static and non-commercial", () => {
  const starter = read("/resources/backtest-audit-starter/index.html");
  const toolkit = read("/products/audit-first-toolkit/index.html");
  const products = read("/products/index.html");
  const interest = "mailto:vertico.defi@gmail.com?subject=Audit-First%20Toolkit%20Launch";

  assert.match(starter, /<h1>Backtest Audit Starter Checklist<\/h1>/);
  for (const check of ["Causal features", "Chronological splitting", "Fees, spread, slippage, and funding", "Temporal leakage", "Repeated model selection", "Timestamp ordering", "Missing and quarantined data", "Reproducibility", "Model freeze", "Independent validation"]) assert.match(starter, new RegExp(check));
  for (const page of [starter, toolkit, products]) {
    assert.ok(page.includes(`href="${interest}"`));
    assert.doesNotMatch(page, /<form\b|\baction="/i);
    const actionUrls = [...page.matchAll(/(?:href|action)="([^"]+)"/g)].map(match => match[1]);
    assert.equal(actionUrls.some(url => /stripe|checkout|btcpay|coinbase|wallet/i.test(url)), false);
  }
  assert.match(toolkit, /PRODUCT READY · SALES NOT YET OPEN · VERSION 1\.0 · EUR 29 PLANNED/);
  assert.match(toolkit, /It is only an expression of interest, does not reserve a product, and creates no payment obligation/);
  assert.doesNotMatch(toolkit, /buy now|add to cart|preorder now|pay now/i);
});

test("public research articles, metadata, sitemap, and RSS cover the prelaunch routes", () => {
  const articleRoutes = [
    "what-is-a-mixture-of-experts",
    "why-cash-can-be-an-expert",
    "temporal-leakage",
    "two-clean-runs",
    "accuracy-is-not-profitability",
  ];
  for (const slug of articleRoutes) {
    const html = read(`/insights/${slug}/index.html`);
    assert.match(html, /<meta name="description" content="[^"]+">/);
    assert.match(html, /<meta property="og:title" content="[^"]+">/);
    assert.match(html, /<meta property="og:description" content="[^"]+">/);
    assert.match(html, /<script type="application\/ld\+json">/);
    assert.ok((html.match(/<h2>/g) || []).length >= 3, `${slug} should contain substantive sections`);
    assert.doesNotMatch(html, /validated Regime MoE profitability|profitably validated|guaranteed returns/i);
  }
  for (const route of ["/thesis/", "/architecture/", "/research-log/", "/resources/backtest-audit-starter/", "/products/audit-first-toolkit/"]) {
    const html = read(`${route}index.html`);
    assert.match(html, new RegExp(`<link rel="canonical" href="${canonicalBase}${route}">`));
    assert.match(html, /<meta property="og:description" content="[^"]+">/);
  }
  const sitemap = read("/sitemap.xml");
  const rss = read("/rss.xml");
  for (const route of ["/research-log/", "/resources/backtest-audit-starter/", "/products/audit-first-toolkit/"]) assert.match(sitemap, new RegExp(`${canonicalBase}${route}`));
  assert.match(rss, /^<\?xml version="1\.0" encoding="UTF-8"\?>\n<rss version="2\.0"><channel>/);
  assert.match(rss, /<title>Vertico Research<\/title>/);
  for (const slug of articleRoutes) assert.match(rss, new RegExp(`${canonicalBase}/insights/${slug}/`));
  assert.match(read("/insights/index.html"), /Subscribe via RSS/);
});
