# DevCheap

[![GitHub License](https://img.shields.io/github/license/hasitpbhatt/devcheap)](LICENSE)
[![GitHub last commit](https://img.shields.io/github/last-commit/hasitpbhatt/devcheap)](https://github.com/hasitpbhatt/devcheap/commits/main)
[![Deployed](https://img.shields.io/badge/Cloudflare%20Pages-Deployed-brightgreen)](https://devcheap.click)

Curated developer deals, promos, and free tiers for cloud, databases, APIs, AI & LLM, and dev tools — **383 cataloged entries**, including **367 active deals**, across **24 categories**. Six **Top Picks** (hand-curated, affiliate-supported) sit above the full grid. Catalog math: active = **46 featured** (homepage shortlist) + **321 archived** (still active, not shortlisted); the other **16** entries are retired, paused, or unverified and keep their detail pages for history. See [How verification works](https://devcheap.click/how-verification-works/) for the full definitions.

The site is built and operated under a documented 6-month strategy with a 5-person committee model (Mitchell / Dharmesh / Lenny / Bret / Sahil). For the strategic frame, decision criteria, and the editorial voice rules, see:

- **[`STRATEGY.md`](STRATEGY.md)** — why we build what we build, who owns what, the 6-month plan of record
- **[`VOICE.md`](VOICE.md)** — the Sahil Bloom persona system used for AI-generated use-case pages and pillar articles
- **[`AGENTS.md`](AGENTS.md)** — operational sync instructions for AI agents and contributors

---

## Site

Visit the live site: **[https://devcheap.click](https://devcheap.click)**

- RSS feed: [feed.xml](https://devcheap.click/feed.xml)

---

## Project Structure

```
devcheap/
├── .github/workflows/   # CI/deploy pipelines (Cloudflare Pages)
├── css/                 # Stylesheets (light/dark theme)
├── data/
│   ├── deals.jsonl      # Deal database (JSONL format, 383 lines)
│   └── deals.json       # Same data as a plain JSON array (auto-generated via build.js — do not hand-edit)
├── functions/api/       # Cloudflare Functions (email subscribe)
├── js/                  # Search, category filter, affiliate tracking
├── scripts/             # Utility scripts (feed generation, data entry)
├── tests/               # Vitest: schema validation, UI, HTML, a11y
├── AGENTS.md            # Agent sync instructions (auto-aware bots)
├── CNAME                # Custom domain (devcheap.click)
├── _redirects           # 301s from retired deal slugs to their canonical deal (hand-maintained)
├── CONTRIBUTING.md      # Contribution guide
├── README.md            # This file
├── index.html           # Main page
├── feed.xml             # RSS feed (auto-generated from deals.jsonl via scripts/generate-feed.js)
├── category/             # Category SEO landing pages (auto-generated via build.js — do not hand-edit)
├── sitemap.xml          # Sitemap (auto-generated from deals.jsonl via scripts/build.js — do not hand-edit)
└── package.json         # Scripts: validate, test, lint
```

---

## Categories

| Category | Active deals |
|---|---|
| AI & LLM | 59 |
| Developer Tools | 55 |
| Database | 43 |
| Hosting & Cloud | 37 |
| Monitoring | 19 |
| Open Source Programs | 16 |
| GPU Compute | 15 |
| Auth | 14 |
| APIs & Search | 13 |
| APIs & Email | 13 |
| Students & Education | 12 |
| Web Analytics | 9 |
| APIs & Payments | 9 |
| Self-Hosted Tools | 9 |
| Security | 8 |
| Design & Collaboration | 7 |
| Productivity | 6 |
| CI/CD | 5 |
| Storage & Cloud | 4 |
| Startup Perks | 4 |
| Testing & QA | 3 |
| Media & Images | 3 |
| Customer Support | 3 |
| Sales & Marketing | 1 |

---

## Filters

The site offers filter chips below the category buttons:

| Chip | Behaviour | Group |
|---|---|---|
Chips are grouped by what kind of filter they are: **Editorial** (Recommended, Spotlight), **Time** (Expiring Soon, No Expiry), **Offer mechanics** (Coupons, No code needed), and **Price model** (Free, Trial, Paid, Lifetime).

| Chip | Behaviour | Group |
|---|---|---|
| **Recommended** | Shows only deals tagged `recommended`. Independent toggle — combinable with any other filter. | Editorial |
| **Spotlight** | Shows only deals tagged `spotlight`. Independent toggle — combinable with any other filter. | Editorial |
| **Expiring Soon** | Deals with an `expires` date within the next 30 days. Mutually exclusive with No Expiry. | Time |
| **No Expiry** | Deals with no `expires` field. Mutually exclusive with Expiring Soon. | Time |
| **Coupons** | Shows only deals with a copyable coupon code (excludes automatic/link codes). Independent toggle — combinable with any other filter. | Offer mechanics |
| **No code needed** | Shows only deals whose discount applies automatically via the offer link (the `Automatic (Link)` code value). Independent toggle. | Offer mechanics |
| **Free** | Shows only deals with `pricing: free`. Mutually exclusive with Trial, Paid, and Lifetime. | Price model |
| **Trial** | Shows only deals with `pricing: trial`. Mutually exclusive with Free, Paid, and Lifetime. | Price model |
| **Paid** | Shows only deals with `pricing: paid`. Mutually exclusive with Free, Trial, and Lifetime. | Price model |
| **Lifetime** | Shows only deals with `pricing: lifetime`. Mutually exclusive with Free, Trial, and Paid. | Price model |

Category buttons for categories present in `data/deals.jsonl` but not hardcoded in `index.html` are generated dynamically on page load. Deals tagged `recommended` show a star badge and deals tagged `spotlight` show a sparkle badge on their card. Every deal also shows a pricing badge (`Free`, `Trial`, `Paid`, or `Lifetime`).

All filter state is persisted in URL query parameters (e.g. `?recommended=1&free=1`).

---

## Top Picks

Above the full deals grid, the homepage renders a 6-card **Top Picks for Developers** strip. The selection is computed at build time by `scripts/build.js`:

1. The `minimax-week` deal is pinned to slot 1 while its `expires` date is in the future.
2. Remaining slots are filled with active, high-rated affiliate deals (sorted by `rating` desc).
3. If fewer than 6 affiliate deals qualify, the strip is topped up with the highest-rated non-affiliate deals.
4. The strip is capped at 6 cards.

Affiliated Top Picks render with a gradient accent on the left edge; non-affiliated picks render with a single-color accent. Click events are tracked with `link_type: 'top_picks_claim'` so you can measure Top Picks CTR vs. the full grid.

---

## Deal data & eligibility

`data/deals.jsonl` is the source of truth — one JSON object per line — and it is the published dataset: `js/search.js` fetches it directly, and `_headers` serves it with permissive CORS so anyone can build on it. `npm run build` also emits the same array as `data/deals.json` for consumers that would rather not parse JSONL.

Beyond the catalog fields, each deal may carry a structured eligibility block. Typed requirements stay filterable, while `summary` gives readers a concise access warning; every claim remains traceable to a source.

| Field | Meaning |
|---|---|
| `offer_type` | `credits` \| `directory` \| `free_plan` \| `allocation` \| `membership` \| `stepped_discount` \| `discount` \| `spend_match`. A `discount` is a percentage off; `credits` is a balance; `directory` links to separately governed programs. |
| `value` | `{ headline, usd, unit }` — the headline shown on the card, plus a nullable machine-readable amount. A null `usd` must carry a null `unit`. |
| `eligibility` | `audience[]`, `stage_max`, `funding_max_usd`, `company_age_max_years`, `employees_max`, `incorporation_required`, `referral_required`, `partner_code_required`, `geo_allow[]`, `geo_exclude[]`, `new_customers_only`, `company_email_required`, `card_required`, `requirements[]`, `summary` |
| `terms` | `expiry_days`, `activation_window_days`, `stackable`, `post_credit_billing`, `renewable`, `trial`, `plan`, `quota_scope`, `overage`, `payment`, `application_review`, `data_use`, `renewal`, `support`, `distribution` |
| `gates` | `card`, `phone`, `kyc`, `oauth`, `captcha` (each `true`/`false`/`null`) and `ease_score` (0–100) |
| `verification` | `verified_at` (ISO date), `source_url` (the page where the offer is stated), optional `additional_source_url`, `verified_by` |
| `claim` | `url` plus `method`: `link` \| `coupon` \| `form` \| `application` \| `self-serve` \| `none` |
| `status` | `active` \| `unverified` \| `paused` \| `retired` |
| `disclosure` | `editorial` \| `affiliate` — must agree with `has_affiliate` |

Two rules matter more than the rest:

1. **A gate you have not established stays `null`, never `false`.** Card, phone, and KYC badges render only for a known value, so the absence of a "No credit card" chip is never read as a promise.
2. **A gate you know is `true` is published anyway.** Rows with a verified card requirement get a "Card required" badge instead of being quietly omitted. Conditional requirements belong in `eligibility.requirements` or `terms.payment`, not in a blanket gate.

`status: "retired"` is how a dead offer is handled. The deal keeps its detail page, its `/r/` redirect, its `/alternatives/` page, and its sitemap entries — that URL has SEO value and inbound links — but it drops out of every browse list (homepage grid, archive page, Top Picks, related deals), and its claim button is replaced with a non-clickable "No longer available". Retiring a deal is therefore *not* the same as deleting it, and the build does not prune its directories.

### Catalog definitions (the counts must always reconcile)

Every count on the site — hero stats, `llms.txt`, the archive page, this README — comes from one partition of the catalog, implemented as `catalogCounts()` in `scripts/build.js` and mirrored in `js/search.js` and `scripts/generate-llmstxt.js`:

- **Active** — `status: "active"` (or unset) and not past `expires`. Claimable now.
- **Featured** — the homepage shortlist: active, not program-only (`requiresProgram`), and rated ≥ 8.0 or affiliate. This is the default grid.
- **Archived** — active but not featured (rated below 8.0, or program-gated). Still claimable; listed on `/archive.html` and via "Show all active deals (featured + archived)".
- **Not-live** — retired, paused, unverified, or expired. Detail pages stay for history; not listed as live.

`Active = Featured + Archived` and `Cataloged = Active + Not-live`. If you change one implementation, change all three and re-run the build.

Cards and detail pages separate the three actions that used to blur together: **Go to offer ↗** (external, new tab; you finish signup on the provider's site), **Copy code** (only when a coupon code exists — automatic deals show a plain "No code needed" note instead of a disabled button), and **View details**. Every card also shows the deal's **1–10 rating** (see `/rating-rubric/`) and an **Affiliate** badge when the outbound link is an affiliate link; detail pages show a "Last verified" row (dated where recorded, never invented) and a **Report an issue** form wired to `/api/report-deal`.

---

## Local Development

```bash
git clone https://github.com/hasitpbhatt/devcheap.git
cd devcheap
npm install
npm run validate:jsonl   # validate deal syntax
npm test                 # run test suite
```

Serve with `python -m http.server 8000` or VS Code Live Server.

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Quick checklist:

1. Add/update deal in `data/deals.jsonl`
2. `npm run validate:jsonl && npm test`
3. `npm run build` (regenerates pages, data mirrors, sitemap, LLM summary, and `feed.xml`)
4. `node scripts/generate-feed.js` (optional standalone RSS regeneration)
5. Update README deal count + category table if counts changed
6. Commit and push

---

## License

MIT — see [LICENSE](LICENSE).

**Maintainer:** [@hasitpbhatt](https://github.com/hasitpbhatt)
