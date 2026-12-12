import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  FORMATS, computeLevel, basePrice, round10, combinedFactor, audienceFactors,
  rateCard, quote, computeBilling, evaluateOffer, defaultProfile, defaultCampaign,
  normalizeQty,
} from '../js/pricing.js';

// Perfil con todos los factores en 1.0
const neutral = () => ({
  handle: 'test', followers: 8000, avgViews: 2400, engagement: 6,
  peruBand: '70-85', ageRange: '18-24', niche: 'belleza', city: 'lima',
});

const campaign = (over = {}) => ({
  ...defaultCampaign(), complexity: 'simple', urgency: 'normal', exclusivity: 0,
  market: 'peru', extraCosts: 0, billing: 'none', rhGrossUp: false, ...over,
});

const deliv = (over = {}) => ({ formatId: 'video', qty: 1, rights: 'none', days: 30, adSpend: 'unknown', ...over });

test('formats have spec multipliers', () => {
  const m = Object.fromEntries(FORMATS.map(f => [f.id, f.mult]));
  assert.deepEqual(m, { video: 1.0, integracion: 0.6, carrusel: 0.7, serie3: 2.6, live: 0.8, ugc: 0.75, igrepost: 0.4 });
});

test('computeLevel: views at 30% of followers keep level', () => {
  const r = computeLevel({ followers: 8000, avgViews: 2400 });
  assert.equal(Math.round(r.level), 8000);
  assert.equal(Math.round(r.viewEquivFollowers), 8000);
});

test('computeLevel: missing views falls back to followers', () => {
  assert.equal(computeLevel({ followers: 10000, avgViews: 0 }).level, 10000);
  assert.equal(computeLevel({ followers: 10000 }).level, 10000);
});

test('computeLevel: clamped to [0.5x, 2x] followers', () => {
  assert.equal(computeLevel({ followers: 10000, avgViews: 1_000_000 }).level, 20000);
  assert.equal(computeLevel({ followers: 10000, avgViews: 1 }).level, 5000);
});

test('computeLevel: zero/empty followers does not produce NaN', () => {
  const r = computeLevel({ followers: 0, avgViews: 0 });
  assert.ok(Number.isFinite(r.level));
  const r2 = computeLevel({ followers: '', avgViews: '' });
  assert.ok(Number.isFinite(r2.level));
});

test('basePrice calibration and floor', () => {
  assert.equal(Math.round(basePrice(8000)), 350);
  assert.ok(Math.abs(basePrice(50000) - 1516) < 2);
  assert.equal(basePrice(0), 150);
  assert.equal(basePrice(NaN), 150);
});

test('round10', () => {
  assert.equal(round10(297.5), 300);
  assert.equal(round10(437.5), 440);
  assert.equal(round10(1234), 1230);
});

test('neutral profile has combined factor 1', () => {
  assert.equal(combinedFactor(neutral()), 1);
  assert.equal(audienceFactors(neutral()).length, 5);
});

test('combined factor clamps to [0.70, 1.40]', () => {
  const low = { ...neutral(), city: 'provincia', peruBand: 'lt50', ageRange: '13-17', engagement: 1, niche: 'mascotas' };
  const high = { ...neutral(), niche: 'finanzas', peruBand: 'gt85', ageRange: '25-34', engagement: 15 };
  assert.equal(combinedFactor(low), 0.70);
  assert.equal(combinedFactor(high), 1.40);
});

test('engagement empty counts as neutral', () => {
  assert.equal(combinedFactor({ ...neutral(), engagement: '' }), 1);
});

test('rateCard: neutral 8k video = 350, min 300, premium 440', () => {
  const v = rateCard(neutral()).find(r => r.id === 'video');
  assert.deepEqual([v.recommended, v.min, v.premium], [350, 300, 440]);
});

test('rateCard never below floor for empty profile', () => {
  const card = rateCard({ ...defaultProfile(), followers: 0, avgViews: 0 });
  card.forEach(r => assert.ok(Number.isFinite(r.recommended) && r.recommended >= 0));
  assert.ok(card.find(r => r.id === 'video').recommended >= 100);
});

test('quote: two videos with urgency and exclusivity', () => {
  const q = quote(neutral(), campaign({ urgency: 'rapida', exclusivity: 30, deliverables: [deliv({ qty: 2 })] }));
  assert.equal(q.organicTotal, 700);
  const adj = Object.fromEntries(q.adjustments.map(a => [a.key, a.amount]));
  assert.equal(adj.urgency, 105);
  assert.equal(adj.exclusivity, 140);
  assert.equal(q.total, 950); // round10(700+105+140)
  assert.deepEqual(q.range, { min: 810, recommended: 950, premium: 1190 });
});

test('quote: complexity and market adjustments', () => {
  const q = quote(neutral(), campaign({ complexity: 'media', market: 'intl', deliverables: [deliv()] }));
  const adj = Object.fromEntries(q.adjustments.map(a => [a.key, a.amount]));
  assert.equal(Math.round(adj.production), 53); // 350*0.15
  assert.equal(Math.round(adj.market), 70); // 350*0.2
});

test('quote: rights fees', () => {
  const spark = quote(neutral(), campaign({ deliverables: [deliv({ rights: 'spark', days: 30 })] }));
  assert.equal(spark.rightsTotal, 105);
  const spark60 = quote(neutral(), campaign({ deliverables: [deliv({ rights: 'spark', days: 60 })] }));
  assert.equal(spark60.rightsTotal, 210);
  const org = quote(neutral(), campaign({ deliverables: [deliv({ rights: 'organic', days: 90 })] }));
  assert.equal(Math.round(org.rightsTotal), 158); // 350*0.15*3
  const perp = quote(neutral(), campaign({ deliverables: [deliv({ rights: 'paid', days: 'perpetuo' })] }));
  assert.equal(perp.rightsTotal, 525);
  const perpOrg = quote(neutral(), campaign({ deliverables: [deliv({ rights: 'organic', days: 'perpetuo' })] }));
  assert.equal(perpOrg.rightsTotal, 350);
  const capped = quote(neutral(), campaign({ deliverables: [deliv({ rights: 'paid', days: 365 })] }));
  assert.equal(capped.rightsTotal, 525);
  const spend = quote(neutral(), campaign({ deliverables: [deliv({ rights: 'spark', days: 30, adSpend: 'gt5k' })] }));
  assert.equal(spend.rightsTotal, 136.5);
});

test('quote: rights scale with quantity', () => {
  const q = quote(neutral(), campaign({ deliverables: [deliv({ qty: 2, rights: 'spark', days: 30 })] }));
  assert.equal(q.rightsTotal, 210);
});

test('quote: extra costs added to total', () => {
  const q = quote(neutral(), campaign({ extraCosts: 50, deliverables: [deliv()] }));
  assert.equal(q.total, 400);
});

test('normalizeQty', () => {
  assert.equal(normalizeQty(0), 1);
  assert.equal(normalizeQty(-2), 1);
  assert.equal(normalizeQty(1.7), 2);
  assert.equal(normalizeQty('abc'), 1);
  assert.equal(normalizeQty('3'), 3);
});

test('quote: no deliverables gives zero total', () => {
  const q = quote(neutral(), campaign({ extraCosts: 100, deliverables: [] }));
  assert.equal(q.total, 0);
  assert.equal(q.lines.length, 0);
});

test('quote: unknown format id is ignored', () => {
  const q = quote(neutral(), campaign({ deliverables: [deliv({ formatId: 'nope' })] }));
  assert.equal(q.total, 0);
});

test('billing: none passes through', () => {
  assert.deepEqual(computeBilling(1400, 'none', false), { mode: 'none', gross: 1400, retention: 0, net: 1400 });
});

test('billing: RH at or under 1500 has no retention', () => {
  assert.deepEqual(computeBilling(1400, 'rh', true), { mode: 'rh', gross: 1400, retention: 0, net: 1400 });
  assert.equal(computeBilling(1500, 'rh', false).retention, 0);
});

test('billing: RH over 1500 retains 8%', () => {
  assert.deepEqual(computeBilling(2000, 'rh', false), { mode: 'rh', gross: 2000, retention: 160, net: 1840 });
});

test('billing: RH gross-up keeps full net', () => {
  const b = computeBilling(2000, 'rh', true);
  assert.equal(b.gross, 2180);
  assert.equal(b.retention, 174.4);
  assert.ok(b.net >= 2000);
});

test('quote exposes billing', () => {
  const q = quote(neutral(), campaign({ billing: 'rh', deliverables: [deliv({ qty: 6 })] }));
  assert.equal(q.total, 2100);
  assert.equal(q.billing.retention, 168);
});

test('evaluateOffer', () => {
  const range = { min: 810, recommended: 950, premium: 1190 };
  assert.equal(evaluateOffer(0, range), null);
  assert.deepEqual(evaluateOffer(500, range), { status: 'below', counter: 950 });
  assert.deepEqual(evaluateOffer(850, range), { status: 'within', counter: 900 });
  assert.deepEqual(evaluateOffer(1000, range), { status: 'above', counter: 1000 });
});
