import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const ROOT = path.resolve('.');
const PUB_ID = 'ca-pub-7046934020222763';
const SNIPPET = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js';

describe('AdSense setup', () => {
  it('ads.txt authorises the publisher', () => {
    const ads = fs.readFileSync(path.join(ROOT, 'ads.txt'), 'utf-8');
    expect(ads.trim()).toBe('google.com, pub-7046934020222763, DIRECT, f08c47fec0942fa0');
  });

  it('every template loads the AdSense script', () => {
    for (const f of fs.readdirSync(path.join(ROOT, 'templates'))) {
      if (!f.endsWith('.html')) continue;
      const html = fs.readFileSync(path.join(ROOT, 'templates', f), 'utf-8');
      expect(html, f).toContain(SNIPPET);
      expect(html, f).toContain(PUB_ID);
    }
  });

  it('static pages load the AdSense script', () => {
    for (const f of ['index.html', '404.html', 'disclosure/index.html']) {
      const html = fs.readFileSync(path.join(ROOT, f), 'utf-8');
      expect(html, f).toContain(SNIPPET);
    }
  });

  it('CSP allows AdSense script, frames and images', () => {
    const headers = fs.readFileSync(path.join(ROOT, '_headers'), 'utf-8');
    const csp = headers.split('\n').find(l => l.startsWith('Content-Security-Policy:'));
    expect(csp).toContain('https://pagead2.googlesyndication.com');
    expect(csp).toContain('https://*.doubleclick.net');
    expect(csp).toMatch(/frame-src[^;]*doubleclick\.net/);
  });

  it('robots.txt disallows noisy scrapers', () => {
    const robots = fs.readFileSync(path.join(ROOT, 'robots.txt'), 'utf-8');
    expect(robots).toMatch(/User-agent:\s*meta-webindexer\s*\nDisallow:\s*\//);
    expect(robots).toMatch(/User-agent:\s*facebookexternalhit\s*\nDisallow:\s*\//);
  });
});
