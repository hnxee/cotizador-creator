// Formateo de montos y textos de la propuesta. Funciones puras.
import { COMPLEXITY, URGENCY, EXCLUSIVITY, MARKETS } from './pricing.js';

const groupThousands = (intStr) => intStr.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

export function money(n) {
  const v = Number(n);
  if (!Number.isFinite(v)) return 'S/ 0';
  if (Number.isInteger(v)) return `S/ ${groupThousands(String(v))}`;
  const [i, d] = v.toFixed(2).split('.');
  return `S/ ${groupThousands(i)}.${d}`;
}

export function usd(n, fx) {
  const rate = Number(fx);
  const v = Number(n);
  if (!(rate > 0) || !Number.isFinite(v)) return 'US$ 0';
  return `US$ ${groupThousands(String(Math.round(v / rate)))}`;
}

export function compact(n) {
  const v = Number(n) || 0;
  if (v < 1000) return String(Math.round(v));
  const k = Math.round(v / 100) / 10;
  return `${String(k).replace(/\.0$/, '')}k`;
}

export function daysLabel(days) {
  return days === 'perpetuo' ? 'uso perpetuo' : `${days} días`;
}

const labelOf = (list, id) => (list.find(o => o.id === id) ?? list[0]).label;

export function whatsappText(profile, campaign, q, fx) {
  const brand = (campaign.brand || '').trim();
  const handle = (profile.handle || '').trim().replace(/^@/, '');
  const out = [];
  out.push(brand ? `Hola, equipo de ${brand} 👋` : 'Hola 👋');
  out.push('Les comparto mi propuesta para la campaña:');
  out.push('');
  if (handle) out.push(`📱 @${handle} · TikTok · ${compact(profile.followers)} seguidores`);
  out.push('');
  out.push('*Entregables*');
  for (const l of q.lines) {
    out.push(`• ${l.qty} × ${l.label} — ${money(l.subtotal)}`);
    if (l.rights.amount > 0) out.push(`   + ${l.rights.label} · ${daysLabel(l.rights.days)} — ${money(l.rights.amount)}`);
  }
  if (q.adjustments.length || q.extraCosts) {
    out.push('');
    out.push('*Detalles de la campaña*');
    for (const a of q.adjustments) out.push(`• ${prettyAdjustment(a.key, campaign)} — ${money(a.amount)}`);
    if (q.extraCosts) out.push(`• Costos directos — ${money(q.extraCosts)}`);
  }
  out.push('');
  if (q.billing.mode === 'rh') {
    out.push(`*Inversión total: ${money(q.billing.gross)}* (≈ ${usd(q.billing.gross, fx)})`);
    out.push('Emito recibo por honorarios por este monto.');
  } else {
    out.push(`*Inversión total: ${money(q.total)}* (≈ ${usd(q.total, fx)})`);
  }
  out.push('');
  out.push('✔️ Incluye 1 ronda de cambios');
  out.push('✔️ Forma de pago: 50% para reservar la fecha y 50% al publicar');
  out.push('Tarifa referencial, válida por 15 días. ¡Quedo atenta! ✨');
  return out.join('\n');
}

export function prettyAdjustment(key, c) {
  switch (key) {
    case 'production': return `Producción ${labelOf(COMPLEXITY, c.complexity).split(':')[0].toLowerCase()}`;
    case 'market': return `Campaña ${labelOf(MARKETS, c.market).toLowerCase()}`;
    case 'exclusivity': return `Exclusividad de categoría (${(EXCLUSIVITY.find(e => e.id === Number(c.exclusivity)) ?? EXCLUSIVITY[0]).label})`;
    case 'urgency': return `Entrega ${labelOf(URGENCY, c.urgency).toLowerCase()}`;
    default: return key;
  }
}

const REPLACEMENTS = { '–': '-', '—': '-', '“': '"', '”': '"', '‘': "'", '’': "'", '…': '...', '≈': '~', '×': 'x', '•': '-' };

// jsPDF con fuentes estándar solo soporta Latin-1
export function latin1(s) {
  if (s == null) return '';
  return Array.from(String(s))
    .map(ch => REPLACEMENTS[ch] ?? ch)
    .filter(ch => ch.codePointAt(0) <= 0xff)
    .join('');
}
