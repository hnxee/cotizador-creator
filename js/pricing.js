// Motor de precios del cotizador. Funciones puras, sin DOM.
// Calibrado con referencias del mercado peruano 2026 (ver docs/investigacion-mercado.md).

export const FORMATS = [
  { id: 'video', label: 'Video TikTok dedicado', mult: 1.0, desc: 'Un video 100% sobre la marca, publicado en su cuenta.' },
  { id: 'integracion', label: 'Mención / integración', mult: 0.6, desc: 'La marca aparece dentro de un video de su contenido habitual.' },
  { id: 'carrusel', label: 'Carrusel de fotos TikTok', mult: 0.7, desc: 'Post de fotos deslizables con audio.' },
  { id: 'serie3', label: 'Serie de 3 videos', mult: 2.6, desc: 'Tres videos conectados (incluye descuento por paquete).' },
  { id: 'live', label: 'Mención en LIVE', mult: 0.8, desc: 'Presentación de la marca durante un TikTok LIVE.' },
  { id: 'ugc', label: 'Video UGC (sin publicar)', mult: 0.75, desc: 'Ella graba y edita, la marca lo publica en su propia cuenta.' },
  { id: 'igrepost', label: 'Repost en Instagram Reels', mult: 0.4, desc: 'El mismo video publicado también en su Instagram.' },
];

export const NICHES = [
  { id: 'belleza', label: 'Belleza / maquillaje', mult: 1.0 },
  { id: 'moda', label: 'Moda', mult: 1.0 },
  { id: 'lifestyle', label: 'Lifestyle', mult: 1.0 },
  { id: 'comida', label: 'Comida / restaurantes', mult: 0.95 },
  { id: 'fitness', label: 'Fitness / salud', mult: 1.05 },
  { id: 'maternidad', label: 'Maternidad / familia', mult: 1.05 },
  { id: 'viajes', label: 'Viajes', mult: 1.05 },
  { id: 'humor', label: 'Humor / entretenimiento', mult: 0.95 },
  { id: 'educacion', label: 'Educación / tips', mult: 1.1 },
  { id: 'tecnologia', label: 'Tecnología', mult: 1.15 },
  { id: 'finanzas', label: 'Finanzas personales', mult: 1.2 },
  { id: 'mascotas', label: 'Mascotas', mult: 0.9 },
];

export const AGE_RANGES = [
  { id: '13-17', label: '13 a 17 años', mult: 0.85 },
  { id: '18-24', label: '18 a 24 años', mult: 1.0 },
  { id: '18-34', label: '18 a 34 años', mult: 1.05 },
  { id: '25-34', label: '25 a 34 años', mult: 1.08 },
  { id: '35+', label: '35 años a más', mult: 1.05 },
];

export const PERU_BANDS = [
  { id: 'lt50', label: 'Menos de 50%', mult: 0.85 },
  { id: '50-70', label: '50% a 70%', mult: 0.92 },
  { id: '70-85', label: '70% a 85%', mult: 1.0 },
  { id: 'gt85', label: 'Más de 85%', mult: 1.05 },
];

export const CITIES = [
  { id: 'lima', label: 'Lima', mult: 1.0 },
  { id: 'provincia', label: 'Provincia', mult: 0.85 },
];

// Engagement de TikTok en % (benchmark sano 5%–12%)
export const ENGAGEMENT_BANDS = [
  { max: 3, label: 'menos de 3%', mult: 0.9 },
  { max: 5, label: '3% a 5%', mult: 0.95 },
  { max: 8, label: '5% a 8%', mult: 1.0 },
  { max: 12, label: '8% a 12%', mult: 1.08 },
  { max: Infinity, label: '12% a más', mult: 1.15 },
];

export const COMPLEXITY = [
  { id: 'simple', label: 'Simple: hablando a cámara', pct: 0 },
  { id: 'media', label: 'Media: guion y edición', pct: 0.15 },
  { id: 'alta', label: 'Alta: locación, outfits, varias tomas', pct: 0.35 },
];

export const URGENCY = [
  { id: 'normal', label: 'Normal (7 días o más)', pct: 0 },
  { id: 'rapida', label: 'Rápida (3 a 7 días)', pct: 0.15 },
  { id: 'express', label: 'Express (menos de 72 h)', pct: 0.30 },
];

export const EXCLUSIVITY = [
  { id: 0, label: 'Sin exclusividad', pct: 0 },
  { id: 30, label: '30 días', pct: 0.20 },
  { id: 60, label: '60 días', pct: 0.35 },
  { id: 90, label: '90 días', pct: 0.50 },
];

export const MARKETS = [
  { id: 'peru', label: 'Perú', pct: 0 },
  { id: 'intl', label: 'Internacional', pct: 0.20 },
];

// % del precio del entregable por cada 30 días; "perpetuo" = tope
export const RIGHTS = [
  { id: 'none', label: 'Ninguno', rate: 0, perpetual: 0 },
  { id: 'spark', label: 'Spark Ads (TikTok)', rate: 0.30, perpetual: 1.5 },
  { id: 'organic', label: 'Uso orgánico de la marca', rate: 0.15, perpetual: 1.0 },
  { id: 'paid', label: 'Uso en anuncios de la marca', rate: 0.40, perpetual: 1.5 },
];

export const RIGHTS_DAYS = [30, 60, 90, 180, 365, 'perpetuo'];

export const AD_SPEND = [
  { id: 'unknown', label: 'No sé / no aplica', mult: 1.0 },
  { id: 'lt1k', label: 'Menos de S/ 1 000', mult: 1.0 },
  { id: '1to5k', label: 'S/ 1 000 a 5 000', mult: 1.15 },
  { id: 'gt5k', label: 'Más de S/ 5 000', mult: 1.3 },
];

export const BASE_AT_8K = 350;
export const PRICE_FLOOR = 150;
export const VIEW_RATIO = 0.30;
export const RANGE_MIN = 0.85;
export const RANGE_PREMIUM = 1.25;
export const FACTOR_MIN = 0.70;
export const FACTOR_MAX = 1.40;
export const RH_THRESHOLD = 1500;
export const RH_RATE = 0.08;

const num = (v) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
const cents = (n) => Math.round(n * 100) / 100;
const byId = (list, id, fallbackIndex = 0) => list.find(o => o.id === id) ?? list[fallbackIndex];

export const round10 = (n) => Math.round(n / 10) * 10;
const ceil10 = (n) => Math.ceil(n / 10) * 10;

export function normalizeQty(q) {
  const n = Math.round(Number(q));
  return Number.isFinite(n) && n >= 1 ? n : 1;
}

export function defaultProfile() {
  return {
    handle: '', followers: 15000, avgViews: 5000, engagement: 6,
    peruBand: '70-85', ageRange: '18-34', niche: 'belleza', city: 'lima',
  };
}

export function defaultDeliverable() {
  return { formatId: 'video', qty: 1, rights: 'none', days: 30, adSpend: 'unknown' };
}

export function defaultCampaign() {
  return {
    brand: '', market: 'peru', complexity: 'media', exclusivity: 0, urgency: 'normal',
    extraCosts: 0, billing: 'none', rhGrossUp: true, deliverables: [defaultDeliverable()],
  };
}

// Nivel = seguidores ajustados por alcance real (vistas promedio).
export function computeLevel({ followers, avgViews } = {}) {
  const f = num(followers);
  const v = num(avgViews);
  if (!f) return { level: v ? v / VIEW_RATIO : 0, viewEquivFollowers: v ? v / VIEW_RATIO : 0 };
  if (!v) return { level: f, viewEquivFollowers: f };
  const viewEquivFollowers = v / VIEW_RATIO;
  const raw = Math.pow(f, 0.4) * Math.pow(viewEquivFollowers, 0.6);
  const level = Math.min(2 * f, Math.max(0.5 * f, raw));
  return { level, viewEquivFollowers };
}

export function basePrice(level) {
  const l = num(level);
  return Math.max(PRICE_FLOOR, BASE_AT_8K * Math.pow(l / 8000, 0.8));
}

function engagementBand(engagement) {
  const e = num(engagement);
  if (!e) return { label: 'sin dato', mult: 1.0 };
  return ENGAGEMENT_BANDS.find(b => e < b.max);
}

export function audienceFactors(p = {}) {
  const peru = byId(PERU_BANDS, p.peruBand, 2);
  const age = byId(AGE_RANGES, p.ageRange, 1);
  const eng = engagementBand(p.engagement);
  const niche = byId(NICHES, p.niche);
  const city = byId(CITIES, p.city);
  return [
    { key: 'peru', label: `Audiencia en Perú: ${peru.label}`, short: 'Audiencia en Perú', mult: peru.mult },
    { key: 'age', label: `Edad principal: ${age.label}`, short: age.label, mult: age.mult },
    { key: 'engagement', label: `Engagement: ${eng.label}`, short: 'Engagement', mult: eng.mult },
    { key: 'niche', label: `Nicho: ${niche.label}`, short: 'Nicho', mult: niche.mult },
    { key: 'city', label: `Ciudad: ${city.label}`, short: city.label, mult: city.mult },
  ];
}

export function combinedFactor(p) {
  const raw = audienceFactors(p).reduce((acc, f) => acc * f.mult, 1);
  const clamped = Math.min(FACTOR_MAX, Math.max(FACTOR_MIN, raw));
  return Math.round(clamped * 100) / 100;
}

export function rateCard(p) {
  const { level } = computeLevel(p);
  const base = basePrice(level) * combinedFactor(p);
  return FORMATS.map(f => {
    const exact = base * f.mult;
    return {
      id: f.id, label: f.label, desc: f.desc,
      recommended: round10(exact), min: round10(exact * RANGE_MIN), premium: round10(exact * RANGE_PREMIUM),
    };
  });
}

function rightsFee(unitSubtotal, d) {
  const r = byId(RIGHTS, d.rights);
  if (!r.rate) return 0;
  const spend = byId(AD_SPEND, d.adSpend).mult;
  const factor = d.days === 'perpetuo'
    ? r.perpetual
    : Math.min(r.perpetual, r.rate * (num(d.days) || 30) / 30);
  return cents(unitSubtotal * factor * spend);
}

export function computeBilling(total, mode = 'none', grossUp = false) {
  const t = num(total);
  if (mode !== 'rh') return { mode: 'none', gross: t, retention: 0, net: t };
  let gross = t;
  if (grossUp && t > RH_THRESHOLD) gross = ceil10(t / (1 - RH_RATE));
  const retention = gross > RH_THRESHOLD ? cents(gross * RH_RATE) : 0;
  return { mode: 'rh', gross, retention, net: cents(gross - retention) };
}

export function quote(p, c = {}) {
  const card = Object.fromEntries(rateCard(p).map(r => [r.id, r]));
  const lines = (c.deliverables ?? [])
    .filter(d => card[d.formatId])
    .map(d => {
      const qty = normalizeQty(d.qty);
      const unit = card[d.formatId].recommended;
      const subtotal = unit * qty;
      const rightsAmount = rightsFee(subtotal, d);
      return {
        formatId: d.formatId, label: card[d.formatId].label, qty, unit, subtotal,
        rights: { type: d.rights ?? 'none', label: byId(RIGHTS, d.rights).label, days: d.days, adSpend: d.adSpend, amount: rightsAmount },
      };
    });

  const organicTotal = lines.reduce((s, l) => s + l.subtotal, 0);
  const rightsTotal = cents(lines.reduce((s, l) => s + l.rights.amount, 0));

  const adjustments = [];
  const add = (key, label, pct) => { if (pct && organicTotal) adjustments.push({ key, label, amount: cents(organicTotal * pct) }); };
  const cx = byId(COMPLEXITY, c.complexity);
  add('production', `Producción ${cx.id}`, cx.pct);
  const mk = byId(MARKETS, c.market);
  add('market', 'Campaña internacional', mk.pct);
  const ex = EXCLUSIVITY.find(e => e.id === Number(c.exclusivity)) ?? EXCLUSIVITY[0];
  add('exclusivity', `Exclusividad ${ex.label}`, ex.pct);
  const ur = byId(URGENCY, c.urgency);
  add('urgency', `Recargo por urgencia (${ur.id})`, ur.pct);

  const extraCosts = lines.length ? num(c.extraCosts) : 0;
  const total = lines.length
    ? round10(organicTotal + adjustments.reduce((s, a) => s + a.amount, 0) + rightsTotal + extraCosts)
    : 0;

  return {
    lines, organicTotal, adjustments, rightsTotal, extraCosts, total,
    billing: computeBilling(total, c.billing, c.rhGrossUp),
    range: { min: round10(total * RANGE_MIN), recommended: total, premium: round10(total * RANGE_PREMIUM) },
  };
}

export function evaluateOffer(offer, range) {
  const o = num(offer);
  if (!o || !range?.recommended) return null;
  if (o < range.min) return { status: 'below', counter: range.recommended };
  if (o < range.recommended) return { status: 'within', counter: round10((o + range.recommended) / 2) };
  return { status: 'above', counter: o };
}
