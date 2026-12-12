import {
  FORMATS, NICHES, AGE_RANGES, PERU_BANDS, CITIES, COMPLEXITY, URGENCY, EXCLUSIVITY, MARKETS,
  RIGHTS, RIGHTS_DAYS, AD_SPEND, computeLevel, basePrice, combinedFactor, audienceFactors,
  rateCard, quote, evaluateOffer, defaultProfile, defaultCampaign, defaultDeliverable, normalizeQty,
} from './pricing.js';
import { money, usd, whatsappText, prettyAdjustment } from './format.js';
import { buildPdf, pdfFilename } from './pdf.js';

{
  const KEY = 'cotizador:v1';
  const STEP_NAMES = ['Perfil', 'Audiencia', 'Tarifario', 'Cotizador'];
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

  function load() {
    const fresh = { step: 1, profile: defaultProfile(), campaign: defaultCampaign(), fx: 3.47, waEdited: false };
    try {
      const raw = JSON.parse(localStorage.getItem(KEY));
      if (!isObj(raw)) return fresh;
      const profile = { ...fresh.profile, ...(isObj(raw.profile) ? raw.profile : {}) };
      const c = isObj(raw.campaign) ? raw.campaign : {};
      const deliverables = Array.isArray(c.deliverables)
        ? c.deliverables.filter(isObj).map(d => ({ ...defaultDeliverable(), ...d }))
        : fresh.campaign.deliverables;
      const campaign = { ...fresh.campaign, ...c, deliverables };
      const fx = Number(raw.fx) > 0 ? Number(raw.fx) : fresh.fx;
      const step = [1, 2, 3, 4].includes(raw.step) ? raw.step : 1;
      return { step, profile, campaign, fx, waEdited: false };
    } catch {
      return fresh;
    }
  }

  const state = load();
  const save = () => {
    try { localStorage.setItem(KEY, JSON.stringify({ step: state.step, profile: state.profile, campaign: state.campaign, fx: state.fx })); } catch { /* sin almacenamiento */ }
  };

  // ---------- controles estáticos ----------
  const fillSelect = (id, list, value) => {
    $(id).innerHTML = list.map(o => `<option value="${esc(o.id)}">${esc(o.label)}</option>`).join('');
    $(id).value = String(value);
  };
  const fillSeg = (id, list, value) => {
    $(id).innerHTML = list.map(o => `<button type="button" role="radio" data-v="${esc(o.id)}" aria-checked="${String(o.id) === String(value)}">${esc(o.label)}</button>`).join('');
  };

  const P = state.profile;
  const C = state.campaign;
  $('handle').value = P.handle;
  $('followers').value = P.followers || '';
  $('avgViews').value = P.avgViews || '';
  $('engagement').value = P.engagement || '';
  fillSelect('niche', NICHES, P.niche);
  fillSeg('city', CITIES, P.city);
  fillSeg('peruBand', PERU_BANDS, P.peruBand);
  fillSelect('ageRange', AGE_RANGES, P.ageRange);
  $('brand').value = C.brand;
  fillSelect('market', MARKETS, C.market);
  fillSelect('complexity', COMPLEXITY, C.complexity);
  fillSelect('exclusivity', EXCLUSIVITY, C.exclusivity);
  fillSelect('urgency', URGENCY, C.urgency);
  $('extraCosts').value = C.extraCosts || '';
  fillSeg('billing', [{ id: 'none', label: 'Sin comprobante' }, { id: 'rh', label: 'Recibo por honorarios' }], C.billing);
  $('rhGrossUp').checked = !!C.rhGrossUp;
  $('fx').value = state.fx;

  // ---------- render ----------
  function renderHeader() {
    const h = (P.handle || '').trim().replace(/^@/, '');
    $('hello').textContent = h ? `Hola, @${h}` : 'Hola, creadora';
    $('stepLabel').textContent = `Paso ${state.step} de 4 · ${STEP_NAMES[state.step - 1]}`;
    document.querySelectorAll('.steps button').forEach(b => {
      const n = Number(b.dataset.go);
      b.classList.toggle('on', n === state.step);
      b.classList.toggle('done', n < state.step);
      b.setAttribute('aria-current', n === state.step ? 'step' : 'false');
    });
    document.querySelectorAll('.step').forEach(s => { s.hidden = Number(s.dataset.step) !== state.step; });
    $('prev').disabled = state.step === 1;
    $('next').textContent = state.step === 4 ? 'Volver al perfil' : 'Siguiente';
  }

  function renderFactors() {
    const chips = audienceFactors(P).map(f => `<span class="chip">${esc(f.short)} <b>×${f.mult.toFixed(2)}</b></span>`);
    chips.push(`<span class="chip total">Factor combinado <b>×${combinedFactor(P).toFixed(2)}</b></span>`);
    $('factorChips').innerHTML = chips.join('');
    const { level } = computeLevel(P);
    const f = Number(P.followers) || 0;
    $('levelNote').textContent = Number(P.avgViews) > 0 && f > 0
      ? `Nivel ajustado por alcance: tus vistas típicas corresponden a unos ${Math.round(level).toLocaleString('es-PE')} seguidores (tienes ${f.toLocaleString('es-PE')}).`
      : 'Agrega tus vistas promedio en el paso 1 para ajustar el nivel por alcance real.';
  }

  function renderRates() {
    const { level } = computeLevel(P);
    const base = basePrice(level);
    const factor = combinedFactor(P);
    $('rateCards').innerHTML = rateCard(P).map((r, i) => {
      const fmt = FORMATS.find(f => f.id === r.id);
      const pos = r.premium > r.min ? ((r.recommended - r.min) / (r.premium - r.min)) * 100 : 50;
      return `<article class="rate${i === 0 ? ' hero' : ''}">
        <h3>${esc(r.label)}</h3>
        <p class="rec">Recomendada</p>
        <p class="price">${money(r.recommended)}</p>
        <span class="usd">≈ ${usd(r.recommended, state.fx)}</span>
        <div class="track" aria-hidden="true"><i style="left:${pos.toFixed(1)}%"></i></div>
        <div class="ends"><span>Mínima ${money(r.min)}</span><span>Premium ${money(r.premium)}</span></div>
        <details><summary>Ver cómo se calculó</summary>
          <p class="desc">${esc(r.desc)}</p>
          <div class="math">Base por nivel (${Math.round(level).toLocaleString('es-PE')}) S/ ${Math.round(base)} × factor audiencia ${factor.toFixed(2)} × formato ${fmt.mult} = ${money(r.recommended)}</div>
        </details>
      </article>`;
    }).join('');
  }

  const opt = (list, value) => list.map(o => `<option value="${esc(o.id)}"${String(o.id) === String(value) ? ' selected' : ''}>${esc(o.label)}</option>`).join('');

  function renderDeliverables() {
    const days = RIGHTS_DAYS.map(d => ({ id: d, label: d === 'perpetuo' ? 'Perpetuo' : `${d} días` }));
    $('deliverables').innerHTML = C.deliverables.map((d, i) => {
      const hasRights = d.rights && d.rights !== 'none';
      const spendable = d.rights === 'spark' || d.rights === 'paid';
      return `<div class="deliv" data-i="${i}">
        <div class="grid2 qty">
          <div><label for="fmt-${i}">Formato</label><select id="fmt-${i}" data-k="formatId">${opt(FORMATS, d.formatId)}</select></div>
          <div><label for="qty-${i}">Cantidad</label><input id="qty-${i}" data-k="qty" type="number" inputmode="numeric" min="1" step="1" value="${esc(d.qty)}"></div>
        </div>
        <div class="grid2">
          <div><label for="rights-${i}">Pauta o derechos de uso</label><select id="rights-${i}" data-k="rights">${opt(RIGHTS, d.rights)}</select></div>
          ${hasRights ? `<div><label for="days-${i}">Duración</label><select id="days-${i}" data-k="days">${opt(days, d.days)}</select></div>` : ''}
        </div>
        ${spendable ? `<label for="spend-${i}">Inversión de la marca en pauta</label><select id="spend-${i}" data-k="adSpend">${opt(AD_SPEND, d.adSpend)}</select>` : ''}
        <div class="sum"><span id="sum-${i}"></span><button type="button" class="link" data-del="${i}">Quitar</button></div>
      </div>`;
    }).join('') || '<p class="empty">Agrega al menos un entregable para armar la propuesta.</p>';
    $('delivCount').textContent = `${C.deliverables.length} ${C.deliverables.length === 1 ? 'entregable' : 'entregables'}`;
  }

  function renderQuote() {
    const q = quote(P, C);
    q.lines.forEach((l, i) => {
      const el = $(`sum-${i}`);
      if (el) el.innerHTML = `${l.qty} × ${money(l.unit)}${l.rights.amount ? ` + uso ${money(l.rights.amount)}` : ''} = <b>${money(l.subtotal + l.rights.amount)}</b>`;
    });
    $('grossWrap').hidden = C.billing !== 'rh';

    const brand = (C.brand || '').trim();
    const invest = q.billing.mode === 'rh' ? q.billing.gross : q.total;
    const rows = [];
    if (q.lines.length) {
      rows.push(['Tarifas de contenido', money(q.organicTotal)]);
      if (q.rightsTotal) rows.push(['Derechos de uso y pauta', money(q.rightsTotal)]);
      q.adjustments.forEach(a => rows.push([prettyAdjustment(a.key, C), money(a.amount)]));
      if (q.extraCosts) rows.push(['Costos directos', money(q.extraCosts)]);
      rows.push(['Total', money(q.total), 'strong']);
      if (q.billing.mode === 'rh') {
        rows.push(['Monto del recibo por honorarios', money(q.billing.gross)]);
        if (q.billing.retention) {
          rows.push(['Retención 8% (la empresa la paga a SUNAT)', `− ${money(q.billing.retention)}`, 'minus']);
          rows.push(['Recibes', money(q.billing.net), 'strong']);
        } else {
          rows.push(['Sin retención (recibo de S/ 1 500 o menos)', '']);
        }
      }
    }
    const meta = [
      MARKETS.find(m => m.id === C.market)?.label,
      `Complejidad ${COMPLEXITY.find(m => m.id === C.complexity)?.label.split(':')[0].toLowerCase()}`,
      `Exclusividad: ${(EXCLUSIVITY.find(e => e.id === Number(C.exclusivity)) ?? EXCLUSIVITY[0]).label.toLowerCase()}`,
      `Urgencia ${URGENCY.find(u => u.id === C.urgency)?.label.split(' ')[0].toLowerCase()}`,
    ];
    $('proposal').innerHTML = q.lines.length
      ? `<p class="kicker">Propuesta${brand ? ` para ${esc(brand)}` : ''}</p>
         <p class="big">${money(invest)}</p>
         <span class="muted">≈ ${usd(invest, state.fx)}${q.billing.mode === 'rh' ? ' · con recibo por honorarios' : ' · sin comprobante'}</span>
         <div class="meta">${meta.map(m => `<span>${esc(m)}</span>`).join('')}</div>
         <div class="lines">${rows.map(([a, b, cls]) => `<div class="${cls || ''}"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}</div>`
      : '<h2>Propuesta</h2><p class="empty">Todavía no hay entregables. Agrega uno arriba.</p>';

    const tiers = [['Mínima', q.range.min], ['Recomendada', q.range.recommended], ['Premium', q.range.premium]];
    $('tiers').innerHTML = tiers.map(([n, v], i) => `<div class="${i === 1 ? 'on' : ''}"><small>${n}</small><b>${money(v)}</b></div>`).join('');

    const ev = evaluateOffer($('offer').value, q.range);
    const verdict = $('verdict');
    verdict.className = 'verdict';
    if (!ev) verdict.textContent = '';
    else if (ev.status === 'below') { verdict.textContent = `Está por debajo de tu mínimo (${money(q.range.min)}). Contraoferta sugerida: ${money(ev.counter)}, o reduce el alcance: menos derechos, sin exclusividad o menos entregables.`; verdict.classList.add('below'); }
    else if (ev.status === 'within') { verdict.textContent = `Está dentro de tu rango. Puedes aceptar o contraofertar ${money(ev.counter)}.`; verdict.classList.add('ok'); }
    else { verdict.textContent = 'Está en tu tarifa recomendada o más arriba. ¡Acepta!'; verdict.classList.add('ok'); }

    const empty = !q.lines.length;
    $('copyWa').disabled = empty;
    $('pdfBtn').disabled = empty;
    $('openWa').toggleAttribute('aria-disabled', empty);
    if (!state.waEdited) $('waText').value = empty ? '' : whatsappText(P, C, q, state.fx);
    $('openWa').href = `https://wa.me/?text=${encodeURIComponent($('waText').value)}`;
    return q;
  }

  function renderAll() {
    renderHeader();
    renderFactors();
    renderRates();
    renderDeliverables();
    renderQuote();
  }

  const changed = ({ deliverables = false } = {}) => {
    state.waEdited = false;
    save();
    renderHeader();
    renderFactors();
    renderRates();
    if (deliverables) renderDeliverables();
    renderQuote();
  };

  // ---------- eventos ----------
  const numFields = { followers: 'followers', avgViews: 'avgViews', engagement: 'engagement' };
  $('handle').addEventListener('input', e => { P.handle = e.target.value.replace(/^@/, '').trim(); changed(); });
  Object.keys(numFields).forEach(id => $(id).addEventListener('input', e => { P[id] = e.target.value === '' ? '' : Math.max(0, Number(e.target.value) || 0); changed(); }));
  $('niche').addEventListener('change', e => { P.niche = e.target.value; changed(); });
  $('ageRange').addEventListener('change', e => { P.ageRange = e.target.value; changed(); });

  const segHandler = (id, apply) => $(id).addEventListener('click', e => {
    const b = e.target.closest('button[data-v]');
    if (!b) return;
    $(id).querySelectorAll('button').forEach(x => x.setAttribute('aria-checked', String(x === b)));
    apply(b.dataset.v);
    changed();
  });
  segHandler('city', v => { P.city = v; });
  segHandler('peruBand', v => { P.peruBand = v; });
  segHandler('billing', v => { C.billing = v; });

  $('brand').addEventListener('input', e => { C.brand = e.target.value; changed(); });
  $('market').addEventListener('change', e => { C.market = e.target.value; changed(); });
  $('complexity').addEventListener('change', e => { C.complexity = e.target.value; changed(); });
  $('exclusivity').addEventListener('change', e => { C.exclusivity = Number(e.target.value); changed(); });
  $('urgency').addEventListener('change', e => { C.urgency = e.target.value; changed(); });
  $('extraCosts').addEventListener('input', e => { C.extraCosts = Math.max(0, Number(e.target.value) || 0); changed(); });
  $('rhGrossUp').addEventListener('change', e => { C.rhGrossUp = e.target.checked; changed(); });
  $('fx').addEventListener('input', e => { const v = Number(e.target.value); if (v > 0) { state.fx = v; changed(); } });
  $('offer').addEventListener('input', () => renderQuote());
  $('waText').addEventListener('input', () => { state.waEdited = true; $('openWa').href = `https://wa.me/?text=${encodeURIComponent($('waText').value)}`; });

  const delivUpdate = (e, rerender) => {
    const row = e.target.closest('.deliv');
    const k = e.target.dataset.k;
    if (!row || !k) return;
    const d = C.deliverables[Number(row.dataset.i)];
    if (k === 'qty') d.qty = e.target.value === '' ? '' : normalizeQty(e.target.value);
    else if (k === 'days') d.days = e.target.value === 'perpetuo' ? 'perpetuo' : Number(e.target.value);
    else d[k] = e.target.value;
    changed({ deliverables: rerender });
  };
  $('deliverables').addEventListener('input', e => { if (e.target.dataset.k === 'qty') delivUpdate(e, false); });
  $('deliverables').addEventListener('change', e => {
    if (e.target.dataset.k === 'qty') { e.target.value = normalizeQty(e.target.value); delivUpdate(e, false); }
    else delivUpdate(e, true);
  });
  $('deliverables').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (!del) return;
    C.deliverables.splice(Number(del.dataset.del), 1);
    changed({ deliverables: true });
  });
  $('addDeliv').addEventListener('click', () => {
    C.deliverables.push(defaultDeliverable());
    changed({ deliverables: true });
    $(`fmt-${C.deliverables.length - 1}`)?.focus();
  });

  const go = (n) => {
    state.step = Math.min(4, Math.max(1, n));
    save();
    renderHeader();
    window.scrollTo({ top: 0 });
  };
  document.querySelector('.steps').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) go(Number(b.dataset.go)); });
  $('prev').addEventListener('click', () => go(state.step - 1));
  $('next').addEventListener('click', () => go(state.step === 4 ? 1 : state.step + 1));
  $('howBtn').addEventListener('click', () => { const d = $('how'); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); });

  const status = (msg) => { $('status').textContent = msg; };

  $('copyWa').addEventListener('click', async () => {
    const text = $('waText').value;
    try {
      await navigator.clipboard.writeText(text);
      status('Copiado. Pégalo en el chat de la marca.');
    } catch {
      const ta = $('waText');
      ta.focus();
      ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch { ok = false; }
      status(ok ? 'Copiado. Pégalo en el chat de la marca.' : 'No se pudo copiar solo: el texto está seleccionado abajo, cópialo a mano.');
    }
  });

  $('openWa').addEventListener('click', e => { if ($('openWa').hasAttribute('aria-disabled')) e.preventDefault(); });

  // Descargas: en Claude usa la capacidad "downloads"; fuera de Claude, la descarga normal del navegador.
  let downloads;
  const claudeDownloads = window.claude?.use ? window.claude.use('downloads').then(d => { downloads = d; return d; }).catch(() => null) : Promise.resolve(null);
  if (window.claude?.use) {
    claudeDownloads.then(d => {
      if (d) return;
      $('pdfBtn').hidden = true;
      status('Para descargar el PDF, abre el cotizador desde tu cuenta de Claude o desde la versión web.');
    });
  }

  $('pdfBtn').addEventListener('click', async () => {
    const JsPDF = window.jspdf?.jsPDF;
    if (!JsPDF) { status('El generador de PDF aún está cargando. Intenta de nuevo en un segundo.'); return; }
    const q = quote(P, C);
    if (!q.lines.length) return;
    const doc = buildPdf(JsPDF, P, C, q, state.fx);
    const filename = pdfFilename(C.brand);
    status('Preparando PDF…');
    if (window.claude?.use) {
      const d = downloads ?? await claudeDownloads;
      if (!d) { status('La descarga no está disponible aquí. Usa "Copiar para WhatsApp".'); return; }
      {
        try {
          await d.save({ filename, data: doc.output('blob') });
          status('PDF listo.');
        } catch (err) {
          const code = err?.code;
          status(code === 'declined' ? 'Descarga cancelada.'
            : code === 'rate_limited' ? 'Ya hay una descarga pendiente. Espera un momento y vuelve a intentar.'
              : code === 'host_unavailable' ? 'Esta app no puede guardar archivos. Abre la página en el navegador para descargar el PDF.'
                : 'No se pudo descargar el PDF aquí. Usa "Copiar para WhatsApp".');
        }
        return;
      }
    }
    try {
      doc.save(filename);
      status('PDF descargado.');
    } catch {
      status('No se pudo descargar el PDF en este navegador.');
    }
  });

  renderAll();
}
