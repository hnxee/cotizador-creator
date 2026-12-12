# Cotizador de campañas para creadora de TikTok (Perú) — diseño

## Intención
Una creadora de contenido peruana (8k–50k seguidores, publica en su propia cuenta de TikTok)
necesita dejar de cobrar "al ojo". La app le sugiere cuánto cobrar por formato a partir de sus
métricas reales y le arma una propuesta lista para enviar a la marca por WhatsApp o PDF.
Por ahora la usa solo ella, desde el celular.

## Metas
- Tarifario por formato de TikTok con mínimo / recomendado / premium y explicación del cálculo.
- Cotizador de campaña: entregables, derechos/pauta por días, exclusividad, urgencia,
  complejidad, costos directos, facturación (sin comprobante o recibo por honorarios).
- Rango de negociación y comparador "¿cuánto ofreció la marca?".
- Salidas: texto para WhatsApp y PDF descargable.
- Perfil guardado en el teléfono (localStorage).

## No-metas (v1)
- Multiusuario, cuentas, servidor, historial de cotizaciones.
- Otras plataformas (Instagram/YouTube) como base de precio. Solo un formato de "repost en
  Instagram Reels" como extra.

## Anti-metas
- Que sugiera precios que la dejen muy por debajo del mercado peruano.
- Que parezca un tarifario "oficial": siempre se presenta como referencial.

## Restricciones
- Debe funcionar bien en celular, sin backend, sin dependencias de CDN en tiempo de ejecución.
- Español peruano, soles (S/) con equivalente en US$ (tipo de cambio editable, por defecto 3.47).

## Enfoques considerados
1. **Web estática (HTML/CSS/JS sin framework) en este repo** — elegido. Sin build, se publica
   gratis (GitHub Pages o artefacto de Claude), lógica de precios testeable con `node --test`.
2. App React/Vite — más tooling del necesario para una sola pantalla de 4 pasos.
3. Hoja de cálculo — no da la experiencia en celular ni el PDF/WhatsApp.

## Modelo de precios (calibrado con fuentes 2026: Funnel.pe, Paul Siccha, UGC.red)
- Precio base video TikTok = 350 × (Nivel/8000)^0.8, piso S/150, redondeo a S/10.
  (8k → ~S/350; 20k → ~S/730; 50k → ~S/1,515.)
- Nivel = seguidores ajustados por alcance: seguidores-equivalentes por vistas = vistas
  promedio / 0.30; Nivel = seg^0.4 × segEquiv^0.6, acotado a [0.5×, 2×] seguidores.
- Factores multiplicativos (factor combinado acotado a [0.70, 1.40]):
  audiencia en Perú, rango de edad, engagement TikTok, nicho, ciudad (Lima/provincia).
- Formatos (× base): video dedicado 1.0, integración/mención 0.6, carrusel de fotos 0.7,
  serie de 3 videos 2.6, mención en LIVE 0.8, video UGC sin publicar 0.75,
  repost del mismo video en IG Reels 0.4.
- Rango: mínimo 0.85×, premium 1.25×.
- Cotizador: complejidad (simple 1.0 / media 1.15 / alta 1.35), urgencia
  (normal 0 / rápida +15% / express +30%), exclusividad (30d +20% / 60d +35% / 90d +50%),
  mercado (Perú 1.0 / internacional 1.2).
- Derechos por entregable, % del precio del entregable por cada 30 días:
  Spark Ads 30%, uso orgánico por la marca 15%, uso en anuncios de la marca 40%;
  "perpetuo" = 100% (orgánico) o 150% (pauta). Multiplicador por inversión de la marca en
  pauta: no sé 1.0, < S/1,000 1.0, S/1,000–5,000 1.15, > S/5,000 1.3.
- Facturación: sin comprobante (default) o recibo por honorarios: si el RH supera S/1,500,
  retención de 8% (opción "cobrar neto completo" sube el bruto a neto/0.92).

## Lo que queda al constructor
Textos, estilos (inspirado en las capturas: vino #6B0F2B / rosado, títulos serif itálica),
estructura del PDF y del mensaje de WhatsApp.
