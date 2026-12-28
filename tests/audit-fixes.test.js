import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// Regression suite for the Norman audit fixes: encoding, catalog math,
// explicit CTAs, visible ratings, eligibility honesty, and trust surfaces.
// Catalog definitions here must mirror catalogCounts() in scripts/build.js:
//   Active = Featured + Archived; Cataloged = Active + Not-live.

const ROOT = path.resolve('.');
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf-8');

const deals = read('data/deals.jsonl').split('\n').filter(Boolean).map(l => JSON.parse(l));
const isLive = (d) => (!d.status || d.status === 'active')
  && (!d.expires || new Date(d.expires).getTime() >= Date.now());
const isFeatured = (d) => isLive(d) && !d.requiresProgram
  && (d.has_affiliate || (typeof d.rating === 'number' ? d.rating : 0) >= 8.0);
const counts = {
  total: deals.length,
  active: deals.filter(isLive).length,
  featured: deals.filter(isFeatured).length,
  notLive: deals.length - deals.filter(isLive).length,
};
counts.archived = counts.active - counts.featured;

const MOJIBAKE = /â€|â€”|â€“|â€™|â€œ|â€|Ã©|Ã¨|�/;

describe('encoding (mojibake guard)', () => {
  it('no mojibake or replacement characters in data, generated pages, or templates', () => {
    const files = [
      'data/deals.jsonl', 'data/deals.json', 'llms.txt', 'index.html', 'archive.html',
      'disclosure/index.html', 'how-verification-works/index.html',
    ];
    for (const f of fs.readdirSync(path.join(ROOT, 'templates'))) {
      if (f.endsWith('.html')) files.push(`templates/${f}`);
    }
    for (const id of fs.readdirSync(path.join(ROOT, 'deals'))) {
      files.push(`deals/${id}/index.html`);
    }
    const offenders = [];
    for (const rel of files) {
      const text = read(rel);
      if (MOJIBAKE.test(text)) offenders.push(rel);
    }
    expect(offenders, `mojibake found in: ${offenders.slice(0, 5).join(', ')}`).toEqual([]);
  });

  it('homepage, detail template, and a sample detail page declare UTF-8 first', () => {
    for (const rel of ['index.html', 'templates/deal-detail.html', 'deals/linode/index.html']) {
      const head = read(rel).slice(0, 600);
      expect(head, `${rel} missing utf-8 meta`).toContain('<meta charset="utf-8">');
    }
  });
});

describe('catalog math (one definition, everywhere)', () => {
  it('buckets partition the catalog exactly', () => {
    expect(counts.featured + counts.archived).toBe(counts.active);
    expect(counts.active + counts.notLive).toBe(counts.total);
  });

  it('llms.txt publishes the same featured/archived/active/total numbers', () => {
    const llms = read('llms.txt');
    expect(llms).toContain(`Featured shortlist (homepage default grid; rating ≥ 8.0 or affiliate, excluding program-only deals): **${counts.featured}**`);
    expect(llms).toContain(`Archived deals (active but not shortlisted — still claimable): **${counts.archived}**`);
    expect(llms).toContain(`Active deals (status active, not expired): **${counts.active}**`);
    expect(llms).toContain(`Cataloged deals total (= featured + archived + not-live): **${counts.total}**`);
    expect(llms).not.toContain('Expired & Lower-Rated Deals');
  });

  it('archive page explains the definitions and excludes retired deals', () => {
    const archive = read('archive.html');
    expect(archive).toContain(`${counts.archived} archived deal`);
    expect(archive).toContain(`${counts.active} active`);
    expect(archive).toContain(`${counts.featured} featured`);
    expect(archive).toContain('/how-verification-works/');
    // Retired deals keep detail pages but are not browseable archive cards.
    expect(archive).not.toContain('href="deals/baseten/"');
    expect(fs.existsSync(path.join(ROOT, 'deals/baseten/index.html'))).toBe(true);
  });

  it('homepage defines the buckets next to the counts', () => {
    const index = read('index.html');
    expect(index).toContain('Affiliate partners');
    expect(index).toContain('Show all active deals (featured + archived)');
    expect(index).toMatch(new RegExp(`<span id="catalog-archived">${counts.archived}</span>`));
    expect(index).toMatch(new RegExp(`<span id="catalog-featured">${counts.featured}</span>`));
  });

  it('merged categories no longer appear as deal categories', () => {
    const cats = new Set(deals.map(d => d.category));
    expect(cats.has('AI')).toBe(false);
    expect(cats.has('Domains & Hosting')).toBe(false);
    expect(cats.has('AI & LLM')).toBe(true);
    expect(cats.has('Hosting & Cloud')).toBe(true);
  });
});

describe('explicit CTAs and visible ratings', () => {
  it('Linode detail page: rating, Go to offer, copy-with-code, verified row, report form', () => {
    const html = read('deals/linode/index.html');
    expect(html).toContain('7.4/10');
    expect(html).toContain('Go to offer');
    expect(html).toContain('Copy coupon (LINODE100)');
    expect(html).toContain('Last verified');
    expect(html).toContain('id="report-deal-form"');
    expect(html).toContain('id="claim-feedback"');
    expect(html).not.toContain('Claim Deal');
    expect(html).not.toContain('Automatic (Link)');
  });

  it('Cloudflare detail page: no-code-needed wording, honest card gate', () => {
    const html = read('deals/cloudflare/index.html');
    expect(html).toContain('8.1/10');
    expect(html).toContain('No code needed');
    expect(html).toContain('Card requirement not confirmed');
    expect(html).not.toContain('No credit card required for the free tier');
    expect(html).not.toContain('Claim Deal');
  });

  it('retired deal page keeps its page with a non-claimable CTA', () => {
    const html = read('deals/baseten/index.html');
    expect(html).toContain('No longer available');
    expect(html).toContain('Retired');
  });

  it('homepage cards use Go to offer / View details / No code needed language', () => {
    const index = read('index.html');
    expect(index).not.toContain('>Claim Deal<');
    expect(index).toContain('Go to offer');
    expect(index).toContain('View details');
    expect(index).toContain('No code needed');
    expect(index).toContain('how-verification-works');
    expect(index).toContain('id="cta-feedback"');
    expect(index).toContain('id="newsletter-status"');
  });
});

describe('trust surfaces', () => {
  it('how-verification-works page exists with the defined counts', () => {
    const html = read('how-verification-works/index.html');
    expect(html).toContain(`<strong>${counts.active}</strong>`);
    expect(html).toContain(`<strong>${counts.archived}</strong>`);
    expect(html).toContain('hi@devcheap.page');
    expect(html).toContain('/disclosure/');
    expect(html).toContain('/rating-rubric/');
  });

  it('affiliate deals are badged on the homepage pre-render', () => {
    const index = read('index.html');
    expect(index).toContain('deal-card-badge-affiliate');
    expect(index).toContain('deal-card-badge-rating');
  });
});
