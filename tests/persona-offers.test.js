import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const deals = fs.readFileSync(path.resolve('data/deals.jsonl'), 'utf-8')
  .split('\n').filter(Boolean).map(line => JSON.parse(line));
const byId = Object.fromEntries(deals.map(deal => [deal.id, deal]));
const text = id => {
  const deal = byId[id];
  return [deal.deal, deal.desc, deal.why, deal.terms, deal.eligibility]
    .filter(value => value !== undefined)
    .map(value => typeof value === 'string' ? value : JSON.stringify(value))
    .join(' ');
};

describe('persona offer corrections', () => {
  it('keeps startup credit amounts and application gates accurate', () => {
    const aws = byId['aws-activate'];
    expect(aws.value.usd).toBe(200000);
    expect(aws.claim.method).toBe('application');
    expect(aws.gates.card).toBe(true);
    expect(aws.eligibility.requirements).toEqual(expect.arrayContaining(['aws_paid_account', 'portfolio_org_id', 'application_review']));

    const directory = byId['credit-for-startups'];
    expect(directory.offer_type).toBe('directory');
    expect(directory.deal).toContain('82 Programs');
    expect(directory.deal).toContain('$10M+');
    expect(directory.value.usd).toBeNull();

    const google = byId['google-cloud-startups'];
    expect(google.value.usd).toBe(350000);
    expect(google.claim.method).toBe('application');
    expect(google.terms.quota_scope).toContain('Start');
    expect(google.eligibility.requirements).toEqual(expect.arrayContaining(['billing_account_id', 'business_email', 'application_review']));
  });

  it('records GitLab open-source eligibility and review steps', () => {
    const gitlab = byId['gitlab-open-source'];
    expect(gitlab.claim.method).toBe('application');
    expect(gitlab.claim.url).toContain('customers.gitlab.com');
    expect(gitlab.eligibility.requirements).toEqual(expect.arrayContaining(['osi_license', 'public_source', 'nonprofit_only', 'annual_renewal']));
    expect(gitlab.terms.quota_scope).toContain('50,000 compute minutes');
    expect(gitlab.terms.renewal).toContain('annually');
  });

  it('does not publish blanket AI quotas or no-card promises', () => {
    for (const id of ['google-ai-studio', 'groq']) {
      expect(text(id)).not.toMatch(/1\.5M|1\.5 million|14,400|30 RPM|No credit card required/i);
      expect(byId[id].gates.card).toBeNull();
      expect(byId[id].verification).toBeDefined();
      expect(byId[id].terms.quota_scope).toBeTruthy();
    }
    expect(byId['google-ai-studio'].terms.quota_scope).toContain('Per project');
    expect(byId['google-ai-studio'].terms.data_use).toContain('improve Google products');
    expect(byId['google-ai-studio'].terms.post_credit_billing).toBeUndefined();
    expect(byId.groq.terms.payment).toContain('Developer upgrade');
  });

  it('distinguishes mobile hardware, trials, and overage', () => {
    expect(byId.limrun.pricing).toBe('trial');
    expect(byId.limrun.terms.trial).toContain('One-time');
    expect(byId.limrun.terms.overage).toContain('payment-method');
    expect(byId.tenjin.gates.phone).toBe(true);
    expect(byId.tenjin.eligibility.company_email_required).toBe(true);
    expect(byId.tenjin.terms.overage).toContain('$0.04');
    expect(byId.bitrig.eligibility.requirements).toEqual(expect.arrayContaining(['hardware', 'ai_subscription', 'apple_developer']));
    expect(byId.bitrig.terms.distribution).toContain('only for TestFlight/App Store distribution');
    expect(byId['testmu-ai-kane-cli-hackathon-credits'].terms.expiry_days).toBe(7);
    expect(byId['testmu-ai-kane-cli-hackathon-credits'].expires).toBeNull();
    expect(byId['testmu-ai-kane-cli-hackathon-credits'].gates.card).toBeNull();
    expect(byId['testmu-ai-kane-cli-hackathon-credits'].terms.payment).toBeUndefined();
  });

  it('separates email products and Free-plan overage rules', () => {
    expect(byId.mailtrap.deal).toContain('Email Live Sending');
    expect(byId.mailtrap.terms.overage).toContain('not included on Free');
    expect(byId.mailtrap.terms.overage).toContain('separate products');
    expect(byId.smtp2go.terms.overage).toContain('extra emails are not permitted');
    expect(byId.smtp2go.verification.source_url).toBe('https://www.smtp2go.com/pricing/');
  });

  it('renders the access panel and verification sources on affected detail pages', () => {
    for (const id of ['aws-activate', 'credit-for-startups', 'google-cloud-startups', 'gitlab-open-source', 'google-ai-studio', 'groq']) {
      const html = fs.readFileSync(path.resolve('deals', id, 'index.html'), 'utf-8');
      expect(html).toContain('deal-eligibility');
      expect(html).toContain('Terms checked against');
      expect(html).not.toContain('{{DEAL_ACCESS_NOTE}}');
    }
  });

  it('uses tri-state card gates in generated fallback FAQs', () => {
    const unknown = fs.readFileSync(path.resolve('deals/adapty/index.html'), 'utf8');
    const required = fs.readFileSync(path.resolve('deals/alibaba-model-studio/index.html'), 'utf8');
    const notRequired = fs.readFileSync(path.resolve('deals/mailtrap/index.html'), 'utf8');
    expect(unknown).not.toContain('No credit card is required to start');
    expect(required).toContain('lists a credit-card requirement');
    expect(notRequired).toContain('No credit card is required to start');
  });

});
