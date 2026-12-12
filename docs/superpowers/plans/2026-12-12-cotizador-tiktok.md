# Cotizador TikTok — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web app móvil de 4 pasos que calcula tarifas de TikTok para una creadora peruana y genera la propuesta (WhatsApp + PDF).

**Architecture:** Sitio estático sin build. Lógica de precios pura en ES modules (`js/pricing.js`, `js/format.js`) probada con `node --test`; UI en `js/app.js` que guarda el perfil en localStorage; PDF con jsPDF vendorizado.

**Tech Stack:** HTML/CSS/JS (ES modules), Node 22 `node:test`, jsPDF 4 (vendor), Playwright (preinstalado) para smoke test.

**Spec:** `docs/superpowers/specs/2026-12-12-cotizador-tiktok-design.md`

## Global Constraints
- Sin backend y sin CDN en tiempo de ejecución: todo archivo servido sale del repo.
- Español peruano; montos en soles `S/ 1 220` (separador de miles espacio fino, sin decimales) con `≈ US$` usando tipo de cambio editable, por defecto 3.47.
- Redondeo de tarifas a S/10. Piso de precio base S/150.
- Rango: mínimo ×0.85, premium ×1.25.
- Retención RH: 8% si el recibo supera S/1,500.
- Todas las cifras se presentan como referenciales.

## Review Focus
1. Seguidores o vistas vacíos/0 → sin NaN: vistas ausentes usa seguidores; precio nunca menor a S/150.
2. Sin entregables → total S/0 y los botones WhatsApp/PDF deshabilitados con aviso.
3. Cantidad 0, negativa o decimal → se normaliza a entero ≥ 1.
4. localStorage corrupto o de versión vieja → se cargan valores por defecto sin romper.
5. Marca con tildes/ñ/emojis → WhatsApp conserva todo; PDF quita lo que no es Latin-1 sin fallar.

---

### Task 1: Motor de precios (`js/pricing.js`)

**Files:** Create `package.json` (`"type":"module"`, `"test":"node --test tests/"`), `js/pricing.js`, `tests/pricing.test.js`

**Interfaces — Produces:**
- `FORMATS: {id,label,mult,desc}[]` ids: `video 1.0, integracion 0.6, carrusel 0.7, serie3 2.6, live 0.8, ugc 0.75, igrepost 0.4`
- `NICHES, AGE_RANGES, PERU_BANDS, ENGAGEMENT_BANDS` (opciones `{id,label,mult}`)
- `defaultProfile()`, `defaultCampaign()`, `defaultDeliverable()`
- `computeLevel({followers, avgViews}) -> {level, viewEquivFollowers}`
- `audienceFactors(profile) -> {key,label,mult}[]`; `combinedFactor(profile) -> number` (acotado [0.70,1.40])
- `basePrice(level) -> number` = max(150, 350·(level/8000)^0.8)
- `round10(n)`
- `rateCard(profile) -> {id,label,desc,recommended,min,premium}[]`
- `quote(profile, campaign) -> {lines[], organicTotal, adjustments[{key,label,amount}], rightsTotal, extraCosts, total, billing{mode,gross,retention,net}, range{min,recommended,premium}}`
- `evaluateOffer(offer, range) -> {status:'below'|'within'|'above', counter}`

- [ ] Step 1: tests — `computeLevel({followers:8000,avgViews:2400})` → level 8000; views 0/undefined → level = followers; level acotado a [0.5×,2×]. `basePrice(8000)`=350, `basePrice(50000)`≈1515, `basePrice(0)`=150. `combinedFactor` acotado. `rateCard` video 8k neutro = 350, min 300 (round10 de 297.5), premium 440. `quote`: 2× video a 1400 c/u... (fixture neutro), urgencia rápida = 15% del orgánico, exclusividad 30d = 20%, Spark 30 días = 30% del entregable, perpetuo pauta = 150%, inversión >5k ×1.3, qty 0/−2/1.7 → 1/1/2(entero redondeado ≥1), sin entregables → total 0, RH 1400 sin retención, RH 2000 → retención 160 neto 1840, RH con grossUp 2000 → bruto 2180 (ceil10 de 2173.9) retención 174.4. `evaluateOffer` below/within/above.
- [ ] Step 2: `npm test` → FAIL (módulo no existe)
- [ ] Step 3: implementar según spec (ajustes producción/mercado/exclusividad/urgencia como % del total orgánico; derechos = unit·qty·tasa·(días/30)·mult inversión; total = round10).
- [ ] Step 4: `npm test` → PASS
- [ ] Step 5: commit

### Task 2: Formateo y mensaje de WhatsApp (`js/format.js`)

**Interfaces — Consumes:** resultado de `quote`. **Produces:** `money(n) -> "S/ 1 220"`, `usd(n, fx) -> "US$ 352"`, `whatsappText(profile, campaign, q, fx) -> string`, `latin1(s) -> string` (quita caracteres fuera de Latin-1).

- [ ] Step 1: tests — `money(1220)`=`"S/ 1 220"`, `money(0)`=`"S/ 0"`, `usd(1220,3.47)`=`"US$ 352"`, `whatsappText` contiene marca con emoji, cada entregable, total y "referencial"; `latin1("Adidas 💖 ñ")`=`"Adidas  ñ"`.
- [ ] Step 2–4: fail → implementar → pass. Step 5: commit.

### Task 3: UI de 4 pasos + PDF

**Files:** `index.html`, `css/styles.css`, `js/app.js`, `js/pdf.js`, `vendor/jspdf.umd.min.js`, `fonts/` (Playfair Display itálica, vendor @fontsource), `tests/e2e.mjs`

- Paso 1 Perfil, Paso 2 Audiencia (chips de factores + factor combinado), Paso 3 Tarifario (tarjetas con slider mínimo–premium, "Ver cómo se calculó"), Paso 4 Cotizador (datos campaña, entregables dinámicos, resumen, rango, "¿Cuánto ofreció la marca?", Copiar WhatsApp, Descargar PDF). Perfil y tipo de cambio en localStorage `cotizador:v1` con try/catch.
- `buildPdf(profile, campaign, q, fx) -> jsPDF doc` en `js/pdf.js`, usando `latin1` en todo texto.
- [ ] Step 1: `tests/e2e.mjs` (Playwright, servidor `python3 -m http.server`): llena perfil 20k/6k vistas, avanza a paso 4, agrega 2 videos, verifica total > 0, copia texto WhatsApp sin error, descarga PDF (evento download), sin errores de consola; recarga y el perfil persiste; localStorage corrupto no rompe.
- [ ] Step 2: correr → FAIL. Step 3: implementar. Step 4: PASS + capturas móviles revisadas. Step 5: commit.

### Task 4: Publicación
- README en español con cómo usar y cómo publicar en GitHub Pages; publicar como artefacto privado para que ella lo abra en el celular; push a la rama.
