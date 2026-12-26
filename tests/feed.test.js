import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { JSDOM } from 'jsdom';

const ROOT = path.resolve('.');
const deals = fs.readFileSync(path.join(ROOT, 'data', 'deals.jsonl'), 'utf-8')
  .split('\n').filter(Boolean).map(line => JSON.parse(line));
const feed = fs.readFileSync(path.join(ROOT, 'feed.xml'), 'utf-8');
const document = new JSDOM(feed, { contentType: 'text/xml' }).window.document;
const now = new Date();
const liveDeals = deals.filter(d =>
  (!d.status || d.status === 'active')
  && (!d.expires || new Date(d.expires).getTime() >= now.getTime())
);

describe('RSS feed', () => {
  it('is valid XML and contains exactly the live offers', () => {
    expect(document.querySelector('parsererror')).toBeNull();
    const items = [...document.querySelectorAll('item')];
    expect(items).toHaveLength(liveDeals.length);
    const guids = items.map(item => item.querySelector('guid')?.textContent);
    expect(new Set(guids)).toEqual(new Set(liveDeals.map(d => d.id)));
  });

  it('includes channel metadata and a fresh build date', () => {
    const channel = document.querySelector('channel');
    expect(channel.querySelector('title')?.textContent).toBe('DevCheap — Verified Developer Deals');
    expect(channel.querySelector('link')?.textContent).toBe('https://devcheap.click/');
    expect(channel.querySelector('language')?.textContent).toBe('en-us');
    expect(feed).toContain('<atom:link href="https://devcheap.click/feed.xml" rel="self" type="application/rss+xml"/>');

    const lastBuildDate = new Date(channel.querySelector('lastBuildDate')?.textContent);
    expect(Number.isNaN(lastBuildDate.getTime())).toBe(false);
    expect(lastBuildDate.getTime()).toBeLessThanOrEqual(now.getTime() + 1000);
    expect(now.getTime() - lastBuildDate.getTime()).toBeLessThan(24 * 60 * 60 * 1000);
  });

  it('includes complete metadata and valid dates for every live offer', () => {
    const itemsById = new Map(
      [...document.querySelectorAll('item')].map(item => [item.querySelector('guid')?.textContent, item])
    );

    for (const deal of liveDeals) {
      const item = itemsById.get(deal.id);
      expect(item, deal.id).toBeDefined();
      expect(item.querySelector('title')?.textContent, deal.id).toBe(`${deal.name} — ${deal.deal}`);
      expect(item.querySelector('link')?.textContent, deal.id).toBe(`https://devcheap.click/deals/${deal.id}/`);
      expect(item.querySelector('description')?.textContent, deal.id).toBe(`${deal.why} ${deal.desc}`);
      expect(item.querySelector('category')?.textContent, deal.id).toBe(deal.category);
      expect(item.querySelector('guid')?.getAttribute('isPermaLink'), deal.id).toBe('false');

      const pubDate = item.querySelector('pubDate')?.textContent;
      expect(pubDate, deal.id).toBeTruthy();
      expect(Number.isNaN(Date.parse(pubDate)), deal.id).toBe(false);
    }
  });

  it('does not publish retired or paused offers', () => {
    for (const deal of deals.filter(d => d.status && d.status !== 'active')) {
      expect(feed).not.toContain(`<guid isPermaLink="false">${deal.id}</guid>`);
    }
  });

  it('escapes XML text such as category ampersands', () => {
    expect(feed).toContain('<category>APIs &amp; Email</category>');
    expect(feed).not.toContain('<category>APIs & Email</category>');
  });
});
