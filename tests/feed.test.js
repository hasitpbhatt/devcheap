import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { JSDOM } from 'jsdom';

const ROOT = path.resolve('.');
const deals = fs.readFileSync(path.join(ROOT, 'data', 'deals.jsonl'), 'utf-8')
  .split('\n').filter(Boolean).map(line => JSON.parse(line));
const feed = fs.readFileSync(path.join(ROOT, 'feed.xml'), 'utf-8');
const now = new Date();
const liveDeals = deals.filter(d =>
  (!d.status || d.status === 'active')
  && (!d.expires || new Date(d.expires).getTime() >= now.getTime())
);

describe('RSS feed', () => {
  it('is valid XML and contains exactly the live offers', () => {
    const document = new JSDOM(feed, { contentType: 'text/xml' }).window.document;
    expect(document.querySelector('parsererror')).toBeNull();
    const items = [...document.querySelectorAll('item')];
    expect(items).toHaveLength(liveDeals.length);
    const guids = items.map(item => item.querySelector('guid')?.textContent);
    expect(new Set(guids)).toEqual(new Set(liveDeals.map(d => d.id)));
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
