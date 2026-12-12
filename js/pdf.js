// Genera la propuesta en PDF con jsPDF (fuentes estándar → solo Latin-1).
import { money, usd, latin1, daysLabel, prettyAdjustment } from './format.js';

const WINE = [107, 15, 43];
const ROSE = [246, 221, 228];
const INK = [43, 10, 21];
const MUTED = [125, 86, 98];

export function todayLabel(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()}`;
}

export function pdfFilename(brand) {
  const b = latin1(brand).replace(/[\\/:*?"<>|]+/g, '').trim();
  return `Propuesta ${b || 'campaña'}.pdf`;
}

export function buildPdf(JsPDF, profile, campaign, q, fx, date = new Date()) {
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  const M = 16;
  const t = (s) => latin1(s);
  const handle = (profile.handle || '').trim().replace(/^@/, '');
  const brand = (campaign.brand || '').trim();

  doc.setFillColor(...WINE);
  doc.rect(0, 0, W, 42, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(26);
  doc.text('Propuesta de contenido', M, 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const subtitle = [handle && `@${handle}`, brand && `para ${brand}`, todayLabel(date)].filter(Boolean).join('  ·  ');
  doc.text(t(subtitle), M, 32);

  let y = 56;
  const col = { qty: W - M - 78, unit: W - M - 40, total: W - M };
  doc.setTextColor(...MUTED);
  doc.setFontSize(9);
  doc.text('Entregable', M, y);
  doc.text('Cant.', col.qty, y, { align: 'right' });
  doc.text('Unitario', col.unit, y, { align: 'right' });
  doc.text('Total', col.total, y, { align: 'right' });
  y += 3;
  doc.setDrawColor(...ROSE);
  doc.line(M, y, W - M, y);
  y += 7;

  doc.setTextColor(...INK);
  doc.setFontSize(11);
  const newPageIfNeeded = () => { if (y > 260) { doc.addPage(); y = 20; } };
  for (const l of q.lines) {
    newPageIfNeeded();
    doc.text(t(l.label), M, y);
    doc.text(String(l.qty), col.qty, y, { align: 'right' });
    doc.text(t(money(l.unit)), col.unit, y, { align: 'right' });
    doc.text(t(money(l.subtotal)), col.total, y, { align: 'right' });
    y += 6;
    if (l.rights.amount > 0) {
      doc.setTextColor(...MUTED);
      doc.setFontSize(9.5);
      doc.text(t(`+ ${l.rights.label} (${daysLabel(l.rights.days)})`), M + 3, y);
      doc.text(t(money(l.rights.amount)), col.total, y, { align: 'right' });
      doc.setTextColor(...INK);
      doc.setFontSize(11);
      y += 6;
    }
    y += 1;
  }

  y += 4;
  const xLabel = W / 2;
  const row = (label, value, bold = false) => {
    newPageIfNeeded();
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.text(t(label), xLabel, y);
    doc.text(t(value), col.total, y, { align: 'right' });
    y += 6.5;
  };
  row('Tarifas de contenido', money(q.organicTotal));
  if (q.rightsTotal) row('Derechos de uso y pauta', money(q.rightsTotal));
  for (const a of q.adjustments) row(prettyAdjustment(a.key, campaign), money(a.amount));
  if (q.extraCosts) row('Costos directos', money(q.extraCosts));
  doc.setDrawColor(...WINE);
  doc.line(xLabel, y - 4, W - M, y - 4);
  row('Total', money(q.total), true);
  if (q.billing.mode === 'rh') {
    row('Monto del recibo por honorarios', money(q.billing.gross));
    if (q.billing.retention) row('Retención 4ta categoría (8%)', `- ${money(q.billing.retention)}`);
  }

  y += 6;
  newPageIfNeeded();
  const invest = q.billing.mode === 'rh' ? q.billing.gross : q.total;
  doc.setFillColor(...ROSE);
  doc.roundedRect(M, y, W - 2 * M, 22, 3, 3, 'F');
  doc.setTextColor(...WINE);
  doc.setFont('times', 'bolditalic');
  doc.setFontSize(20);
  doc.text(t(`Inversión: ${money(invest)}`), M + 6, y + 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(t(`Aprox. ${usd(invest, fx)}${q.billing.mode === 'rh' ? ' · con recibo por honorarios' : ''}`), M + 6, y + 17);
  y += 34;

  doc.setTextColor(...INK);
  doc.setFontSize(10);
  const terms = [
    'Incluye 1 ronda de cambios por entregable.',
    'Forma de pago: 50% para reservar la fecha y 50% al publicar.',
    'La publicación se identifica como colaboración pagada (#publicidad).',
    'Propuesta válida por 15 días.',
  ];
  for (const line of terms) { newPageIfNeeded(); doc.text(t(`- ${line}`), M, y); y += 5.5; }

  doc.setTextColor(...MUTED);
  doc.setFontSize(8);
  doc.text('Tarifas referenciales calculadas según alcance, audiencia y derechos de uso.', M, 287);
  return doc;
}
