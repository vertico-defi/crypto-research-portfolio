import test from "node:test";
import assert from "node:assert/strict";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { newsletterErrorMessage, newsletterMarkup, newsletterState, newsletterStatus, newsletterSuccessMessage, newsletterView } from "../lib/newsletter.mjs";

const endpoint = "https://newsletter.example/subscribe";

test("newsletter activation requires NEWSLETTER_LIVE=true and a valid hosted endpoint", () => {
  const cases = [
    { name: "live false without endpoint", live: "false", endpoint: null, expected: false },
    { name: "live false with endpoint", live: "false", endpoint, expected: false },
    { name: "live true without endpoint", live: "true", endpoint: null, expected: false },
    { name: "live true with endpoint", live: "true", endpoint, expected: true },
  ];
  for (const item of cases) {
    const state = newsletterState(item);
    const markup = newsletterMarkup({ state, escape: value => value, successHref: "/success/", errorHref: "/error/", privacyHref: "/privacy/" });
    assert.equal(state.live, item.expected, item.name);
    assert.equal(state.disabled, !item.expected, item.name);
    assert.equal(state.action, item.expected ? endpoint : null, item.name);
    assert.equal(state.method, item.expected ? "post" : null, item.name);
    assert.match(markup, new RegExp(newsletterStatus(state)), item.name);
    assert.match(markup, item.expected ? /aria-disabled="false"/ : /disabled aria-disabled="true"/, item.name);
    assert.match(markup, item.expected ? /action="https:\/\/newsletter\.example\/subscribe" method="post"/ : /<form aria-describedby/, item.name);
  }
});

test("newsletter rejects unsafe endpoints and does not expose configured secrets in default output", () => {
  assert.equal(newsletterState({ live: "true", endpoint: "http://newsletter.example/subscribe" }).live, false);
  for (const unsafeEndpoint of ["https://token@provider.example/subscribe", "https://user:password@provider.example/subscribe"]) {
    const state = newsletterState({ live: "true", endpoint: unsafeEndpoint });
    const markup = newsletterMarkup({ state, escape: value => value, successHref: "/success/", errorHref: "/error/", privacyHref: "/privacy/" });
    assert.equal(state.live, false, unsafeEndpoint);
    assert.equal(state.action, null, unsafeEndpoint);
    assert.doesNotMatch(markup, /action="https?:\/\//, unsafeEndpoint);
    assert.doesNotMatch(markup, /token@|user:password@/, unsafeEndpoint);
  }
  const pages = ["out/index.html", "out/newsletter/index.html", "out/products/index.html", "out/products/audit-first-toolkit/index.html", "out/products/from-backtest-to-evidence/index.html"];
  for (const page of pages) {
    const html = readFileSync(page, "utf8");
    assert.match(html, /Newsletter signup is not active/);
    assert.doesNotMatch(html, /NEWSLETTER_LIVE=(?:true|false)/);
  }
  const newsletter = readFileSync("out/newsletter/index.html", "utf8");
  assert.match(newsletter, /disabled aria-disabled="true"/);
  assert.doesNotMatch(newsletter, /action="https?:\/\//);
  assert.doesNotMatch(newsletter, /api[_-]?key|secret|token/i);
  assert.match(readFileSync("out/newsletter/success/index.html", "utf8"), /No subscription confirmation is available/);
  assert.match(readFileSync("out/newsletter/error/index.html", "utf8"), /Return to the newsletter page for current availability/);
});

test("newsletter view renders every page from one resolved live predicate", () => {
  const cases = [
    { name: "live false without endpoint", live: "false", endpoint: null, expected: false },
    { name: "live false with endpoint", live: "false", endpoint, expected: false },
    { name: "live true without endpoint", live: "true", endpoint: null, expected: false },
    { name: "live true with HTTP endpoint", live: "true", endpoint: "http://newsletter.example/subscribe", expected: false },
    { name: "live true with credential endpoint", live: "true", endpoint: "https://token@newsletter.example/subscribe", expected: false },
    { name: "live true with HTTPS endpoint", live: "true", endpoint, expected: true },
  ];
  for (const item of cases) {
    const state = newsletterState(item);
    const view = newsletterView(state);
    const newsletter = newsletterMarkup({ state, view, escape: value => value, successHref: "/success/", errorHref: "/error/", privacyHref: "/privacy/" });
    assert.equal(state.live, item.expected, item.name);
    assert.equal(view.buildSummary, item.expected, item.name);
    assert.equal(view.status, newsletterStatus(state), item.name);
    assert.equal(view.successMessage, newsletterSuccessMessage(state), item.name);
    assert.equal(view.errorMessage, newsletterErrorMessage(state), item.name);
    assert.match(view.cta, item.expected ? /Newsletter signup is available/ : /Newsletter signup is not active/, item.name);
    assert.match(newsletter, new RegExp(view.status), item.name);
    if (item.expected) {
      assert.match(newsletter, new RegExp(`action="${endpoint}" method="post"`), item.name);
      assert.match(newsletter, /<input[^>]*aria-disabled="false"/, item.name);
      assert.match(newsletter, /<button[^>]*aria-disabled="false"/, item.name);
    } else {
      assert.doesNotMatch(newsletter, /action="https?:\/\//, item.name);
      assert.match(newsletter, /<input[^>]*disabled aria-disabled="true"/, item.name);
      assert.match(newsletter, /<button[^>]*disabled aria-disabled="true"/, item.name);
    }
  }
});

test("each configured state is rendered consistently across every newsletter surface", () => {
  const cases = [
    { name: "live false without endpoint", live: "false", endpoint: null, expected: false },
    { name: "live false with HTTPS endpoint", live: "false", endpoint, expected: false },
    { name: "live true without endpoint", live: "true", endpoint: null, expected: false },
    { name: "live true with HTTP endpoint", live: "true", endpoint: "http://newsletter.example/subscribe", expected: false },
    { name: "live true with credential endpoint", live: "true", endpoint: "https://token@newsletter.example/subscribe", expected: false },
    { name: "live true with HTTPS endpoint", live: "true", endpoint, expected: true },
  ];
  const root = process.cwd();
  for (const item of cases) {
    const fixture = mkdtempSync(path.join(tmpdir(), "newsletter-build-"));
    try {
      for (const directory of ["lib", "public", "scripts"]) cpSync(path.join(root, directory), path.join(fixture, directory), { recursive: true });
      const configPath = path.join(fixture, "public/data/newsletter-config.json");
      const config = JSON.parse(readFileSync(configPath, "utf8"));
      config.hosted_form_endpoint = item.endpoint;
      writeFileSync(configPath, `${JSON.stringify(config, null, 2)}\n`);
      const build = spawnSync(process.execPath, ["scripts/build-static-site.mjs"], { cwd: fixture, env: { ...process.env, NEWSLETTER_LIVE: item.live }, encoding: "utf8" });
      assert.equal(build.status, 0, `${item.name}: ${build.stderr}`);
      assert.equal(newsletterView(newsletterState(item)).buildSummary, item.expected, `${item.name}: build summary`);
      const pages = {
        homepage: readFileSync(path.join(fixture, "out/index.html"), "utf8"),
        newsletter: readFileSync(path.join(fixture, "out/newsletter/index.html"), "utf8"),
        product: readFileSync(path.join(fixture, "out/products/index.html"), "utf8"),
        success: readFileSync(path.join(fixture, "out/newsletter/success/index.html"), "utf8"),
        error: readFileSync(path.join(fixture, "out/newsletter/error/index.html"), "utf8"),
      };
      const productPages = [pages.product, readFileSync(path.join(fixture, "out/products/audit-first-toolkit/index.html"), "utf8"), readFileSync(path.join(fixture, "out/products/from-backtest-to-evidence/index.html"), "utf8")];
      if (item.expected) {
        assert.match(pages.homepage, /Newsletter signup is active\./, item.name);
        assert.match(pages.newsletter, /Newsletter signup is available\./, item.name);
        for (const productPage of productPages) assert.match(productPage, /Newsletter signup is available/, item.name);
        assert.match(pages.newsletter, new RegExp(`action="${endpoint}" method="post"`), item.name);
        assert.match(pages.newsletter, /<input[^>]*aria-disabled="false"/, item.name);
        assert.match(pages.newsletter, /<button[^>]*aria-disabled="false"/, item.name);
        assert.match(pages.success, /Your subscription request was sent to the newsletter provider\. Check your inbox and complete the double-opt-in confirmation\. You are not subscribed until you confirm\./, item.name);
        assert.match(pages.error, /The newsletter provider could not confirm that the subscription request was completed\. Please return to the newsletter page and try again\./, item.name);
      } else {
        for (const page of Object.values(pages)) assert.match(page, /Newsletter signup is not active/, item.name);
        for (const productPage of productPages) assert.match(productPage, /Newsletter signup is not active/, item.name);
        assert.doesNotMatch(pages.newsletter, /action="https?:\/\//, item.name);
        assert.doesNotMatch(pages.newsletter, /<form[^>]*method=/, item.name);
        assert.match(pages.newsletter, /<input[^>]*disabled aria-disabled="true"/, item.name);
        assert.match(pages.newsletter, /<button[^>]*disabled aria-disabled="true"/, item.name);
        assert.match(pages.success, /No subscription confirmation is available/, item.name);
        assert.match(pages.error, /Return to the newsletter page for current availability/, item.name);
      }
      for (const page of Object.values(pages)) assert.doesNotMatch(page, /NEWSLETTER_LIVE=(?:true|false)/, item.name);
    } finally {
      rmSync(fixture, { recursive: true, force: true });
    }
  }
});
