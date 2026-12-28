import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.join(__dirname, '..');
const DEALS_PATH = path.join(ROOT_DIR, 'data', 'deals.jsonl');
const OUTPUT_PATH = path.join(ROOT_DIR, 'llms.txt');

async function main() {
  const raw = await fs.readFile(DEALS_PATH, 'utf-8');
  const deals = raw.split('\n').filter(Boolean).map(l => JSON.parse(l));

  const now = new Date();
  const isLiveDeal = (d) => (!d.status || d.status === 'active')
    && (!d.expires || new Date(d.expires) >= now);
  const liveDeals = deals.filter(isLiveDeal);

  // Recommendations and category examples are for live offers. The full
  // catalog, including retired history, remains available as raw data.
  const categoryMap = {};
  for (const d of liveDeals) {
    const cat = d.category || 'Uncategorized';
    if (!categoryMap[cat]) categoryMap[cat] = [];
    categoryMap[cat].push(d);
  }
  const categories = Object.keys(categoryMap).sort((a, b) => categoryMap[b].length - categoryMap[a].length);
  const totalDeals = deals.length;
  const activeDeals = liveDeals.length;
  // Catalog definitions — keep in sync with catalogCounts() in scripts/build.js
  // and isFeatured() in js/search.js. Active = Featured + Archived, and
  // Cataloged = Active + Not-live (retired / paused / unverified / expired).
  const isFeaturedDeal = (d) => isLiveDeal(d) && !d.requiresProgram
    && (d.has_affiliate || (typeof d.rating === 'number' ? d.rating : 0) >= 8.0);
  const featuredDeals = liveDeals.filter(isFeaturedDeal);
  const archivedDeals = liveDeals.filter(d => !isFeaturedDeal(d));
  const notLiveDeals = deals.length - activeDeals;
  const retiredCount = deals.filter(d => d.status === 'retired').length;
  const pausedCount = deals.filter(d => d.status === 'paused').length;
  const unverifiedCount = deals.filter(d => d.status === 'unverified').length;
  const topDeals = liveDeals.filter(d => d.rating >= 8.0).sort((a, b) => b.rating - a.rating);
  const expiredDeals = deals.filter(d => d.expires && new Date(d.expires) < now).length;
  const pricingTypes = {};
  for (const d of liveDeals) {
    pricingTypes[d.pricing] = (pricingTypes[d.pricing] || 0) + 1;
  }

  const lines = [];

  lines.push('# DevCheap — Developer Deals & Discounts');
  lines.push('');
  lines.push('> Curated deals, discounts, and free tiers for developers. Updated daily with verified listings across cloud, AI, DevOps, databases, and more.');
  lines.push('');
  lines.push(`DevCheap tracks **${activeDeals} active deals** across **${categories.length} categories** (**${totalDeals} cataloged entries**). Catalog math: active = **${featuredDeals.length} featured** (homepage shortlist) + **${archivedDeals.length} archived** (still active, not shortlisted); the remaining **${notLiveDeals}** cataloged entries are not live (retired, paused, or unverified) and keep their detail pages for history. Every deal is manually reviewed, rated (1-10), and categorized. Deals carry pricing, expiration dates where they apply, and coupon codes where the provider offers one (otherwise the discount applies via the offer link — no code needed).`);
  lines.push('');
  lines.push('## Featured');
  lines.push('- [Homepage — Browse All Deals](https://devcheap.click/): All active deals with filtering, search, and pagination');
  lines.push('- [Archive — Still-active deals below the featured shortlist](https://devcheap.click/archive.html): Active but not shortlisted on the homepage (lower-rated or program-gated); still claimable, check eligibility and expiry');
  lines.push('- [How verification works](https://devcheap.click/how-verification-works/): What "verified" means, catalog definitions (active / featured / archived / retired), and how to report a wrong deal');
  lines.push('- [Plain-JSON deal dataset](https://devcheap.click/data/deals.json): Same catalog as the JSONL above, as a plain JSON array');
  lines.push('- [Raw Deal Data (JSONL)](https://devcheap.click/data/deals.jsonl): Full dataset, including retired history, for programmatic consumption');

  lines.push('');
  const pricingLine = Object.entries(pricingTypes)
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
  lines.push(`## Quick Stats`);
  lines.push(`- Active deals (status active, not expired): **${activeDeals}**`);
  lines.push(`- Featured shortlist (homepage default grid; rating ≥ 8.0 or affiliate, excluding program-only deals): **${featuredDeals.length}**`);
  lines.push(`- Archived deals (active but not shortlisted — still claimable): **${archivedDeals.length}**`);
  lines.push(`- Not-live cataloged entries (retired: ${retiredCount}, paused: ${pausedCount}, unverified: ${unverifiedCount}): **${notLiveDeals}**`);
  lines.push(`- Cataloged deals total (= featured + archived + not-live): **${totalDeals}**`);
  lines.push(`- Categories (with active deals): **${categories.length}**`);
  lines.push(`- Top-rated active deals (≥ 8.0): **${topDeals.length}**`);
  lines.push(`- Catalog entries past their expires date (all already retired): **${expiredDeals}**`);
  lines.push(`- Active pricing: ${pricingLine}`);
  lines.push(`- Last updated: ${new Date().toISOString().split('T')[0]}`);

  lines.push('');
  lines.push('## Top Deals');
  for (const d of topDeals.slice(0, 15)) {
    const url = d.affiliate_url || d.url;
    const dealPage = `https://devcheap.click/deals/${d.id}/`;
    const desc = d.desc.length > 120 ? d.desc.slice(0, 120) + '…' : d.desc;
    const tag = `[rating: ${d.rating}] [${d.pricing}]`;
    const expires = d.expires ? `expires: ${d.expires}` : 'no expiry';
    const codeInfo = d.code && d.code !== 'Automatic (Link)' ? ` code: \`${d.code}\`` : '';
    lines.push(`- [${d.name}](${url}) — ${desc} ${tag} (${expires}${codeInfo}) — [Details](${dealPage})`);
  }

  lines.push('');
  lines.push('## Categories');
  for (const cat of categories) {
    const catDeals = categoryMap[cat];
    const count = catDeals.length;
    const byPricing = {};
    for (const d of catDeals) {
      byPricing[d.pricing] = (byPricing[d.pricing] || 0) + 1;
    }
    const pricingBreakdown = Object.entries(byPricing)
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}: ${v}`)
      .join(', ');
    const examples = catDeals.sort((a, b) => b.rating - a.rating).slice(0, 3);
    const exampleLines = examples.map(d => {
      const dp = `https://devcheap.click/deals/${d.id}/`;
      return `[${d.name}](${dp}) [rating: ${d.rating}, ${d.pricing}]`;
    }).join('; ');
    lines.push(`- **${cat}** (${count} deals, ${pricingBreakdown}) — ${exampleLines}`);
  }

  lines.push('');
  lines.push('## Alternatives');
  lines.push('Alternative picks for popular tools — each links to a curated page of verified alternatives in the same category:');
  const altSlugs = new Map();
  const usedAlt = new Set();
  for (const d of deals) {
    let s = String(d.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || d.id;
    if (usedAlt.has(s)) s = `${s}-${d.id}`;
    usedAlt.add(s);
    altSlugs.set(d.id, s);
  }
  const altDeals = liveDeals.filter(d => d.rating >= 8.0).sort((a, b) => b.rating - a.rating).slice(0, 25);
  for (const d of altDeals) {
    const slug = altSlugs.get(d.id);
    const altCount = liveDeals.filter(x => x.category === d.category && x.id !== d.id).length;
    lines.push(`- [${d.name} Alternatives](https://devcheap.click/alternatives/${slug}/): ${altCount} comparable ${d.category} deals with verified pricing`);
  }

  lines.push('');
  lines.push('## LLM Providers');
  lines.push('A directory of LLM, image, speech, and embedding API providers ranked by an Ease score (how fast you get an API key with just email), with free-tier value, rate limits, and signup gates. The hub is the centerpiece of DevCheap\'s LLM coverage.');
  try {
    const llmRaw = await fs.readFile(path.join(ROOT_DIR, 'data', 'llm-providers.json'), 'utf-8');
    const llm = JSON.parse(llmRaw);
    lines.push(`- [LLM Providers Directory](https://devcheap.click/llm-providers/): ${llm.length} providers ranked by Ease, with free-tier rate limits and gate analysis (card / phone / KYC / captcha)`);
    lines.push(`- [No-credit-card LLM APIs](https://devcheap.click/llm-providers/no-credit-card/): free tiers with no billing, just an email`);
    lines.push(`- [Image, speech & embedding APIs](https://devcheap.click/llm-providers/media-apis/): free media APIs ranked by Ease`);
    lines.push(`- [OpenRouter alternatives](https://devcheap.click/llm-providers/openrouter-alternatives/): 40+ LLM gateways with free tiers`);
    lines.push(`- [How to pick a free LLM API](https://devcheap.click/articles/how-to-pick-free-llm-api/): framework for choosing a free LLM API by Ease, rate limits, and gates`);
    lines.push(`- [Raw provider data (JSON)](https://devcheap.click/data/llm-providers.json): machine-readable dataset of all ${llm.length} providers for programmatic use`);
    const topLlm = llm.filter((p) => p.isLLM).sort((a, b) => b.ease - a.ease).slice(0, 10);
    for (const p of topLlm) {
      lines.push(`- [${p.name}](https://devcheap.click/llm-providers/) — Ease ${p.ease}, ${p.freeTier} [${p.gates.join(', ')}]`);
    }
  } catch {
    lines.push('- [LLM Providers Directory](https://devcheap.click/llm-providers/): ranked directory of free LLM / AI API providers');
  }
  lines.push('');

  lines.push('## How to Use This Site');
  lines.push('- **Browse**: Visit the [homepage](https://devcheap.click/) to see all active deals. Use category buttons and search to filter.');
  lines.push('- **Detail pages**: Each deal has a dedicated page at `https://devcheap.click/deals/{id}/` with full description, pricing, coupon code, and affiliate tracking.');
  lines.push('- **Coupon codes**: If a deal has a coupon code, it is shown on the detail page. Click "Copy code" and you will see a "Copied: CODE" confirmation.');
  lines.push('- **Affiliate links**: Some deals use affiliate links (marked with tracking_id) to support the site. These are always disclosed.');
  lines.push('- **Ratings**: Each deal is rated 1-10 (shown on every card and detail page; see the [rating rubric](https://devcheap.click/rating-rubric/)). Active deals rated ≥ 8.0 — plus affiliate deals — are in the homepage featured shortlist, unless they are program-only (startup/student/accelerator), which live under [startup programs](https://devcheap.click/startup-programs/). Other active deals are [archived](https://devcheap.click/archive.html) but still claimable. Retired deals keep their detail pages for history and are not claimable.');
  lines.push('- **Verification**: Detail pages show when terms were last checked and link the provider source where recorded. See [How verification works](https://devcheap.click/how-verification-works/) for what "verified" does and does not guarantee, and use the "Report an issue" form on any deal page to flag expired offers or wrong gates.');
  lines.push('- **RSS**: Subscribe to [feed.xml](https://devcheap.click/feed.xml) for deal updates.');
  lines.push('- **Data access**: Full dataset at [data/deals.jsonl](https://devcheap.click/data/deals.jsonl) (one JSON object per line).');
  lines.push('- **Affiliate disclosure**: Some links are affiliate links. See the [affiliate disclosure page](https://devcheap.click/disclosure/) for the full list of partners and editorial policy.');

  lines.push('');
  lines.push('## Content Negotiation');
  lines.push('- This site supports content negotiation via the `Accept` header.');
  lines.push('- Request `Accept: text/markdown` to receive a clean markdown version of any page.');
  lines.push('- The `Vary: Accept` header is set on all responses to ensure proper caching.');
  lines.push('- Structured data is available via JSON-LD in the HTML `<head>`.');

  lines.push('');
  lines.push('## About');
  lines.push('- **Site**: [devcheap.click](https://devcheap.click/)');
  lines.push('- **Deal count**: ' + activeDeals + ' active (' + featuredDeals.length + ' featured + ' + archivedDeals.length + ' archived); ' + notLiveDeals + ' not-live (retired: ' + retiredCount + ', paused: ' + pausedCount + ', unverified: ' + unverifiedCount + '); ' + totalDeals + ' cataloged total');
  lines.push('- **Categories**: ' + categories.length);
  lines.push('- **Content**: Deals are added and updated continuously. Each deal has a dedicated detail page with description, pricing, coupon code, and affiliate link.');
  lines.push('- **Pricing types**: ' + Object.keys(pricingTypes).sort().join(', '));

  const output = lines.join('\n') + '\n';
  await fs.writeFile(OUTPUT_PATH, output, 'utf-8');
  console.log(`✅ Generated llms.txt with ${totalDeals} deals across ${categories.length} categories.`);
}

main().catch(err => {
  console.error('❌ llms.txt generation failed:', err);
  process.exit(1);
});
