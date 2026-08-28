# Current Site Audit

Audit date: 2026-08-28  
Baseline: `98e9e0506c9fab76f22d128d7c92c0e324a14c12`

## Rendered baseline

The baseline was built locally with all live flags disabled and captured at:

- `docs/design/screenshots/before-home-1440x1000.png`
- `docs/design/screenshots/before-home-1024x768.png`
- `docs/design/screenshots/before-home-768x1024.png`
- `docs/design/screenshots/before-home-390x844.png`

The active publication path is `scripts/build-static-site.mjs`, which directly
produces the GitHub Pages `out/` directory. The older Next-style source tree is
not part of the production build and is deliberately not migrated here.

## What the baseline does well

- Clear live-disabled boundaries and rigorous evidence checks.
- A small, stable static build with no server routes or customer-data capture.
- Public educational pages, a free resource, canonical URLs, RSS, sitemap, and
  basic keyboard focus treatment.
- Mobile content fits its container after prior status-wrapping repairs.

## What appears unfinished or amateur

- The homepage opens on a process statement, not a useful visitor outcome.
- A single dark surface, repeating cards, and default system type make every
  content type feel visually equivalent.
- Internal terms such as evidence states, capital gates, and operational
  limitations dominate the language before the reader understands the project.
- The navigation exposes too many peer destinations and does not establish a
  reading or conversion sequence.
- Product material is accurate but visually close to a status notice rather
  than a considered educational offering.
- The article hub does not distinguish cornerstone explanations from shorter
  notes, and discovery has little editorial hierarchy.

## Cognitive overload and clarity risks

- The visitor must infer why causal data, costs, reproducibility, and cash
  matter from separate routes.
- Audit language is appropriate for an evidence ledger, but it replaces human
  context when used as primary marketing copy.
- The core RegimeMoE idea is described but not visually explained.
- The free guide and toolkit are present but not framed as a simple learning
  journey: understand, audit, then follow the build.

## Proposed information architecture

Primary navigation:

1. Start Here — ten-minute guided introduction.
2. Learn — editorial article hub.
3. Research — plain-language overview, methodology, then evidence ledger.
4. Tools — client-side educational calculators and checklists.
5. Toolkit — the future paid learning product, clearly non-sale-ready.
6. About — researcher and project context.

The footer carries legal, RSS, repository, raw evidence, and supporting links.
Existing URLs are retained where practical; new routes add visitor-purpose
layers without removing the detailed evidence record.

## Proposed visual system

The redesign uses a premium editorial-fintech system: warm paper surfaces for
reading, deep ink for navigation and technical diagrams, blue for the router,
teal for interaction, amber for uncertainty, and coral only for warnings.
Strong serif editorial headings are paired with a locally available system
sans stack. Diagrams are original SVG/CSS elements, not fake market charts.

## Proposed conversion path

1. A useful hero teaches the research question and offers a clear next step.
2. Start Here and cornerstone articles establish technical credibility.
3. The free Backtest Audit Starter and interactive tools provide immediate
   practical value without collecting data.
4. The product preview explains the future toolkit without checkout or urgency.
5. The only optional launch notice remains a non-binding mailto link; no
   newsletter service, payment, analytics, or customer database is activated.
