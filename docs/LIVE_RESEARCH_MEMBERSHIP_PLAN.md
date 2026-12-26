# Live research membership plan

## Current public product

RegimeMoE Research Lab provides six named and documented strategy configurations, 18 seed-level paper portfolios, public finalized snapshots, and initial historical charts. It remains an educational, read-only research portfolio. All public payloads on Solana Devnet and the public archive are accessible without authentication. No price, sale, checkout or subscription is active.

## Proposed commercial tiers

| Tier | Planned service | Availability |
| --- | --- | --- |
| Explorer | Strategy methodology, current public paper positions, headline metrics, a convenient recent history view and blockchain audit links | Public showcase |
| Research | Longer historical analysis (for example 30 and 90 days), seed and architecture comparison, drawdown analytics, downloadable research summaries | Planned, subject to verified data availability |
| Research Pro | Extended history, deeper model diagnostics including expert weights and forecast probabilities if collected, additional verified model families and advanced research reports | Planned, subject to verified data availability |

The length of convenient history and advanced analytical features can differ between plans. Existing public chain observations cannot become exclusive. Do not represent planned benefits as available or rank model complexity as evidence of profitability. Pricing, entitlements, delivery and billing policies need product decisions.

## Technical architecture

Keep GitHub Pages as the public educational research showcase. GitHub Pages is not intended for hosting a primarily commercial SaaS or transaction site. Migrate the commercial member application to appropriate hosting with an authenticated service and private data storage. The existing public Devnet publisher and read-only interface remain operational throughout.

Use a separate, read-only export process for newly authorized derived metrics and extended history. Store protected research data outside the public chain, repository, static deployment, and browser bundle. Authenticate sessions and enforce subscription entitlements on every protected API request. Deliver only the permitted time window and model/diagnostic access. A browser-side visibility timer is not an entitlement check. Public data can be collected by any independent reader; monetize the analytical service, private new diagnostics, convenience, and reports. If a changed public publication policy is desired, explicitly authorize and document the new schema, delay and scope. Preserve the existing public record.

A billing provider such as Stripe can be integrated in test mode by implementing signed, idempotent subscription webhooks and handling payment, renewal, cancellation, refund, and access revocation. Do not use Devnet SOL for actual payment. Do not embed secrets in GitHub or browser code.

## Launch readiness

Confirm the actual service and data rights, hosting and billing terms, legal-provider identity, privacy notice, digital-service terms, withdrawal/cancellation requirements and tax/VAT treatment before enabling payment. Obtain appropriate regulatory classification before distributing paid actionable trading recommendations. The educational paper-trading context, data availability, fee assumptions, publication freshness, and absence of live capital must be clear. A disclaimer is not itself a regulatory assessment.

## References

- GitHub Pages usage limits: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Public Solana account access: https://solana.com/developers/docs/rpc/http/getaccountinfo
- Stripe subscription lifecycle: https://docs.stripe.com/billing/subscriptions/webhooks
- Existing repository commercial planning: [Payment architecture](PAYMENT_ARCHITECTURE.md)
