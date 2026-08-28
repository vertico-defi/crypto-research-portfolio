# Final Visual Acceptance

Date: 2026-08-28  
Branch: `editorial-commercial-redesign-v1`  
Comparison base: `main` at `98e9e0506c9fab76f22d128d7c92c0e324a14c12`

## Verdict

**ACCEPTED_FOR_MERGE**

The redesign is suitable to replace the current public presentation after the
two compatibility defects found in review were corrected. It is a credible
editorial research publication rather than a status dashboard, while keeping
the public evidence boundary and non-commercial state clear.

## Routes and Viewports Reviewed

The following rendered routes were reviewed at `1440x1000`, `1024x768`,
`768x1024`, and `390x844`:

- `/`
- `/start-here/`
- `/research/regimemoe/`
- `/research/methodology/`
- `/research/evidence/`
- `/architecture/`
- `/insights/what-is-a-regime-aware-mixture-of-experts/`
- `/tools/transaction-cost-drag/`
- `/tools/backtest-readiness/`
- `/products/`
- `/download/`
- `/resources/strategy-preregistration-starter/`

The 48 exact screenshots are in
`docs/design/screenshots/final-acceptance/`, named:

- `home-{1440x1000,1024x768,768x1024,390x844}.png`
- `start-here-{1440x1000,1024x768,768x1024,390x844}.png`
- `research-regimemoe-{1440x1000,1024x768,768x1024,390x844}.png`
- `research-methodology-{1440x1000,1024x768,768x1024,390x844}.png`
- `research-evidence-{1440x1000,1024x768,768x1024,390x844}.png`
- `architecture-{1440x1000,1024x768,768x1024,390x844}.png`
- `article-moe-{1440x1000,1024x768,768x1024,390x844}.png`
- `tool-cost-drag-{1440x1000,1024x768,768x1024,390x844}.png`
- `tool-readiness-{1440x1000,1024x768,768x1024,390x844}.png`
- `products-{1440x1000,1024x768,768x1024,390x844}.png`
- `download-{1440x1000,1024x768,768x1024,390x844}.png`
- `preregistration-{1440x1000,1024x768,768x1024,390x844}.png`

## Visual and Editorial Assessment

- The first screen explains the research question, why it matters, and two
  clear next actions. The router diagram supports the explanation on desktop
  without asserting performance.
- The editorial serif/sans hierarchy, warm reading surface, restrained dark
  technical panels, and original diagrams establish a deliberate AI-research
  publication identity. Repeated cards are limited to genuine collections.
- Start Here, the four cornerstone articles, the methodology pages, calculator,
  checklist, and preregistration sample all provide practical value without a
  purchase.
- Product presentation gives a concrete planned EUR 29 toolkit scope without a
  buy control, checkout, preorder, payment claim, or false urgency.
- Evidence is accessible as a secondary layer. Its current-status statement
  remains derived from the eligible public snapshot and makes no profitability
  or live-capital claim.

## Defects Found and Fixed

1. Social metadata referenced an SVG. All Open Graph and Twitter image fields
   now use the absolute production URL of a committed `1200x630` PNG, with
   dimensions and MIME metadata.
2. Mobile navigation initially depended on JavaScript. It now exposes all seven
   mobile links without JavaScript, then collapses only after the enhancement
   script initialises. Desktop hides the fallback nav.
3. The first fallback implementation exposed the open mobile list on desktop.
   Acceptance rendering caught this and scoped the desktop hide plus the
   JavaScript initial state before final capture.

## Mobile and Interaction Results

- All 48 render checks reported no horizontal overflow.
- At 390px, headings, CTAs, forms, diagrams, cards, article text, and footer
  content fit the viewport. The Menu control is visible and functional.
- With JavaScript disabled, the mobile navigation remains visible with seven
  usable links.
- Transaction Cost Drag Calculator: stressed inputs produced EUR 4,800 fee
  drag, EUR 2,400 spread/slippage drag, and a -EUR 6,000 illustrative net;
  zero capital produced finite zero values and no `NaN` or `Infinity`.
- Backtest Research Readiness: `0/10`, `6/10`, and `10/10` correctly produced
  Foundation incomplete, Development-ready, and Candidate-review-ready. The
  wording continues to reject certification or performance guarantees. Local
  print control and local Markdown export control are present.

## Commercial Journey

The non-live journey is coherent: homepage to article/tool to free guide or
template to toolkit preview. The active CTAs lead to useful routes or the
explicitly non-binding launch-interest mailto link. There are no dead forms,
disabled buy controls, newsletter submissions, payment URLs, or misleading
checkout paths.

## Remaining Limitations

- Store, payments, newsletter collection, and analytics remain deliberately
  disabled.
- Sales still require verified legal/provider details, fulfilment, and separate
  activation approval.
- RegimeMoE remains research in development; the site deliberately publishes no
  validated profitability, live-capital, or customer-trading claim.

## Validation

Post-fix validation includes the full test/build/static/publication suite,
structured-data parsing, mobile route checks, local interaction checks,
Lighthouse, npm audit, and a clean-worktree verification.

Final local Lighthouse scores: **Performance 100, Accessibility 95, Best
Practices 96, SEO 100**.
