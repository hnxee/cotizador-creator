import { test } from 'node:test';
import assert from 'node:assert/strict';
import { money, usd, compact, whatsappText, latin1 } from '../js/format.js';
import { quote, defaultCampaign } from '../js/pricing.js';

const profile = {
  handle: 'alegonzales', followers: 8000, avgViews: 2400, engagement: 6,
  peruBand: '70-85', ageRange: '18-24', niche: 'belleza', city: 'lima',
};

test('money', () => {
  assert.equal(money(1220), 'S/ 1 220');
  assert.equal(money(0), 'S/ 0');
  assert.equal(money(12500), 'S/ 12 500');
  assert.equal(money(174.4), 'S/ 174.40');
  assert.equal(money(NaN), 'S/ 0');
});

test('usd', () => {
  assert.equal(usd(1220, 3.47), 'US$ 352');
  assert.equal(usd(1220, 0), 'US$ 0');
});

test('compact', () => {
  assert.equal(compact(15000), '15k');
  assert.equal(compact(15200), '15.2k');
  assert.equal(compact(900), '900');
});

test('whatsappText includes brand, deliverables, total and disclaimer', () => {
  const c = { ...defaultCampaign(), brand: 'Adidas 💖', complexity: 'simple', urgency: 'rapida',
    deliverables: [
      { formatId: 'video', qty: 2, rights: 'spark', days: 30, adSpend: 'unknown' },
      { formatId: 'igrepost', qty: 1, rights: 'none', days: 30, adSpend: 'unknown' },
    ] };
  const q = quote(profile, c);
  const t = whatsappText(profile, c, q, 3.47);
  assert.match(t, /Adidas 💖/);
  assert.match(t, /2 × Video TikTok dedicado/);
  assert.match(t, /Repost en Instagram Reels/);
  assert.match(t, /Spark Ads \(TikTok\) · 30 días/);
  assert.ok(t.includes(money(q.total)));
  assert.match(t, /@alegonzales/);
  assert.match(t, /referencial/i);
});

test('whatsappText mentions recibo por honorarios when billing is rh', () => {
  const c = { ...defaultCampaign(), brand: 'X', billing: 'rh', rhGrossUp: false,
    deliverables: [{ formatId: 'video', qty: 6, rights: 'none', days: 30, adSpend: 'unknown' }] };
  const q = quote(profile, c);
  assert.match(whatsappText(profile, c, q, 3.47), /recibo por honorarios/i);
});

test('whatsappText works without brand or handle', () => {
  const c = { ...defaultCampaign(), brand: '' };
  const t = whatsappText({ ...profile, handle: '' }, c, quote(profile, c), 3.47);
  assert.ok(!t.includes('undefined'));
  assert.ok(!t.includes('@ '));
});

test('latin1 strips characters outside Latin-1', () => {
  assert.equal(latin1('Adidas 💖 ñ'), 'Adidas  ñ');
  assert.equal(latin1('Campaña – “día”'), 'Campaña - "día"');
  assert.equal(latin1(undefined), '');
});
