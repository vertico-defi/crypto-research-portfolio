# Future Monetization Architecture

All commercial capability is inactive: `STORE_LIVE=false` and
`PAYMENTS_LIVE=false`. Product pages are informational only and must not be
connected directly to a payment provider.

## Future Provider-Neutral Flow

1. A published product record defines price, tax treatment, refund policy, and
   fulfilment eligibility.
2. A checkout adapter may later support card checkout, crypto checkout, or a
   manual fulfilment pilot.
3. A verified payment creates an entitlement and triggers digital fulfilment.
4. A receipt and fulfilment event are retained for reconciliation and refunds.

Before activation, obtain provider approval, merchant identity details,
invoicing and reconciliation procedures, refund handling, delivery controls,
Impressum, privacy policy, terms, withdrawal information, digital-download
consent, tax review, and cross-border VAT review. No provider credential,
wallet key, or checkout integration belongs in this repository until separately
authorized.
